import { describe, it, expect } from 'vitest';
import SystemUtils from '../../src/utils/system.js';

describe('SystemUtils platform helpers matrix', () => {
  it('reports win/mac/linux correctly under fake platform', () => {
    const orig = process.env.VITEST_FAKE_PLATFORM;
    process.env.VITEST_FAKE_PLATFORM = 'win32';
    expect(SystemUtils.isWindows()).toBe(true);
    expect(SystemUtils.isMac()).toBe(false);
    expect(SystemUtils.isLinux()).toBe(false);
    process.env.VITEST_FAKE_PLATFORM = 'darwin';
    expect(SystemUtils.isMac()).toBe(true);
    process.env.VITEST_FAKE_PLATFORM = 'linux';
    expect(SystemUtils.isLinux()).toBe(true);
    process.env.VITEST_FAKE_PLATFORM = orig;
  });
});
