# Locky Framework - Development Guidelines

## Project Overview
Locky is a BPMN process orchestration framework that enables declarative definition of business processes with automatic infrastructure generation.

## Architecture
- **Monorepo**: Turborepo with pnpm workspaces
- **Language**: TypeScript (strict mode)
- **Testing**: Vitest
- **Linting**: ESLint + Prettier

## Package Structure
- `packages/schema` - JSON Schema and TypeScript types for process definitions
- `packages/core` - Core engine for process parsing and validation
- `packages/infrastructure` - Infrastructure adapters (database, queue, cache, event-bus)
- `packages/runtime` - Process execution runtime
- `packages/cli` - Command line interface

## Key Concepts
- **Pools**: Independent participants in processes
- **Lanes**: Subdivisions by role, department, system, or environment
- **Phases**: Temporal grouping of tasks
- **Execution Modes**: in-process, standalone, native (Docker)

## Development Commands
```bash
pnpm install          # Install dependencies
pnpm build            # Build all packages
pnpm dev              # Development mode
pnpm test             # Run tests
pnpm lint             # Lint code
```

## Coding Conventions
- Use explicit types, avoid `any`
- Prefer composition over inheritance
- Use dependency injection for infrastructure components
- Follow BPMN 2.0 naming conventions for process elements
