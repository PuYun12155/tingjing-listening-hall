# 听境 · 高考听力考场模拟器

**版本 v1.2**　开发者：**浦允y7**

---

## ▶ 在线使用（免安装，手机电脑都能开）

### **https://puyun12155.github.io/tingjing-listening-hall/**

---

## ⬇ 下载安卓安装包

### **[听境-听力考场模拟器-v1.2.apk](./apk/听境-听力考场模拟器-v1.2.apk)**

> 要求 Android 10 及以上。安装后无需联网、不申请存储权限。
> 安装说明见 [使用说明.txt](./使用说明.txt)。

---

一个**完全离线**的高考听力“考场声场模拟器”。把普通听力音频处理成在教室里通过
喇叭播放时可能听到的效果，用于抗干扰训练和考场设备预演。

支持：环境噪声、喇叭频响劣化、过载失真、音量不规则起伏、掉音、混响回声、
电流嗡声与啸叫，多段音频统一参数批量处理、试听、A/B 对比、整段导出 MP3/WAV。

## 目录说明

| 目录 / 文件 | 内容 |
|---|---|
| `apk/` | 安卓安装包 |
| `web/` | 网页版（单文件 HTML，可离线打开） |
| `source/` | 完整源码 |
| `index.html` | GitHub Pages 入口（自动跳转到 `web/`） |
| `使用说明.txt` | 安装与使用教程 |

## 源码

源码在 [`source/`](./source/)：

- `source/src/`：网页版源码
- `source/android/`：WebView 安卓壳工程（Java）
- `source/scripts/build.js`：构建单文件网页
- `source/scripts/build-apk.sh`：构建并签名 APK

```bash
cd source
npm install
node scripts/build.js
KS_PASS='你的签名口令' ./scripts/build-apk.sh   # 签名口令通过环境变量传入
```

> 签名密钥库（`*.jks`）不包含在本仓库中，需要自行准备。

## 许可

第三方组件许可见 [`THIRD_PARTY_NOTICES.txt`](./THIRD_PARTY_NOTICES.txt) 与
[`LGPL-3.0.txt`](./LGPL-3.0.txt)。
