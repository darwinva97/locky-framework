import type { LockyDefinition, ExecutionMode } from '@locky/schema';
import { LockyEngine } from '@locky/core';
import { AdapterFactory } from '@locky/infrastructure';
import type { DatabaseAdapter, QueueAdapter, EventBusAdapter } from '@locky/infrastructure';
import { ServiceRegistry } from './services/ServiceRegistry.js';
import { ApiServer } from './api/ApiServer.js';

// ----------------------------------------------------------------------------
// Runtime Configuration
// ----------------------------------------------------------------------------

export interface RuntimeConfig {
  /**
   * Default execution mode for infrastructure
   */
  executionMode?: ExecutionMode;

  /**
   * Enable debug logging
   */
  debug?: boolean;

  /**
   * API server port
   */
  port?: number;

  /**
   * API base path
   */
  basePath?: string;
}

export interface RuntimeOptions {
  /**
   * Whether to start the API server
   */
  startApi?: boolean;

  /**
   * Whether to start infrastructure components
   */
  startInfrastructure?: boolean;
}

// ----------------------------------------------------------------------------
// Locky Runtime
// ----------------------------------------------------------------------------

export class LockyRuntime {
  private engine: LockyEngine;
  private config: Required<RuntimeConfig>;
  private definition: LockyDefinition | null = null;
  private adapterFactory: AdapterFactory;
  private serviceRegistry: ServiceRegistry;
  private apiServer: ApiServer | null = null;

  // Infrastructure adapters
  private databases: Map<string, DatabaseAdapter> = new Map();
  private queues: Map<string, QueueAdapter> = new Map();
  private eventBuses: Map<string, EventBusAdapter> = new Map();

  private running = false;

  constructor(config: RuntimeConfig = {}) {
    this.config = {
      executionMode: config.executionMode ?? 'auto',
      debug: config.debug ?? false,
      port: config.port ?? 3000,
      basePath: config.basePath ?? '/api',
    };

    this.engine = new LockyEngine({
      executionMode: this.config.executionMode,
      debug: this.config.debug,
    });

    this.adapterFactory = new AdapterFactory({
      executionMode: this.config.executionMode,
      debug: this.config.debug,
    });

    this.serviceRegistry = new ServiceRegistry();
  }

  // --------------------------------------------------------------------------
  // Lifecycle
  // --------------------------------------------------------------------------

  /**
   * Load a Locky definition
   */
  load(definition: LockyDefinition): void {
    this.definition = definition;
    this.engine.load(definition);
    this.initializeInfrastructure();
    this.log('Definition loaded');
  }

  /**
   * Start the runtime
   */
  async start(options: RuntimeOptions = {}): Promise<void> {
    if (!this.definition) {
      throw new Error('No definition loaded. Call load() first.');
    }

    const startInfra = options.startInfrastructure ?? true;
    const startApi = options.startApi ?? true;

    this.log('Starting runtime...');

    // Start infrastructure
    if (startInfra) {
      await this.startInfrastructure();
    }

    // Start engine
    await this.engine.start();

    // Start API server
    if (startApi && this.definition.infrastructure.api) {
      await this.startApiServer();
    }

    this.running = true;
    this.log('Runtime started');
  }

  /**
   * Stop the runtime
   */
  async stop(): Promise<void> {
    this.log('Stopping runtime...');

    // Stop API server
    if (this.apiServer) {
      await this.apiServer.stop();
    }

    // Stop engine
    await this.engine.stop();

    // Stop infrastructure
    await this.stopInfrastructure();

    this.running = false;
    this.log('Runtime stopped');
  }

  // --------------------------------------------------------------------------
  // Process Execution
  // --------------------------------------------------------------------------

  /**
   * Start a process by ID
   */
  async startProcess(processId: string, input?: Record<string, unknown>): Promise<string> {
    return this.engine.startProcess(processId, input);
  }

  /**
   * Get process instance status
   */
  getProcessStatus(instanceId: string): string | null {
    return this.engine.getProcessStatus(instanceId);
  }

  // --------------------------------------------------------------------------
  // Getters
  // --------------------------------------------------------------------------

  /**
   * Get the engine instance
   */
  getEngine(): LockyEngine {
    return this.engine;
  }

  /**
   * Get the service registry
   */
  getServiceRegistry(): ServiceRegistry {
    return this.serviceRegistry;
  }

  /**
   * Check if the runtime is running
   */
  isRunning(): boolean {
    return this.running;
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  private initializeInfrastructure(): void {
    if (!this.definition) return;

    const infra = this.definition.infrastructure;

    // Initialize databases
    for (const dbConfig of infra.databases) {
      const adapter = this.adapterFactory.createDatabase(dbConfig);
      this.databases.set(dbConfig.alias ?? dbConfig.name, adapter);
    }

    // Initialize queues
    if (infra.messageQueue) {
      const adapter = this.adapterFactory.createQueue(infra.messageQueue);
      this.queues.set(infra.messageQueue.provider, adapter);
    }

    // Initialize event bus
    if (infra.eventBus) {
      const adapter = this.adapterFactory.createEventBus(infra.eventBus);
      this.eventBuses.set(infra.eventBus.provider, adapter);
    }

    // Register services
    for (const service of infra.services) {
      this.serviceRegistry.register({
        name: service.name,
        ...(service.alias && { alias: service.alias }),
        actions: service.actions ?? [],
      });
    }

    this.log(`Initialized: ${this.databases.size} databases, ${this.queues.size} queues, ${this.eventBuses.size} event buses`);
  }

  private async startInfrastructure(): Promise<void> {
    // Start databases
    for (const [name, adapter] of this.databases) {
      this.log(`Starting database: ${name}`);
      await adapter.start();
    }

    // Start queues
    for (const [name, adapter] of this.queues) {
      this.log(`Starting queue: ${name}`);
      await adapter.start();
    }

    // Start event buses
    for (const [name, adapter] of this.eventBuses) {
      this.log(`Starting event bus: ${name}`);
      await adapter.start();
    }
  }

  private async stopInfrastructure(): Promise<void> {
    // Stop event buses
    for (const adapter of this.eventBuses.values()) {
      await adapter.stop();
    }

    // Stop queues
    for (const adapter of this.queues.values()) {
      await adapter.stop();
    }

    // Stop databases
    for (const adapter of this.databases.values()) {
      await adapter.stop();
    }
  }

  private async startApiServer(): Promise<void> {
    if (!this.definition?.infrastructure.api) return;

    this.apiServer = new ApiServer({
      port: this.config.port,
      basePath: this.config.basePath,
      debug: this.config.debug,
      endpoints: this.definition.infrastructure.api.endpoints,
    });

    this.apiServer.setProcessHandler(async (processId, input) => {
      return this.startProcess(processId, input);
    });

    await this.apiServer.start();
    this.log(`API server started on port ${this.config.port}`);
  }

  private log(message: string, ...args: unknown[]): void {
    if (this.config.debug) {
      console.log(`[LockyRuntime] ${message}`, ...args);
    }
  }
}
