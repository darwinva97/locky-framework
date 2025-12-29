/**
 * @locky/core
 *
 * Core engine for Locky process orchestration.
 */

// Engine
export { LockyEngine } from './engine/LockyEngine.js';
export type { EngineConfig, EngineEvents } from './engine/LockyEngine.js';

// Process
export { ProcessBuilder } from './process/ProcessBuilder.js';
export { ProcessExecutor } from './process/ProcessExecutor.js';
export type { ProcessInstance, ProcessState } from './process/types.js';

// Context
export { ExecutionContext } from './context/ExecutionContext.js';
export type { ContextData } from './context/ExecutionContext.js';

// Events
export { EventEmitter } from './events/EventEmitter.js';
export type { EventHandler, EventMap } from './events/EventEmitter.js';
