import { EventBusAdapter, type EventBusAdapterConfig, type EventHandler } from './EventBusAdapter.js';

// ----------------------------------------------------------------------------
// In-Process Event Bus Configuration
// ----------------------------------------------------------------------------

export interface InProcessEventBusConfig extends EventBusAdapterConfig {
  executionMode: 'in-process' | 'standalone' | 'native';
}

// ----------------------------------------------------------------------------
// Subscription Entry
// ----------------------------------------------------------------------------

interface Subscription {
  events: string[];
  handler: EventHandler;
}

// ----------------------------------------------------------------------------
// In-Process Event Bus (Memory Implementation)
// ----------------------------------------------------------------------------

export class InProcessEventBus extends EventBusAdapter<InProcessEventBusConfig> {
  private subscriptions: Map<string, Subscription[]> = new Map();

  async start(): Promise<void> {
    this.setStatus('starting');
    this.log('Starting in-process event bus');

    // Initialize topics
    for (const topic of this.config.topics) {
      this.subscriptions.set(topic.name, []);
    }

    this.setStatus('running');
    this.log('In-process event bus started');
  }

  async stop(): Promise<void> {
    this.setStatus('stopping');

    this.subscriptions.clear();

    this.setStatus('stopped');
    this.log('In-process event bus stopped');
  }

  async healthCheck(): Promise<boolean> {
    return this.isRunning();
  }

  async publish<T>(topic: string, event: string, data: T): Promise<void> {
    this.log(`Publishing ${event} to ${topic}:`, data);

    const topicSubs = this.subscriptions.get(topic) ?? [];

    for (const sub of topicSubs) {
      // Check if the subscription is interested in this event
      if (sub.events.includes(event) || sub.events.includes('*')) {
        try {
          await sub.handler(event, data);
        } catch (error) {
          this.log(`Handler error for ${topic}/${event}:`, error);
        }
      }
    }
  }

  async subscribe<T>(
    topic: string,
    events: string[],
    handler: EventHandler<T>
  ): Promise<void> {
    this.log(`Subscribing to ${topic} for events:`, events);

    if (!this.subscriptions.has(topic)) {
      this.subscriptions.set(topic, []);
    }

    this.subscriptions.get(topic)?.push({
      events,
      handler: handler as EventHandler,
    });
  }

  async unsubscribe(topic: string): Promise<void> {
    this.log(`Unsubscribing from ${topic}`);
    this.subscriptions.set(topic, []);
  }

  // --------------------------------------------------------------------------
  // Helper Methods
  // --------------------------------------------------------------------------

  /**
   * Get subscription count for a topic
   */
  getSubscriptionCount(topic: string): number {
    return this.subscriptions.get(topic)?.length ?? 0;
  }
}
