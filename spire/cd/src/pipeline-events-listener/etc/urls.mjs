/**
 * @param {string} region
 * @param {string} pipelineName
 * @returns {string}
 */
export function pipelineConsoleUrl(region, pipelineName) {
  return `https://console.aws.amazon.com/codesuite/codepipeline/pipelines/${pipelineName}/view?region=${region}`;
}

/**
 * @param {string} region
 * @param {string} pipelineName
 * @param {string} executionId
 * @returns
 */
export function executionConsoleUrl(region, pipelineName, executionId) {
  return `https://console.aws.amazon.com/codesuite/codepipeline/pipelines/${pipelineName}/executions/${executionId}/visualization?region=${region}`;
}
