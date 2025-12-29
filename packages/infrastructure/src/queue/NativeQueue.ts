import { QueueAdapter, type QueueAdapterConfig, type QueueHandler } from './QueueAdapter.js';

// ----------------------------------------------------------------------------
// Native Queue Configuration
// ----------------------------------------------------------------------------

export interface NativeQueueConfig extends QueueAdapterConfig {
  executionMode: 'native';
  dockerImage: string;
  port?: number;
}

// ----------------------------------------------------------------------------
// Native Queue (Docker Container Implementation)
// ----------------------------------------------------------------------------

export class NativeQueue extends QueueAdapter<NativeQueueConfig> {
  private containerId: string | null = null;

  async start(): Promise<void> {
    this.setStatus('starting');
    this.log('Starting native queue');

    // In a full implementation, this would:
    // 1. Pull the Docker image (e.g., rabbitmq:3.12-management)
    // 2. Start the container
    // 3. Wait for the service to be ready
    // 4. Connect using the appropriate client library

    this.containerId = `container_${Date.now()}`;
    this.setStatus('running');
    this.log(`Native queue started: ${this.config.dockerImage}`);
  }

  async stop(): Promise<void> {
    this.setStatus('stopping');

    if (this.containerId) {
      this.log(`Stopping container: ${this.containerId}`);
      this.containerId = null;
    }

    this.setStatus('stopped');
    this.log('Native queue stopped');
  }

  async healthCheck(): Promise<boolean> {
    return !!this.containerId && this.isRunning();
  }

  async publish<T>(queueName: string, payload: T): Promise<string> {
    this.log(`Publishing to ${queueName}:`, payload);

    if (!this.containerId) {
      throw new Error('Queue container not running');
    }

    // Would use amqplib, kafkajs, or aws-sdk depending on provider
    return `msg_${Date.now()}`;
  }

  async subscribe<T>(queueName: string, _handler: QueueHandler<T>): Promise<void> {
    this.log(`Subscribing to ${queueName}`);

    if (!this.containerId) {
      throw new Error('Queue container not running');
    }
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

  /**
   * Get the container ID
   */
  getContainerId(): string | null {
    return this.containerId;
  }
}
