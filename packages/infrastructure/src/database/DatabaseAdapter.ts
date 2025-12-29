import type { Database } from '@locky/schema';
import { InfrastructureAdapter, type AdapterConfig } from '../base/InfrastructureAdapter.js';

// ----------------------------------------------------------------------------
// Database Adapter Configuration
// ----------------------------------------------------------------------------

export interface DatabaseAdapterConfig extends AdapterConfig {
  type: Database['type'];
}

// ----------------------------------------------------------------------------
// Database Adapter (Abstract)
// ----------------------------------------------------------------------------

export abstract class DatabaseAdapter<
  TConfig extends DatabaseAdapterConfig = DatabaseAdapterConfig,
> extends InfrastructureAdapter<TConfig> {
  /**
   * Execute a query
   */
  abstract query<T>(sql: string, params?: unknown[]): Promise<T[]>;

  /**
   * Execute a command (INSERT, UPDATE, DELETE)
   */
  abstract execute(sql: string, params?: unknown[]): Promise<{ affectedRows: number }>;

  /**
   * Begin a transaction
   */
  abstract beginTransaction(): Promise<void>;

  /**
   * Commit current transaction
   */
  abstract commit(): Promise<void>;

  /**
   * Rollback current transaction
   */
  abstract rollback(): Promise<void>;

  /**
   * Get the database type
   */
  getDatabaseType(): Database['type'] {
    return this.config.type;
  }
}
