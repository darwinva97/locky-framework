/**
 * @locky/infrastructure
 *
 * Infrastructure adapters with flexible execution modes.
 */

// Base
export { InfrastructureAdapter, type AdapterConfig } from './base/InfrastructureAdapter.js';
export { AdapterFactory } from './base/AdapterFactory.js';

// Database
export { DatabaseAdapter } from './database/DatabaseAdapter.js';
export { InProcessDatabase } from './database/InProcessDatabase.js';
export { StandaloneDatabase } from './database/StandaloneDatabase.js';
export { NativeDatabase } from './database/NativeDatabase.js';

// Queue
export { QueueAdapter } from './queue/QueueAdapter.js';
export { InProcessQueue } from './queue/InProcessQueue.js';
export { StandaloneQueue } from './queue/StandaloneQueue.js';
export { NativeQueue } from './queue/NativeQueue.js';

// Cache
export { CacheAdapter } from './cache/CacheAdapter.js';
export { InProcessCache } from './cache/InProcessCache.js';

// Event Bus
export { EventBusAdapter } from './eventbus/EventBusAdapter.js';
export { InProcessEventBus } from './eventbus/InProcessEventBus.js';
