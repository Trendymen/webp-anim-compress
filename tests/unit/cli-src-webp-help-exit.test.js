import { describe, it, expect, vi } from 'vitest';

describe('src/cli/webp.js help and missing input', () => {
  it('exits with code 1 when input missing', async () => {
    const orig = process.argv;
    process.argv = ['node','webp'];
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((code)=>{ throw new Error(String(code)); });
    const writeSpy = vi.spyOn(process.stderr, 'write').mockImplementation(()=>true);
    const run = (await import('../../src/cli/webp.js')).default;
    let threw = false;
    try {
      await run();
    } catch (e) {
      threw = true;
      expect(String(e.message)).toBe('1');
    }
    expect(threw).toBe(true);
    expect(writeSpy).toHaveBeenCalled();
    process.argv = orig;
    exitSpy.mockRestore();
    writeSpy.mockRestore();
  });
});
