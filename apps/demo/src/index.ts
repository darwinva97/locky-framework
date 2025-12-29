/**
 * Locky Framework Demo
 *
 * This demo shows how to:
 * 1. Define processes with pools, lanes, phases, and roles
 * 2. Configure shared infrastructure with multiple execution modes
 * 3. Run processes using the Locky runtime
 */

import { LockyRuntime } from '@locky/runtime';
import { userAuthProcess } from './processes/user-auth.process.js';
import { services } from './services/auth.service.js';

// ANSI colors for pretty output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function log(section: string, message: string, color = colors.cyan): void {
  console.log(`${color}[${section}]${colors.reset} ${message}`);
}

function header(title: string): void {
  console.log();
  console.log(`${colors.bright}${colors.magenta}${'═'.repeat(60)}${colors.reset}`);
  console.log(`${colors.bright}${colors.magenta}  ${title}${colors.reset}`);
  console.log(`${colors.bright}${colors.magenta}${'═'.repeat(60)}${colors.reset}`);
  console.log();
}

function subheader(title: string): void {
  console.log();
  console.log(`${colors.yellow}▶ ${title}${colors.reset}`);
  console.log(`${colors.dim}${'─'.repeat(50)}${colors.reset}`);
}

// ----------------------------------------------------------------------------
// Demo: Manual Process Execution (without full runtime)
// ----------------------------------------------------------------------------

