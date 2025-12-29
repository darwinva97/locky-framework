import type { Topic } from '@locky/schema';
import { InfrastructureAdapter, type AdapterConfig } from '../base/InfrastructureAdapter.js';

// ----------------------------------------------------------------------------
// Event Bus Adapter Configuration
// ----------------------------------------------------------------------------

export interface EventBusAdapterConfig extends AdapterConfig {
  provider: 'kafka' | 'redis' | 'memory';
  topics: Topic[];
}

// ----------------------------------------------------------------------------
// Event Handler
// ----------------------------------------------------------------------------

export type EventHandler<T = unknown> = (event: string, data: T) => Promise<void>;

// ----------------------------------------------------------------------------
// Event Bus Adapter (Abstract)
// ----------------------------------------------------------------------------

export abstract class EventBusAdapter<
  TConfig extends EventBusAdapterConfig = EventBusAdapterConfig,
> extends InfrastructureAdapter<TConfig> {
  /**
   * Publish an event to a topic
   */
  abstract publish<T>(topic: string, event: string, data: T): Promise<void>;

  /**
   * Subscribe to events on a topic
   */
  abstract subscribe<T>(
    topic: string,
    events: string[],
    handler: EventHandler<T>
  ): Promise<void>;

  /**
   * Unsubscribe from a topic
   */
  abstract unsubscribe(topic: string): Promise<void>;

  /**
   * Get the provider type
   */
  getProvider(): 'kafka' | 'redis' | 'memory' {
    return this.config.provider;
  }

  /**
   * Get configured topics
   */
  getTopics(): Topic[] {
    return this.config.topics;
  }
}
