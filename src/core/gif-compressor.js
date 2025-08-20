"use strict";

import fs from 'fs';
import path from 'path';
import SystemUtils from '../utils/system.js';
import FileUtils from '../utils/file.js';

class GifCompressor {
  /**
   * @param {import('../utils/logger')} logger
   */
  constructor(logger) {
    this.logger = logger;
  }

  /**
   * 使用 gifsicle 对 GIF 动图或静态图进行有损/无损优化。
   * options:
   * - lossy (number) 0-200+ 强度
   * - colors (number) 2-256 颜色数
   * - loop (number|null)
   * - keepMetadata (boolean)
   */
  compress(inputPath, outputPath, options = {}) {
    const { lossy = 40, colors, loop = null, keepMetadata = false } = options;

    const args = ['-O3']; // 最高优化
    if (Number.isFinite(lossy) && lossy > 0) args.push(`--lossy=${Math.max(5, Math.round(lossy))}`);
    if (Number.isFinite(colors) && colors > 1) args.push(`--colors`, String(Math.min(256, Math.max(2, Math.round(colors)))));
    if (loop != null) args.push(`--loopcount=${loop}`);
    if (!keepMetadata) args.push('--no-comments', '--no-extensions', '--no-extensions');

    args.push(inputPath, '-o', outputPath);

  this.logger.info(`GIF 压缩: ${path.basename(inputPath)} -> ${path.basename(outputPath)} (lossy=${lossy}${colors?`, colors=${colors}`:''})`);
  FileUtils.prepareOutputFile(outputPath, { overwrite: true, ensureDir: true });
    const res = SystemUtils.run('gifsicle', args, { stdio: ['ignore', 'ignore', 'inherit'], throwOnError: false });
    if (res.status !== 0) {
      throw new Error(`gifsicle 执行失败。请将 gifsicle 放到 .tools/bin/ 或安装 npm 包 gifsicle 并启用本地解析`);
    }

    const inSize = FileUtils.getFileSize(inputPath);
    const outSize = FileUtils.getFileSize(outputPath);
  const ratio = inSize > 0 ? (((inSize - outSize) / inSize) * 100).toFixed(1) : /* c8 ignore next */ 0;
    this.logger.success(`GIF 压缩完成: ${outputPath} | ${FileUtils.formatFileSize(inSize)} -> ${FileUtils.formatFileSize(outSize)} (${ratio}%)`);

    return { input: inputPath, output: outputPath, inputBytes: inSize, outputBytes: outSize };
  }
}

export default GifCompressor;
