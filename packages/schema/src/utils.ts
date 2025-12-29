import type { LockyDefinition, Process, Lane, Pool, Phase, Role, Service } from './types.js';

// ----------------------------------------------------------------------------
// Lookup Utilities
// ----------------------------------------------------------------------------

/**
 * Find a process by ID
 */
export function findProcess(definition: LockyDefinition, processId: string): Process | undefined {
  return definition.processes.find((p) => p.id === processId);
}

/**
 * Find a pool by ID
 */
export function findPool(definition: LockyDefinition, poolId: string): Pool | undefined {
  return definition.pools?.find((p) => p.id === poolId);
}

/**
 * Find a lane by ID across all pools
 */
export function findLane(definition: LockyDefinition, laneId: string): Lane | undefined {
  for (const pool of definition.pools ?? []) {
    const lane = pool.lanes.find((l) => l.id === laneId);
    if (lane) return lane;
  }
  return undefined;
}

/**
 * Find a phase by ID
 */
export function findPhase(definition: LockyDefinition, phaseId: string): Phase | undefined {
  return definition.phases?.find((p) => p.id === phaseId);
}

/**
 * Find a role by ID
 */
export function findRole(definition: LockyDefinition, roleId: string): Role | undefined {
  return definition.roles?.find((r) => r.id === roleId);
}

/**
 * Find a service by alias (supports @shared/ prefix)
 */
export function findService(definition: LockyDefinition, aliasOrName: string): Service | undefined {
  return definition.infrastructure.services.find(
    (s) => s.alias === aliasOrName || s.name === aliasOrName
  );
}

// ----------------------------------------------------------------------------
// Resolution Utilities
// ----------------------------------------------------------------------------

/**
 * Check if a reference is a shared component
 */
export function isSharedReference(ref: string): boolean {
  return ref.startsWith('@shared/');
}

/**
 * Get the component name from a shared reference
 */
export function getSharedComponentName(ref: string): string {
  if (isSharedReference(ref)) {
    return ref.replace('@shared/', '');
  }
  return ref;
}

/**
 * Get all processes that share a specific service
 */
export function getProcessesSharingService(
  definition: LockyDefinition,
  serviceAlias: string
): Process[] {
  const service = findService(definition, serviceAlias);
  if (!service?.sharedBy) return [];

  return definition.processes.filter((p) => service.sharedBy?.includes(p.id));
}

// ----------------------------------------------------------------------------
// Execution Mode Utilities
// ----------------------------------------------------------------------------

/**
 * Determine the execution mode based on environment variables
 */
export function getDefaultExecutionMode(): 'in-process' | 'standalone' | 'native' {
  const env = process.env['NODE_ENV'];
  const ci = process.env['CI'];
  const explicitMode = process.env['LOCKY_EXECUTION_MODE'];

  if (explicitMode === 'in-process' || explicitMode === 'standalone' || explicitMode === 'native') {
    return explicitMode;
  }

  if (env === 'production') {
    return 'native';
  }

  if (ci === 'true') {
    return 'standalone';
  }

  return 'in-process';
}

// ----------------------------------------------------------------------------
// Graph Utilities
// ----------------------------------------------------------------------------

/**
 * Get all task IDs that a task depends on (based on conditions and flow)
 */
export function getTaskDependencies(
  _process: Process,
  _taskId: string
): string[] {
  // This would require flow sequence analysis
  // Placeholder for now - would need to analyze conditions and flow
  return [];
}

/**
 * Get all phases in order
 */
export function getPhasesInOrder(definition: LockyDefinition): Phase[] {
  return [...(definition.phases ?? [])].sort((a, b) => a.order - b.order);
}
