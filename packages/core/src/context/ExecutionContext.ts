// ----------------------------------------------------------------------------
// Context Data
// ----------------------------------------------------------------------------

export interface ContextData {
  processId: string;
  instanceId?: string;
  input: Record<string, unknown>;
  variables: Record<string, unknown>;
}

// ----------------------------------------------------------------------------
// Execution Context
// ----------------------------------------------------------------------------

export class ExecutionContext {
  private data: ContextData;
  private output: Record<string, unknown> = {};

  constructor(data: Omit<ContextData, 'instanceId'> & { instanceId?: string }) {
    this.data = {
      ...data,
      instanceId: data.instanceId ?? this.generateInstanceId(),
    };
  }

  // --------------------------------------------------------------------------
  // Getters
  // --------------------------------------------------------------------------

  /**
   * Get the process ID
   */
  getProcessId(): string {
    return this.data.processId;
  }

  /**
   * Get the instance ID
   */
  getInstanceId(): string {
    return this.data.instanceId ?? '';
  }

  /**
   * Get the input data
   */
  getInput(): Record<string, unknown> {
    return { ...this.data.input };
  }

  /**
   * Get a specific input value
   */
  getInputValue<T>(key: string): T | undefined {
    return this.data.input[key] as T | undefined;
  }

  /**
   * Get all variables
   */
  getVariables(): Record<string, unknown> {
    return { ...this.data.variables };
  }

  /**
   * Get a specific variable value
   */
  getVariable<T>(key: string): T | undefined {
    return this.data.variables[key] as T | undefined;
  }

  /**
   * Get the output
   */
  getOutput(): Record<string, unknown> {
    return { ...this.output };
  }

  // --------------------------------------------------------------------------
  // Setters
  // --------------------------------------------------------------------------

  /**
   * Set a variable value
   */
  setVariable(key: string, value: unknown): void {
    this.data.variables[key] = value;
  }

  /**
   * Set multiple variables at once
   */
  setVariables(variables: Record<string, unknown>): void {
    Object.assign(this.data.variables, variables);
  }

  /**
   * Set an output value
   */
  setOutput(key: string, value: unknown): void {
    this.output[key] = value;
  }

  /**
   * Set multiple output values at once
   */
  setOutputs(outputs: Record<string, unknown>): void {
    Object.assign(this.output, outputs);
  }

  // --------------------------------------------------------------------------
  // Utilities
  // --------------------------------------------------------------------------

  /**
   * Check if a variable exists
   */
  hasVariable(key: string): boolean {
    return key in this.data.variables;
  }

  /**
   * Delete a variable
   */
  deleteVariable(key: string): void {
    delete this.data.variables[key];
  }

  /**
   * Create a child context (for sub-processes)
   */
  createChildContext(overrides?: Partial<ContextData>): ExecutionContext {
    return new ExecutionContext({
      processId: overrides?.processId ?? this.data.processId,
      input: overrides?.input ?? this.data.input,
      variables: { ...this.data.variables, ...overrides?.variables },
    });
  }

  /**
   * Serialize the context to JSON
   */
  toJSON(): ContextData & { output: Record<string, unknown> } {
    return {
      ...this.data,
      output: this.output,
    };
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  private generateInstanceId(): string {
    return `ctx_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}
