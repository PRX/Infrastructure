/** @import { SNSEvent } from "aws-lambda" */
/** @import { CodePipelineApprovalCustomData, CodePipelineApprovalNotification } from "./types.mjs" */

import {
  CodePipelineClient,
  PutApprovalResultCommand,
} from "@aws-sdk/client-codepipeline";
import {
  EventBridgeClient,
  PutEventsCommand,
} from "@aws-sdk/client-eventbridge";
import { report as deltasReport } from "./deltas/deltas.mjs";
import emoji from "./etc/execution-emoji.mjs";
import pipelineNames from "./etc/pipeline-names.mjs";
import regions from "./etc/regions.mjs";
import { executionConsoleUrl } from "./etc/urls.mjs";

const eventbridge = new EventBridgeClient();
const codepipeline = new CodePipelineClient();

/**
 * @param {SNSEvent} event
 */
export const handler = async (event) => {
  console.log(JSON.stringify(event));

  /** @type {CodePipelineApprovalNotification} */
  const approvalNotification = JSON.parse(event.Records[0].Sns.Message);
  const { approval } = approvalNotification;

  /** @type {CodePipelineApprovalCustomData} */
  const customData = JSON.parse(approval.customData);
  const { StackName, ChangeSetName, AccountId, PipelineExecutionId } =
    customData;

  const region = process.env.AWS_REGION;
  const pipeline = approval.pipelineName;
  const execId = PipelineExecutionId;

  const regionNickname = regions(region);
  const pipelineNickname = pipelineNames(pipeline);
  const pipelineUrl = executionConsoleUrl(region, pipeline, execId);
  const deepLinkRoleName = "AdministratorAccess";
  const urlEncodedPipelineUrl = encodeURIComponent(pipelineUrl);
  const deepPipelineUrl = `https://d-906713e952.awsapps.com/start/#/console?account_id=${AccountId}&role_name=${deepLinkRoleName}&destination=${urlEncodedPipelineUrl}`;
  const icon = emoji(execId);
  const header = [
    `*<${deepPipelineUrl}|${regionNickname} » ${pipelineNickname}>*`,
    `*Execution ID:* \`${execId}\` ${icon}`,
  ].join("\n");

  const report = await deltasReport(StackName, ChangeSetName);

  await eventbridge.send(
    new PutEventsCommand({
      Entries: [
        {
          Source: "org.prx.spire-cd",
          DetailType: "Slack Message Relay Message Payload",
          Detail: JSON.stringify({
            channel: `#ops-deploys-${approvalNotification.region}`,
            username: "AWS CodePipeline",
            icon_emoji: ":ops-codepipeline:",
            attachments: [
              {
                color: "#2576b4",
                fallback: `${regionNickname} ${pipelineNickname} Review the staging change set deltas`,
                blocks: [
                  {
                    type: "section",
                    text: {
                      type: "mrkdwn",
                      text: header,
                    },
                  },
                  {
                    type: "section",
                    text: {
                      type: "mrkdwn",
                      text: [
                        "Staging stack change set has been created, and automatically approved.",
                      ].join("\n"),
                    },
                  },
                  {
                    type: "divider",
                  },
                  {
                    type: "section",
                    text: {
                      type: "mrkdwn",
                      text: report.text,
                    },
                  },
                  {
                    type: "context",
                    elements: [
                      {
                        type: "mrkdwn",
                        text: `${report.hiddenDeltaCount} deltas were hidden. ${report.rawDeltaCount} parameters were unchanged or ignored.`,
                      },
                    ],
                  },
                ],
              },
            ],
          }),
        },
      ],
    }),
  );

  await codepipeline.send(
    new PutApprovalResultCommand({
      pipelineName: approval.pipelineName,
      stageName: approval.stageName,
      actionName: approval.actionName,
      token: approval.token,
      result: {
        status: "Approved",
        summary: "Automatically approved",
      },
    }),
  );
};
