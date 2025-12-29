import type { ExecutionMode } from '@locky/schema';

// ----------------------------------------------------------------------------
// Adapter Configuration
// ----------------------------------------------------------------------------

export interface AdapterConfig {
  /**
   * Unique name for this adapter instance
   */
  name: string;

  /**
   * Alias for shared references
   */
  alias?: string;

  /**
   * Execution mode
   */
  executionMode: ExecutionMode;

  /**
   * Enable debug logging
   */
  debug?: boolean;
}

// ----------------------------------------------------------------------------
// Adapter Status
// ----------------------------------------------------------------------------

export type AdapterStatus = 'stopped' | 'starting' | 'running' | 'stopping' | 'error';

// ----------------------------------------------------------------------------
// Base Infrastructure Adapter
// ----------------------------------------------------------------------------

export abstract class InfrastructureAdapter<TConfig extends AdapterConfig = AdapterConfig> {
  protected config: TConfig;
  protected status: AdapterStatus = 'stopped';

  constructor(config: TConfig) {
    this.config = config;
  }

  // --------------------------------------------------------------------------
  // Lifecycle
  // --------------------------------------------------------------------------

  /**
   * Start the adapter
   */
  abstract start(): Promise<void>;

  /**
   * Stop the adapter
   */
  abstract stop(): Promise<void>;

  /**
   * Health check
   */
  abstract healthCheck(): Promise<boolean>;

  // --------------------------------------------------------------------------
  // Getters
  // --------------------------------------------------------------------------

  /**
   * Get the adapter name
   */
  getName(): string {
    return this.config.name;
  }

  /**
   * Get the adapter alias
   */
  getAlias(): string | undefined {
    return this.config.alias;
  }

  /**
   * Get the current status
   */
  getStatus(): AdapterStatus {
    return this.status;
  }

  /**
   * Get the execution mode
   */
  getExecutionMode(): ExecutionMode {
    return this.config.executionMode;
  }

  /**
   * Check if the adapter is running
   */
  isRunning(): boolean {
    return this.status === 'running';
  }

  // --------------------------------------------------------------------------
  // Protected Methods
  // --------------------------------------------------------------------------

  protected log(message: string, ...args: unknown[]): void {
    if (this.config.debug) {
      console.log(`[${this.config.name}] ${message}`, ...args);
    }
  }

  protected setStatus(status: AdapterStatus): void {
    this.status = status;
    this.log(`Status changed to: ${status}`);
  }
}
