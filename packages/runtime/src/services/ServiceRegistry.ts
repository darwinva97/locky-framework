// ----------------------------------------------------------------------------
// Service Definition
// ----------------------------------------------------------------------------

export interface ServiceDefinition {
  name: string;
  alias?: string;
  actions: string[];
  handler?: ServiceHandler;
}

export type ServiceHandler = (
  action: string,
  input: Record<string, unknown>
) => Promise<unknown>;

// ----------------------------------------------------------------------------
// Service Registry
// ----------------------------------------------------------------------------

export class ServiceRegistry {
  private services: Map<string, ServiceDefinition> = new Map();
  private handlers: Map<string, ServiceHandler> = new Map();

  /**
   * Register a service definition
   */
  register(definition: ServiceDefinition): void {
    this.services.set(definition.name, definition);

    if (definition.alias) {
      this.services.set(definition.alias, definition);
    }

    if (definition.handler) {
      this.handlers.set(definition.name, definition.handler);
      if (definition.alias) {
        this.handlers.set(definition.alias, definition.handler);
      }
    }
  }

  /**
   * Get a service by name or alias
   */
  get(nameOrAlias: string): ServiceDefinition | undefined {
    return this.services.get(nameOrAlias);
  }

  /**
   * Check if a service is registered
   */
  has(nameOrAlias: string): boolean {
    return this.services.has(nameOrAlias);
  }

  /**
   * Set a handler for a service
   */
  setHandler(nameOrAlias: string, handler: ServiceHandler): void {
    const service = this.services.get(nameOrAlias);
    if (!service) {
      throw new Error(`Service not found: ${nameOrAlias}`);
    }

    this.handlers.set(service.name, handler);
    if (service.alias) {
      this.handlers.set(service.alias, handler);
    }
  }

  /**
   * Invoke a service action
   */
  async invoke(
    nameOrAlias: string,
    action: string,
    input: Record<string, unknown>
  ): Promise<unknown> {
    const service = this.services.get(nameOrAlias);
    if (!service) {
      throw new Error(`Service not found: ${nameOrAlias}`);
    }

    if (!service.actions.includes(action)) {
      throw new Error(`Action not found: ${nameOrAlias}.${action}`);
    }

    const handler = this.handlers.get(service.name);
    if (!handler) {
      throw new Error(`No handler registered for service: ${nameOrAlias}`);
    }

    return handler(action, input);
  }

  /**
   * Get all registered services
   */
  getAll(): ServiceDefinition[] {
    // Use a Set to avoid duplicates from aliases
    const unique = new Set<ServiceDefinition>();
    for (const service of this.services.values()) {
      unique.add(service);
    }
    return Array.from(unique);
  }

  /**
   * Clear all services
   */
  clear(): void {
    this.services.clear();
    this.handlers.clear();
  }
}
