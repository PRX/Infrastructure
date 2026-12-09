/** @import { Stack } from "@aws-sdk/client-cloudformation" */
/** @import { Context, CodePipelineEvent } from "aws-lambda" */

import {
  CloudFormationClient,
  DescribeStacksCommand,
  ListStackResourcesCommand,
} from "@aws-sdk/client-cloudformation";
import {
  CodePipelineClient,
  PutJobFailureResultCommand,
  PutJobSuccessResultCommand,
} from "@aws-sdk/client-codepipeline";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import { StandardRetryStrategy } from "@aws-sdk/middleware-retry";

const MAXIMUM_ATTEMPTS = 6;
const MAXIMUM_RETRY_DELAY = 10000;
const customRetryStrategy = new StandardRetryStrategy(
  async () => MAXIMUM_ATTEMPTS,
  {
    delayDecider: (_, attempts) =>
      Math.floor(
        Math.min(MAXIMUM_RETRY_DELAY, Math.random() * 2 ** attempts * 1100),
      ),
  },
);

const cloudformation = new CloudFormationClient({
  maxAttempts: MAXIMUM_ATTEMPTS,
  retryStrategy: customRetryStrategy,
});
const codepipeline = new CodePipelineClient();
const s3 = new S3Client();

/**
 * Returns an array of all stacks that are related to some root stack through
 * nesting, including the root stack. The elements of the array are the objects
 * returned by describe-stacks.
 * @param {string} stackId
 * @returns {Promise<Stack[]>}
 */
async function getStackHierarchy(stackId) {
  const stackDesc = await cloudformation.send(
    new DescribeStacksCommand({ StackName: stackId }),
  );
  // Start with an array containing only the root stack
  let stacks = stackDesc.Stacks;

  // Query all the resources in the given stack..
  const resourceList = await cloudformation.send(
    new ListStackResourcesCommand({
      StackName: stackId,
    }),
  );
  // ...and look for any child CloudFormation stacks
  const resourceSummaries = resourceList.StackResourceSummaries;
  const nestedStackSummaries = resourceSummaries.filter(
    (r) => r.ResourceType === "AWS::CloudFormation::Stack",
  );

  // Then recursively look for more descendents in those child stacks
  for (const s of nestedStackSummaries) {
    const nestedStackId = s.PhysicalResourceId;
    const nestedStackFamily = await getStackHierarchy(nestedStackId);
    stacks = stacks.concat(nestedStackFamily);
  }

  return stacks;
}

/**
 * Returns an object, where each key is the name of a parameter in Parameter
 * Store, and each value is the value of that parameter at the time
 * CloudFormation resolved it. This includes all Parameter Store-based stack
 * parameters for all stacks in the array being passed in.
 * @param {Stack[]} stacks
 * @returns {Object<string, string>}
 */
function getAllResolveParameters(stacks) {
  return Object.fromEntries(
    stacks
      // Get all parameters from all stacks in a single array
      .flatMap((s) => s.Parameters)
      // Get only those parameters with a ResolvedValue
      .filter((p) => p.ResolvedValue)
      // ParameterValue is the name of parameter in SSM, e.g., /prx/spire/my-key
      // ResolvedValue is the value of that parameter, e.g., a1b2c3
      .map((p) => [p.ParameterValue, p.ResolvedValue]),
  );
}

/**
 *
 * @param {CodePipelineEvent} event
 * @param {Context} context
 */
export const handler = async (event, context) => {
  const job = event["CodePipeline.job"];

  try {
    const rootStackName =
      job.data.actionConfiguration.configuration.UserParameters;

    const allStacks = await getStackHierarchy(rootStackName);
    const resolvedParams = getAllResolveParameters(allStacks);

    console.log(JSON.stringify(resolvedParams));

    // Snapshots are named with a timestamp, eg infra-staging/123456.json
    const iso8601 = new Date().toISOString();
    const key = `${rootStackName}/${iso8601}.json`;

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.INFRASTRUCTURE_SNAPSHOTS_BUCKET,
        Key: key,
        Body: JSON.stringify(resolvedParams),
      }),
    );

    await codepipeline.send(
      new PutJobSuccessResultCommand({
        jobId: job.id,
      }),
    );
  } catch (e) {
    const error = /** @type {Error} */ (e);
    console.error(error);
    await codepipeline.send(
      new PutJobFailureResultCommand({
        jobId: job.id,
        failureDetails: {
          message: `${error.name}: ${error.message}`,
          type: "JobFailed",
          externalExecutionId: context.awsRequestId,
        },
      }),
    );
  }
};
