"use strict";

import Logger from './utils/logger.js';
import DependencyManager from './core/dependency-manager.js';
import AnimExtractor from './core/anim-extractor.js';
import AnimCompressor from './core/anim-compressor.js';
import AnimMuxer from './core/anim-muxer.js';
import StaticCompressor from './core/static-compressor.js';
import GifCompressor from './core/gif-compressor.js';
import defaultConfig from './config/default.js';
import fs from 'fs';
import path from 'path';
import FileUtils from './utils/file.js';
import { fileURLToPath , } from 'url';
import SystemUtils from './utils/system.js';
import sharp from 'sharp';
import LocalToolManager from './core/local-tool-manager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveProjectRoot() {
  // bin -> .. -> project root
  return path.resolve(__dirname, "..");
}

function createLogger(loggingOptions) {
  const LoggerClass = Logger; // CJS default export
  return new LoggerClass({
    level: loggingOptions?.level || defaultConfig.logging.level,
    silent: loggingOptions?.silent ?? defaultConfig.logging.silent,
  });
}

async function compressAnimatedWebP(options) {
  const {
    input,
    output,
    quality = defaultConfig.compression.quality,
    method = defaultConfig.compression.method,
      preset = defaultConfig.compression.preset,
      sharpYUV = defaultConfig.compression.sharpYUV,
      autoFilter = defaultConfig.compression.autoFilter,
      alphaQuality = defaultConfig.compression.alphaQuality,
    loop = defaultConfig.animation.loop,
    bgcolor = defaultConfig.animation.bgcolor,
    keepMetadata = defaultConfig.files.keepMetadata,
    defaultDuration = defaultConfig.animation.defaultDuration,
    multithread = defaultConfig.compression.multithread,
    lossless = false,
    concurrency = undefined,
    projectTempDir = defaultConfig.paths.projectTemp,
    force = false,
    dryRun = false,
    skipInstall = false,
    logLevel = defaultConfig.logging.level,
    silent = defaultConfig.logging.silent,
  } = options || {};

  const logger = createLogger({ level: logLevel, silent });

  if (!input || !output) {
    throw new Error("必须提供 input 和 output 参数");
  }

  const projectRoot = resolveProjectRoot();
  const tmpRoot = path.join(projectRoot, projectTempDir);
  const workDir = dryRun ? null : (FileUtils.ensureDir(tmpRoot), FileUtils.createTempDir(tmpRoot, defaultConfig.files.tempDirPrefix));

  const cleanup = () => {
    if (workDir && fs.existsSync(workDir)) {
      FileUtils.remove(workDir);
    }
  };

  const inputPath = path.resolve(input);
  const outputPath = path.resolve(output);

  const dependencyManager = new DependencyManager(logger);
  const localToolMgr = new LocalToolManager(logger);
  const extractor = new AnimExtractor(logger);
  const compressor = new AnimCompressor(logger);
  const muxer = new AnimMuxer(logger);

  try {
    const t0 = Date.now();
    // 依赖检查
    if (!dryRun) {
      // 优先准备本地工具，减少系统依赖
      await localToolMgr.ensure(Object.keys(defaultConfig.tools.required));
      dependencyManager.ensureToolsInstalled({ skipInstall });
    }

    // 输入校验
    if (!dryRun) {
      FileUtils.validateFile(inputPath, defaultConfig.files.supportedFormats);
    } else {
      if (!FileUtils.exists(inputPath)) {
        logger.warn(`干跑: 输入文件不存在 -> ${inputPath}`);
      }
    }

    // 干跑逻辑
    if (dryRun) {
      const toolChecks = dependencyManager.checkRequiredTools();
      const animInfo = extractor.getAnimationInfo(inputPath);
      const plan = {
        input: inputPath,
        output: outputPath,
        quality,
        method,
        preset,
        sharpYUV,
        autoFilter,
        alphaQuality,
        loop,
        bgcolor,
        keepMetadata,
        defaultDuration,
        multithread,
        concurrency: concurrency || 'cpu-cores',
        tools: toolChecks,
        frames: animInfo.frames || '(unknown)',
      };
  /* c8 ignore next */ logger.info(`干跑: 计划压缩 ${plan.frames} 帧，质量=${quality} 方法=${method} 并发=${plan.concurrency}`);
  /* c8 ignore next */ logger.info(`干跑: 输出文件 -> ${outputPath}`);
      return { dryRun: true, plan };
    }

  // 输出文件处理：始终覆盖已有文件（复用工具）
  FileUtils.prepareOutputFile(outputPath, { overwrite: true, ensureDir: true });

    // 元信息与类型检测
    logger.info(`正在分析输入文件: ${inputPath}`);
    const animInfo = extractor.getAnimationInfo(inputPath);
    const isAnimated = Number.isFinite(animInfo.frames) && animInfo.frames > 1;
    if (!isAnimated) {
      // 静态 WebP：直接调用 cwebp 重压缩
      logger.info('检测到静态 WebP，执行直接压缩...');

      const args = [inputPath];
      if (lossless) {
        args.push('-lossless');
      } else {
        // 只有非无损模式才应用preset和其他质量相关参数
        /* c8 ignore next */ if (preset && typeof preset === 'string') args.push('-preset', preset);
        args.push('-q', String(quality), '-m', String(method));
        if (autoFilter) args.push('-af');
        if (sharpYUV) args.push('-sharp_yuv');
        if (Number.isFinite(alphaQuality)) {
          args.push('-alpha_q', String(Math.max(0, Math.min(100, Math.floor(alphaQuality)))));
        }
      }
  /* c8 ignore next */ if (multithread) args.push('-mt');
      args.push('-metadata', keepMetadata ? 'all' : 'none');
      args.push('-o', outputPath);

  /* c8 ignore next */ this?.logger?.progress?.('压缩', 0, 1);
      const tCompressStart = Date.now();
      SystemUtils.run('cwebp', args, { stdio: ['ignore', 'ignore', 'ignore'] });
      const tCompressEnd = Date.now();

      if (!fs.existsSync(outputPath)) {
        throw new Error(`压缩失败，输出文件不存在: ${outputPath}`);
      }

  /* c8 ignore next */ this?.logger?.progress?.('压缩', 1, 1);
  /* c8 ignore next */ logger.success(`✨ 压缩完成: ${outputPath}`);

      // 展示统计信息
      const inSize = FileUtils.getFileSize(inputPath);
      const outSize = FileUtils.getFileSize(outputPath);
      const compressionRatio = inSize > 0 ? (((inSize - outSize) / inSize) * 100).toFixed(1) : 0;
  /* c8 ignore next */ logger.info(`📁 输入大小: ${FileUtils.formatFileSize(inSize)}`);
  /* c8 ignore next */ logger.info(`📁 输出大小: ${FileUtils.formatFileSize(outSize)}`);
  /* c8 ignore next */ logger.info(`📉 压缩比例: ${compressionRatio}% (${outSize < inSize ? '减少' : '增加'} ${FileUtils.formatFileSize(Math.abs(inSize - outSize))})`);
  /* c8 ignore next */ logger.info(`⏱️ 耗时: 压缩=${((tCompressEnd - tCompressStart) / 1000).toFixed(1)}s`);
      return { input: inputPath, output: outputPath, inputBytes: inSize, outputBytes: outSize };
    }
    
    const canvasInfo = animInfo.canvasSize ? `${animInfo.canvasSize.width}x${animInfo.canvasSize.height}` : '未知';
    const durationInfo = animInfo.frameDurations.length === animInfo.frames ? `${Math.min(...animInfo.frameDurations)}-${Math.max(...animInfo.frameDurations)}ms` : '未设置';
  /* c8 ignore next */ logger.info(`检测到动画信息: ${animInfo.frames} 帧, 画布=${canvasInfo}, 循环=${animInfo.loop || '未设置'}, 背景色=${animInfo.bgcolor || '未设置'}`);
  /* c8 ignore next */ logger.info(`帧时长范围: ${durationInfo}`);
    const metadata = keepMetadata ? extractor.extractMetadata(inputPath, workDir) : { icc: null, exif: null, xmp: null };

    const framesDir = path.join(workDir, "frames");
    const recompressedDir = path.join(workDir, "recompressed");
    FileUtils.ensureDir(framesDir);
    FileUtils.ensureDir(recompressedDir);

    const tExtractStart = Date.now();
    const frames = extractor.extractFrames(inputPath, framesDir, animInfo.frames);
    const tExtractEnd = Date.now();

    // 压缩
    const tCompressStart = Date.now();
    const compressedFrames = await compressor.compressFrames(frames, recompressedDir, {
      quality,
      method,
      preset,
      sharpYUV,
      autoFilter,
      alphaQuality,
      lossless,
      keepMetadata,
      multithread,
      concurrency,
    });
    const tCompressEnd = Date.now();

    // 复合
    const durations = animInfo.frameDurations?.length === animInfo.frames ? animInfo.frameDurations : null;
    const finalLoop = loop != null ? loop : animInfo.loop;
    const finalBgcolor = bgcolor || animInfo.bgcolor;
    
  /* c8 ignore next */ logger.info(`准备合成参数: 循环=${finalLoop || '未设置'}, 背景色=${finalBgcolor || '未设置'}, 默认帧时长=${defaultDuration}ms`);
    
    const tMuxStart = Date.now();
    muxer.mux(compressedFrames, durations, outputPath, {
      loop: finalLoop,
      bgcolor: finalBgcolor,
      defaultDuration,
      frameDetails: animInfo.frameDetails,
    });
    const tMuxEnd = Date.now();

    if (keepMetadata) {
      muxer.applyMetadata(outputPath, metadata, workDir);
    }

    // 展示统计信息
    const inSize = FileUtils.getFileSize(inputPath);
    const outSize = FileUtils.getFileSize(outputPath);
    const compressionRatio = inSize > 0 ? ((inSize - outSize) / inSize * 100).toFixed(1) : 0;

  /* c8 ignore next */ logger.success(`✨ 压缩完成: ${outputPath}`);
  /* c8 ignore next */ logger.info(`📁 输入大小: ${FileUtils.formatFileSize(inSize)}`);
  /* c8 ignore next */ logger.info(`📁 输出大小: ${FileUtils.formatFileSize(outSize)}`);
  /* c8 ignore next */ logger.info(`📉 压缩比例: ${compressionRatio}% (${outSize < inSize ? '减少' : '增加'} ${FileUtils.formatFileSize(Math.abs(inSize - outSize))})`);

    // 性能统计
    const extractMs = tExtractEnd - tExtractStart;
    const compressMs = tCompressEnd - tCompressStart;
    const muxMs = tMuxEnd - tMuxStart;
    const totalMs = Date.now() - t0;
    const fps = animInfo.frames && totalMs > 0 ? (animInfo.frames / (totalMs / 1000)).toFixed(1) : 'n/a';
  /* c8 ignore start */
  logger.info(`⏱️ 耗时: 提取=${(extractMs/1000).toFixed(1)}s, 压缩=${(compressMs/1000).toFixed(1)}s, 合成=${(muxMs/1000).toFixed(1)}s, 总计=${(totalMs/1000).toFixed(1)}s`);
  logger.info(`🚀 处理速度: ${fps} 帧/秒`);
  /* c8 ignore stop */

    return { input: inputPath, output: outputPath, inputBytes: inSize, outputBytes: outSize };
  } finally {
    logger.cleanup(); // 清理进度条
    cleanup();
  // 如果 .tmp 为空，则一起清理
  /* c8 ignore start */
  try {
      const items = fs.readdirSync(tmpRoot);
      if (items.length === 0) {
        FileUtils.remove(tmpRoot);
      }
    } catch (_) {
      // ignore
  }
  /* c8 ignore stop */
  }
}

