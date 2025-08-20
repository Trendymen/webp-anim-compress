"use strict";

import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import FileUtils from '../utils/file.js';

class StaticCompressor {
  /**
   * @param {import('../utils/logger')} logger
   */
  constructor(logger) {
    this.logger = logger;
  }

  /**
   * Compress a static image (jpg/png/webp/bmp) to the desired format.
   * options:
   * - quality (0-100)
   * - targetFormat: 'same'|'auto'|'jpg'|'png'|'webp'
   * - pngEffort (1-10)
   * - jpegMoz (boolean)
   * - keepMetadata (boolean)
   */
  async compress(inputPath, outputPath, options = {}) {
    const {
      quality = 80,
      targetFormat = 'same',
      pngEffort = 7,
      jpegMoz = true,
      keepMetadata = false
    } = options;

    const inExt = path.extname(inputPath).toLowerCase();
    const outExt = path.extname(outputPath).toLowerCase();

    const pipeline = sharp(inputPath, { unrestricted: true });
    if (!keepMetadata) pipeline.withMetadata({ exif: undefined, icc: undefined, xmp: undefined });
    else pipeline.withMetadata();

    const toFmt = (fmt) => {
      switch (fmt) {
        case 'jpg':
        case 'jpeg':
          return pipeline.jpeg({ quality: Math.max(1, Math.min(100, quality)), mozjpeg: !!jpegMoz });
        case 'png':
          return pipeline.png({ quality: Math.max(0, Math.min(100, quality)), compressionLevel: Math.max(0, Math.min(9, Math.round(pngEffort * 0.9))) });
        case 'webp':
          return pipeline.webp({ quality: Math.max(1, Math.min(100, quality)) });
        case 'avif':
          return pipeline.avif({ quality: Math.max(1, Math.min(100, quality)) });
        default:
          /* c8 ignore next */
          return pipeline.webp({ quality: Math.max(1, Math.min(100, quality)) });
      }
    };

    let fmt = targetFormat;
    if (fmt === 'same') {
      fmt = outExt.replace('.', '') || inExt.replace('.', '');
      if (fmt === 'bmp') fmt = 'jpg'; // BMP 默认转为 JPG 以达到压缩目的
    }
    if (fmt === 'auto') {
      // 简单 heuristic：有透明通道 -> webp；否则 jpg
      const meta = await sharp(inputPath).metadata();
      fmt = meta.hasAlpha ? 'webp' : 'jpg';
    }

  this.logger.info(`静态图压缩: ${path.basename(inputPath)} -> ${path.basename(outputPath)} (fmt=${fmt}, q=${quality})`);
  FileUtils.prepareOutputFile(outputPath, { overwrite: true, ensureDir: true });
    await toFmt(fmt).toFile(outputPath);

    // 报告
    const inSize = FileUtils.getFileSize(inputPath);
    const outSize = FileUtils.getFileSize(outputPath);
    const ratio = inSize > 0 ? (((inSize - outSize) / inSize) * 100).toFixed(1) : 0;
    this.logger.success(`静态图压缩完成: ${outputPath} | ${FileUtils.formatFileSize(inSize)} -> ${FileUtils.formatFileSize(outSize)} (${ratio}%)`);

    return { input: inputPath, output: outputPath, inputBytes: inSize, outputBytes: outSize };
  }
}

export default StaticCompressor;
