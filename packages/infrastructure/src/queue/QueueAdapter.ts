import type { Queue } from '@locky/schema';
import { InfrastructureAdapter, type AdapterConfig } from '../base/InfrastructureAdapter.js';

// ----------------------------------------------------------------------------
// Queue Adapter Configuration
// ----------------------------------------------------------------------------

export interface QueueAdapterConfig extends AdapterConfig {
  provider: 'rabbitmq' | 'kafka' | 'sqs';
  queues: Queue[];
}

// ----------------------------------------------------------------------------
// Queue Message
// ----------------------------------------------------------------------------

export interface QueueMessage<T = unknown> {
  id: string;
  queue: string;
  payload: T;
  timestamp: Date;
  attempts: number;
}

// ----------------------------------------------------------------------------
// Queue Handler
// ----------------------------------------------------------------------------

export type QueueHandler<T = unknown> = (message: QueueMessage<T>) => Promise<void>;

// ----------------------------------------------------------------------------
// Queue Adapter (Abstract)
// ----------------------------------------------------------------------------

export abstract class QueueAdapter<
  TConfig extends QueueAdapterConfig = QueueAdapterConfig,
> extends InfrastructureAdapter<TConfig> {
  /**
   * Publish a message to a queue
   */
  abstract publish<T>(queueName: string, payload: T): Promise<string>;

  /**
   * Subscribe to a queue
   */
  abstract subscribe<T>(queueName: string, handler: QueueHandler<T>): Promise<void>;

  /**
   * Unsubscribe from a queue
   */
  abstract unsubscribe(queueName: string): Promise<void>;

  /**
   * Acknowledge a message
   */
  abstract ack(messageId: string): Promise<void>;

  /**
   * Reject a message (will be retried or dead-lettered)
   */
  abstract nack(messageId: string): Promise<void>;

  /**
   * Get the provider type
   */
  getProvider(): 'rabbitmq' | 'kafka' | 'sqs' {
    return this.config.provider;
  }

  /**
   * Get configured queues
   */
  getQueues(): Queue[] {
    return this.config.queues;
  }
}
