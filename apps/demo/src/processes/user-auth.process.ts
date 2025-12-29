import type { LockyDefinition } from '@locky/schema';

/**
 * User Authentication Process Definition
 *
 * This demo defines three processes that share infrastructure:
 * - User SignUp
 * - User Login
 * - Password Recovery
 */
export const userAuthProcess: LockyDefinition = {
  // ============================================================================
  // POOLS - Independent participants
  // ============================================================================
  pools: [
    {
      id: 'main-system',
      name: 'Sistema de Autenticación',
      lanes: [
        {
          id: 'api-layer',
          name: 'API Layer',
          type: 'system',
          environment: 'backend',
        },
        {
          id: 'auth-services',
          name: 'Servicios de Autenticación',
          type: 'system',
          environment: 'backend',
        },
        {
          id: 'data-layer',
          name: 'Capa de Datos',
          type: 'system',
          environment: 'backend',
        },
      ],
    },
    {
      id: 'external-services',
      name: 'Servicios Externos',
      lanes: [
        {
          id: 'email-provider',
          name: 'Proveedor de Email',
          type: 'actor',
        },
      ],
    },
  ],

  // ============================================================================
  // PHASES - Temporal grouping of tasks
  // ============================================================================
  phases: [
    { id: 'phase-request', name: 'Solicitud', order: 1 },
    { id: 'phase-validation', name: 'Validación', order: 2 },
    { id: 'phase-execution', name: 'Ejecución', order: 3 },
    { id: 'phase-completion', name: 'Finalización', order: 4 },
  ],

  // ============================================================================
  // ROLES - Access control
  // ============================================================================
  roles: [
    {
      id: 'anonymous',
      name: 'Usuario Anónimo',
      permissions: ['signup', 'login', 'password-recovery'],
    },
    {
      id: 'authenticated',
      name: 'Usuario Autenticado',
      permissions: ['*'],
    },
    {
      id: 'admin',
      name: 'Administrador',
      permissions: ['*'],
      inherits: ['authenticated'],
    },
  ],

  // ============================================================================
  // PROCESSES
  // ============================================================================
  processes: [
    // --------------------------------------------------------------------------
    // Process 1: User SignUp
    // --------------------------------------------------------------------------
    {
      id: 'user-signup',
      name: 'Registro de Usuario',
      pool: 'main-system',
      startEvent: {
        id: 'receive-signup-request',
        lane: 'api-layer',
        phase: 'phase-request',
        allowedRoles: ['anonymous'],
      },
      tasks: [
        {
          id: 'validate-email-format',
          type: 'ServiceTask',
          lane: 'api-layer',
          phase: 'phase-validation',
          environment: 'backend',
          service: '@shared/validation-service',
          action: 'validateEmail',
        },
        {
          id: 'check-user-exists',
          type: 'ServiceTask',
          lane: 'auth-services',
          phase: 'phase-validation',
          environment: 'backend',
          service: '@shared/user-service',
          action: 'checkUserExists',
        },
        {
          id: 'user-exists-gateway',
          type: 'ExclusiveGateway',
          lane: 'auth-services',
          phase: 'phase-validation',
          conditions: [
            { when: 'userExists === true', then: 'return-email-in-use-error' },
            { when: 'userExists === false', then: 'hash-password' },
          ],
        },
        {
          id: 'return-email-in-use-error',
          type: 'ServiceTask',
          lane: 'api-layer',
          phase: 'phase-completion',
          environment: 'backend',
          service: '@shared/response-service',
          action: 'sendError',
        },
        {
          id: 'hash-password',
          type: 'ServiceTask',
          lane: 'auth-services',
          phase: 'phase-execution',
          environment: 'backend',
          service: '@shared/auth-service',
          action: 'hashPassword',
        },
        {
          id: 'create-user',
          type: 'ServiceTask',
          lane: 'data-layer',
          phase: 'phase-execution',
          environment: 'backend',
          service: '@shared/user-service',
          action: 'createUser',
          emits: ['UserCreated'],
        },
        {
          id: 'create-session',
          type: 'ServiceTask',
          lane: 'auth-services',
          phase: 'phase-execution',
          environment: 'backend',
          service: '@shared/session-service',
          action: 'createSession',
        },
        {
          id: 'send-welcome-email',
          type: 'SendTask',
          lane: 'email-provider',
          pool: 'external-services',
          phase: 'phase-completion',
          async: true,
          queue: '@shared/email-queue',
          service: '@shared/notification-service',
          action: 'sendWelcomeEmail',
        },
        {
          id: 'return-success',
          type: 'ServiceTask',
          lane: 'api-layer',
          phase: 'phase-completion',
          environment: 'backend',
          service: '@shared/response-service',
          action: 'sendSuccess',
        },
      ],
    },

    // --------------------------------------------------------------------------
    // Process 2: User Login
    // --------------------------------------------------------------------------
    {
      id: 'user-login',
      name: 'Inicio de Sesión',
      pool: 'main-system',
      startEvent: {
        id: 'receive-login-request',
        lane: 'api-layer',
        phase: 'phase-request',
        allowedRoles: ['anonymous'],
      },
      tasks: [
        {
          id: 'find-user-by-email',
          type: 'ServiceTask',
          lane: 'data-layer',
          phase: 'phase-validation',
          environment: 'backend',
          service: '@shared/user-service',
          action: 'findByEmail',
        },
        {
          id: 'user-found-gateway',
          type: 'ExclusiveGateway',
          lane: 'auth-services',
          phase: 'phase-validation',
          conditions: [
            { when: 'user === null', then: 'return-invalid-credentials' },
            { when: 'user !== null', then: 'verify-password' },
          ],
        },
        {
          id: 'verify-password',
          type: 'ServiceTask',
          lane: 'auth-services',
          phase: 'phase-validation',
          environment: 'backend',
          service: '@shared/auth-service',
          action: 'verifyPassword',
        },
        {
          id: 'password-valid-gateway',
          type: 'ExclusiveGateway',
          lane: 'auth-services',
          phase: 'phase-validation',
          conditions: [
            { when: 'passwordValid === false', then: 'return-invalid-credentials' },
            { when: 'passwordValid === true', then: 'create-login-session' },
          ],
        },
        {
          id: 'return-invalid-credentials',
          type: 'ServiceTask',
          lane: 'api-layer',
          phase: 'phase-completion',
          environment: 'backend',
          service: '@shared/response-service',
          action: 'sendError',
          emits: ['LoginFailed'],
        },
        {
          id: 'create-login-session',
          type: 'ServiceTask',
          lane: 'auth-services',
          phase: 'phase-execution',
          environment: 'backend',
          service: '@shared/session-service',
          action: 'createSession',
          emits: ['UserLoggedIn'],
        },
        {
          id: 'return-login-success',
          type: 'ServiceTask',
          lane: 'api-layer',
          phase: 'phase-completion',
          environment: 'backend',
          service: '@shared/response-service',
          action: 'sendSuccess',
        },
      ],
    },

    // --------------------------------------------------------------------------
    // Process 3: Password Recovery
    // --------------------------------------------------------------------------
    {
      id: 'password-recovery',
      name: 'Recuperación de Contraseña',
      pool: 'main-system',
      startEvent: {
        id: 'receive-recovery-request',
        lane: 'api-layer',
        phase: 'phase-request',
        allowedRoles: ['anonymous'],
      },
      tasks: [
        {
          id: 'find-user-for-recovery',
          type: 'ServiceTask',
          lane: 'data-layer',
          phase: 'phase-validation',
          environment: 'backend',
          service: '@shared/user-service',
          action: 'findByEmail',
        },
        {
          id: 'user-exists-for-recovery-gateway',
          type: 'ExclusiveGateway',
          lane: 'auth-services',
          phase: 'phase-validation',
          conditions: [
            { when: 'user === null', then: 'return-generic-success' },
            { when: 'user !== null', then: 'generate-recovery-token' },
          ],
        },
        {
          id: 'generate-recovery-token',
          type: 'ServiceTask',
          lane: 'auth-services',
          phase: 'phase-execution',
          environment: 'backend',
          service: '@shared/auth-service',
          action: 'generateRecoveryToken',
        },
        {
          id: 'save-recovery-token',
          type: 'ServiceTask',
          lane: 'data-layer',
          phase: 'phase-execution',
          environment: 'backend',
          service: '@shared/user-service',
          action: 'saveRecoveryToken',
        },
        {
          id: 'send-recovery-email',
          type: 'SendTask',
          lane: 'email-provider',
          pool: 'external-services',
          phase: 'phase-execution',
          async: true,
          queue: '@shared/email-queue',
          service: '@shared/notification-service',
          action: 'sendRecoveryEmail',
          emits: ['RecoveryEmailSent'],
        },
        {
          id: 'return-generic-success',
          type: 'ServiceTask',
          lane: 'api-layer',
          phase: 'phase-completion',
          environment: 'backend',
          service: '@shared/response-service',
          action: 'sendSuccess',
        },
      ],
    },
  ],

  // ============================================================================
  // INFRASTRUCTURE - Shared components with execution modes
  // ============================================================================
  infrastructure: {
    // --------------------------------------------------------------------------
    // API Configuration
    // --------------------------------------------------------------------------
    api: {
      type: 'rest',
      basePath: '/api/auth',
      shared: true,
      endpoints: [
        {
          path: '/signup',
          method: 'POST',
          triggerProcess: 'user-signup',
          authentication: 'none',
        },
        {
          path: '/login',
          method: 'POST',
          triggerProcess: 'user-login',
          authentication: 'none',
        },
        {
          path: '/password-recovery',
          method: 'POST',
          triggerProcess: 'password-recovery',
          authentication: 'none',
        },
      ],
    },

    // --------------------------------------------------------------------------
    // Message Queue - with 3 execution modes
    // --------------------------------------------------------------------------
    messageQueue: {
      provider: 'rabbitmq',
      executionMode: 'auto',
      modes: {
        'in-process': {
          enabled: true,
          implementation: 'EventEmitter',
        },
        standalone: {
          enabled: true,
          port: 5672,
          implementation: 'node-amqp-emulator',
        },
        native: {
          enabled: true,
          dockerImage: 'rabbitmq:3.12-management',
          port: 5672,
          managementPort: 15672,
        },
      },
      queues: [
        {
          name: 'email-queue',
          alias: '@shared/email-queue',
          durable: true,
          sharedBy: ['user-signup', 'password-recovery'],
        },
        {
          name: 'analytics-queue',
          durable: true,
          sharedBy: ['user-signup', 'user-login'],
        },
      ],
    },

    // --------------------------------------------------------------------------
    // Event Bus - with 3 execution modes
    // --------------------------------------------------------------------------
    eventBus: {
      provider: 'kafka',
      executionMode: 'auto',
      modes: {
        'in-process': {
          enabled: true,
          implementation: 'MemoryEventBus',
        },
        standalone: {
          enabled: true,
          port: 9092,
          implementation: 'kafkajs-server',
        },
        native: {
          enabled: true,
          dockerImage: 'confluentinc/cp-kafka:latest',
          port: 9092,
        },
      },
      topics: [
        {
          name: 'user-events',
          events: ['UserCreated', 'UserLoggedIn', 'LoginFailed', 'RecoveryEmailSent'],
        },
      ],
    },

    // --------------------------------------------------------------------------
    // Services - Shared across processes
    // --------------------------------------------------------------------------
    services: [
      {
        name: 'validation-service',
        alias: '@shared/validation-service',
        type: 'microservice',
        runtime: 'node',
        sharedBy: ['user-signup', 'user-login', 'password-recovery'],
        actions: ['validateEmail', 'validatePassword'],
      },
      {
        name: 'auth-service',
        alias: '@shared/auth-service',
        type: 'microservice',
        runtime: 'node',
        database: '@shared/users-db',
        exposedPorts: [3001],
        sharedBy: ['user-signup', 'user-login', 'password-recovery'],
        actions: ['hashPassword', 'verifyPassword', 'generateRecoveryToken'],
      },
      {
        name: 'user-service',
        alias: '@shared/user-service',
        type: 'microservice',
        runtime: 'node',
        database: '@shared/users-db',
        exposedPorts: [3002],
        sharedBy: ['user-signup', 'user-login', 'password-recovery'],
        actions: ['checkUserExists', 'createUser', 'findByEmail', 'saveRecoveryToken'],
        consumes: ['user-creation-queue'],
        publishes: ['user-events'],
      },
      {
        name: 'session-service',
        alias: '@shared/session-service',
        type: 'microservice',
        runtime: 'node',
        database: '@shared/sessions-db',
        exposedPorts: [3003],
        sharedBy: ['user-signup', 'user-login'],
        actions: ['createSession', 'validateSession', 'destroySession'],
      },
      {
        name: 'notification-service',
        alias: '@shared/notification-service',
        type: 'microservice',
        runtime: 'node',
        exposedPorts: [3004],
        sharedBy: ['user-signup', 'password-recovery'],
        actions: ['sendWelcomeEmail', 'sendRecoveryEmail'],
        consumes: ['@shared/email-queue'],
      },
      {
        name: 'response-service',
        alias: '@shared/response-service',
        type: 'function',
        runtime: 'node',
        sharedBy: ['user-signup', 'user-login', 'password-recovery'],
        actions: ['sendSuccess', 'sendError'],
      },
    ],

    // --------------------------------------------------------------------------
    // Databases - with 3 execution modes
    // --------------------------------------------------------------------------
    databases: [
      {
        name: 'users-db',
        alias: '@shared/users-db',
        type: 'postgresql',
        sharedBy: ['user-signup', 'user-login', 'password-recovery'],
        executionMode: 'auto',
        modes: {
          'in-process': {
            enabled: true,
            implementation: 'sqlite-memory',
          },
          standalone: {
            enabled: true,
            implementation: 'sqlite-file',
            path: './data/users.db',
          },
          native: {
            enabled: true,
            dockerImage: 'postgres:16-alpine',
            port: 5432,
          },
        },
      },
      {
        name: 'sessions-db',
        alias: '@shared/sessions-db',
        type: 'redis',
        sharedBy: ['user-signup', 'user-login'],
        executionMode: 'auto',
        modes: {
          'in-process': {
            enabled: true,
            implementation: 'memory-map',
          },
          standalone: {
            enabled: true,
            implementation: 'redis-emulator',
            path: './data/sessions',
          },
          native: {
            enabled: true,
            dockerImage: 'redis:7-alpine',
            port: 6379,
          },
        },
      },
    ],

    // --------------------------------------------------------------------------
    // API Gateway
    // --------------------------------------------------------------------------
    gateway: {
      type: 'api-gateway',
      provider: 'express',
      features: ['rate-limiting', 'cors', 'logging', 'error-handling'],
    },
  },
};