async function demoManualExecution(): Promise<void> {
  header('DEMO: Manual Process Execution');

  log('Demo', 'Executing processes manually using service functions');
  log('Demo', 'This simulates what the Locky runtime does automatically');

  // -------------------------------------------------------------------------
  // Demo 1: User SignUp Process
  // -------------------------------------------------------------------------
  subheader('Process: User SignUp');

  const signupInput = {
    email: 'john@example.com',
    password: 'SecurePass123',
  };

  log('Input', `Email: ${signupInput.email}`);

  // Step 1: Validate email format (api-layer / phase-validation)
  const emailValidation = services.validation.validateEmail(signupInput.email);
  if (!emailValidation.valid) {
    log('Error', `Email validation failed: ${emailValidation.error}`, colors.yellow);
    return;
  }
  log('Task', '✓ Email format validated', colors.green);

  // Step 2: Check if user exists (auth-services / phase-validation)
  const userExists = services.user.checkUserExists(signupInput.email);
  log('Task', `✓ User exists check: ${userExists}`, colors.green);

  // Step 3: Gateway - user exists?
  if (userExists) {
    const error = services.response.sendError('Email already in use', 'EMAIL_IN_USE');
    log('Result', `✗ ${error.error}`, colors.yellow);
    return;
  }

  // Step 4: Hash password (auth-services / phase-execution)
  const passwordHash = services.auth.hashPassword(signupInput.password);
  log('Task', '✓ Password hashed', colors.green);

  // Step 5: Create user (data-layer / phase-execution)
  const newUser = services.user.createUser(signupInput.email, passwordHash);
  log('Task', `✓ User created with ID: ${newUser.id}`, colors.green);

  // Step 6: Create session (auth-services / phase-execution)
  const session = services.session.createSession(newUser.id);
  log('Task', `✓ Session created, expires: ${session.expiresAt.toISOString()}`, colors.green);

  // Step 7: Send welcome email (email-provider / phase-completion / async)
  services.notification.sendWelcomeEmail(newUser.email);
  log('Task', '✓ Welcome email queued (async)', colors.green);

  // Step 8: Return success
  const result = services.response.sendSuccess({
    user: { id: newUser.id, email: newUser.email },
    token: session.token.slice(0, 16) + '...',
  });
  log('Result', `✓ SignUp successful!`, colors.green);
  console.log(JSON.stringify(result, null, 2));

  // -------------------------------------------------------------------------
  // Demo 2: User Login Process
  // -------------------------------------------------------------------------
  subheader('Process: User Login');

  const loginInput = {
    email: 'john@example.com',
    password: 'SecurePass123',
  };

  log('Input', `Email: ${loginInput.email}`);

  // Step 1: Find user by email (data-layer / phase-validation)
  const user = services.user.findByEmail(loginInput.email);
  if (!user) {
    const error = services.response.sendError('Invalid credentials', 'INVALID_CREDENTIALS');
    log('Result', `✗ ${error.error}`, colors.yellow);
    return;
  }
  log('Task', `✓ User found: ${user.id}`, colors.green);

  // Step 2: Verify password (auth-services / phase-validation)
  const passwordValid = services.auth.verifyPassword(loginInput.password, user.passwordHash);
  if (!passwordValid) {
    const error = services.response.sendError('Invalid credentials', 'INVALID_CREDENTIALS');
    log('Result', `✗ ${error.error}`, colors.yellow);
    return;
  }
  log('Task', '✓ Password verified', colors.green);

  // Step 3: Create session (auth-services / phase-execution)
  const loginSession = services.session.createSession(user.id);
  log('Task', `✓ Login session created`, colors.green);

  // Step 4: Return success
  const loginResult = services.response.sendSuccess({
    user: { id: user.id, email: user.email },
    token: loginSession.token.slice(0, 16) + '...',
  });
  log('Result', `✓ Login successful!`, colors.green);
  console.log(JSON.stringify(loginResult, null, 2));

  // -------------------------------------------------------------------------
  // Demo 3: Password Recovery Process
  // -------------------------------------------------------------------------
  subheader('Process: Password Recovery');

  const recoveryInput = {
    email: 'john@example.com',
  };

  log('Input', `Email: ${recoveryInput.email}`);

  // Step 1: Find user (data-layer / phase-validation)
  const recoveryUser = services.user.findByEmail(recoveryInput.email);

  // Always return success for security (don't reveal if email exists)
  if (recoveryUser) {
    // Step 2: Generate token (auth-services / phase-execution)
    const token = services.auth.generateRecoveryToken();
    log('Task', '✓ Recovery token generated', colors.green);

    // Step 3: Save token (data-layer / phase-execution)
    services.user.saveRecoveryToken(recoveryUser.id, token);
    log('Task', '✓ Token saved to database', colors.green);

    // Step 4: Send email (email-provider / phase-execution / async)
    services.notification.sendRecoveryEmail(recoveryUser.email, token);
    log('Task', '✓ Recovery email queued (async)', colors.green);
  }

  // Step 5: Return generic success
  const recoveryResult = services.response.sendSuccess({
    message: 'If the email exists, a recovery link has been sent.',
  });
  log('Result', `✓ Recovery process completed`, colors.green);
  console.log(JSON.stringify(recoveryResult, null, 2));
}

// ----------------------------------------------------------------------------
// Demo: Runtime Information
// ----------------------------------------------------------------------------

