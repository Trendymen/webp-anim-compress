#!/usr/bin/env node
"use strict";

import { Command } from 'commander';
import pkg from '../../package.json' with { type: 'json' };
import { compressAnimatedWebP } from '../index.js';

export default function runWebp() {
  const program = new Command();
  program
    .name('webp-anim-compress')
    .description('Compress WebP (animated or static).')
    .version(pkg.version)
    .argument('[input]', 'Input WebP file')
    .option('-i, --input <file>', 'Input WebP file')
    .option('-o, --output <file>', 'Output file', 'compressed.webp')
    .option('-q, --quality <0-100>', 'Quality', (v)=>Number(v), 80)
    .option('--lossless', 'Use lossless mode', false)
    .option('--profile <name>', 'Preset profile: small|balanced|best', 'balanced')
    .option('-m, --method <0-6>', '[adv] Compression method', (v)=>Number(v), 4)
    .option('--preset <name>', '[adv] cwebp preset', 'default')
    .option('--no-sharp-yuv', '[adv] Disable -sharp_yuv for cwebp')
    .option('--no-af', '[adv] Disable -af for cwebp')
    .option('--alpha-q <0-100>', '[adv] Alpha quality', (v)=>Number(v), 100)
    .option('--loop <n>', '[adv] Loop count (0=infinite). Omit to keep original', (v)=>v)
    .option('--bgcolor <A,R,G,B>', '[adv] Background color (e.g. 255,255,255,255)')
    .option('--keep-metadata', '[adv] Keep ICC/EXIF/XMP metadata', false)
    .option('--default-duration <ms>', '[adv] Default frame duration when unknown', (v)=>Number(v), 100)
    .option('--concurrency <n>', '[adv] Parallel encodes', (v)=>Number(v))
    .option('--force', 'Overwrite output if exists', false)
    .option('--dry-run', 'Show actions without writing files', false)
    .option('--skip-install', 'Skip auto-install of libwebp tools on macOS', false)
    .option('--log-level <level>', 'Log level: debug|info|warn|error', 'info')
    .option('--silent', 'Silent mode', false)
    .action(async (inputArg, opts) => {
      const input = opts.input || inputArg;
      if (!input) {
        process.stderr.write('必须提供输入文件\n');
        process.exit(1);
      }

      // profile 映射
      const profile = String(opts.profile || 'balanced').toLowerCase();
      let mapped = { quality: opts.quality, method: 4, preset: 'default', sharpYUV: true, autoFilter: true, alphaQuality: 100 };
      switch (profile) {
        case 'small':
          mapped = { ...mapped, quality: Math.min(opts.quality ?? 80, 75), method: 6, preset: 'photo' };
          break;
        case 'best':
          mapped = { ...mapped, quality: Math.max(opts.quality ?? 80, 90), method: 5, preset: 'picture' };
          break;
        case 'balanced':
        default:
          mapped = { ...mapped, quality: opts.quality ?? 80, method: 4, preset: 'default' };
          break;
      }

      const effectiveQuality = mapped.quality;
      const effectiveMethod = mapped.method;
      const effectivePreset = mapped.preset;

      await compressAnimatedWebP({
        input,
        output: opts.output,
        quality: Number.isFinite(effectiveQuality) ? effectiveQuality : 80,
        method: Number.isFinite(effectiveMethod) ? effectiveMethod : 4,
        preset: typeof effectivePreset === 'string' ? effectivePreset : 'default',
        sharpYUV: opts.sharpYuv !== false,
        autoFilter: opts.af !== false,
        alphaQuality: Number.isFinite(opts.alphaQ) ? opts.alphaQ : 100,
        lossless: !!opts.lossless,
        loop: typeof opts.loop === 'undefined' ? null : opts.loop,
        bgcolor: opts.bgcolor || null,
        keepMetadata: !!opts.keepMetadata,
        defaultDuration: opts.defaultDuration,
        concurrency: typeof opts.concurrency === 'number' && !Number.isNaN(opts.concurrency) ? opts.concurrency : undefined,
        force: !!opts.force,
        dryRun: !!opts.dryRun,
        skipInstall: !!opts.skipInstall,
        logLevel: opts.logLevel,
        silent: !!opts.silent,
      });
    });

  /* c8 ignore next */
  return program.parseAsync(process.argv);
}
