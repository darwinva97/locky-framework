import type { LockyDefinition, Process, Pool, Lane, Phase, Role } from './types.js';

// ----------------------------------------------------------------------------
// Validation Result
// ----------------------------------------------------------------------------

export interface ValidationError {
  path: string;
  message: string;
  code: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

// ----------------------------------------------------------------------------
// Validators
// ----------------------------------------------------------------------------

function validatePool(pool: Pool, index: number): ValidationError[] {
  const errors: ValidationError[] = [];
  const path = `pools[${index}]`;

  if (!pool.id || typeof pool.id !== 'string') {
    errors.push({ path: `${path}.id`, message: 'Pool id is required', code: 'REQUIRED' });
  }

  if (!pool.name || typeof pool.name !== 'string') {
    errors.push({ path: `${path}.name`, message: 'Pool name is required', code: 'REQUIRED' });
  }

  if (!Array.isArray(pool.lanes)) {
    errors.push({ path: `${path}.lanes`, message: 'Pool lanes must be an array', code: 'TYPE' });
  }

  return errors;
}

function validateLane(lane: Lane, poolIndex: number, laneIndex: number): ValidationError[] {
  const errors: ValidationError[] = [];
  const path = `pools[${poolIndex}].lanes[${laneIndex}]`;

  if (!lane.id || typeof lane.id !== 'string') {
    errors.push({ path: `${path}.id`, message: 'Lane id is required', code: 'REQUIRED' });
  }

  if (!lane.name || typeof lane.name !== 'string') {
    errors.push({ path: `${path}.name`, message: 'Lane name is required', code: 'REQUIRED' });
  }

  const validTypes = ['role', 'department', 'system', 'environment', 'actor'];
  if (!validTypes.includes(lane.type)) {
    errors.push({
      path: `${path}.type`,
      message: `Lane type must be one of: ${validTypes.join(', ')}`,
      code: 'ENUM',
    });
  }

  return errors;
}

function validatePhase(phase: Phase, index: number): ValidationError[] {
  const errors: ValidationError[] = [];
  const path = `phases[${index}]`;

  if (!phase.id || typeof phase.id !== 'string') {
    errors.push({ path: `${path}.id`, message: 'Phase id is required', code: 'REQUIRED' });
  }

  if (!phase.name || typeof phase.name !== 'string') {
    errors.push({ path: `${path}.name`, message: 'Phase name is required', code: 'REQUIRED' });
  }

  if (typeof phase.order !== 'number') {
    errors.push({ path: `${path}.order`, message: 'Phase order must be a number', code: 'TYPE' });
  }

  return errors;
}

function validateRole(role: Role, index: number): ValidationError[] {
  const errors: ValidationError[] = [];
  const path = `roles[${index}]`;

  if (!role.id || typeof role.id !== 'string') {
    errors.push({ path: `${path}.id`, message: 'Role id is required', code: 'REQUIRED' });
  }

  if (!role.name || typeof role.name !== 'string') {
    errors.push({ path: `${path}.name`, message: 'Role name is required', code: 'REQUIRED' });
  }

  if (!Array.isArray(role.permissions)) {
    errors.push({
      path: `${path}.permissions`,
      message: 'Role permissions must be an array',
      code: 'TYPE',
    });
  }

  return errors;
}

function validateProcess(process: Process, index: number): ValidationError[] {
  const errors: ValidationError[] = [];
  const path = `processes[${index}]`;

  if (!process.id || typeof process.id !== 'string') {
    errors.push({ path: `${path}.id`, message: 'Process id is required', code: 'REQUIRED' });
  }

  if (!process.name || typeof process.name !== 'string') {
    errors.push({ path: `${path}.name`, message: 'Process name is required', code: 'REQUIRED' });
  }

  if (!process.startEvent) {
    errors.push({
      path: `${path}.startEvent`,
      message: 'Process startEvent is required',
      code: 'REQUIRED',
    });
  }

  if (!Array.isArray(process.tasks)) {
    errors.push({
      path: `${path}.tasks`,
      message: 'Process tasks must be an array',
      code: 'TYPE',
    });
  }

  return errors;
}

// ----------------------------------------------------------------------------
// Main Validation Function
// ----------------------------------------------------------------------------

export function validateDefinition(definition: LockyDefinition): ValidationResult {
  const errors: ValidationError[] = [];

  // Validate pools
  if (definition.pools) {
    definition.pools.forEach((pool, poolIndex) => {
      errors.push(...validatePool(pool, poolIndex));
      pool.lanes.forEach((lane, laneIndex) => {
        errors.push(...validateLane(lane, poolIndex, laneIndex));
      });
    });
  }

  // Validate phases
  if (definition.phases) {
    definition.phases.forEach((phase, index) => {
      errors.push(...validatePhase(phase, index));
    });
  }

  // Validate roles
  if (definition.roles) {
    definition.roles.forEach((role, index) => {
      errors.push(...validateRole(role, index));
    });
  }

  // Validate processes
  if (!Array.isArray(definition.processes) || definition.processes.length === 0) {
    errors.push({
      path: 'processes',
      message: 'At least one process is required',
      code: 'REQUIRED',
    });
  } else {
    definition.processes.forEach((process, index) => {
      errors.push(...validateProcess(process, index));
    });
  }

  // Validate infrastructure
  if (!definition.infrastructure) {
    errors.push({
      path: 'infrastructure',
      message: 'Infrastructure configuration is required',
      code: 'REQUIRED',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
