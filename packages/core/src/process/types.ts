// ----------------------------------------------------------------------------
// Process Instance Types
// ----------------------------------------------------------------------------

export type ProcessState = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface ProcessInstance {
  /**
   * Unique instance identifier
   */
  id: string;

  /**
   * Process definition ID
   */
  processId: string;

  /**
   * Current state of the instance
   */
  state: ProcessState;

  /**
   * Input data provided when starting the process
   */
  input: Record<string, unknown>;

  /**
   * Output data after process completion
   */
  output: unknown;

  /**
   * When the process started
   */
  startedAt: Date;

  /**
   * When the process completed (or failed)
   */
  completedAt: Date | null;

  /**
   * Currently executing task ID
   */
  currentTaskId: string | null;

  /**
   * Error if the process failed
   */
  error: Error | null;
}

// ----------------------------------------------------------------------------
// Execution Callbacks
// ----------------------------------------------------------------------------

export interface ExecutionCallbacks {
  onTaskStart?: (taskId: string) => void;
  onTaskComplete?: (taskId: string, result: unknown) => void;
  onTaskFailed?: (taskId: string, error: Error) => void;
}

// ----------------------------------------------------------------------------
// Task Handlers
// ----------------------------------------------------------------------------

export type TaskHandler = (
  context: TaskContext
) => Promise<TaskResult>;

export interface TaskContext {
  taskId: string;
  processId: string;
  instanceId: string;
  input: Record<string, unknown>;
  variables: Record<string, unknown>;
}

export interface TaskResult {
  output?: Record<string, unknown>;
  nextTaskId?: string;
}
