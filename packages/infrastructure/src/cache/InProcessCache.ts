import { CacheAdapter, type CacheAdapterConfig } from './CacheAdapter.js';

// ----------------------------------------------------------------------------
// In-Process Cache Configuration
// ----------------------------------------------------------------------------

export interface InProcessCacheConfig extends CacheAdapterConfig {
  executionMode: 'in-process';
  maxSize?: number;
}

// ----------------------------------------------------------------------------
// Cache Entry
// ----------------------------------------------------------------------------

interface CacheEntry<T> {
  value: T;
  expiresAt: number | null;
}

// ----------------------------------------------------------------------------
// In-Process Cache (Map Implementation)
// ----------------------------------------------------------------------------

export class InProcessCache extends CacheAdapter<InProcessCacheConfig> {
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private cleanupInterval: ReturnType<typeof setInterval> | null = null;

  async start(): Promise<void> {
    this.setStatus('starting');
    this.log('Starting in-process cache');

    this.cache.clear();

    // Start cleanup interval for expired entries
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 60000); // Every minute

    this.setStatus('running');
    this.log('In-process cache started');
  }

  async stop(): Promise<void> {
    this.setStatus('stopping');

    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    this.cache.clear();

    this.setStatus('stopped');
    this.log('In-process cache stopped');
  }

  async healthCheck(): Promise<boolean> {
    return this.isRunning();
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check expiration
    if (entry.expiresAt !== null && Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    this.log(`Cache hit: ${key}`);
    return entry.value as T;
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const ttl = ttlSeconds ?? this.config.ttlSeconds;
    const expiresAt = ttl ? Date.now() + ttl * 1000 : null;

    // Check max size
    if (this.config.maxSize && this.cache.size >= this.config.maxSize) {
      // Evict oldest entry (FIFO)
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, { value, expiresAt });
    this.log(`Cache set: ${key} (TTL: ${ttl ?? 'none'})`);
  }

  async delete(key: string): Promise<boolean> {
    const existed = this.cache.has(key);
    this.cache.delete(key);
    this.log(`Cache delete: ${key}`);
    return existed;
  }

  async exists(key: string): Promise<boolean> {
    const entry = this.cache.get(key);

    if (!entry) {
      return false;
    }

    if (entry.expiresAt !== null && Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  async clear(): Promise<void> {
    this.cache.clear();
    this.log('Cache cleared');
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  private cleanup(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, entry] of this.cache) {
      if (entry.expiresAt !== null && now > entry.expiresAt) {
        this.cache.delete(key);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      this.log(`Cleaned up ${cleaned} expired entries`);
    }
  }

  // --------------------------------------------------------------------------
  // Helper Methods
  // --------------------------------------------------------------------------

  /**
   * Get current cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Get all keys
   */
  keys(): string[] {
    return Array.from(this.cache.keys());
  }
}
