"use strict";

import SystemUtils from '../utils/system.js';
import FileUtils from '../utils/file.js';
import fs from 'fs';
import path from 'path';

class AnimExtractor {
  /**
   * @param {import('../utils/logger')} logger
   */
  constructor(logger) {
    this.logger = logger;
  }

  getAnimationInfo(inputPath) {
    const info = { frames: 0, loop: null, bgcolor: null, frameDurations: [], canvasSize: null, frameDetails: [] };
    const res = SystemUtils.run("webpmux", ["-info", inputPath], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], throwOnError: false });
    if (res.status !== 0) return info;
    const out = (res.stdout || "") + "\n" + (res.stderr || "");

    // 解析 Canvas 尺寸
    const canvasMatch = out.match(/Canvas size:\s*(\d+)\s*x\s*(\d+)/i);
  /* c8 ignore next */ if (canvasMatch) {
      info.canvasSize = { width: Number(canvasMatch[1]), height: Number(canvasMatch[2]) };
    }

    const frameMatch = out.match(/Number of frames\s*:\s*(\d+)/i);
  /* c8 ignore next */ if (frameMatch) info.frames = Number(frameMatch[1]);

    const loopMatch = out.match(/Loop count\s*:\s*(\d+)/i);
  /* c8 ignore next */ if (loopMatch) info.loop = loopMatch[1];

    // 背景色解析：兼容 '0xAARRGGBB' 或 'R,G,B,A'
    let parsedBg = null;
  const bgLine = out.match(/Background color\s*:\s*([^\n\r]+)/i);
    if (bgLine && bgLine[1]) {
      const raw = bgLine[1].trim();
      const hex = raw.match(/0x([0-9a-fA-F]{8})/);
      if (hex) {
        const v = parseInt(hex[1], 16) >>> 0;
        const a = (v >>> 24) & 0xff;
        const r = (v >>> 16) & 0xff;
        const g = (v >>> 8) & 0xff;
        const b = v & 0xff;
        parsedBg = `${r},${g},${b},${a}`;
      } else if (/^\d{1,3}(,\d{1,3}){3}$/.test(raw)) {
        parsedBg = raw;
      }
    }
    info.bgcolor = parsedBg;

    // 解析逐帧详细信息：包括时长、偏移、处理方式
    // 格式: "  1:   268   392   yes        2       10       33 background    no      66794    lossless"
    //       序号: 宽度  高度  透明度    x偏移   y偏移    时长  处理方式     混合   大小     压缩
    const frameLines = out.split('\n').filter(line => /^\s*\d+:/.test(line));
    info.frameDurations = [];
    info.frameDetails = frameLines.map((line, index) => {
      const parts = line.trim().split(/\s+/);
      const duration = parts[6] && /^\d+$/.test(parts[6]) ? Number(parts[6]) : 100;
      const xOffset = parts[4] && /^\d+$/.test(parts[4]) ? Number(parts[4]) : 0;
      const yOffset = parts[5] && /^\d+$/.test(parts[5]) ? Number(parts[5]) : 0;
      const dispose = parts[7] || 'none';
      const blend = parts[8] === 'yes' ? '+b' : '-b';
      
      info.frameDurations.push(duration);
      
      return {
        index: index + 1,
        width: Number(parts[1]) || 0,
        height: Number(parts[2]) || 0,
        xOffset,
        yOffset,
        duration,
        dispose,
        blend
      };
    });

    return info;
  }

  extractMetadata(inputPath, workDir) {
    const icc = path.join(workDir, "meta.icc");
    const exif = path.join(workDir, "meta.exif");
    const xmp = path.join(workDir, "meta.xmp");

    SystemUtils.run("webpmux", ["-get", "icc", inputPath, "-o", icc], { throwOnError: false, stdio: "ignore" });
    SystemUtils.run("webpmux", ["-get", "exif", inputPath, "-o", exif], { throwOnError: false, stdio: "ignore" });
    SystemUtils.run("webpmux", ["-get", "xmp", inputPath, "-o", xmp], { throwOnError: false, stdio: "ignore" });

    return {
      icc: fs.existsSync(icc) && fs.statSync(icc).size > 0 ? icc : null,
      exif: fs.existsSync(exif) && fs.statSync(exif).size > 0 ? exif : null,
      xmp: fs.existsSync(xmp) && fs.statSync(xmp).size > 0 ? xmp : null,
    };
  }

  extractFrames(inputPath, framesDir, frameCount) {
    FileUtils.ensureDir(framesDir);
    const frames = [];
  /* c8 ignore next */ this.logger.info(`正在提取 ${frameCount} 个帧...`);
    
    for (let i = 1; i <= frameCount; i++) {
      const frameOut = path.join(framesDir, `frame_${i}.webp`);
      // 静默提取帧，避免输出混乱
      SystemUtils.run("webpmux", ["-get", "frame", String(i), inputPath, "-o", frameOut], { 
        stdio: ["ignore", "ignore", "ignore"] 
      });
      if (!fs.existsSync(frameOut)) {
        throw new Error(`提取第 ${i} 帧失败: ${frameOut}`);
      }
      frames.push(frameOut);
  /* c8 ignore next */ this.logger.progress("提取帧", i, frameCount);
    }
    
  /* c8 ignore next */ this.logger.success(`成功提取 ${frameCount} 个帧`);
    return frames;
  }
}

export default AnimExtractor;


