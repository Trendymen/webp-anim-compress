import { describe, it, expect, vi, beforeEach } from 'vitest';
import DependencyManager from '../../src/core/dependency-manager.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'error' });

describe('DependencyManager', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('checkRequiredTools aggregates required and optional', () => {
    vi.spyOn(SystemUtils, 'checkCommand').mockImplementation((cmd) => ({ available: cmd !== 'missing', path: null, name: cmd }));
    const dm = new DependencyManager(logger);
    const res = dm.checkRequiredTools();
    expect(res).toBeTypeOf('object');
  });

  it('getMissingTools returns missing list', () => {
    vi.spyOn(SystemUtils, 'checkCommand').mockImplementation((cmd) => ({ available: cmd !== 'webpmux', path: null, name: cmd }));
    const dm = new DependencyManager(logger);
    const missing = dm.getMissingTools();
    expect(Array.isArray(missing)).toBe(true);
  });
});
