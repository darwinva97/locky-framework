/**
 * @locky/cli
 *
 * Command line interface for Locky Framework.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import type { LockyDefinition } from '@locky/schema';
import { validateDefinition } from '@locky/schema';
import { LockyRuntime } from '@locky/runtime';

// ----------------------------------------------------------------------------
// CLI Commands
// ----------------------------------------------------------------------------

interface Command {
  name: string;
  description: string;
  usage: string;
  action: (args: string[]) => Promise<void>;
}

const commands: Command[] = [
  {
    name: 'start',
    description: 'Start the Locky runtime with a definition file',
    usage: 'locky start <definition.json> [--port <port>] [--debug]',
    action: startCommand,
  },
  {
    name: 'validate',
    description: 'Validate a Locky definition file',
    usage: 'locky validate <definition.json>',
    action: validateCommand,
  },
  {
    name: 'init',
    description: 'Initialize a new Locky project',
    usage: 'locky init [directory]',
    action: initCommand,
  },
  {
    name: 'help',
    description: 'Show help information',
    usage: 'locky help [command]',
    action: helpCommand,
  },
  {
    name: 'version',
    description: 'Show version information',
    usage: 'locky version',
    action: versionCommand,
  },
];

// ----------------------------------------------------------------------------
// Main Entry Point
// ----------------------------------------------------------------------------

export async function run(args: string[]): Promise<void> {
  const commandName = args[0] ?? 'help';
  const command = commands.find((c) => c.name === commandName);

  if (!command) {
    console.error(`Unknown command: ${commandName}`);
    console.log('Run "locky help" for usage information.');
    process.exit(1);
  }

  await command.action(args.slice(1));
}

// ----------------------------------------------------------------------------
// Command Implementations
// ----------------------------------------------------------------------------

async function startCommand(args: string[]): Promise<void> {
  const filePath = args[0];

  if (!filePath) {
    console.error('Error: Definition file is required');
    console.log('Usage: locky start <definition.json>');
    process.exit(1);
  }

  // Parse options
  const debug = args.includes('--debug');
  const portIndex = args.indexOf('--port');
  const port = portIndex !== -1 ? parseInt(args[portIndex + 1] ?? '3000', 10) : 3000;

  // Load definition
  const definition = loadDefinition(filePath);

  console.log('🔒 Locky Framework');
  console.log('==================');
  console.log(`📁 Loading: ${filePath}`);
  console.log(`📦 Processes: ${definition.processes.length}`);
  console.log(`🔧 Execution Mode: auto`);
  console.log(`🌐 Port: ${port}`);
  console.log('');

  // Create and start runtime
  const runtime = new LockyRuntime({
    port,
    debug,
    executionMode: 'auto',
  });

  runtime.load(definition);

  // Handle shutdown
  process.on('SIGINT', async () => {
    console.log('\n\nShutting down...');
    await runtime.stop();
    process.exit(0);
  });

  await runtime.start();

  console.log('✅ Runtime started successfully');
  console.log(`🚀 API available at http://localhost:${port}/api`);
  console.log('');
  console.log('Available endpoints:');

  for (const endpoint of definition.infrastructure.api?.endpoints ?? []) {
    console.log(`  ${endpoint.method} /api${endpoint.path}`);
  }

  console.log('');
  console.log('Press Ctrl+C to stop');
}

async function validateCommand(args: string[]): Promise<void> {
  const filePath = args[0];

  if (!filePath) {
    console.error('Error: Definition file is required');
    console.log('Usage: locky validate <definition.json>');
    process.exit(1);
  }

  console.log(`Validating: ${filePath}`);

  try {
    const definition = loadDefinition(filePath);
    const result = validateDefinition(definition);

    if (result.valid) {
      console.log('✅ Definition is valid');
      console.log(`   Processes: ${definition.processes.length}`);
      console.log(`   Pools: ${definition.pools?.length ?? 0}`);
      console.log(`   Phases: ${definition.phases?.length ?? 0}`);
      console.log(`   Roles: ${definition.roles?.length ?? 0}`);
    } else {
      console.log('❌ Definition has errors:');
      for (const error of result.errors) {
        console.log(`   ${error.path}: ${error.message}`);
      }
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Failed to validate:', (error as Error).message);
    process.exit(1);
  }
}

async function initCommand(args: string[]): Promise<void> {
  const directory = args[0] ?? '.';
  const targetDir = path.resolve(directory);

  console.log(`Initializing Locky project in: ${targetDir}`);

  // Create directory if needed
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // Create example definition
  const exampleDefinition: LockyDefinition = {
    processes: [
      {
        id: 'hello-world',
        name: 'Hello World Process',
        startEvent: { id: 'start' },
        tasks: [
          {
            id: 'greet',
            type: 'ServiceTask',
            service: '@shared/greeting-service',
            action: 'sayHello',
          },
        ],
      },
    ],
    infrastructure: {
      api: {
        type: 'rest',
        basePath: '/api/processes',
        endpoints: [
          {
            path: '/hello-world/start',
            method: 'POST',
            triggerProcess: 'hello-world',
            authentication: 'none',
          },
        ],
      },
      services: [
        {
          name: 'greeting-service',
          alias: '@shared/greeting-service',
          type: 'microservice',
          runtime: 'node',
          actions: ['sayHello'],
        },
      ],
      databases: [],
    },
  };

  const definitionPath = path.join(targetDir, 'locky.json');
  fs.writeFileSync(definitionPath, JSON.stringify(exampleDefinition, null, 2));

  console.log('✅ Project initialized');
  console.log('');
  console.log('Created files:');
  console.log('  locky.json - Process definition');
  console.log('');
  console.log('Next steps:');
  console.log('  1. Edit locky.json to define your processes');
  console.log('  2. Run "locky start locky.json" to start the runtime');
}

async function helpCommand(args: string[]): Promise<void> {
  const commandName = args[0];

  if (commandName) {
    const command = commands.find((c) => c.name === commandName);
    if (command) {
      console.log(`${command.name} - ${command.description}`);
      console.log(`Usage: ${command.usage}`);
      return;
    }
  }

  console.log('🔒 Locky Framework CLI');
  console.log('');
  console.log('Usage: locky <command> [options]');
  console.log('');
  console.log('Commands:');

  for (const command of commands) {
    console.log(`  ${command.name.padEnd(12)} ${command.description}`);
  }

  console.log('');
  console.log('Run "locky help <command>" for more information on a command.');
}

async function versionCommand(_args: string[]): Promise<void> {
  console.log('Locky Framework v0.1.0');
}

// ----------------------------------------------------------------------------
// Utilities
// ----------------------------------------------------------------------------

function loadDefinition(filePath: string): LockyDefinition {
  const absolutePath = path.resolve(filePath);

  if (!fs.existsSync(absolutePath)) {
    throw new Error(`File not found: ${absolutePath}`);
  }

  const content = fs.readFileSync(absolutePath, 'utf-8');

  try {
    return JSON.parse(content) as LockyDefinition;
  } catch {
    throw new Error(`Invalid JSON in file: ${filePath}`);
  }
}
