import { QueueAdapter, type QueueAdapterConfig, type QueueHandler } from './QueueAdapter.js';

// ----------------------------------------------------------------------------
// Standalone Queue Configuration
// ----------------------------------------------------------------------------

export interface StandaloneQueueConfig extends QueueAdapterConfig {
  executionMode: 'standalone';
  port?: number;
}

// ----------------------------------------------------------------------------
// Standalone Queue (Node.js Process Implementation)
// ----------------------------------------------------------------------------

export class StandaloneQueue extends QueueAdapter<StandaloneQueueConfig> {
  private connected = false;

  async start(): Promise<void> {
    this.setStatus('starting');
    this.log('Starting standalone queue');

    // In a full implementation, this would:
    // 1. Spawn a separate Node.js process running a queue emulator
    // 2. Set up HTTP/TCP communication
    // 3. Initialize configured queues

    this.connected = true;
    this.setStatus('running');
    this.log(`Standalone queue started on port ${this.config.port ?? 'default'}`);
  }

  async stop(): Promise<void> {
    this.setStatus('stopping');

    this.connected = false;

    this.setStatus('stopped');
    this.log('Standalone queue stopped');
  }

  async healthCheck(): Promise<boolean> {
    return this.connected && this.isRunning();
  }

  async publish<T>(queueName: string, payload: T): Promise<string> {
    this.log(`Publishing to ${queueName}:`, payload);

    if (!this.connected) {
      throw new Error('Queue not connected');
    }

    // Would send to child process via IPC/HTTP
    return `msg_${Date.now()}`;
  }

  async subscribe<T>(queueName: string, _handler: QueueHandler<T>): Promise<void> {
    this.log(`Subscribing to ${queueName}`);

    if (!this.connected) {
      throw new Error('Queue not connected');
    }

    // Would register handler with child process
  }

  async unsubscribe(queueName: string): Promise<void> {
    this.log(`Unsubscribing from ${queueName}`);
  }

  async ack(messageId: string): Promise<void> {
    this.log(`Acknowledging: ${messageId}`);
  }

  async nack(messageId: string): Promise<void> {
    this.log(`Rejecting: ${messageId}`);
  }
}
