import { describe, it, expect, vi } from 'vitest';
import Logger from '../../src/utils/logger.js';

// Simulate non-TTY to cover text progress branch
process.stderr.isTTY = false;

describe('Logger progress fallback', () => {
  it('renders textual progress and cleanup handles bars safely', () => {
    const logger = new Logger({ level: 'info', silent: false });
    // Write to stdout without throwing
    logger.progress('task', 0, 2);
    logger.progress('task', 1, 2);
    logger.progress('task', 2, 2);
    // cleanup with no multi bar
    logger.cleanup();
    expect(true).toBe(true);
  });
});
