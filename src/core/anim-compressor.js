"use strict";

import SystemUtils from '../utils/system.js';
import FileUtils from '../utils/file.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

class AnimCompressor {
  /**
   * @param {import('../utils/logger')} logger
   */
  constructor(logger) {
    this.logger = logger;
  }

  async compressFrames(frames, outputDir, options) {
    const {
      quality = 80,
      method = 4,
      keepMetadata = false,
      multithread = true,
      concurrency,
      preset = 'default',
      sharpYUV = true,
      autoFilter = true,
      alphaQuality = 100,
      lossless = false
    } = options || {};
    FileUtils.ensureDir(outputDir);
    const outputs = new Array(frames.length);
    let completedCount = 0;

    const maxConcurrency = Math.max(
      1,
      Number.isFinite(concurrency) && concurrency > 0
        ? Math.floor(concurrency)
        : os.cpus().length
    );

    this.logger.info(`开始压缩 ${frames.length} 个帧 (质量=${quality}, 方法=${method}, 并发=${maxConcurrency})...`);

    const runOne = async (index) => {
      const framePath = frames[index];
      const out = path.join(outputDir, `frame_${index + 1}.webp`);
      const args = [framePath];
      if (lossless) {
        args.push("-lossless");
      } else {
        args.push("-q", String(quality), "-m", String(method));
        if (autoFilter) args.push("-af");
        if (sharpYUV) args.push("-sharp_yuv");
        if (Number.isFinite(alphaQuality)) {
          args.push("-alpha_q", String(Math.max(0, Math.min(100, Math.floor(alphaQuality)))));
        }
      }
  /* c8 ignore next */
  if (preset && typeof preset === 'string') {
        args.push("-preset", preset);
      }
  /* c8 ignore next */ if (multithread) args.push("-mt");
  /* c8 ignore next */ if (!keepMetadata) args.push("-metadata", "none");
      args.push("-o", out);
      
      // 静默压缩，避免输出混乱
      await SystemUtils.runAsync("cwebp", args, { 
        stdio: ["ignore", "ignore", "ignore"] 
      });
      
      // 验证输出文件是否存在
      if (!fs.existsSync(out)) {
        throw new Error(`压缩第 ${index + 1} 帧失败: ${out}`);
      }
      
      completedCount += 1;
  /* c8 ignore next */ this.logger.progress("压缩帧", completedCount, frames.length);
      outputs[index] = out;
    };

    // 使用固定数量的 worker，避免保留所有 Promise 造成内存占用
    let nextIndex = 0;
    const totalTasks = frames.length;
    const workersCount = Math.min(maxConcurrency, totalTasks);

    const worker = async () => {
      while (true) {
        const current = nextIndex++;
        if (current >= totalTasks) break;
        await runOne(current);
      }
    };

    const workers = Array.from({ length: workersCount }, () => worker());
    await Promise.all(workers);

  /* c8 ignore next */ this.logger.success(`压缩完成，共处理 ${frames.length} 个帧`);
    return outputs;
  }
}

export default AnimCompressor;


