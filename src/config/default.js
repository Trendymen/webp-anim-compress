import path from 'path';
import os from 'os';

const config = {
  // 默认压缩参数
  compression: {
    quality: 80,
    method: 4,
    preset: 'default',
    multithread: true,
    // 参考 @webp-compressed 的实践，增加更细粒度参数开关
    sharpYUV: true,       // 对应 cwebp 的 -sharp_yuv，通常更优的压缩表现
    autoFilter: true,     // 对应 cwebp 的 -af，自适应滤波
  alphaQuality: 100,    // 对应 cwebp 的 -alpha_q，0-100
  // 通用静态图压缩参数（sharp）
  jpegMoz: true,        // 使用 mozjpeg（sharp 内置）
  pngEffort: 7,         // 1-10, 越大越慢越小
  gifLossy: 40,         // gifsicle lossy 默认强度（0-200+）
  targetFormat: 'same'  // 输出格式: same|auto|jpg|png|webp|gif
  },

  // 动画参数
  animation: {
    defaultDuration: 100, // 默认帧持续时间 (ms)
    loop: null, // null 表示保持原有循环设置
    bgcolor: null // null 表示保持原有背景色
  },

  // 文件处理
  files: {
  supportedFormats: ['.webp', '.gif', '.jpg', '.jpeg', '.png', '.bmp'],
    tempDirPrefix: 'webp-compress',
    keepMetadata: false,
    backupOriginal: false
  },

  // 系统工具
  tools: {
    required: {
      webpmux: 'WebP Multiplexer',
      cwebp: 'WebP Encoder'
    },
    optional: {
      dwebp: 'WebP Decoder',
  gifsicle: 'GIF Optimizer',
  gif2webp: 'GIF to WebP Converter'
    },
    extras: {}
  },

  // 平台特定配置（已不再触发系统包管理器，仅保留占位）
  platform: {},

  // 日志配置
  logging: {
    level: 'info', // debug, info, warn, error
    showProgress: true,
    silent: false
  },

  // 路径配置
  paths: {
    temp: path.join(os.tmpdir(), 'webp-anim-compress'),
    projectTemp: '.tmp'
  }
};

export default config;
