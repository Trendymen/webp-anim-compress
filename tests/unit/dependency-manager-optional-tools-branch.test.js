import { describe, it, expect, vi } from 'vitest';

describe('DependencyManager optional tools branch', () => {
  it('iterates optional tools when config.tools.optional is provided', async () => {
    // mock SystemUtils.checkCommand
    const SystemUtils = (await import('../../src/utils/system.js')).default;
    const checkSpy = vi.spyOn(SystemUtils, 'checkCommand').mockImplementation((cmd)=>({ available: false, path: null, name: cmd }));

    const conf = await import('../../src/config/default.js');
    const oldOpt = conf.default.tools.optional;
    conf.default.tools.optional = { gifsicle: 'gifsicle' };

    const Logger = (await import('../../src/utils/logger.js')).default;
    const dmMod = await import('../../src/core/dependency-manager.js');
    const dm = new dmMod.default(new Logger({ silent: true }));
    const res = dm.checkRequiredTools();
    expect(res.gifsicle).toBeDefined();

    // restore
    conf.default.tools.optional = oldOpt;
    checkSpy.mockRestore();
  });
});
