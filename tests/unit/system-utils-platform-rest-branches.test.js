import { describe, it, expect } from 'vitest';

describe('SystemUtils platform branches uncovered', () => {
  it('covers isMac and isLinux env override path', async () => {
    process.env.VITEST_FAKE_PLATFORM = 'darwin';
    const SystemUtils = (await import('../../src/utils/system.js')).default;
    expect(SystemUtils.isMac()).toBe(true);
    process.env.VITEST_FAKE_PLATFORM = 'linux';
    const SystemUtils2 = (await import('../../src/utils/system.js')).default;
    expect(SystemUtils2.isLinux()).toBe(true);
    delete process.env.VITEST_FAKE_PLATFORM;
  });
});
