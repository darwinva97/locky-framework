import type { ApiEndpoint } from '@locky/schema';
import * as http from 'node:http';

// ----------------------------------------------------------------------------
// API Server Configuration
// ----------------------------------------------------------------------------

export interface ApiServerConfig {
  port: number;
  basePath: string;
  debug?: boolean;
  endpoints: ApiEndpoint[];
}

// ----------------------------------------------------------------------------
// Process Handler
// ----------------------------------------------------------------------------

export type ProcessHandler = (
  processId: string,
  input: Record<string, unknown>
) => Promise<string>;

// ----------------------------------------------------------------------------
// API Server
// ----------------------------------------------------------------------------

export class ApiServer {
  private config: ApiServerConfig;
  private server: http.Server | null = null;
  private processHandler: ProcessHandler | null = null;

  constructor(config: ApiServerConfig) {
    this.config = config;
  }

  /**
   * Set the process handler
   */
  setProcessHandler(handler: ProcessHandler): void {
    this.processHandler = handler;
  }

  /**
   * Start the API server
   */
  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server = http.createServer((req, res) => {
        this.handleRequest(req, res).catch((error) => {
          this.log('Request error:', error);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'Internal Server Error' }));
        });
      });

      this.server.on('error', reject);

      this.server.listen(this.config.port, () => {
        this.log(`API server listening on port ${this.config.port}`);
        resolve();
      });
    });
  }

  /**
   * Stop the API server
   */
  async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          this.log('API server stopped');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  private async handleRequest(
    req: http.IncomingMessage,
    res: http.ServerResponse
  ): Promise<void> {
    const url = new URL(req.url ?? '/', `http://localhost:${this.config.port}`);
    const path = url.pathname;
    const method = req.method ?? 'GET';

    this.log(`${method} ${path}`);

    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    // Health check
    if (path === '/health' || path === `${this.config.basePath}/health`) {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ status: 'ok' }));
      return;
    }

    // Find matching endpoint
    const endpoint = this.findEndpoint(path, method);

    if (!endpoint) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Not Found' }));
      return;
    }

    // Parse body
    const body = await this.parseBody(req);

    // Trigger process
    if (this.processHandler && endpoint.triggerProcess) {
      try {
        const instanceId = await this.processHandler(
          endpoint.triggerProcess,
          body as Record<string, unknown>
        );

        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            success: true,
            processId: endpoint.triggerProcess,
            instanceId,
          })
        );
      } catch (error) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error: error instanceof Error ? error.message : 'Unknown error',
          })
        );
      }
    } else {
      res.statusCode = 501;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'No handler configured' }));
    }
  }

  private findEndpoint(path: string, method: string): ApiEndpoint | null {
    const normalizedPath = path.replace(this.config.basePath, '');

    for (const endpoint of this.config.endpoints) {
      if (endpoint.path === normalizedPath && endpoint.method === method) {
        return endpoint;
      }
    }

    return null;
  }

  private async parseBody(req: http.IncomingMessage): Promise<unknown> {
    return new Promise((resolve) => {
      let body = '';

      req.on('data', (chunk: Buffer) => {
        body += chunk.toString();
      });

      req.on('end', () => {
        if (body) {
          try {
            resolve(JSON.parse(body));
          } catch {
            resolve({});
          }
        } else {
          resolve({});
        }
      });
    });
  }

  private log(message: string, ...args: unknown[]): void {
    if (this.config.debug) {
      console.log(`[ApiServer] ${message}`, ...args);
    }
  }
}
