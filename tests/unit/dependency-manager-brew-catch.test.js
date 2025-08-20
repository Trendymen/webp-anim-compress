import { describe, it, expect, vi, beforeEach } from 'vitest';

// mock SystemUtils to simulate mac with brew and then throw inside run to enter catch
vi.mock('../../src/utils/system.js', () => ({
  default: {
    isMac: () => true,
    which: (cmd) => cmd === 'brew' ? '/usr/local/bin/brew' : null,
    run: vi.fn(() => { throw new Error('brew failed'); }),
    checkCommand: () => ({ available: false }),
  }
}));

const logger = { info: () => {}, debug: () => {} };

describe('DependencyManager brew catch branch', () => {
  let DependencyManager;
  beforeEach(async () => {
    DependencyManager = (await import('../../src/core/dependency-manager.js')).default;
  });

  it('throws after brew catch when still missing', () => {
    const dm = new DependencyManager(logger);
    expect(() => dm.ensureToolsInstalled({ skipInstall: false })).toThrow(/仍缺少工具/);
  });
});
