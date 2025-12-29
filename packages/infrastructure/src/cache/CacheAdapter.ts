import { InfrastructureAdapter, type AdapterConfig } from '../base/InfrastructureAdapter.js';

// ----------------------------------------------------------------------------
// Cache Adapter Configuration
// ----------------------------------------------------------------------------

export interface CacheAdapterConfig extends AdapterConfig {
  type: 'redis' | 'memcached' | 'memory';
  ttlSeconds?: number;
}

// ----------------------------------------------------------------------------
// Cache Adapter (Abstract)
// ----------------------------------------------------------------------------

export abstract class CacheAdapter<
  TConfig extends CacheAdapterConfig = CacheAdapterConfig,
> extends InfrastructureAdapter<TConfig> {
  /**
   * Get a value from cache
   */
  abstract get<T>(key: string): Promise<T | null>;

  /**
   * Set a value in cache
   */
  abstract set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;

  /**
   * Delete a value from cache
   */
  abstract delete(key: string): Promise<boolean>;

  /**
   * Check if a key exists
   */
  abstract exists(key: string): Promise<boolean>;

  /**
   * Clear all keys
   */
  abstract clear(): Promise<void>;

  /**
   * Get the cache type
   */
  getCacheType(): 'redis' | 'memcached' | 'memory' {
    return this.config.type;
  }
}
