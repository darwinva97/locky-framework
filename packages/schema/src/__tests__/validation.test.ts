import { describe, it, expect } from 'vitest';
import { validateDefinition } from '../validation.js';
import type { LockyDefinition } from '../types.js';

describe('validateDefinition', () => {
  it('should return valid for a minimal valid definition', () => {
    const definition: LockyDefinition = {
      processes: [
        {
          id: 'test-process',
          name: 'Test Process',
          startEvent: { id: 'start' },
          tasks: [],
        },
      ],
      infrastructure: {
        services: [],
        databases: [],
      },
    };

    const result = validateDefinition(definition);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should return errors for missing processes', () => {
    const definition = {
      processes: [],
      infrastructure: {
        services: [],
        databases: [],
      },
    } as LockyDefinition;

    const result = validateDefinition(definition);
    expect(result.valid).toBe(false);
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        path: 'processes',
        code: 'REQUIRED',
      })
    );
  });

  it('should validate pools and lanes', () => {
    const definition: LockyDefinition = {
      pools: [
        {
          id: 'pool-1',
          name: 'Main Pool',
          lanes: [
            {
              id: 'lane-1',
              name: 'Backend',
              type: 'environment',
            },
          ],
        },
      ],
      processes: [
        {
          id: 'test',
          name: 'Test',
          startEvent: { id: 'start' },
          tasks: [],
        },
      ],
      infrastructure: {
        services: [],
        databases: [],
      },
    };

    const result = validateDefinition(definition);
    expect(result.valid).toBe(true);
  });

  it('should return errors for invalid lane type', () => {
    const definition: LockyDefinition = {
      pools: [
        {
          id: 'pool-1',
          name: 'Main Pool',
          lanes: [
            {
              id: 'lane-1',
              name: 'Invalid',
              type: 'invalid-type' as never,
            },
          ],
        },
      ],
      processes: [
        {
          id: 'test',
          name: 'Test',
          startEvent: { id: 'start' },
          tasks: [],
        },
      ],
      infrastructure: {
        services: [],
        databases: [],
      },
    };

    const result = validateDefinition(definition);
    expect(result.valid).toBe(false);
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        code: 'ENUM',
      })
    );
  });

  it('should validate phases', () => {
    const definition: LockyDefinition = {
      phases: [
        { id: 'phase-1', name: 'Request', order: 1 },
        { id: 'phase-2', name: 'Processing', order: 2 },
      ],
      processes: [
        {
          id: 'test',
          name: 'Test',
          startEvent: { id: 'start' },
          tasks: [],
        },
      ],
      infrastructure: {
        services: [],
        databases: [],
      },
    };

    const result = validateDefinition(definition);
    expect(result.valid).toBe(true);
  });

  it('should validate roles', () => {
    const definition: LockyDefinition = {
      roles: [
        { id: 'admin', name: 'Administrator', permissions: ['*'] },
        { id: 'user', name: 'User', permissions: ['read'] },
      ],
      processes: [
        {
          id: 'test',
          name: 'Test',
          startEvent: { id: 'start' },
          tasks: [],
        },
      ],
      infrastructure: {
        services: [],
        databases: [],
      },
    };

    const result = validateDefinition(definition);
    expect(result.valid).toBe(true);
  });
});
