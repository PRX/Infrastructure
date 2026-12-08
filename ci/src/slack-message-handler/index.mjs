/**
 * Invoked by: EventBridge rule
 *
 * Sends messages to Slack with build status info based on the details of a
 * CodeBuild state change event that triggered the Lambda function. Some
 * information may also be requested from the GitHub API to supplement the
 * details that are included in the CodeBuild event.
 */

/** @import { EventBridgeEvent } from "aws-lambda" */

/**
 * @typedef {object} CodeBuildStateChangeDetail
 * @property {string} build-status
 * @property {string} build-id
 * @property {string} project-name
 * @property {CodeBuildStateChangeDetailAdditionalInformation} additional-information
 */

/**
 * @typedef {object} CodeBuildStateChangeDetailAdditionalInformation
 * @property {number} build-number
 * @property {CodeBuildStateChangeDetailAdditionalInformationEnvironment} environment
 * @property {CodeBuildStateChangeDetailAdditionalInformationEnvironmentExportedVariable[]} exported-environment-variables
 */

/**
 * @typedef {object} CodeBuildStateChangeDetailAdditionalInformationEnvironment
 * @property {string} image
 * @property {CodeBuildStateChangeDetailAdditionalInformationEnvironmentVariable[]} environment-variables
 */

/**
 * @typedef {object} CodeBuildStateChangeDetailAdditionalInformationEnvironmentVariable
 * @property {string} name
 * @property {string} type
 * @property {string} value
 */

/**
 * @typedef {object} CodeBuildStateChangeDetailAdditionalInformationEnvironmentExportedVariable
 * @property {string} name
 * @property {string} value
 */

import {
  EventBridgeClient,
  PutEventsCommand,
} from "@aws-sdk/client-eventbridge";
import { statusBlocks } from "./builder.mjs";
import { statusColor } from "./color.mjs";

const eventbridge = new EventBridgeClient();

/**
 * @param {EventBridgeEvent<"CodeBuild Build State Change", CodeBuildStateChangeDetail>} event
 */
async function buildAttachments(event) {
  const blocks = await statusBlocks(event);

  return [
    {
      color: statusColor(event),
      // TODO fallback: '',
      blocks,
    },
  ];
}

/**
 * @param {EventBridgeEvent<"CodeBuild Build State Change", *>} event
 */
export const handler = async (event) => {
  console.log(JSON.stringify({ invokePayload: event }));

  const attachments = await buildAttachments(event);

  await eventbridge.send(
    new PutEventsCommand({
      Entries: [
        {
          Source: "org.prx.ci",
          DetailType: "Slack Message Relay Message Payload",
          Detail: JSON.stringify({
            channel: "G5C36JDUY", // #ops-build
            username: "AWS CodeBuild",
            icon_emoji: ":ops-codebuild:",
            attachments,
          }),
        },
      ],
    }),
  );
};