async function demoRuntimeInfo(): Promise<void> {
  header('DEMO: Locky Runtime Information');

  log('Info', 'Creating Locky Runtime instance...');

  const runtime = new LockyRuntime({
    executionMode: 'in-process', // Use in-memory implementations
    debug: true,
    port: 3000,
    basePath: '/api',
  });

  log('Info', 'Loading process definition...');
  runtime.load(userAuthProcess);

  // Display process information
  subheader('Loaded Processes');
  for (const process of userAuthProcess.processes) {
    console.log(`  ${colors.cyan}●${colors.reset} ${process.name} (${process.id})`);
    console.log(`    Pool: ${process.pool}`);
    console.log(`    Tasks: ${process.tasks.length}`);
  }

  subheader('Infrastructure Components');

  // Databases
  console.log(`  ${colors.blue}Databases:${colors.reset}`);
  for (const db of userAuthProcess.infrastructure.databases) {
    console.log(`    ● ${db.name} (${db.type})`);
    console.log(`      Alias: ${db.alias}`);
    console.log(`      Mode: ${db.executionMode}`);
    console.log(`      Shared by: ${db.sharedBy?.join(', ')}`);
  }

  // Services
  console.log(`\n  ${colors.blue}Services:${colors.reset}`);
  for (const service of userAuthProcess.infrastructure.services) {
    console.log(`    ● ${service.name} (${service.type})`);
    console.log(`      Alias: ${service.alias}`);
    console.log(`      Actions: ${service.actions?.join(', ')}`);
  }

  // API Endpoints
  console.log(`\n  ${colors.blue}API Endpoints:${colors.reset}`);
  for (const endpoint of userAuthProcess.infrastructure.api?.endpoints ?? []) {
    console.log(`    ● ${endpoint.method} ${userAuthProcess.infrastructure.api?.basePath}${endpoint.path}`);
    console.log(`      Triggers: ${endpoint.triggerProcess}`);
  }

  subheader('Pools and Lanes');
  for (const pool of userAuthProcess.pools ?? []) {
    console.log(`  ${colors.magenta}Pool: ${pool.name}${colors.reset}`);
    for (const lane of pool.lanes) {
      console.log(`    └─ Lane: ${lane.name} (${lane.type})`);
    }
  }

  subheader('Phases');
  for (const phase of userAuthProcess.phases ?? []) {
    console.log(`  ${phase.order}. ${phase.name} (${phase.id})`);
  }

  subheader('Roles');
  for (const role of userAuthProcess.roles ?? []) {
    console.log(`  ● ${role.name} (${role.id})`);
    console.log(`    Permissions: ${role.permissions.join(', ')}`);
  }
}

// ----------------------------------------------------------------------------
// Demo: Execution Modes
// ----------------------------------------------------------------------------

async function demoExecutionModes(): Promise<void> {
  header('DEMO: Execution Modes');

  log('Info', 'Locky supports 3 execution modes for each infrastructure component:');
  console.log();

  console.log(`  ${colors.green}1. in-process${colors.reset} - Runs as a function in the same Node.js process`);
  console.log(`     ● Kafka → In-memory array with pub/sub pattern`);
  console.log(`     ● PostgreSQL → SQLite in memory`);
  console.log(`     ● RabbitMQ → Node.js EventEmitter`);
  console.log(`     ● Redis → JavaScript Map/Object`);
  console.log();

  console.log(`  ${colors.yellow}2. standalone${colors.reset} - Runs as a separate Node.js process`);
  console.log(`     ● Kafka → Node.js implementation of message broker`);
  console.log(`     ● PostgreSQL → SQLite file`);
  console.log(`     ● RabbitMQ → Node.js AMQP emulator`);
  console.log(`     ● Redis → Node.js Redis emulator`);
  console.log();

  console.log(`  ${colors.blue}3. native${colors.reset} - Runs as real service in Docker`);
  console.log(`     ● Kafka → Apache Kafka in Docker`);
  console.log(`     ● PostgreSQL → PostgreSQL in Docker`);
  console.log(`     ● RabbitMQ → RabbitMQ in Docker`);
  console.log(`     ● Redis → Redis in Docker`);
  console.log();

  log('Info', 'Mode selection based on environment:');
  console.log(`     NODE_ENV=production  → native (Docker)`);
  console.log(`     CI=true              → standalone (Node.js process)`);
  console.log(`     default              → in-process (function)`);
}

// ----------------------------------------------------------------------------
// Main
// ----------------------------------------------------------------------------

async function main(): Promise<void> {
  console.clear();
  console.log();
  console.log(`${colors.bright}${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║   🔐 LOCKY FRAMEWORK - Demo Application                    ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║   BPMN Process Orchestration with Auto-Infrastructure     ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}`);

  try {
    await demoRuntimeInfo();
    await demoExecutionModes();
    await demoManualExecution();

    header('DEMO COMPLETE');
    log('Success', 'All demos executed successfully!', colors.green);
    console.log();
    log('Next Steps', 'Try modifying the process definition in:');
    console.log(`  ${colors.dim}apps/demo/src/processes/user-auth.process.ts${colors.reset}`);
    console.log();
  } catch (error) {
    console.error('Demo error:', error);
    process.exit(1);
  }
}

main();
