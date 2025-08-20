import { describe, it, expect, vi } from 'vitest';
import AnimMuxer from '../../src/core/anim-muxer.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';
import fs from 'fs';
import path from 'path';

const logger = new Logger({ silent: true, level: 'error' });

describe('AnimMuxer args and error branch', () => {
  it('builds args with frameDetails, loop and bgcolor', () => {
    const tmp = path.join(process.cwd(), '.vitest-tmp-mux-args');
    fs.rmSync(tmp, { force: true, recursive: true });
    fs.mkdirSync(tmp, { recursive: true });
    const out = path.join(tmp, 'out.webp');
    const frames = [path.join(tmp, 'f1.webp'), path.join(tmp, 'f2.webp')];
    frames.forEach(f => fs.writeFileSync(f, 'x'));
    const frameDetails = [
      { xOffset: 1, yOffset: 2, dispose: 'background', blend: '+b' },
      { xOffset: 3, yOffset: 4, dispose: 'none', blend: '-b' },
    ];
    const captured = { cmd: null, args: null };
    vi.spyOn(SystemUtils, 'run').mockImplementation((cmd, args) => {
      captured.cmd = cmd; captured.args = args;
      fs.writeFileSync(out, 'done');
      return { status: 0 };
    });

    const m = new AnimMuxer(logger);
    m.mux(frames, [50, 60], out, { defaultDuration: 100, loop: 0, bgcolor: '1,2,3,4', frameDetails });
    expect(captured.cmd).toBe('webpmux');
    expect(captured.args.includes('-loop')).toBe(true);
    expect(captured.args.includes('-bgcolor')).toBe(true);
    // 帧参数应包含 +duration +x +y +dispose +blend
    const params = captured.args.join(' ');
  expect(params).toMatch(/\+50\+1\+2\+1\+b/);
    expect(params).toMatch(/\+60\+3\+4\+0\-b/);
  });

  it('throws when output not produced', () => {
    const tmp = path.join(process.cwd(), '.vitest-tmp-mux-err');
    fs.rmSync(tmp, { force: true, recursive: true });
    fs.mkdirSync(tmp, { recursive: true });
    const out = path.join(tmp, 'out.webp');
    vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0 });
    const m = new AnimMuxer(logger);
    expect(() => m.mux([path.join(tmp, 'f.webp')], [100], out, { defaultDuration: 100 })).toThrow(/合成失败/);
  });

  it('skips invalid bgcolor and uses default blend when missing', () => {
    const tmp = path.join(process.cwd(), '.vitest-tmp-mux-args2');
    fs.rmSync(tmp, { force: true, recursive: true });
    fs.mkdirSync(tmp, { recursive: true });
    const out = path.join(tmp, 'out.webp');
    const frames = [path.join(tmp, 'f1.webp')];
    fs.writeFileSync(frames[0], 'x');
    const captured = { args: null };
    vi.spyOn(SystemUtils, 'run').mockImplementation((cmd, args) => {
      captured.args = args;
      fs.writeFileSync(out, 'ok');
      return { status: 0 };
    });
    const m = new AnimMuxer(logger);
    m.mux(frames, [100], out, { defaultDuration: 100, loop: null, bgcolor: 'abc', frameDetails: [{ xOffset: 0, yOffset: 0, dispose: 'none' }] });
    const params = captured.args.join(' ');
    expect(params.includes('-bgcolor')).toBe(false);
    expect(params).toMatch(/\+100\+0\+0\+0\+b/);
  });
});
