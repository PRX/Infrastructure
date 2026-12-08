/** @import { CodePipelineActionEvent } from "../../types.mjs" */

import {
  EventBridgeClient,
  PutEventsCommand,
} from "@aws-sdk/client-eventbridge";
import emoji from "../../etc/execution-emoji.mjs";
import pipelineNames from "../../etc/pipeline-names.mjs";
import regions from "../../etc/regions.mjs";
import { executionConsoleUrl } from "../../etc/urls.mjs";

const eventbridge = new EventBridgeClient();

/**
 * @param {CodePipelineActionEvent} event
 */
export default async function (event) {
  const region = event.region;
  const pipeline = event.detail.pipeline;
  const execId = event.detail["execution-id"];

  const regionNickname = regions(region);
  const pipelineNickname = pipelineNames(pipeline);
  const pipelineUrl = executionConsoleUrl(region, pipeline, execId);
  const deepLinkRoleName = "AdministratorAccess";
  const urlEncodedPipelineUrl = encodeURIComponent(pipelineUrl);
  const deepPipelineUrl = `https://d-906713e952.awsapps.com/start/#/console?account_id=${event.account}&role_name=${deepLinkRoleName}&destination=${urlEncodedPipelineUrl}`;
  const icon = emoji(execId);
  const header = [
    `*<${deepPipelineUrl}|${regionNickname} » ${pipelineNickname}>*`,
    `*Execution ID:* \`${execId}\` ${icon}`,
  ].join("\n");

  await eventbridge.send(
    new PutEventsCommand({
      Entries: [
        {
          Source: "org.prx.spire-cd",
          DetailType: "Slack Message Relay Message Payload",
          Detail: JSON.stringify({
            channel: `#ops-deploys-${event.region}`,
            username: "AWS CodePipeline",
            icon_emoji: ":ops-codepipeline:",
            attachments: [
              {
                color: "#a30200",
                fallback: `${regionNickname} ${pipelineNickname} has failed.`,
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
                        `${event.detail.stage} \`${event.detail.action}\` has failed.`,
                        `*Reason*: _${
                          event.detail?.["execution-result"]?.[
                            "external-execution-summary"
                          ] || "unknown"
                        }_`,
                      ].join("\n"),
                    },
                  },
                ],
              },
            ],
          }),
        },
      ],
    }),
  );
}
