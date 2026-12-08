/** @import { EventBridgeEvent } from "aws-lambda" */

/**
 * The payload develired as JSON data within an SNS message from a CodePipeline
 * manual approval action
 * @typedef {Object} CodePipelineApprovalNotification
 * @property {String} region
 * @property {String} consoleLink
 * @property {CodePipelineApproval} approval
 */

/**
 * CodePipeline manual approval metadata
 * @typedef {Object} CodePipelineApproval
 * @property {String} pipelineName
 * @property {String} stageName
 * @property {String} actionName
 * @property {String} token
 * @property {String} expires - e.g., 2016-07-07T20:22Z
 * @property {String} [externalEntityLink]
 * @property {String} approvalReviewLink
 * @property {String} customData - JSON data configured on the pipeline action
 */

/**
 * Custom data configured on the pipeline manual approval action as JSON
 * @typedef {Object} CodePipelineApprovalCustomData
 * @property {String} StackName
 * @property {String} ChangeSetName
 * @property {String} AccountId
 * @property {String} PipelineExecutionId
 */

/**
 * CodePipeline manual approval metadata
 * @typedef {Object} CodePipelineJobDataActionConfigurationConfiguration
 * @property {String} FunctionName
 * @property {String} UserParameters
 */

/**
 * CodePipeline manual approval metadata
 * @typedef {Object} CodePipelineJobDataActionConfiguration
 * @property {CodePipelineJobDataActionConfigurationConfiguration} configuration
 */

/**
 * CodePipeline manual approval metadata
 * @typedef {Object} CodePipelineJobDataInputArtifact
 * @property {String} name
 * @property {String} revision
 */

/**
 * CodePipeline manual approval metadata
 * @typedef {Object} CodePipelineJobData
 * @property {CodePipelineJobDataActionConfiguration} actionConfiguration
 * @property {CodePipelineJobDataInputArtifact[]} inputArtifacts
 */

/**
 * The payload develired as JSON data via SNS from a CodePipeline manual
 * approval action
 * @typedef {Object} CodePipelineJob
 * @property {String} id
 * @property {String} accountId
 * @property {CodePipelineJobData} data
 */

/**
 * @typedef {Object} ParameterDelta
 * @property {String} stackName
 * @property {String} stackId
 * @property {String} parameter
 * @property {String} stackValue
 * @property {String} changeSetValue
 */

/**
 * An array of parameter deltas
 * @typedef {ParameterDelta[]} ParameterDeltas
 */

/**
 * @typedef {Object} CodePipelinePipelineExecutionResult
 * @property {string} external-execution-summary
 */

/**
 * @typedef {Object} CodePipelinePipelineExecutionStateChangeDetail
 * @property {string} pipeline
 * @property {string} stage
 * @property {string} execution-id
 * @property {"STARTED"|"SUCCEEDED"|"FAILED"} state
 */

/**
 * @typedef {Object} CodePipelineStageExecutionStateChangeDetail
 * @property {string} pipeline
 * @property {string} stage
 * @property {string} execution-id
 * @property {"STARTED"|"SUCCEEDED"|"FAILED"} state
 */

/**
 * @typedef {Object} CodePipelineActionExecutionStateChangeDetail
 * @property {string} pipeline
 * @property {string} stage
 * @property {string} action
 * @property {string} execution-id
 * @property {CodePipelinePipelineExecutionResult} execution-result
 * @property {"STARTED"|"SUCCEEDED"|"FAILED"} state
 */

/**
 * @typedef {Object} DeltasReport
 * @property {string} text
 * @property {number} allowedDeltaCount
 * @property {number} hiddenDeltaCount
 * @property {number} rawDeltaCount
 */

/** @typedef {EventBridgeEvent<"CodePipeline Action Execution State Change", CodePipelineActionExecutionStateChangeDetail>} CodePipelineActionEvent */
/** @typedef {EventBridgeEvent<"CodePipeline Stage Execution State Change", CodePipelineStageExecutionStateChangeDetail>} CodePipelineStageEvent */
/** @typedef {EventBridgeEvent<"CodePipeline Pipeline Execution State Change", CodePipelinePipelineExecutionStateChangeDetail>} CodePipelinePipelineEvent */

/** @typedef {CodePipelineActionEvent | CodePipelineStageEvent | CodePipelinePipelineEvent} CodePipelineEvent */
