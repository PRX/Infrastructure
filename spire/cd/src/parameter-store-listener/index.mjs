/** @import { EventBridgeEvent } from "aws-lambda" */

/**
 * @typedef {Object} ParameterStoreChangeDetail
 * @property {string} name
 * @property {string} type
 * @property {string} operation
 */

import {
  CodePipelineClient,
  StartPipelineExecutionCommand,
} from "@aws-sdk/client-codepipeline";

const codepipeline = new CodePipelineClient();

// https://docs.aws.amazon.com/systems-manager/latest/userguide/sysman-paramstore-cwe.html
/**
 * This function is subscribed to some EventBridge events related to parameters
 * in Paramater Store. It is intended to start Spire CD pipeline executions
 * when relevant events take place, such as a staging application Docker tag
 * getting updated.
 * @param {EventBridgeEvent<"Parameter Store Change", ParameterStoreChangeDetail>} event
 */
export const handler = async (event) => {
  console.log(JSON.stringify(event));

  if (
    event.detail.name.startsWith("/prx/stag/Spire/") ||
    event.detail.name.startsWith("/prx/global/Spire/")
  ) {
    await codepipeline.send(
      new StartPipelineExecutionCommand({
        name: process.env.PIPELINE_NAME,
      }),
    );
  }
};
