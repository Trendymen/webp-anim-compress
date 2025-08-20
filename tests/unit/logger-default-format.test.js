import { describe, it, expect } from 'vitest';
import Logger from '../../src/utils/logger.js';

describe('Logger _formatMessage default branch', () => {
  it('returns plain string for unknown level', () => {
    const logger = new Logger({ silent: true, level: 'info' });
    // @ts-ignore access private
    const s = logger._formatMessage('unknown', 'hello');
    expect(typeof s).toBe('string');
    expect(s).toMatch(/hello/);
  });
});
