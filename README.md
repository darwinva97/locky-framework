# 🔒 Locky Framework

A BPMN process orchestration framework that enables declarative definition of business processes with automatic infrastructure generation.

## Features

- **Declarative Process Definition**: Define business processes using BPMN-like notation
- **Automatic Infrastructure**: Generate microservices, databases, queues, and APIs from definitions
- **Flexible Execution Modes**: Run components as in-process functions, standalone processes, or Docker containers
- **Pools & Lanes**: Organize processes by participants, roles, and departments
- **Shared Components**: Reference infrastructure components across multiple processes

## Quick Start

### Installation

```bash
pnpm install
pnpm build
```

### Initialize a Project

```bash
npx locky init my-project
cd my-project
```

### Start the Runtime

```bash
npx locky start locky.json --debug
```

## Packages

| Package | Description |
|---------|-------------|
| `@locky/schema` | TypeScript types and validation for process definitions |
| `@locky/core` | Core engine for process parsing and execution |
| `@locky/infrastructure` | Infrastructure adapters (database, queue, cache, event-bus) |
| `@locky/runtime` | Process runtime and API server |
| `@locky/cli` | Command line interface |

## Example Definition

```json
{
  "processes": [
    {
      "id": "user-signup",
      "name": "User Registration",
      "startEvent": { "id": "start" },
      "tasks": [
        {
          "id": "validate-email",
          "type": "ServiceTask",
          "service": "@shared/user-service",
          "action": "validateEmail"
        },
        {
          "id": "create-user",
          "type": "ServiceTask",
          "service": "@shared/user-service",
          "action": "createUser"
        }
      ]
    }
  ],
  "infrastructure": {
    "api": {
      "type": "rest",
      "basePath": "/api/processes",
      "endpoints": [
        {
          "path": "/user-signup/start",
          "method": "POST",
          "triggerProcess": "user-signup",
          "authentication": "none"
        }
      ]
    },
    "services": [
      {
        "name": "user-service",
        "alias": "@shared/user-service",
        "type": "microservice",
        "runtime": "node",
        "database": "@shared/users-db",
        "actions": ["validateEmail", "createUser"]
      }
    ],
    "databases": [
      {
        "name": "users-db",
        "alias": "@shared/users-db",
        "type": "postgresql",
        "executionMode": "auto"
      }
    ]
  }
}
```

## Execution Modes

Each infrastructure component supports three execution modes:

### In-Process (Development)
Components run as functions within the same Node.js process.
- Kafka → In-memory pub/sub
- PostgreSQL → SQLite in memory
- Redis → JavaScript Map

### Standalone (Testing)
Components run as separate Node.js processes.
- Full functionality emulation
- No Docker required

### Native (Production)
Components run as real Docker containers.
- Full production fidelity
- Official images

## Development

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run tests
pnpm test

# Development mode
pnpm dev
```

## License

MIT
