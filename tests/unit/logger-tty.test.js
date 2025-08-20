import { describe, it, expect, vi } from 'vitest';
import Logger from '../../src/utils/logger.js';

describe('Logger progress bars in TTY mode', () => {
  it('creates and stops bars with cli-progress when forced', () => {
    const logger = new Logger({ level: 'info', silent: false });
    // 强制走进度条分支，而不修改全局 isTTY
    // 这样避免在不同运行环境下的属性不可重定义问题
    // eslint-disable-next-line no-underscore-dangle
    logger._useBars = true;

    // Spy on console to avoid noisy output
    vi.spyOn(console, 'log').mockImplementation(()=>{});
    vi.spyOn(console, 'warn').mockImplementation(()=>{});

    logger.progress('task', 0, 3);
    logger.progress('task', 1, 3);
    logger.progress('task', 3, 3);
    logger.cleanup();

    // If no exceptions thrown and cleanup resets internal state, consider covered
    // eslint-disable-next-line no-underscore-dangle
    expect(logger._multiBar).toBe(null);
  });
});
