/** @import { Stack } from "@aws-sdk/client-cloudformation" */

import {
  CloudFormationClient,
  DescribeStacksCommand,
  ListStackResourcesCommand,
} from "@aws-sdk/client-cloudformation";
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

/**
 * Returns an array containing the given stack and all of its descendents
 * @param {string} stackName
 * @returns {Promise<Stack[]>}
 */
export default async function stackFamily(stackName) {
  /** @type {Stack[]} */
  const stacks = [];

  // Get the details of just the given stack
  const stackResp = await cloudformation.send(
    new DescribeStacksCommand({
      StackName: stackName,
    }),
  );
  const stack = stackResp.Stacks[0];

  // Add the stack details for given stack to the array
  stacks.push(stack);

  // Query all the resources in the given stack..
  const resourceList = await cloudformation.send(
    new ListStackResourcesCommand({
      StackName: stack.StackId,
    }),
  );
  // ...and look for any child CloudFormation stacks
  const resourceSummaries = resourceList.StackResourceSummaries;
  const nestedStackSummaries = resourceSummaries.filter(
    (r) => r.ResourceType === "AWS::CloudFormation::Stack",
  );

  // Then recursively look for more descendents in those child stacks
  for (const stackSummary of nestedStackSummaries) {
    const nestedStackId = stackSummary.PhysicalResourceId;
    const nestedStacks = await stackFamily(nestedStackId);

    stacks.push(...nestedStacks);
  }

  return stacks;
}
