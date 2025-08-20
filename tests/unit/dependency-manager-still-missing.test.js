import { describe, it, expect, vi } from 'vitest';
import DependencyManager from '../../src/core/dependency-manager.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'info' });

describe('DependencyManager still missing after brew attempt', () => {
  it('throws when tools remain missing after brew steps on mac', () => {
    const dm = new DependencyManager(logger);
    // First call: missing, second call: still missing
    const gm = vi.spyOn(dm, 'getMissingTools');
    gm.mockReturnValueOnce(['webpmux']).mockReturnValueOnce(['webpmux']);

    vi.spyOn(SystemUtils, 'isMac').mockReturnValue(true);
    vi.spyOn(SystemUtils, 'which').mockImplementation((cmd)=> cmd === 'brew' ? '/usr/local/bin/brew' : null);
    vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0 });

    expect(() => dm.ensureToolsInstalled()).toThrow(/仍缺少工具/);
  });
});
