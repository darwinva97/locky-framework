import type { ExecutionMode, Database, MessageQueueConfig, EventBusConfig } from '@locky/schema';
import { getDefaultExecutionMode } from '@locky/schema';
import { InProcessDatabase } from '../database/InProcessDatabase.js';
import { StandaloneDatabase } from '../database/StandaloneDatabase.js';
import { NativeDatabase } from '../database/NativeDatabase.js';
import type { DatabaseAdapter } from '../database/DatabaseAdapter.js';
import { InProcessQueue } from '../queue/InProcessQueue.js';
import { StandaloneQueue } from '../queue/StandaloneQueue.js';
import { NativeQueue } from '../queue/NativeQueue.js';
import type { QueueAdapter } from '../queue/QueueAdapter.js';
import { InProcessEventBus } from '../eventbus/InProcessEventBus.js';
import type { EventBusAdapter } from '../eventbus/EventBusAdapter.js';

// ---------------------------------------------------------------------------- 
// Adapter Factory
// ---------------------------------------------------------------------------- 

export class AdapterFactory {
  private executionMode: 'in-process' | 'standalone' | 'native';
  private debug: boolean;

  constructor(options?: { executionMode?: ExecutionMode; debug?: boolean }) {
    this.executionMode =
      options?.executionMode === 'auto' || !options?.executionMode
        ? getDefaultExecutionMode()
        : options.executionMode;
    this.debug = options?.debug ?? false;
  }

  // -------------------------------------------------------------------------- 
  // Database
  // -------------------------------------------------------------------------- 

  /**
   * Create a database adapter based on configuration
   */
  createDatabase(config: Database): DatabaseAdapter {
    const mode = config.executionMode === 'auto' ? this.executionMode : config.executionMode;

    switch (mode) {
      case 'in-process':
        return new InProcessDatabase({
          name: config.name,
          ...(config.alias && { alias: config.alias }),
          type: config.type,
          executionMode: 'in-process',
          debug: this.debug,
        });

      case 'standalone':
        return new StandaloneDatabase({
          name: config.name,
          ...(config.alias && { alias: config.alias }),
          type: config.type,
          executionMode: 'standalone',
          debug: this.debug,
          ...(config.modes?.standalone?.port && { port: config.modes.standalone.port }),
          ...(config.modes?.standalone?.path && { path: config.modes.standalone.path }),
        });

      case 'native':
        return new NativeDatabase({
          name: config.name,
          ...(config.alias && { alias: config.alias }),
          type: config.type,
          executionMode: 'native',
          debug: this.debug,
          dockerImage: config.modes?.native?.dockerImage ?? '',
          ...(config.modes?.native?.port && { port: config.modes.native.port }),
        });

      default:
        throw new Error(`Unknown execution mode: ${mode}`);
    }
  }

  // -------------------------------------------------------------------------- 
  // Queue
  // -------------------------------------------------------------------------- 

  /**
   * Create a queue adapter based on configuration
   */
  createQueue(config: MessageQueueConfig): QueueAdapter {
    const mode = config.executionMode === 'auto' ? this.executionMode : config.executionMode;

    switch (mode) {
      case 'in-process':
        return new InProcessQueue({
          name: `queue-${config.provider}`,
          provider: config.provider,
          executionMode: 'in-process',
          debug: this.debug,
          queues: config.queues,
        });

      case 'standalone':
        return new StandaloneQueue({
          name: `queue-${config.provider}`,
          provider: config.provider,
          executionMode: 'standalone',
          debug: this.debug,
          queues: config.queues,
          ...(config.modes?.standalone?.port && { port: config.modes.standalone.port }),
        });

      case 'native':
        return new NativeQueue({
          name: `queue-${config.provider}`,
          provider: config.provider,
          executionMode: 'native',
          debug: this.debug,
          queues: config.queues,
          dockerImage: config.modes?.native?.dockerImage ?? '',
          ...(config.modes?.native?.port && { port: config.modes.native.port }),
        });

      default:
        throw new Error(`Unknown execution mode: ${mode}`);
    }
  }

  // -------------------------------------------------------------------------- 
  // Event Bus
  // -------------------------------------------------------------------------- 

  /**
   * Create an event bus adapter based on configuration
   */
  createEventBus(config: EventBusConfig): EventBusAdapter {
    const mode = config.executionMode === 'auto' ? this.executionMode : config.executionMode;

    switch (mode) {
      case 'in-process':
        return new InProcessEventBus({
          name: `eventbus-${config.provider}`,
          provider: config.provider,
          executionMode: 'in-process',
          debug: this.debug,
          topics: config.topics,
        });

      // For standalone and native, fall back to in-process for now
      // Full implementations would use actual message brokers
      case 'standalone':
      case 'native':
        return new InProcessEventBus({
          name: `eventbus-${config.provider}`,
          provider: config.provider,
          executionMode: mode,
          debug: this.debug,
          topics: config.topics,
        });

      default:
        throw new Error(`Unknown execution mode: ${mode}`);
    }
  }
}
