import { describe, it, expect, vi } from 'vitest';

describe('src/cli/webp.js', () => {
  it('invokes compressAnimatedWebP with mapped options', async () => {
    const origArgv = process.argv;
    process.argv = ['node','webp','in.webp','-o','out.webp','--profile','best','--alpha-q','90'];
    const mod = await import('../../src/index.js');
    const spy = vi.spyOn(mod, 'compressAnimatedWebP').mockResolvedValue({ output: 'out.webp' });
    const run = (await import('../../src/cli/webp.js')).default;
    await run();
    process.argv = origArgv;
    expect(spy).toHaveBeenCalled();
  });
});
