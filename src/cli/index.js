#!/usr/bin/env node
"use strict";

import { Command } from 'commander';
import chalk from 'chalk';
import path from 'path';
import pkg from '../../package.json' with { type: 'json' };
import { compressImage } from '../index.js';

export async function handleAction(inputArg, opts) {
  const input = opts.input || inputArg;
  if (!input) {
    process.stderr.write("必须提供输入文件\n");
    process.exit(1);
  }

  const p = inputArg || opts.input;
  const output = opts.output || (() => {
    if (!p) return 'compressed.out';
    const dir = path.dirname(p);
    const ext = path.extname(p);
    const name = path.basename(p, ext);
    return path.join(dir, `${name}.compressed${ext || ''}`);
  })();

  await compressImage({
    input,
    output,
    quality: opts.quality,
    targetFormat: opts.targetFormat,
    pngEffort: opts.pngEffort,
    jpegMoz: opts.mozjpeg !== false,
    gifLossy: opts.gifLossy,
    gifColors: opts.gifColors,
    keepMetadata: !!opts.keepMetadata,
    force: !!opts.force,
    dryRun: !!opts.dryRun,
    skipInstall: !!opts.skipInstall,
    logLevel: opts.logLevel,
    silent: !!opts.silent
  });
}

export default function run(parseNow = true) {
  const program = new Command();

  // 通用图像压缩命令（默认）
  program
    .name("img-compress")
    .description("通用图片压缩：支持 jpg/png/bmp/gif/webp（动静态）")
    .version(pkg.version)
    .argument("[input]", "输入文件路径")
    .option("-i, --input <file>", "输入文件")
    .option("-o, --output <file>", "输出文件")
    .option("-q, --quality <0-100>", "质量（静态与 webp 编码）", (v) => Number(v))
    .option("--target-format <fmt>", "输出格式 same|auto|jpg|png|webp|gif", "same")
    .option("--png-effort <1-10>", "PNG 压缩强度", (v)=>Number(v))
    .option("--no-mozjpeg", "禁用 mozjpeg（JPEG 编码）")
    .option("--gif-lossy <n>", "GIF 有损强度 0-200+", (v)=>Number(v))
    .option("--gif-colors <n>", "GIF 颜色数 2-256", (v)=>Number(v))
    .option("--keep-metadata", "保留元数据", false)
    .option("--force", "覆盖输出", false)
    .option("--dry-run", "演示模式，不写文件", false)
    .option("--skip-install", "跳过自动安装工具", false)
    .option("--log-level <level>", "日志级别: debug|info|warn|error", "info")
    .option("--silent", "静默模式", false)
  .action(handleAction);

  program.addHelpText('after', '\n也可使用命令 webp-anim-compress 仅针对 WebP。');

  if (parseNow) {
  // help 输出在不同平台行为略有差异，忽略覆盖细节
  /* c8 ignore next */
  program.parse(process.argv);
  }
  return program;
}
 


