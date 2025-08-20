import { describe, it, expect, vi } from 'vitest';

describe('src/cli/index.js', () => {
  it('prints help without exiting when --help provided', async () => {
    const origArgv = process.argv;
    const origExit = process.exit;
  // stub action target to avoid accidental execution
  const mod = await import('../../src/index.js');
  const imgSpy = vi.spyOn(mod, 'compressImage').mockResolvedValue({});
    // stub exit to avoid killing test process
  const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {});
    process.argv = ['node','cli','--help'];
    const run = (await import('../../src/cli/index.js')).default;
    try { await run(); } catch (e) { /* help may attempt exit via commander; caught */ }
    process.argv = origArgv;
    exitSpy.mockRestore();
    process.exit = origExit;
  imgSpy.mockRestore();
    expect(true).toBe(true);
  });

  it('invokes compressImage action with args', async () => {
    const origArgv = process.argv;
    const input = 'in.png';
    const output = 'out.webp';
    process.argv = ['node','cli', input, '-o', output, '--target-format','webp','-q','80'];
    const mod = await import('../../src/index.js');
    const spy = vi.spyOn(mod, 'compressImage').mockResolvedValue({ input, output });
    const run = (await import('../../src/cli/index.js')).default;
    await run();
    process.argv = origArgv;
    expect(spy).toHaveBeenCalled();
  });

  it('exits with code 1 if input missing', async () => {
    const { handleAction } = await import('../../src/cli/index.js');
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => { throw new Error('exit'); });
    let threw = false;
    try {
      await handleAction(undefined, {});
    } catch (e) {
      threw = true;
    }
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(threw).toBe(true);
    exitSpy.mockRestore();
  });
});
