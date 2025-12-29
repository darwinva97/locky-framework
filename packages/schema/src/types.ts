// ============================================================================
// Locky Schema - Process Definition Types
// ============================================================================

// ----------------------------------------------------------------------------
// Execution Modes
// ----------------------------------------------------------------------------

export type ExecutionMode = 'auto' | 'in-process' | 'standalone' | 'native';

export interface ExecutionModeConfig {
  'in-process'?: {
    enabled: boolean;
    implementation: string;
  };
  standalone?: {
    enabled: boolean;
    port?: number;
    implementation: string;
    path?: string;
  };
  native?: {
    enabled: boolean;
    dockerImage: string;
    port?: number;
    managementPort?: number;
  };
}

// ----------------------------------------------------------------------------
// Environments
// ----------------------------------------------------------------------------

export type Environment = 'backend' | 'frontend';

// ----------------------------------------------------------------------------
// Lanes and Pools
// ----------------------------------------------------------------------------

export type LaneType = 'role' | 'department' | 'system' | 'environment' | 'actor';

export interface Lane {
  id: string;
  name: string;
  type: LaneType;
  environment?: Environment;
}

export interface Pool {
  id: string;
  name: string;
  lanes: Lane[];
}

// ----------------------------------------------------------------------------
// Phases
// ----------------------------------------------------------------------------

export interface Phase {
  id: string;
  name: string;
  order: number;
}

// ----------------------------------------------------------------------------
// Roles and Permissions
// ----------------------------------------------------------------------------

export interface Role {
  id: string;
  name: string;
  permissions: string[];
  inherits?: string[];
}

// ----------------------------------------------------------------------------
// Process Elements
// ----------------------------------------------------------------------------

export type TaskType =
  | 'ServiceTask'
  | 'UserTask'
  | 'ScriptTask'
  | 'SendTask'
  | 'ReceiveTask'
  | 'ManualTask';

export type GatewayType = 'ExclusiveGateway' | 'ParallelGateway' | 'InclusiveGateway';

export interface Condition {
  when: string;
  then: string;
}

export interface BaseElement {
  id: string;
  lane?: string;
  pool?: string;
  phase?: string;
  environment?: Environment;
}

export interface StartEvent extends BaseElement {
  allowedRoles?: string[];
}

export interface Task extends BaseElement {
  type: TaskType;
  service?: string;
  action?: string;
  queue?: string;
  async?: boolean;
  emits?: string[];
}

export interface Gateway extends BaseElement {
  type: GatewayType;
  conditions?: Condition[];
}

export type ProcessNode = Task | Gateway;

// ----------------------------------------------------------------------------
// Process Definition
// ----------------------------------------------------------------------------

export interface Process {
  id: string;
  name: string;
  pool?: string;
  startEvent: StartEvent;
  tasks: ProcessNode[];
  endEvents?: string[];
}

// ----------------------------------------------------------------------------
// Infrastructure Components
// ----------------------------------------------------------------------------

export interface ApiEndpoint {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  triggerProcess: string;
  authentication: 'none' | 'jwt' | 'api-key' | 'oauth2';
}

export interface ApiConfig {
  type: 'rest' | 'graphql';
  basePath: string;
  shared?: boolean;
  endpoints: ApiEndpoint[];
}

export interface Queue {
  name: string;
  alias?: string;
  durable: boolean;
  linkedTo?: string;
  sharedBy?: string[];
}

export interface MessageQueueConfig {
  provider: 'rabbitmq' | 'kafka' | 'sqs';
  executionMode: ExecutionMode;
  modes?: ExecutionModeConfig;
  queues: Queue[];
}

export interface Topic {
  name: string;
  events: string[];
}

export interface EventBusConfig {
  provider: 'kafka' | 'redis' | 'memory';
  executionMode: ExecutionMode;
  modes?: ExecutionModeConfig;
  topics: Topic[];
}

export interface Service {
  name: string;
  alias?: string;
  type: 'microservice' | 'function';
  runtime: 'node' | 'python' | 'go' | 'java';
  database?: string;
  exposedPorts?: number[];
  sharedBy?: string[];
  actions?: string[];
  consumes?: string[];
  publishes?: string[];
}

export interface Database {
  name: string;
  alias?: string;
  type: 'postgresql' | 'mysql' | 'mongodb' | 'redis' | 'sqlite';
  sharedBy?: string[];
  executionMode: ExecutionMode;
  modes?: ExecutionModeConfig;
}

export interface GatewayConfig {
  type: 'api-gateway';
  provider: 'kong' | 'nginx' | 'express';
  features: string[];
}

export interface Infrastructure {
  api?: ApiConfig;
  messageQueue?: MessageQueueConfig;
  eventBus?: EventBusConfig;
  services: Service[];
  databases: Database[];
  gateway?: GatewayConfig;
}

// ----------------------------------------------------------------------------
// Complete Locky Definition
// ----------------------------------------------------------------------------

export interface LockyDefinition {
  pools?: Pool[];
  phases?: Phase[];
  roles?: Role[];
  processes: Process[];
  infrastructure: Infrastructure;
}
