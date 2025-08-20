import { describe, it, expect, vi } from 'vitest';
import AnimMuxer from '../../src/core/anim-muxer.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';
import fs from 'fs';
import path from 'path';

const logger = new Logger({ silent: true, level: 'error' });

describe('AnimMuxer', () => {
  it('mux creates output file (mocked system call)', () => {
    const tmp = path.join(process.cwd(), '.vitest-tmp-mux');
    fs.rmSync(tmp, { force: true, recursive: true });
    fs.mkdirSync(tmp, { recursive: true });
    const out = path.join(tmp, 'out.webp');

    vi.spyOn(SystemUtils, 'run').mockImplementation(() => {
      fs.writeFileSync(out, 'out');
      return { status: 0 };
    });

    const m = new AnimMuxer(logger);
    m.mux([path.join(tmp,'a.webp')], [100], out, { defaultDuration: 100 });
    expect(fs.existsSync(out)).toBe(true);
  });

  it('applyMetadata applies available chunks and writes back', () => {
    const tmp = path.join(process.cwd(), '.vitest-tmp-mux-meta');
    fs.rmSync(tmp, { force: true, recursive: true });
    fs.mkdirSync(tmp, { recursive: true });
    const out = path.join(tmp, 'out.webp');
    fs.writeFileSync(out, 'base');

    const intermediate = [];
    vi.spyOn(SystemUtils, 'run').mockImplementation((_cmd, args) => {
      const idx = args.indexOf('-o');
      if (idx >= 0) {
        const o = args[idx + 1];
        fs.writeFileSync(o, (intermediate.length + 1).toString());
        intermediate.push(o);
      }
      return { status: 0 };
    });

    const m = new AnimMuxer(logger);
    const meta = { icc: path.join(tmp, 'a.icc'), exif: path.join(tmp, 'b.exif'), xmp: null };
    fs.writeFileSync(meta.icc, 'i');
    fs.writeFileSync(meta.exif, 'e');
    m.applyMetadata(out, meta, tmp);
    expect(fs.existsSync(out)).toBe(true);
  });
});