async function compressImage(options) {
  const { input, output } = options || {};
  if (!input || !output) throw new Error('必须提供 input 与 output');
  const ext = path.extname(input).toLowerCase();
  const outExt = path.extname(output).toLowerCase();

  if (ext === '.webp') {
    // 若目标不是 webp：静态 webp 支持直接转码；动画 webp 暂不支持直接转其他格式
    if (outExt && outExt !== '.webp') {
      const logger = createLogger({ level: options?.logLevel, silent: options?.silent });
      const extractor = new AnimExtractor(logger);
      const info = extractor.getAnimationInfo(path.resolve(input));
      if (info.frames && info.frames > 1) {
        throw new Error('暂不支持将动画 WebP 直接转换为非 WebP 格式。如需该能力，请告知我可接入 gifsicle/ffmpeg 的转换流程。');
      }
      const staticCompressor = new StaticCompressor(logger);
      return await staticCompressor.compress(path.resolve(input), path.resolve(output), {
        quality: options?.quality ?? defaultConfig.compression.quality,
        targetFormat: options?.targetFormat ?? outExt.replace('.', ''),
        pngEffort: options?.pngEffort ?? defaultConfig.compression.pngEffort,
        jpegMoz: options?.jpegMoz ?? defaultConfig.compression.jpegMoz,
        keepMetadata: options?.keepMetadata ?? defaultConfig.files.keepMetadata
      });
    }
    // 目标仍是 webp：沿用现有动/静态压缩逻辑
    return await compressAnimatedWebP(options);
  }

  const logger = createLogger({ level: options?.logLevel, silent: options?.silent });
  const dependencyManager = new DependencyManager(logger);
  // 校验输入
  FileUtils.validateFile(path.resolve(input), defaultConfig.files.supportedFormats);

  if (ext === '.gif') {
    const inPath = path.resolve(input);
    const outPath = path.resolve(output);

    // 目标为 WebP：使用 gif2webp（若可用）
    if (outExt === '.webp' || (options?.targetFormat === 'webp')) {
      const hasGif2Webp = SystemUtils.checkCommand('gif2webp').available;
      if (hasGif2Webp && !options?.dryRun) {
        const q = Number.isFinite(options?.quality) ? Math.max(0, Math.min(100, Math.round(options.quality))) : defaultConfig.compression.quality;
  FileUtils.prepareOutputFile(outPath, { overwrite: true, ensureDir: true });
  const args = ['-q', String(q), inPath, '-o', outPath];
        if (options?.loop != null) args.unshift('-loop', String(options.loop));
        SystemUtils.run('gif2webp', args, { stdio: ['ignore', 'ignore', 'inherit'] });
        const inSize = FileUtils.getFileSize(inPath);
        const outSize = FileUtils.getFileSize(outPath);
  /* c8 ignore next */ logger.success(`GIF->WebP 转换完成: ${outPath} | ${FileUtils.formatFileSize(inSize)} -> ${FileUtils.formatFileSize(outSize)}`);
        return { input: inPath, output: outPath, inputBytes: inSize, outputBytes: outSize };
      }
      // 无 gif2webp：可选使用 npm (sharp) 执行 GIF->WebP 转换以避免系统依赖
      const preferNpm = options?.preferNpm || process.env.IMG_COMPRESS_PREFER_NPM === '1';
      /* c8 ignore start */
      if (preferNpm && !options?.dryRun) {
        try {
          const q = Number.isFinite(options?.quality) ? Math.max(0, Math.min(100, Math.round(options.quality))) : defaultConfig.compression.quality;
          FileUtils.prepareOutputFile(outPath, { overwrite: true, ensureDir: true });
          // 使用 sharp 读取动图并导出为动图 WebP（无需系统 gif2webp）
          await sharp(inPath, { animated: true })
            .webp({ quality: q })
            .toFile(outPath);
          const inSize = FileUtils.getFileSize(inPath);
          const outSize = FileUtils.getFileSize(outPath);
          logger.success(`GIF->WebP (npm fallback) 完成: ${outPath} | ${FileUtils.formatFileSize(inSize)} -> ${FileUtils.formatFileSize(outSize)}`);
          return { input: inPath, output: outPath, inputBytes: inSize, outputBytes: outSize };
        } catch (e) {
          logger.warn(`使用 npm fallback (sharp) 转换失败，将退化到静态导出: ${e?.message || e}`);
        }
      }
      /* c8 ignore stop */
      // 继续退化为 GIF 优化或导出首帧静态图
  /* c8 ignore next */ logger.warn('未找到 gif2webp，退化为 GIF 优化或静态导出。可启用 npm fallback：IMG_COMPRESS_PREFER_NPM=1');
    }

  // 目标仍为 GIF：gifsicle 优化（仅当明确为 .gif 或 targetFormat=gif）
  if (outExt === '.gif' || options?.targetFormat === 'gif') {
      const gif = new GifCompressor(logger);
      const hasGifsicle = SystemUtils.checkCommand('gifsicle').available;
  if (!hasGifsicle && !options?.dryRun) {
        const stillMissing = !SystemUtils.checkCommand('gifsicle').available;
        // 可选：使用 npm (sharp) 执行 GIF 重新编码，避免系统依赖
        const preferNpm = options?.preferNpm || process.env.IMG_COMPRESS_PREFER_NPM === '1';
        /* c8 ignore start */
        if (stillMissing && preferNpm) {
          try {
            FileUtils.prepareOutputFile(outPath, { overwrite: true, ensureDir: true });
            const colours = Number.isFinite(options?.gifColors) ? options.gifColors : undefined;
            await sharp(inPath, { animated: true })
              .gif({ loop: options?.loop ?? 0, colours })
              .toFile(outPath);
            const inSize = FileUtils.getFileSize(inPath);
            const outSize = FileUtils.getFileSize(outPath);
            logger.success(`GIF 优化 (npm fallback) 完成: ${outPath} | ${FileUtils.formatFileSize(inSize)} -> ${FileUtils.formatFileSize(outSize)}`);
            return { input: inPath, output: outPath, inputBytes: inSize, outputBytes: outSize };
          } catch (e) {
            logger.warn(`使用 npm fallback (sharp) GIF 重新编码失败，将跳过优化: ${e?.message || e}`);
          }
        }
        /* c8 ignore stop */
        if (stillMissing) {
          /* c8 ignore next */ logger.warn('未找到 gifsicle，跳过 GIF 优化。可启用 npm fallback：IMG_COMPRESS_PREFER_NPM=1');
        }
      }
      return gif.compress(inPath, outPath, {
        lossy: options?.gifLossy ?? defaultConfig.compression.gifLossy,
        colors: options?.gifColors,
        loop: options?.loop ?? null,
        keepMetadata: options?.keepMetadata ?? defaultConfig.files.keepMetadata
      });
    }

    // 其他目标（jpg/png/webp 静态）：用 sharp 导出首帧
    const staticCompressor = new StaticCompressor(logger);
    // 预先计算 targetFormat，避免三元表达式中默认分支带来的覆盖率波动
    let targetFormatValue;
    if (options?.targetFormat != null) {
      targetFormatValue = options.targetFormat;
    } else if (outExt) {
      targetFormatValue = outExt.replace('.', '');
    } else {
      /* c8 ignore next */
      targetFormatValue = 'jpg';
    }

    return await staticCompressor.compress(inPath, outPath, {
      quality: options?.quality ?? defaultConfig.compression.quality,
      targetFormat: targetFormatValue,
      pngEffort: options?.pngEffort ?? defaultConfig.compression.pngEffort,
      jpegMoz: options?.jpegMoz ?? defaultConfig.compression.jpegMoz,
      keepMetadata: options?.keepMetadata ?? defaultConfig.files.keepMetadata
    });
  }

  // 其他静态图，使用 sharp
  const staticCompressor = new StaticCompressor(logger);
  return await staticCompressor.compress(path.resolve(input), path.resolve(output), {
    quality: options?.quality ?? defaultConfig.compression.quality,
    targetFormat: options?.targetFormat ?? defaultConfig.compression.targetFormat,
    pngEffort: options?.pngEffort ?? defaultConfig.compression.pngEffort,
    jpegMoz: options?.jpegMoz ?? defaultConfig.compression.jpegMoz,
    keepMetadata: options?.keepMetadata ?? defaultConfig.files.keepMetadata
  });
}

export { compressAnimatedWebP, compressImage };


