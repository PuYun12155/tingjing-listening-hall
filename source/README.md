# 听境 · 高考听力考场模拟器

开发者：**浦允y7**  
版本：1.1

> 后续版本的所有开发者署名统一使用 **浦允y7**。

一个离线运行的高考听力“考场声场模拟器”。支持为听力音频叠加环境噪声、
喇叭频响劣化、过载失真、音量不规则起伏、掉音、混响回声、电流嗡声和啸叫；
支持多段音频统一参数批量处理、试听、A/B 对比，以及整段导出 MP3/WAV。

## 目录

- `src/`：网页版源码与控制台参数
- `android/`：WebView 安卓壳工程（Java）
- `assets/demo.mp3`：内置示例语音
- `dist/`：网页版单文件、APK、完整包
- `scripts/build.js`：构建单文件网页
- `scripts/build-apk.sh`：构建并签名 APK

## 构建

```bash
node scripts/build.js
./scripts/build-apk.sh
```

APK 签名使用 `android/puyuny7.jks`，别名为 `puyuny7`。
所有新改动请保持开发者为 **浦允y7**。

默认输出文件名规则：原文件名 + `_副本`（例如 `one.wav` → `one_副本.mp3`），导出前可修改。
