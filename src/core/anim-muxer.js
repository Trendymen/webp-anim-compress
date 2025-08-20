"use strict";

import SystemUtils from '../utils/system.js';
import FileUtils from '../utils/file.js';
import fs from 'fs';
import path from 'path';

class AnimMuxer {
  /**
   * @param {import('../utils/logger')} logger
   */
  constructor(logger) {
    this.logger = logger;
  }

  mux(compressedFrames, durations, outputPath, options) {
    const { loop = null, bgcolor = null, frameDetails = null } = options || {};
    const args = [];

    for (let i = 0; i < compressedFrames.length; i++) {
      const frame = compressedFrames[i];
      const duration = Array.isArray(durations) && durations[i] ? durations[i] : (options?.defaultDuration ?? 100);
      
      // 构建帧参数：file +duration+x_offset+y_offset+dispose_method+blend_method
      let frameParam = "+" + String(duration);
      
      if (frameDetails && frameDetails[i]) {
        const detail = frameDetails[i];
        frameParam += "+" + detail.xOffset + "+" + detail.yOffset;
        
        // 添加处理方法（dispose method）
        if (detail.dispose === 'background') {
          frameParam += "+1";  // background disposal
        } else {
          frameParam += "+0";  // none disposal  
        }
        
        // 添加混合方法
        frameParam += detail.blend || "+b";
      }
      
      args.push("-frame", frame, frameParam);
    }

    if (loop != null) args.push("-loop", String(loop));
    // 仅当 bgcolor 为合法的 "r,g,b,a" 时传入
    if (typeof bgcolor === 'string' && /^\d{1,3}(,\d{1,3}){3}$/.test(bgcolor)) {
      args.push("-bgcolor", String(bgcolor));
    }
  // 始终覆盖现有输出
  FileUtils.prepareOutputFile(outputPath, { overwrite: true, ensureDir: true });
  args.push("-o", outputPath);

  /* c8 ignore next */ this.logger.info(`正在合成动画 WebP (${compressedFrames.length} 帧)...`);
  // 合成通常是单次命令，使用进度条展示为 0 -> 1 的完成度
  /* c8 ignore next */ this.logger.progress("合成", 0, 1);
    
    // 静默合成，避免输出混乱
    SystemUtils.run("webpmux", args, { 
      stdio: ["ignore", "ignore", "ignore"] 
    });
    
    if (!fs.existsSync(outputPath)) {
      throw new Error(`合成失败，输出文件不存在: ${outputPath}`);
    }
    
  /* c8 ignore next */ this.logger.progress("合成", 1, 1);
  /* c8 ignore next */ this.logger.success(`动画合成完成: ${outputPath}`);
  }

  applyMetadata(outputPath, metadata, workDir) {
    let tmpOut = outputPath;
    const apply = (flag, file) => {
      if (!file) return;
      const next = path.join(workDir, `apply_${flag}.webp`);
      SystemUtils.run("webpmux", ["-set", flag, file, tmpOut, "-o", next], { 
        stdio: ["ignore", "ignore", "ignore"], 
        throwOnError: false 
      });
      if (fs.existsSync(next)) tmpOut = next;
    };

    apply("icc", metadata.icc);
    apply("exif", metadata.exif);
    apply("xmp", metadata.xmp);

    if (tmpOut !== outputPath && fs.existsSync(tmpOut)) {
      fs.copyFileSync(tmpOut, outputPath);
    }
  }
}

export default AnimMuxer;


