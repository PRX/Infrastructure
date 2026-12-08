/** @import { CodePipelineStageEvent } from "../../types.mjs" */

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
 * @param {CodePipelineStageEvent} event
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

  if (["Staging", "Production"].includes(event.detail.stage)) {
    const color = event.detail.stage === "Production" ? "#2eb886" : "#2576b4";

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
                  color,
                  fallback: `${regionNickname} ${pipelineNickname} ${event.detail.stage} stage has succeeded.`,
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
                          `${event.detail.stage} stage has succeeded.`,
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
}
