import type {
  LockyDefinition,
  Process,
  ExecutionMode,
} from '@locky/schema';
import { validateDefinition, getDefaultExecutionMode } from '@locky/schema';
import { ProcessExecutor } from '../process/ProcessExecutor.js';
import { EventEmitter } from '../events/EventEmitter.js';
import type { ProcessInstance, ProcessState } from '../process/types.js';

// ----------------------------------------------------------------------------
// Engine Configuration
// ----------------------------------------------------------------------------

export interface EngineConfig {
  /**
   * Default execution mode for infrastructure components
   */
  executionMode?: ExecutionMode;

  /**
   * Enable debug logging
   */
  debug?: boolean;

  /**
   * Custom environment variables
   */
  env?: Record<string, string>;
}

// ----------------------------------------------------------------------------
// Engine Events
// ----------------------------------------------------------------------------

export interface EngineEvents {
  [key: string]: unknown;
  'engine:started': { timestamp: Date };
  'engine:stopped': { timestamp: Date };
  'process:started': { processId: string; instanceId: string };
  'process:completed': { processId: string; instanceId: string; result: unknown };
  'process:failed': { processId: string; instanceId: string; error: Error };
  'task:started': { processId: string; instanceId: string; taskId: string };
  'task:completed': { processId: string; instanceId: string; taskId: string; result: unknown };
  'task:failed': { processId: string; instanceId: string; taskId: string; error: Error };
}

// ----------------------------------------------------------------------------
// Locky Engine
// ----------------------------------------------------------------------------

export class LockyEngine {
  private definition: LockyDefinition | null = null;
  private config: Required<EngineConfig>;
  private emitter: EventEmitter<EngineEvents>;
  private executors: Map<string, ProcessExecutor> = new Map();
  private instances: Map<string, ProcessInstance> = new Map();
  private running = false;

  constructor(config: EngineConfig = {}) {
    this.config = {
      executionMode: config.executionMode ?? 'auto',
      debug: config.debug ?? false,
      env: config.env ?? {},
    };
    this.emitter = new EventEmitter();
  }

  // --------------------------------------------------------------------------
  // Lifecycle
  // --------------------------------------------------------------------------

  /**
   * Load a Locky definition into the engine
   */
  load(definition: LockyDefinition): void {
    const validation = validateDefinition(definition);

    if (!validation.valid) {
      const errorMessages = validation.errors.map((e) => `${e.path}: ${e.message}`).join('\n');
      throw new Error(`Invalid Locky definition:\n${errorMessages}`);
    }

    this.definition = definition;

    // Create executors for each process
    for (const process of definition.processes) {
      const executor = new ProcessExecutor(process, definition, {
        executionMode: this.resolveExecutionMode(),
        debug: this.config.debug,
      });
      this.executors.set(process.id, executor);
    }

    if (this.config.debug) {
      console.log(`[Locky] Loaded ${definition.processes.length} processes`);
    }
  }

  /**
   * Start the engine
   */
  async start(): Promise<void> {
    if (!this.definition) {
      throw new Error('No definition loaded. Call load() first.');
    }

    this.running = true;
    this.emitter.emit('engine:started', { timestamp: new Date() });

    if (this.config.debug) {
      console.log('[Locky] Engine started');
    }
  }

  /**
   * Stop the engine
   */
  async stop(): Promise<void> {
    this.running = false;
    this.emitter.emit('engine:stopped', { timestamp: new Date() });

    if (this.config.debug) {
      console.log('[Locky] Engine stopped');
    }
  }

  // --------------------------------------------------------------------------
  // Process Execution
  // --------------------------------------------------------------------------

  /**
   * Start a new process instance
   */
  async startProcess(processId: string, input?: Record<string, unknown>): Promise<string> {
    if (!this.running) {
      throw new Error('Engine is not running. Call start() first.');
    }

    const executor = this.executors.get(processId);
    if (!executor) {
      throw new Error(`Process not found: ${processId}`);
    }

    const instanceId = this.generateInstanceId();

    const instance: ProcessInstance = {
      id: instanceId,
      processId,
      state: 'running',
      input: input ?? {},
      output: null,
      startedAt: new Date(),
      completedAt: null,
      currentTaskId: null,
      error: null,
    };

    this.instances.set(instanceId, instance);
    this.emitter.emit('process:started', { processId, instanceId });

    // Execute asynchronously
    this.executeProcess(executor, instance).catch((error: Error) => {
      instance.state = 'failed';
      instance.error = error;
      instance.completedAt = new Date();
      this.emitter.emit('process:failed', { processId, instanceId, error });
    });

    return instanceId;
  }

  /**
   * Get the status of a process instance
   */
  getProcessStatus(instanceId: string): ProcessState | null {
    const instance = this.instances.get(instanceId);
    return instance?.state ?? null;
  }

  /**
   * Get a process instance
   */
  getInstance(instanceId: string): ProcessInstance | null {
    return this.instances.get(instanceId) ?? null;
  }

  // --------------------------------------------------------------------------
  // Events
  // --------------------------------------------------------------------------

  /**
   * Subscribe to engine events
   */
  on<K extends keyof EngineEvents>(event: K, handler: (data: EngineEvents[K]) => void): void {
    this.emitter.on(event, handler);
  }

  /**
   * Unsubscribe from engine events
   */
  off<K extends keyof EngineEvents>(event: K, handler: (data: EngineEvents[K]) => void): void {
    this.emitter.off(event, handler);
  }

  // --------------------------------------------------------------------------
  // Getters
  // --------------------------------------------------------------------------

  /**
   * Get the loaded definition
   */
  getDefinition(): LockyDefinition | null {
    return this.definition;
  }

  /**
   * Get all registered processes
   */
  getProcesses(): Process[] {
    return this.definition?.processes ?? [];
  }

  /**
   * Check if the engine is running
   */
  isRunning(): boolean {
    return this.running;
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  private resolveExecutionMode(): 'in-process' | 'standalone' | 'native' {
    if (this.config.executionMode === 'auto') {
      return getDefaultExecutionMode();
    }
    return this.config.executionMode;
  }

  private generateInstanceId(): string {
    return `inst_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private async executeProcess(
    executor: ProcessExecutor,
    instance: ProcessInstance
  ): Promise<void> {
    try {
      const result = await executor.execute(instance.input, {
        onTaskStart: (taskId) => {
          instance.currentTaskId = taskId;
          this.emitter.emit('task:started', {
            processId: instance.processId,
            instanceId: instance.id,
            taskId,
          });
        },
        onTaskComplete: (taskId, result) => {
          this.emitter.emit('task:completed', {
            processId: instance.processId,
            instanceId: instance.id,
            taskId,
            result,
          });
        },
        onTaskFailed: (taskId, error) => {
          this.emitter.emit('task:failed', {
            processId: instance.processId,
            instanceId: instance.id,
            taskId,
            error,
          });
        },
      });

      instance.state = 'completed';
      instance.output = result;
      instance.completedAt = new Date();
      instance.currentTaskId = null;

      this.emitter.emit('process:completed', {
        processId: instance.processId,
        instanceId: instance.id,
        result,
      });
    } catch (error) {
      instance.state = 'failed';
      instance.error = error instanceof Error ? error : new Error(String(error));
      instance.completedAt = new Date();

      throw error;
    }
  }
}
