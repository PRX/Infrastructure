/** @import { CodePipelineEvent } from "./types.mjs" */

import actionFailed from "./events/action/failed.mjs";
import actionStarted from "./events/action/started.mjs";
import actionSucceeded from "./events/action/succeeded.mjs";
import pipelineStarted from "./events/pipeline/started.mjs";
import stageSucceeded from "./events/stage/succeeded.mjs";

/**
 * https://docs.aws.amazon.com/codepipeline/latest/userguide/detect-state-changes-cloudwatch-events.html#detect-state-events-types
 * @param {CodePipelineEvent} event
 */
export const handler = async (event) => {
  console.log(JSON.stringify(event));

  if (event["detail-type"] === "CodePipeline Pipeline Execution State Change") {
    // https://console.aws.amazon.com/events/home?region=us-east-1#/registries/aws.events/schemas/aws.codepipeline%40CodePipelinePipelineExecutionStateChange/version/1
    if (event.detail.state === "STARTED") {
      await pipelineStarted(event);
    }
  } else if (
    event["detail-type"] === "CodePipeline Stage Execution State Change"
  ) {
    // https://console.aws.amazon.com/events/home?region=us-east-1#/registries/aws.events/schemas/aws.codepipeline%40CodePipelineStageExecutionStateChange/version/1
    if (event.detail.state === "SUCCEEDED") {
      await stageSucceeded(event);
    }
  } else if (
    event["detail-type"] === "CodePipeline Action Execution State Change"
  ) {
    // https://console.aws.amazon.com/events/home?region=us-east-1#/registries/aws.events/schemas/aws.codepipeline%40CodePipelineActionExecutionStateChange/version/1
    if (event.detail.state === "FAILED") {
      await actionFailed(event);
    } else if (event.detail.state === "STARTED") {
      await actionStarted(event);
    } else if (event.detail.state === "SUCCEEDED") {
      await actionSucceeded(event);
    }
  }
};
