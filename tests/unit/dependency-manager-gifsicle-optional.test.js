import { describe, it, expect, vi } from 'vitest';
import DependencyManager from '../../src/core/dependency-manager.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'info' });

describe('DependencyManager optional gifsicle install attempt', () => {
  it('does not attempt system install; returns true once required tools available', () => {
    const dm = new DependencyManager(logger);
    // simulate env
    vi.spyOn(SystemUtils, 'isMac').mockReturnValue(true);
    // First, webp tools missing, then present
    const gm = vi.spyOn(dm, 'getMissingTools');
    gm.mockReturnValueOnce(['webpmux']).mockReturnValueOnce([]);
    // gifsicle missing (optional)
    vi.spyOn(SystemUtils, 'which').mockImplementation((cmd)=> (cmd === 'gifsicle' ? null : null));
    const runSpy = vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0 });
    expect(dm.ensureToolsInstalled()).toBe(true);
    // no system install attempts expected
    expect(runSpy).not.toHaveBeenCalled();
  });
});
