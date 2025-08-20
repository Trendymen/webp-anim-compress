import { describe, it, expect, vi, beforeEach } from 'vitest';
import DependencyManager from '../../src/core/dependency-manager.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'debug' });

describe('DependencyManager ensureToolsInstalled branches', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns true when nothing missing', () => {
    const dm = new DependencyManager(logger);
    vi.spyOn(dm, 'getMissingTools').mockReturnValue([]);
    expect(dm.ensureToolsInstalled()).toBe(true);
  });

  it('throws when skipInstall=true and missing', () => {
    const dm = new DependencyManager(logger);
    vi.spyOn(dm, 'getMissingTools').mockReturnValue(['webpmux']);
    expect(() => dm.ensureToolsInstalled({ skipInstall: true })).toThrow(/跳过自动安装/);
  });

  it('macOS without brew throws local tools hint (no system installs)', () => {
    const dm = new DependencyManager(logger);
    vi.spyOn(dm, 'getMissingTools').mockReturnValue(['cwebp']);
    vi.spyOn(SystemUtils, 'isMac').mockReturnValue(true);
    vi.spyOn(SystemUtils, 'which').mockImplementation(() => null);
    expect(() => dm.ensureToolsInstalled()).toThrow(/仍缺少工具/);
  });

  it('when missing then fixed without system installs returns true', () => {
    const dm = new DependencyManager(logger);
    // first call -> missing, second call -> fixed
    const getMissing = vi.spyOn(dm, 'getMissingTools');
    getMissing.mockReturnValueOnce(['webpmux']).mockReturnValueOnce([]);
    vi.spyOn(SystemUtils, 'isMac').mockReturnValue(true);
    vi.spyOn(SystemUtils, 'which').mockReturnValue(null);
    const runSpy = vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0 });
    expect(dm.ensureToolsInstalled()).toBe(true);
    expect(runSpy).not.toHaveBeenCalled();
  });

  it('non-mac platforms throw local tools hint when missing', () => {
    const dm = new DependencyManager(logger);
    vi.spyOn(dm, 'getMissingTools').mockReturnValue(['cwebp']);
    vi.spyOn(SystemUtils, 'isMac').mockReturnValue(false);
    expect(() => dm.ensureToolsInstalled()).toThrow(/仍缺少工具/);
  });
});
