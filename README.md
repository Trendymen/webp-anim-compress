# img-compress

通用图片压缩 CLI：支持 jpg/png/bmp/gif/webp（动静态）。

特性：
- WebP 动图：逐帧重压缩 + 复合（cwebp/webpmux）
- WebP 静态：直接 cwebp 重新编码
- JPG/PNG/BMP 静态：基于 sharp 重新编码（mozjpeg/优化 PNG）
- GIF：基于 gifsicle 有损/无损优化
- 依赖项目本地或 npm 工具（不使用系统包管理器）；可通过脚本自动准备

## 目录与测试清理

```
.
├─ bin/                       # CLI 入口
├─ src/                       # 源码（路由、管线、工具）
├─ tests/
│  ├─ unit/                   # 单元测试
│  ├─ assets/                 # 测试素材（统一放这里）
│  ├─ fixtures/               # 额外构造数据（可选）
│  └─ setup/
│     └─ cleanup.js           # 全局清理脚本（清理 .vitest* 与 tests/.tmp 等）
├─ coverage/                  # 覆盖率报告（自动生成）
├─ .gitignore                 # 忽略测试临时与覆盖率
└─ vitest.config.mjs
```

说明：测试运行后会由 `tests/setup/cleanup.js` 自动清理以 `.vitest*` 开头的临时目录与常见临时输出（`.x.webp`、`out.webp`、`compressed.webp`），并删除 `tests/.tmp`。测试素材请统一放在 `tests/assets/`。

## 安装

需要 Node.js >= 18。

准备外部工具（仅本地/.tools 或 npm）：

- 必需：cwebp、webpmux（来自 libwebp；可用 npm 包 cwebp-bin/webpmux-bin 或手动放置到 .tools/bin）
- 可选：dwebp、gif2webp、gifsicle（对应 npm 包 dwebp-bin、gif2webp-bin、gifsicle）

一键就绪：

  npm run setup:tools

脚本会尝试从已安装的 npm 包解析二进制，复制到 .tools/bin，并检测缺失项。你也可以直接把可执行文件放到 .tools/bin/ 下。

## 使用

通用命令：

    img-compress <input> -o <output> [options]

常用选项：
- -q, --quality 0-100
- --target-format same|auto|jpg|png|webp|gif
- --png-effort 1-10
- --no-mozjpeg
- --gif-lossy N
- --gif-colors N
- --keep-metadata

仅 WebP（兼容旧命令）：

    webp-anim-compress <input.webp> -o out.webp [options]

## 例子

- 压缩 JPG：
  img-compress a.jpg -o a.min.jpg -q 75

- 压缩带透明 PNG 到 WebP：
  img-compress icon.png -o icon.webp --target-format webp -q 80

- 压缩 GIF 动图：
  img-compress anim.gif -o anim.min.gif --gif-lossy 60 --gif-colors 128

- 压缩 WebP 动图（逐帧）：
  webp-anim-compress anim.webp -o anim.min.webp -q 80 --profile small


### 安装与使用

1) 本地使用

```bash
npm i
node bin/webp-anim-compress.js -i input.webp -o output.webp --profile balanced -q 80
```

2) 全局安装（可选）

```bash
npm i -g .
webp-anim-compress -i input.webp -o output.webp --profile small
```

### 快速上手（简化参数）

- `-i, --input` 输入 WebP（静态或动画，自动识别）
- `-o, --output` 输出 WebP 文件
- `-q, --quality` 质量 0-100，默认 80
- `--profile` 预设档位：`small|balanced|best`（默认 `balanced`）
  - `small` 更小体积（method=6, preset=photo，质量上限 75）
  - `balanced` 默认平衡（method=4, preset=default）
  - `best` 更好画质（method=5, preset=picture，质量下限 90）
- `--lossless` 无损压缩（开启后忽略 `-q/-m/-af/-sharp_yuv/-alpha_q`）

静态 WebP 将直接用 `cwebp` 重压缩；动画 WebP 将逐帧重压并用 `webpmux` 复合，保持原有循环与背景等信息（可覆盖）。

### 高级选项（可选）

- `-m, --method` 0-6（默认 4，越大越慢体积更小）
- `--preset` `default|photo|picture|drawing|icon|text`
- `--no-sharp-yuv` 关闭 `-sharp_yuv`
- `--no-af` 关闭 `-af`（自动滤波）
- `--alpha-q` Alpha 通道质量 0-100（默认 100）
- `--loop` 设置循环次数（0=无限）。不传则沿用原文件
- `--bgcolor` 设置背景色，例如 `255,255,255,255`
- `--keep-metadata` 保留 ICC/EXIF/XMP
- `--default-duration` 未检测到帧时长时的默认时长（毫秒），默认 100
- `--concurrency` 并行编码数（默认 CPU 核心数）
- `--log-level` `debug|info|warn|error`
- `--silent` 静默模式
- `--force` 覆盖已存在的输出文件（默认始终覆盖）
- `--dry-run` 仅显示计划不写入文件

环境变量：

- `IMG_COMPRESS_TOOLS_DIR` 自定义工具目录（默认使用项目下 .tools）
- `IMG_COMPRESS_PREFER_NPM=1` 允许在缺少 gifsicle/gif2webp 时启用基于 sharp 的降级路径（如适用）

### 编程式 API

```js
// ESM
import { compressAnimatedWebP } from 'webp-anim-compress';

await compressAnimatedWebP({
  input: 'in.webp',
  output: 'out.webp',
  quality: 80,
  method: 4,
  preset: 'default',
  sharpYUV: true,
  autoFilter: true,
  alphaQuality: 100,
  lossless: false,
  loop: null,         // 沿用原文件
  bgcolor: null,      // 沿用原文件
  keepMetadata: false,
  defaultDuration: 100,
  multithread: true,
  concurrency: undefined,
  logLevel: 'info',
  silent: false,
  force: false,
  dryRun: false,
});
```

说明：程序会尽力解析逐帧时长；若无法获取，将使用 `--default-duration`。

### 示例

```bash
# 更小体积
webp-anim-compress in.webp -o out.webp --profile small

# 画质优先
webp-anim-compress in.webp -o out.webp --profile best

# 无损
webp-anim-compress in.webp -o out.webp --lossless

# 自定义质量
webp-anim-compress in.webp -o out.webp -q 82
```


