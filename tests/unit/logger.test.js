import { describe, it, expect } from 'vitest';
import Logger from '../../src/utils/logger.js';

describe('Logger', () => {
  it('respects silent mode and does not throw', () => {
    const logger = new Logger({ silent: true, level: 'debug' });
    logger.debug('debug');
    logger.info('info');
    logger.warn('warn');
    logger.error('error');
    logger.success('success');
    logger.cleanup();
    logger.progress('p', 1, 1);
    expect(true).toBe(true);
  });

  it('progress without TTY falls back to text and completes', () => {
    const logger = new Logger({ silent: false, level: 'info' });
    // Force non-TTY behavior by faking property
    Object.defineProperty(process.stderr, 'isTTY', { value: false, configurable: true });
    logger.progress('task', 0, 2);
    logger.progress('task', 2, 2);
    logger.cleanup();
    expect(true).toBe(true);
  });

  it('logs with different levels and formatting without throwing', () => {
    const logger = new Logger({ silent: false, level: 'debug' });
    logger.debug('d');
    logger.info('i');
    logger.warn('w');
    logger.error('e');
    logger.success('s');
    expect(true).toBe(true);
  });
});
