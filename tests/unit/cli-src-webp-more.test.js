import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('src/cli/webp.js more profiles and flags', () => {
  const origArgv = process.argv;
  beforeEach(() => {
    vi.resetModules();
  });
  afterEach(() => {
    process.argv = origArgv;
  });

  it('maps profile=small and no-sharp-yuv/no-af/lossless/loop/bg/keep/conc/dry/skip flags', async () => {
    process.argv = ['node','webp','in.webp','-o','out.webp','--profile','small','--no-sharp-yuv','--no-af','--lossless','--loop','2','--bgcolor','255,0,0,255','--keep-metadata','--concurrency','3','--dry-run','--skip-install'];
    const mod = await import('../../src/index.js');
    const spy = vi.spyOn(mod, 'compressAnimatedWebP').mockResolvedValue({ output: 'out.webp' });
    const run = (await import('../../src/cli/webp.js')).default;
    await run();
    expect(spy).toHaveBeenCalled();
    const arg = spy.mock.calls[0][0];
    expect(arg.preset).toBe('photo');
    expect(arg.method).toBe(6);
    expect(arg.sharpYUV).toBe(false);
    expect(arg.autoFilter).toBe(false);
    expect(arg.lossless).toBe(true);
    expect(arg.loop).toBe('2');
    expect(arg.bgcolor).toBe('255,0,0,255');
    expect(arg.keepMetadata).toBe(true);
    expect(arg.concurrency).toBe(3);
    expect(arg.dryRun).toBe(true);
    expect(arg.skipInstall).toBe(true);
  });

  it('default balanced profile is used when omitted', async () => {
    process.argv = ['node','webp','in.webp','-o','out.webp'];
    const mod = await import('../../src/index.js');
    const spy = vi.spyOn(mod, 'compressAnimatedWebP').mockResolvedValue({ output: 'out.webp' });
    const run = (await import('../../src/cli/webp.js')).default;
    await run();
    const arg = spy.mock.calls[0][0];
    expect(arg.method).toBe(4);
    expect(arg.preset).toBe('default');
  });
});
