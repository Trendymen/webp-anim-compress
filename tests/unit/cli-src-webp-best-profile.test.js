import { describe, it, expect, vi } from 'vitest';

describe('src/cli/webp.js best profile mapping', () => {
  it('maps profile=best to method=5 and preset=picture, high quality', async () => {
    const orig = process.argv;
    process.argv = ['node','webp','in.webp','-o','out.webp','--profile','best'];
    const mod = await import('../../src/index.js');
    const spy = vi.spyOn(mod, 'compressAnimatedWebP').mockResolvedValue({ output: 'out.webp' });
    const run = (await import('../../src/cli/webp.js')).default;
    await run();
    const arg = spy.mock.calls[0][0];
    expect(arg.method).toBe(5);
    expect(arg.preset).toBe('picture');
    expect(arg.quality).toBeGreaterThanOrEqual(90);
    process.argv = orig;
  });
});
