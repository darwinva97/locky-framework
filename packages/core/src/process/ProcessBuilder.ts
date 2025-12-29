import type {
  LockyDefinition,
  Process,
  Pool,
  Phase,
  Role,
  Lane,
  Task,
  StartEvent,
  Gateway,
} from '@locky/schema';

// ----------------------------------------------------------------------------
// Process Builder
// ----------------------------------------------------------------------------

export class ProcessBuilder {
  private definition: Partial<LockyDefinition> = {
    pools: [],
    phases: [],
    roles: [],
    processes: [],
    infrastructure: {
      services: [],
      databases: [],
    },
  };

  // --------------------------------------------------------------------------
  // Pools and Lanes
  // --------------------------------------------------------------------------

  /**
   * Add a pool to the definition
   */
  addPool(pool: Pool): this {
    this.definition.pools?.push(pool);
    return this;
  }

  /**
   * Add a lane to an existing pool
   */
  addLane(poolId: string, lane: Lane): this {
    const pool = this.definition.pools?.find((p) => p.id === poolId);
    if (pool) {
      pool.lanes.push(lane);
    }
    return this;
  }

  // --------------------------------------------------------------------------
  // Phases
  // --------------------------------------------------------------------------

  /**
   * Add a phase to the definition
   */
  addPhase(phase: Phase): this {
    this.definition.phases?.push(phase);
    return this;
  }

  // --------------------------------------------------------------------------
  // Roles
  // --------------------------------------------------------------------------

  /**
   * Add a role to the definition
   */
  addRole(role: Role): this {
    this.definition.roles?.push(role);
    return this;
  }

  // --------------------------------------------------------------------------
  // Processes
  // --------------------------------------------------------------------------

  /**
   * Add a process to the definition
   */
  addProcess(process: Process): this {
    this.definition.processes?.push(process);
    return this;
  }

  /**
   * Start building a new process
   */
  process(id: string, name: string): ProcessFlowBuilder {
    return new ProcessFlowBuilder(this, id, name);
  }

  // --------------------------------------------------------------------------
  // Build
  // --------------------------------------------------------------------------

  /**
   * Build the final definition
   */
  build(): LockyDefinition {
    return this.definition as LockyDefinition;
  }

  /**
   * Get the current partial definition
   */
  getDefinition(): Partial<LockyDefinition> {
    return this.definition;
  }
}

// ----------------------------------------------------------------------------
// Process Flow Builder (Fluent API for individual processes)
// ----------------------------------------------------------------------------

class ProcessFlowBuilder {
  private process: Process;

  constructor(
    private parent: ProcessBuilder,
    id: string,
    name: string
  ) {
    this.process = {
      id,
      name,
      startEvent: { id: `${id}-start` },
      tasks: [],
    };
  }

  /**
   * Set the pool for this process
   */
  inPool(poolId: string): this {
    this.process.pool = poolId;
    return this;
  }

  /**
   * Configure the start event
   */
  startWith(config: Partial<StartEvent>): this {
    this.process.startEvent = {
      ...this.process.startEvent,
      ...config,
    };
    return this;
  }

  /**
   * Add a service task
   */
  serviceTask(id: string, config: Omit<Task, 'id' | 'type'>): this {
    this.process.tasks.push({
      id,
      type: 'ServiceTask',
      ...config,
    } as Task);
    return this;
  }

  /**
   * Add a user task
   */
  userTask(id: string, config: Omit<Task, 'id' | 'type'>): this {
    this.process.tasks.push({
      id,
      type: 'UserTask',
      ...config,
    } as Task);
    return this;
  }

  /**
   * Add an exclusive gateway
   */
  exclusiveGateway(id: string, config: Omit<Gateway, 'id' | 'type'>): this {
    this.process.tasks.push({
      id,
      type: 'ExclusiveGateway',
      ...config,
    } as Gateway);
    return this;
  }

  /**
   * Add a parallel gateway
   */
  parallelGateway(id: string, config: Omit<Gateway, 'id' | 'type'>): this {
    this.process.tasks.push({
      id,
      type: 'ParallelGateway',
      ...config,
    } as Gateway);
    return this;
  }

  /**
   * Finish building this process and return to the parent builder
   */
  endProcess(): ProcessBuilder {
    this.parent.addProcess(this.process);
    return this.parent;
  }

  /**
   * Get the current process being built
   */
  getProcess(): Process {
    return this.process;
  }
}
