#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const template = read('src/index.html');
const css = read('src/styles.css');
const engine = read('src/audio-engine.js');
const app = read('src/app.js');
const lame = read('package/dist/lamejs.iife.js');
const demo = fs.readFileSync(path.join(root, 'assets/demo.mp3')).toString('base64');
const demoScript = `window.__DEMO_AUDIO_B64__=${JSON.stringify(demo)};`;

const safeScript = (source) => source.replace(/<\/script/gi, '<\\/script');

let html = template;
html = html.replace('/*__CSS__*/', () => css);
html = html.replace('/*__LAME__*/', () => safeScript(lame));
html = html.replace('/*__DEMO__*/', () => safeScript(demoScript));
html = html.replace('/*__ENGINE__*/', () => safeScript(engine));
html = html.replace('/*__APP__*/', () => safeScript(app));

if (html.includes('/*__CSS__*/') || html.includes('/*__LAME__*/') || html.includes('/*__ENGINE__*/') || html.includes('/*__APP__*/')) {
  throw new Error('Build placeholder not replaced');
}

const outDir = path.join(root, 'dist');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, '听境-高考听力考场模拟器.html');
fs.writeFileSync(outFile, html, 'utf8');
fs.copyFileSync(path.join(root, 'package/LICENSE'), path.join(outDir, 'THIRD_PARTY_NOTICES.txt'));
fs.copyFileSync('/usr/share/common-licenses/LGPL-3', path.join(outDir, 'LGPL-3.0.txt'));
const size = fs.statSync(outFile).size;
console.log(`Built ${outFile}`);
console.log(`Size: ${(size / 1024 / 1024).toFixed(2)} MB`);
