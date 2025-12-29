import { DatabaseAdapter, type DatabaseAdapterConfig } from './DatabaseAdapter.js';

// ----------------------------------------------------------------------------
// In-Process Database Configuration
// ----------------------------------------------------------------------------

export interface InProcessDatabaseConfig extends DatabaseAdapterConfig {
  executionMode: 'in-process';
}

// ----------------------------------------------------------------------------
// In-Memory Table Storage
// ----------------------------------------------------------------------------

interface TableRow {
  [key: string]: unknown;
}

interface Table {
  columns: string[];
  rows: TableRow[];
  autoIncrement: number;
}

// ----------------------------------------------------------------------------
// In-Process Database (Memory Implementation)
// ----------------------------------------------------------------------------

export class InProcessDatabase extends DatabaseAdapter<InProcessDatabaseConfig> {
  private tables: Map<string, Table> = new Map();
  private inTransaction = false;
  private transactionSnapshot: Map<string, Table> | null = null;

  async start(): Promise<void> {
    this.setStatus('starting');
    this.log('Starting in-process database');

    // Initialize empty database
    this.tables.clear();

    this.setStatus('running');
    this.log('In-process database started');
  }

  async stop(): Promise<void> {
    this.setStatus('stopping');

    this.tables.clear();
    this.inTransaction = false;
    this.transactionSnapshot = null;

    this.setStatus('stopped');
    this.log('In-process database stopped');
  }

  async healthCheck(): Promise<boolean> {
    return this.isRunning();
  }

  async query<T>(sql: string, params?: unknown[]): Promise<T[]> {
    this.log(`Query: ${sql}`, params);

    // Very basic SQL parsing for demonstration
    const selectMatch = sql.match(/SELECT\s+(.+)\s+FROM\s+(\w+)(?:\s+WHERE\s+(.+))?/i);
    if (selectMatch) {
      const tableName = selectMatch[2];
      const table = this.tables.get(tableName ?? '');
      if (!table) {
        return [];
      }

      // Return all rows (simplified - no WHERE clause handling)
      return table.rows as T[];
    }

    return [];
  }

  async execute(sql: string, params?: unknown[]): Promise<{ affectedRows: number }> {
    this.log(`Execute: ${sql}`, params);

    // Parse CREATE TABLE
    const createMatch = sql.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)\s*\((.+)\)/i);
    if (createMatch) {
      const tableName = createMatch[1] ?? '';
      if (!this.tables.has(tableName)) {
        const columns = (createMatch[2] ?? '')
          .split(',')
          .map((c) => c.trim().split(/\s+/)[0] ?? '');
        this.tables.set(tableName, {
          columns,
          rows: [],
          autoIncrement: 1,
        });
      }
      return { affectedRows: 0 };
    }

    // Parse INSERT
    const insertMatch = sql.match(/INSERT\s+INTO\s+(\w+)\s*\((.+)\)\s*VALUES\s*\((.+)\)/i);
    if (insertMatch) {
      const tableName = insertMatch[1] ?? '';
      const table = this.tables.get(tableName);
      if (!table) {
        throw new Error(`Table not found: ${tableName}`);
      }

      const columns = (insertMatch[2] ?? '').split(',').map((c) => c.trim());
      const values = params ?? [];

      const row: TableRow = { id: table.autoIncrement++ };
      columns.forEach((col, i) => {
        row[col] = values[i];
      });

      table.rows.push(row);
      return { affectedRows: 1 };
    }

    // Parse DELETE
    const deleteMatch = sql.match(/DELETE\s+FROM\s+(\w+)(?:\s+WHERE\s+(.+))?/i);
    if (deleteMatch) {
      const tableName = deleteMatch[1] ?? '';
      const table = this.tables.get(tableName);
      if (!table) {
        return { affectedRows: 0 };
      }

      const originalCount = table.rows.length;
      table.rows = []; // Simplified - deletes all
      return { affectedRows: originalCount };
    }

    return { affectedRows: 0 };
  }

  async beginTransaction(): Promise<void> {
    if (this.inTransaction) {
      throw new Error('Transaction already in progress');
    }

    // Create snapshot of current state
    this.transactionSnapshot = new Map();
    for (const [name, table] of this.tables) {
      this.transactionSnapshot.set(name, {
        columns: [...table.columns],
        rows: table.rows.map((r) => ({ ...r })),
        autoIncrement: table.autoIncrement,
      });
    }

    this.inTransaction = true;
    this.log('Transaction started');
  }

  async commit(): Promise<void> {
    if (!this.inTransaction) {
      throw new Error('No transaction in progress');
    }

    this.transactionSnapshot = null;
    this.inTransaction = false;
    this.log('Transaction committed');
  }

  async rollback(): Promise<void> {
    if (!this.inTransaction) {
      throw new Error('No transaction in progress');
    }

    if (this.transactionSnapshot) {
      this.tables = this.transactionSnapshot;
    }

    this.transactionSnapshot = null;
    this.inTransaction = false;
    this.log('Transaction rolled back');
  }

  // --------------------------------------------------------------------------
  // Helper Methods
  // --------------------------------------------------------------------------

  /**
   * Create a table directly
   */
  createTable(name: string, columns: string[]): void {
    this.tables.set(name, {
      columns,
      rows: [],
      autoIncrement: 1,
    });
  }

  /**
   * Insert a row directly
   */
  insertRow(tableName: string, row: TableRow): void {
    const table = this.tables.get(tableName);
    if (!table) {
      throw new Error(`Table not found: ${tableName}`);
    }

    row['id'] = table.autoIncrement++;
    table.rows.push(row);
  }

  /**
   * Get all rows from a table
   */
  getRows(tableName: string): TableRow[] {
    return this.tables.get(tableName)?.rows ?? [];
  }
}
