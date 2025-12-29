import type { LockyDefinition, Process, ProcessNode, Task, Gateway } from '@locky/schema';
import type { ExecutionCallbacks, TaskResult } from './types.js';
import { ExecutionContext } from '../context/ExecutionContext.js';

// ----------------------------------------------------------------------------
// Executor Configuration
// ----------------------------------------------------------------------------

export interface ExecutorConfig {
  executionMode: 'in-process' | 'standalone' | 'native';
  debug?: boolean;
}

// ----------------------------------------------------------------------------
// Process Executor
// ----------------------------------------------------------------------------

export class ProcessExecutor {
  private process: Process;
  private config: ExecutorConfig;
  private taskIndex: Map<string, ProcessNode>;

  constructor(process: Process, _definition: LockyDefinition, config: ExecutorConfig) {
    this.process = process;
    this.config = config;

    // Build task index for quick lookup
    this.taskIndex = new Map();
    for (const task of process.tasks) {
      this.taskIndex.set(task.id, task);
    }
  }

  /**
   * Execute the process with the given input
   */
  async execute(
    input: Record<string, unknown>,
    callbacks?: ExecutionCallbacks
  ): Promise<unknown> {
    const context = new ExecutionContext({
      processId: this.process.id,
      input,
      variables: { ...input },
    });

    if (this.config.debug) {
      console.log(`[ProcessExecutor] Starting process: ${this.process.id}`);
    }

    // Get the first task after start event
    const firstTaskId = this.getFirstTaskId();
    if (!firstTaskId) {
      throw new Error(`No tasks defined in process: ${this.process.id}`);
    }

    let currentTaskId: string | null = firstTaskId;

    while (currentTaskId !== null) {
      const taskId = currentTaskId;
      const task = this.taskIndex.get(taskId);
      if (!task) {
        throw new Error(`Task not found: ${taskId}`);
      }

      try {
        callbacks?.onTaskStart?.(taskId);

        const result = await this.executeNode(task, context);

        callbacks?.onTaskComplete?.(taskId, result);

        // Determine next task
        currentTaskId = this.getNextTaskId(task, result, context);
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        callbacks?.onTaskFailed?.(taskId, err);
        throw err;
      }
    }

    if (this.config.debug) {
      console.log(`[ProcessExecutor] Completed process: ${this.process.id}`);
    }

    return context.getOutput();
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  private getFirstTaskId(): string | null {
    // Return the first task in the list
    // In a full implementation, this would follow sequence flows from the start event
    return this.process.tasks[0]?.id ?? null;
  }

  private async executeNode(
    node: ProcessNode,
    context: ExecutionContext
  ): Promise<TaskResult> {
    if (this.isGateway(node)) {
      return this.executeGateway(node, context);
    }

    return this.executeTask(node as Task, context);
  }

  private async executeTask(task: Task, context: ExecutionContext): Promise<TaskResult> {
    if (this.config.debug) {
      console.log(`[ProcessExecutor] Executing task: ${task.id} (${task.type})`);
    }

    // In a full implementation, this would:
    // 1. Resolve the service reference (@shared/service-name)
    // 2. Call the service action
    // 3. Handle async queues
    // 4. Emit events if specified

    const service = task.service;
    const action = task.action;

    if (service && action) {
      // Simulate service execution
      const result = await this.invokeService(service, action, context);
      context.setVariable(`${task.id}.result`, result);
    }

    return {
      output: context.getVariables(),
    };
  }

  private executeGateway(gateway: Gateway, context: ExecutionContext): TaskResult {
    if (this.config.debug) {
      console.log(`[ProcessExecutor] Evaluating gateway: ${gateway.id} (${gateway.type})`);
    }

    if (gateway.type === 'ExclusiveGateway' && gateway.conditions) {
      for (const condition of gateway.conditions) {
        if (this.evaluateCondition(condition.when, context)) {
          return { nextTaskId: condition.then };
        }
      }
    }

    // Default: no next task (end of flow)
    return {};
  }

  private getNextTaskId(
    currentNode: ProcessNode,
    result: TaskResult,
    _context: ExecutionContext
  ): string | null {
    // If the result specifies a next task, use it
    if (result.nextTaskId) {
      return result.nextTaskId;
    }

    // Otherwise, find the next sequential task
    const currentIndex = this.process.tasks.findIndex((t) => t.id === currentNode.id);
    const nextTask = this.process.tasks[currentIndex + 1];

    return nextTask?.id ?? null;
  }

  private isGateway(node: ProcessNode): node is Gateway {
    const type = (node as Gateway).type;
    return (
      type === 'ExclusiveGateway' ||
      type === 'ParallelGateway' ||
      type === 'InclusiveGateway'
    );
  }

  private evaluateCondition(expression: string, context: ExecutionContext): boolean {
    // Simple expression evaluation
    // In a full implementation, this would use a proper expression parser
    const variables = context.getVariables();

    try {
      // Very basic evaluation - replace variable references with values
      let evaluated = expression;
      for (const [key, value] of Object.entries(variables)) {
        evaluated = evaluated.replace(new RegExp(`\\b${key}\\b`, 'g'), JSON.stringify(value));
      }

      // eslint-disable-next-line @typescript-eslint/no-implied-eval
      return new Function(`return ${evaluated}`)() as boolean;
    } catch {
      return false;
    }
  }

  private async invokeService(
    _service: string,
    _action: string,
    _context: ExecutionContext
  ): Promise<unknown> {
    // Placeholder for service invocation
    // In a full implementation, this would:
    // 1. Look up the service in infrastructure
    // 2. Based on execution mode, call in-process, standalone, or native
    // 3. Handle the response

    return { success: true };
  }
}
