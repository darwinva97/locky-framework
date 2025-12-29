import { QueueAdapter, type QueueAdapterConfig, type QueueMessage, type QueueHandler } from './QueueAdapter.js';

// ----------------------------------------------------------------------------
// In-Process Queue Configuration
// ----------------------------------------------------------------------------

export interface InProcessQueueConfig extends QueueAdapterConfig {
  executionMode: 'in-process';
}

// ----------------------------------------------------------------------------
// In-Process Queue (Event Emitter Implementation)
// ----------------------------------------------------------------------------

export class InProcessQueue extends QueueAdapter<InProcessQueueConfig> {
  private queues: Map<string, QueueMessage[]> = new Map();
  private handlers: Map<string, QueueHandler[]> = new Map();
  private pendingMessages: Map<string, QueueMessage> = new Map();
  private messageCounter = 0;

  async start(): Promise<void> {
    this.setStatus('starting');
    this.log('Starting in-process queue');

    // Initialize configured queues
    for (const queue of this.config.queues) {
      this.queues.set(queue.name, []);
      this.handlers.set(queue.name, []);
    }

    this.setStatus('running');
    this.log('In-process queue started');
  }

  async stop(): Promise<void> {
    this.setStatus('stopping');

    this.queues.clear();
    this.handlers.clear();
    this.pendingMessages.clear();

    this.setStatus('stopped');
    this.log('In-process queue stopped');
  }

  async healthCheck(): Promise<boolean> {
    return this.isRunning();
  }

  async publish<T>(queueName: string, payload: T): Promise<string> {
    this.ensureQueue(queueName);

    const messageId = `msg_${++this.messageCounter}`;
    const message: QueueMessage<T> = {
      id: messageId,
      queue: queueName,
      payload,
      timestamp: new Date(),
      attempts: 0,
    };

    this.log(`Publishing to ${queueName}:`, payload);

    // Store message
    this.queues.get(queueName)?.push(message as QueueMessage);
    this.pendingMessages.set(messageId, message as QueueMessage);

    // Dispatch to handlers asynchronously
    setImmediate(() => {
      this.dispatchMessage(queueName, message as QueueMessage);
    });

    return messageId;
  }

  async subscribe<T>(queueName: string, handler: QueueHandler<T>): Promise<void> {
    this.ensureQueue(queueName);

    this.handlers.get(queueName)?.push(handler as QueueHandler);
    this.log(`Subscribed to ${queueName}`);
  }

  async unsubscribe(queueName: string): Promise<void> {
    this.handlers.set(queueName, []);
    this.log(`Unsubscribed from ${queueName}`);
  }

  async ack(messageId: string): Promise<void> {
    this.pendingMessages.delete(messageId);
    this.log(`Acknowledged: ${messageId}`);
  }

  async nack(messageId: string): Promise<void> {
    const message = this.pendingMessages.get(messageId);
    if (message) {
      message.attempts++;
      // Re-queue the message
      setImmediate(() => {
        this.dispatchMessage(message.queue, message);
      });
    }
    this.log(`Rejected: ${messageId}`);
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  private ensureQueue(queueName: string): void {
    if (!this.queues.has(queueName)) {
      this.queues.set(queueName, []);
      this.handlers.set(queueName, []);
    }
  }

  private dispatchMessage(queueName: string, message: QueueMessage): void {
    const queueHandlers = this.handlers.get(queueName) ?? [];

    for (const handler of queueHandlers) {
      handler(message).catch((error) => {
        this.log(`Handler error for ${queueName}:`, error);
      });
    }
  }

  // --------------------------------------------------------------------------
  // Helper Methods
  // --------------------------------------------------------------------------

  /**
   * Get pending message count for a queue
   */
  getPendingCount(queueName: string): number {
    return this.queues.get(queueName)?.length ?? 0;
  }

  /**
   * Clear all messages from a queue
   */
  purge(queueName: string): void {
    this.queues.set(queueName, []);
  }
}
