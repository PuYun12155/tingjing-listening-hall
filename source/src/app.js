/*
 * 听境 · 高考听力考场模拟器
 * 界面与交互层
 */
(function () {
  'use strict';

  const LL = window.ListeningLab;
  if (!LL) {
    console.error('ListeningLab engine missing');
    return;
  }

  const PREVIEW_SECONDS = 30;
  const ROOT = document.documentElement;
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  const ICONS = {
    noise: '<path d="M4 12h2.2l2.1-5.2L11 17l2.3-8 1.9 4.2 1.4-1.2H20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 18.5h16" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".35"/>',
    quality: '<rect x="4" y="5" width="16" height="14" rx="3" stroke="currentColor" stroke-width="1.7"/><path d="M7.5 9v6M10.5 8v8M13.5 10v4M16.5 9.5v5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    level: '<path d="M4 14h2l2-7 2.5 10L13 7l2 7 1.5-2H20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 17.5v2M19.5 17v2M14.5 17v2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity=".4"/>',
    space: '<path d="M5 8.5h7a4 4 0 0 1 0 8H7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="m8 5.5-3 3 3 3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 5.5v3M20 7.5v3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".4"/>',
    interference: '<path d="M13 3 6 13h5l-1 8 8-11h-5l1-7Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'
  };

  const SECTIONS = [
    {
      id: 'noise',
      title: '环境噪声',
      subtitle: '底噪、人群与窗外',
      icon: 'noise',
      controls: [
        { key: 'hiss', label: '设备底噪', min: 0, max: 100, step: 1, unit: '%', hint: '功放和喇叭的沙沙声，越大越像老旧设备。' },
        { key: 'babble', label: '人群低语', min: 0, max: 100, step: 1, unit: '%', hint: '多人低声交谈的模糊声，最容易盖住关键词。' },
        { key: 'hvac', label: '空调 / 风机', min: 0, max: 100, step: 1, unit: '%', hint: '低频轰鸣和持续气流声。' },
        { key: 'outdoor', label: '窗外风雨', min: 0, max: 100, step: 1, unit: '%', hint: '风雨、远处车流的缓慢起伏。' },
        { key: 'crackle', label: '突发杂音', min: 0, max: 100, step: 1, unit: '%', hint: '插头接触不良式的随机爆音。' }
      ]
    },
    {
      id: 'quality',
      title: '喇叭音质',
      subtitle: '频响、失真与采样',
      icon: 'quality',
      controls: [
        { key: 'lowCut', label: '低频截止', min: 20, max: 800, step: 5, unit: 'Hz', hint: '切掉低频，声音会变薄、发硬。' },
        { key: 'highCut', label: '高频截止', min: 1000, max: 20000, step: 100, unit: 'Hz', scale: 'log', hint: '最常见的喇叭问题：齿音和辅音先消失。' },
        { key: 'peakFreq', label: '共振频率', min: 200, max: 5000, step: 10, unit: 'Hz', scale: 'log', hint: '喇叭箱体最容易轰响的位置。' },
        { key: 'peakGain', label: '共振增益', min: -12, max: 12, step: 0.5, unit: 'dB', hint: '正值让某个频段更轰，负值把它挖空。' },
        { key: 'drive', label: '过载破音', min: 0, max: 100, step: 1, unit: '%', hint: '功放开太大时的压缩和撕裂感。' },
        { key: 'bitDepth', label: '位深', min: 4, max: 16, step: 1, unit: 'bit', hint: '降低位深会带来颗粒感和量化噪声。' },
        { key: 'sampleRate', label: '采样率', min: 4000, max: 48000, step: 100, unit: 'Hz', scale: 'log', hint: '采样保持式降采样，声音会发脆、发毛。' },
        { key: 'mono', label: '合并为单声道', type: 'toggle', hint: '很多教室喇叭是单声道，声像会挤在中间。' }
      ]
    },
    {
      id: 'level',
      title: '音量起伏',
      subtitle: '衰减、波动与断音',
      icon: 'level',
      controls: [
        { key: 'gainDb', label: '喇叭音量', min: -24, max: 6, step: 0.5, unit: 'dB', hint: '只改变节目声，不改变环境噪声；调低后噪声会更突出。' },
        { key: 'wobbleDepth', label: '不规则起伏', min: 0, max: 18, step: 0.5, unit: 'dB', hint: '随机地忽大忽小，模拟距离和朝向变化。' },
        { key: 'wobbleRate', label: '起伏速度', min: 0.05, max: 3, step: 0.05, unit: 'Hz', scale: 'log', hint: '慢速更像人走动，快速更像接触不良。' },
        { key: 'dropoutDepth', label: '瞬间掉音', min: 0, max: 30, step: 1, unit: 'dB', hint: '瞬间掉到多低；0 dB 表示不启用。' },
        { key: 'dropoutRate', label: '掉音频率', min: 0, max: 20, step: 0.5, unit: '次/分', hint: '每分钟出现多少次短暂断音。' },
        { key: 'limiter', label: '峰值保护', type: 'toggle', hint: '柔化峰值，避免生成文件出现刺耳的数字破音。' }
      ]
    },
    {
      id: 'space',
      title: '空间回声',
      subtitle: '教室、礼堂与反射',
      icon: 'space',
      controls: [
        { key: 'reverbMix', label: '混响强度', min: 0, max: 100, step: 1, unit: '%', hint: '礼堂、体育馆的拖尾，会糊掉尾辅音。' },
        { key: 'reverbDecay', label: '混响时长', min: 0.2, max: 4, step: 0.1, unit: 's', hint: '混响尾巴的长短，越长越像大空间。' },
        { key: 'echoMix', label: '回声强度', min: 0, max: 100, step: 1, unit: '%', hint: '明确的反射回声，像在后排听到的声音。' },
        { key: 'echoDelay', label: '回声间隔', min: 40, max: 600, step: 5, unit: 'ms', hint: '直达声与第一次反射的间隔。' },
        { key: 'echoFeedback', label: '回声次数', min: 0, max: 70, step: 1, unit: '%', hint: '回声重复的多少，过高会拖成一片。' }
      ]
    },
    {
      id: 'interference',
      title: '电气干扰',
      subtitle: '电流、啸叫与随机故障',
      icon: 'interference',
      controls: [
        { key: 'hum', label: '电流嗡声', min: 0, max: 100, step: 1, unit: '%', hint: '50/60 Hz 交流电嗡声及谐波。' },
        { key: 'humFreq', label: '交流电频率', type: 'choice', options: [{ value: 50, label: '50 Hz' }, { value: 60, label: '60 Hz' }], hint: '中国考场通常为 50 Hz。' },
        { key: 'whistle', label: '啸叫干扰', min: 0, max: 100, step: 1, unit: '%', hint: '高频自激或无线干扰，会间歇出现。' },
        { key: 'whistleFreq', label: '啸叫频率', min: 2000, max: 12000, step: 100, unit: 'Hz', scale: 'log', hint: '越靠近 3–5 kHz，人耳越敏感。' }
      ]
    }
  ];

  const CONTROL_MAP = {};
  for (const section of SECTIONS) {
    CONTROL_MAP[section.id] = {};
    for (const control of section.controls) CONTROL_MAP[section.id][control.key] = control;
    CONTROL_MAP[section.id]._section = section;
  }

  const els = {};

  const state = {
    ctx: null,
    masterGain: null,
    tracks: [],
    activeTrackId: null,
    nextTrackId: 1,
    buffer: null,
    fileName: '',
    fileSize: 0,
    duration: 0,
    sourceSampleRate: 0,
    sourceChannels: 0,
    audioId: 0,
    params: LL.presetValues('standard'),
    basePreset: 'standard',
    tweaked: false,
    previewStart: 0,
    preview: null,
    previewDirty: true,
    renderGeneration: 0,
    renderPromise: null,
    rendering: false,
    renderProgress: 0,
    previewTimer: 0,
    resumeAfterRender: false,
    resumeToken: 0,
    wavePeaks: null,
    playMode: 'processed',
    isPlaying: false,
    activeSource: null,
    activeGain: null,
    playStartedAt: 0,
    playStartOffset: 0,
    playWindow: null,
    pausedOffset: 0,
    atEnd: false,
    loop: true,
    rafId: 0,
    lastDraw: 0,
    dragging: false,
    dragWasPlaying: false,
    allCollapsed: false,
    startingPlayback: false,
    savingExport: false,
    exporting: false,
    exportToken: 0,
    exportModal: null,
    exportResult: null,
    exportScope: 'current',
    modalOpen: false,
    lastFocus: null,
    isDemo: false,
    loadGeneration: 0
  };

  /* ------------------------------------------------------------------ */
  /* 基础工具                                                           */
  /* ------------------------------------------------------------------ */

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function roundToStep(value, step) {
    if (!step) return value;
    const digits = (String(step).split('.')[1] || '').length;
    return Number((Math.round(value / step) * step).toFixed(Math.max(digits, 0)));
  }

  function formatClock(seconds, tenths) {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    const total = tenths ? Math.floor(seconds * 10) / 10 : Math.floor(seconds + 0.05);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(Math.floor(s)).padStart(2, '0')}`;
    }
    if (tenths) {
      return `${m}:${String(Math.floor(s)).padStart(2, '0')}.${Math.floor((s % 1) * 10)}`;
    }
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function formatBytes(bytes) {
    if (!bytes || !Number.isFinite(bytes)) return '未知大小';
    const units = ['B', 'KB', 'MB', 'GB'];
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit++;
    }
    return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
  }

  function formatFrequency(hz) {
    if (hz >= 1000) {
      const value = hz / 1000;
      return `${value >= 10 ? value.toFixed(value % 1 ? 1 : 0) : value.toFixed(1)} kHz`;
    }
    return `${Math.round(hz)} Hz`;
  }

  function formatNumber(value, step) {
    if (!Number.isFinite(value)) return '0';
    if (step && step < 1) {
      const digits = (String(step).split('.')[1] || '').length;
      return Number(value.toFixed(Math.max(1, digits))).toString();
    }
    return String(Math.round(value));
  }

  function previewWindow() {
    if (!state.buffer) return { start: 0, duration: 0 };
    const total = state.duration;
    const start = clamp(state.previewStart, 0, Math.max(0, total - 0.15));
    const duration = Math.min(PREVIEW_SECONDS, Math.max(0.001, total - start));
    return { start, duration };
  }

  function makeSignature(win) {
    return [
      state.audioId,
      win.start.toFixed(4),
      win.duration.toFixed(4),
      state.sourceSampleRate,
      JSON.stringify(state.params)
    ].join('|');
  }

  function exportSignature(scope, format, bitrate, names, zipBase) {
    const tracks = scope === 'all' ? state.tracks : (getActiveTrack() ? [getActiveTrack()] : []);
    const trackSignature = tracks
      .map((track) => `${track.id}:${track.duration.toFixed(4)}:${track.channels}:${track.sampleRate}`)
      .join(',');
    const nameSignature = (names || []).join('\u0001');
    return [scope, format, bitrate, trackSignature, nameSignature, zipBase || '', JSON.stringify(state.params)].join('|');
  }

  function nextTick() {
    return new Promise((resolve) => setTimeout(resolve, 0));
  }

  function escapeHTML(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function valueToSlider(def, value) {
    if (def.scale !== 'log') return clamp(value, def.min, def.max);
    const t = Math.log(Math.max(def.min, value) / def.min) / Math.log(def.max / def.min);
    return Math.round(clamp(t, 0, 1) * 1000);
  }

  function sliderToValue(def, position) {
    if (def.scale !== 'log') {
      return roundToStep(Number(position), def.step || 0.01);
    }
    const t = clamp(Number(position) / 1000, 0, 1);
    const raw = def.min * Math.pow(def.max / def.min, t);
    return clamp(roundToStep(raw, def.step || 1), def.min, def.max);
  }

  function getParam(section, key) {
    return state.params[section] ? state.params[section][key] : undefined;
  }

  function setParamValue(section, key, value) {
    if (!state.params[section]) return;
    state.params[section][key] = value;
  }

  function sectionIsActive(sectionId) {
    const section = CONTROL_MAP[sectionId]._section;
    for (const control of section.controls) {
      if (control.type === 'toggle' || control.type === 'choice') {
        if (state.params[sectionId][control.key] !== LL.DEFAULTS[sectionId][control.key]) return true;
      } else {
        if (Math.abs(state.params[sectionId][control.key] - LL.DEFAULTS[sectionId][control.key]) > 0.0001) return true;
      }
    }
    return false;
  }

  /* ------------------------------------------------------------------ */
  /* 构建界面                                                           */
  /* ------------------------------------------------------------------ */

  function buildPresets() {
    els.presetRail.innerHTML = LL.PRESETS.map((preset) => `
      <button class="preset-card" type="button" data-preset="${preset.id}" aria-pressed="false">
        <span class="preset-name">${escapeHTML(preset.name)}</span>
        <span class="preset-short">${escapeHTML(preset.short)}</span>
      </button>
    `).join('');
  }

  function controlSliderHTML(sectionId, def, value) {
    const id = `ctl-${sectionId}-${def.key}`;
    const isLog = def.scale === 'log';
    const sliderMin = isLog ? 0 : def.min;
    const sliderMax = isLog ? 1000 : def.max;
    const sliderStep = isLog ? 1 : def.step;
    const sliderValue = valueToSlider(def, value);
    const fill = ((sliderValue - sliderMin) / (sliderMax - sliderMin)) * 100;
    return `
      <div class="control" data-control="${sectionId}.${def.key}">
        <div class="control-top">
          <label for="${id}">${escapeHTML(def.label)}</label>
          <span class="value-box">
            <input id="${id}" type="number" inputmode="decimal" min="${def.min}" max="${def.max}" step="${def.step}" value="${formatNumber(value, def.step)}" aria-label="${escapeHTML(def.label)}数值">
            <span class="unit">${escapeHTML(def.unit || '')}</span>
          </span>
        </div>
        <input type="range" min="${sliderMin}" max="${sliderMax}" step="${sliderStep}" value="${sliderValue}" style="--fill:${fill}%" aria-label="${escapeHTML(def.label)}" data-log="${isLog ? '1' : '0'}">
        <p class="control-hint" data-hint="${sectionId}.${def.key}">${escapeHTML(def.hint || '')}</p>
      </div>
    `;
  }

  function controlToggleHTML(sectionId, def, value) {
    return `
      <div class="switch-row">
        <div class="switch-label">
          <strong>${escapeHTML(def.label)}</strong>
          <small>${escapeHTML(def.hint || '')}</small>
        </div>
        <button class="switch" type="button" role="switch" aria-checked="${value ? 'true' : 'false'}" aria-label="${escapeHTML(def.label)}" data-switch="${sectionId}.${def.key}"></button>
      </div>
    `;
  }

  function controlChoiceHTML(sectionId, def, value) {
    return `
      <div class="switch-row">
        <div class="switch-label">
          <strong>${escapeHTML(def.label)}</strong>
          <small>${escapeHTML(def.hint || '')}</small>
        </div>
        <div class="mini-seg" role="group" aria-label="${escapeHTML(def.label)}">
          ${def.options.map((option) => `
            <button type="button" data-choice="${sectionId}.${def.key}" data-value="${option.value}" class="${Number(value) === Number(option.value) ? 'active' : ''}" aria-pressed="${Number(value) === Number(option.value) ? 'true' : 'false'}">${escapeHTML(option.label)}</button>
          `).join('')}
        </div>
      </div>
    `;
  }

  function buildEffects() {
    els.effects.innerHTML = SECTIONS.map((section) => {
      const controlsHTML = section.controls.map((def) => {
        const value = state.params[section.id][def.key];
        if (def.type === 'toggle') return controlToggleHTML(section.id, def, value);
        if (def.type === 'choice') return controlChoiceHTML(section.id, def, value);
        return controlSliderHTML(section.id, def, value);
      }).join('');

      const seedHTML = section.id === 'noise' ? `
        <div class="seed-row">
          <div class="seed-copy">
            <strong>随机噪声种子</strong>
            <small>同一种子会得到完全相同的噪声纹理</small>
          </div>
          <div class="seed-actions">
            <span class="seed-value" id="seedValue">${state.params.seed}</span>
            <button class="seed-btn" type="button" id="newSeedBtn">换一组</button>
          </div>
        </div>
        <div class="noise-overview" aria-hidden="true">
          <div class="noise-overview-head">
            <span>噪声层组合</span>
            <span id="noiseLayerCount">已开启 0 层</span>
          </div>
          <div class="noise-layers">
            ${[['hiss', '底噪'], ['babble', '人声'], ['hvac', '空调'], ['outdoor', '风雨'], ['crackle', '爆音']].map(([key, label]) => `
              <div class="noise-layer" data-noise-layer="${key}">
                <span class="noise-layer-bar"><i></i></span>
                <em>${label}</em>
              </div>
            `).join('')}
          </div>
        </div>
      ` : '';

      return `
        <section class="effect-card" data-section="${section.id}">
          <div class="effect-head">
            <button class="effect-toggle" type="button" aria-expanded="true" aria-controls="body-${section.id}" data-card-toggle="${section.id}">
              <span class="effect-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">${ICONS[section.icon]}</svg>
              </span>
              <span class="effect-title">
                <strong>${escapeHTML(section.title)}<span class="section-dot" aria-hidden="true"></span></strong>
                <small>${escapeHTML(section.subtitle)}</small>
              </span>
            </button>
            <div class="effect-head-actions">
              <button class="section-reset" type="button" data-reset-section="${section.id}">重置</button>
              <button class="chevron" type="button" aria-label="收起${escapeHTML(section.title)}" aria-expanded="true" data-card-toggle="${section.id}">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
            </div>
          </div>
          <div class="effect-body" id="body-${section.id}">
            ${controlsHTML}
            ${seedHTML}
          </div>
        </section>
      `;
    }).join('');
    updateSectionStates();
  }

  function updateSectionStates() {
    for (const section of SECTIONS) {
      const card = $(`.effect-card[data-section="${section.id}"]`, els.effects);
      if (!card) continue;
      card.classList.toggle('is-active', sectionIsActive(section.id));
    }
  }

  function setRangeFill(range) {
    const min = Number(range.min);
    const max = Number(range.max);
    const fill = max === min ? 0 : ((Number(range.value) - min) / (max - min)) * 100;
    range.style.setProperty('--fill', `${clamp(fill, 0, 100)}%`);
  }

  function updateControlDisplay(sectionId, key) {
    const def = CONTROL_MAP[sectionId][key];
    if (!def) return;
    const value = getParam(sectionId, key);
    if (def.type === 'toggle') {
      const button = $(`[data-switch="${sectionId}.${key}"]`, els.effects);
      if (button) button.setAttribute('aria-checked', value ? 'true' : 'false');
      return;
    }
    if (def.type === 'choice') {
      $$(`[data-choice="${sectionId}.${key}"]`, els.effects).forEach((button) => {
        const active = Number(button.dataset.value) === Number(value);
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      return;
    }
    const control = $(`[data-control="${sectionId}.${key}"]`, els.effects);
    if (!control) return;
    const number = $('input[type="number"]', control);
    const range = $('input[type="range"]', control);
    if (number) number.value = formatNumber(value, def.step);
    if (range) {
      range.value = valueToSlider(def, value);
      setRangeFill(range);
    }
  }

  function syncAllControls() {
    for (const section of SECTIONS) {
      for (const def of section.controls) updateControlDisplay(section.id, def.key);
    }
    const seed = $('#seedValue');
    if (seed) seed.textContent = state.params.seed;
    updateSectionStates();
    updateNoiseMeter();
    updateDynamicHints();
  }

  function updateNoiseMeter() {
    let active = 0;
    for (const key of ['hiss', 'babble', 'hvac', 'outdoor', 'crackle']) {
      const layer = $(`[data-noise-layer="${key}"]`, els.effects);
      if (!layer) continue;
      const value = state.params.noise[key];
      if (value > 0) active++;
      layer.classList.toggle('is-on', value > 0);
      const visual = value > 0 ? Math.max(9, Math.sqrt(value / 100) * 100) : 4;
      layer.style.setProperty('--level', `${visual}%`);
    }
    const count = $('#noiseLayerCount');
    if (count) count.textContent = active ? `已开启 ${active} 层` : '全部关闭';
  }

  function updateDynamicHints() {
    const sourceRate = state.sourceSampleRate;
    const sampleRateHint = $('[data-hint="quality.sampleRate"]');
    if (sampleRateHint) {
      if (!sourceRate) {
        sampleRateHint.textContent = '采样保持式降采样，声音会发脆、发毛。';
      } else if (state.params.quality.sampleRate >= sourceRate) {
        sampleRateHint.textContent = `当前不降采样，保持工作采样率 ${formatFrequency(sourceRate)}。`;
      } else {
        const factor = Math.max(1, Math.round(sourceRate / state.params.quality.sampleRate));
        const actual = factor > 1 ? sourceRate / factor : sourceRate;
        sampleRateHint.textContent = `工作采样率 ${formatFrequency(sourceRate)}，实际约 ${formatFrequency(actual)}。`;
      }
    }
    const highCutHint = $('[data-hint="quality.highCut"]');
    if (highCutHint) {
      if (sourceRate && state.params.quality.highCut > sourceRate * 0.45) {
        highCutHint.textContent = `受当前采样率限制，有效高频约 ${formatFrequency(sourceRate * 0.45)} 以下。`;
      } else {
        highCutHint.textContent = '最常见的喇叭问题：齿音和辅音先消失。';
      }
    }
  }

  function updatePresetUI() {
    for (const button of $$('.preset-card', els.presetRail)) {
      const active = button.dataset.preset === state.basePreset;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    const preset = LL.PRESETS.find((item) => item.id === state.basePreset);
    if (preset) {
      els.presetDesc.textContent = `${preset.desc}${state.tweaked ? ' 已在预设基础上微调。' : ''}`;
    }
    els.tweakBadge.hidden = !state.tweaked;
  }

  function paramsMatchBasePreset() {
    const preset = LL.presetValues(state.basePreset);
    for (const section of SECTIONS) {
      for (const def of section.controls) {
        const current = state.params[section.id][def.key];
        const target = preset[section.id][def.key];
        if (def.type === 'toggle' || def.type === 'choice') {
          if (current !== target) return false;
        } else if (Math.abs(current - target) > 0.0001) {
          return false;
        }
      }
    }
    return true;
  }

  function refreshTweaked() {
    const tweaked = !paramsMatchBasePreset();
    if (tweaked !== state.tweaked) {
      state.tweaked = tweaked;
      updatePresetUI();
    }
  }

  function markTweaked() {
    if (!state.tweaked) {
      state.tweaked = true;
      updatePresetUI();
    }
  }

  function updateModeUI() {
    $$('.ab-switch button').forEach((button) => {
      const active = button.dataset.mode === state.playMode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (els.waveModeBadge) {
      els.waveModeBadge.textContent = state.playMode === 'original' ? '原声' : '模拟';
      els.waveModeBadge.style.color = state.playMode === 'original' ? 'var(--teal)' : 'var(--accent)';
      els.waveModeBadge.style.borderColor = state.playMode === 'original' ? 'rgba(101,216,200,.22)' : 'rgba(255,180,94,.22)';
    }
    updateTransportUI();
  }

  function updateLoopUI() {
    els.loopBtn.setAttribute('aria-pressed', state.loop ? 'true' : 'false');
    els.loopBtn.classList.toggle('active', state.loop);
  }

  /* ------------------------------------------------------------------ */
  /* 时间、波形与状态显示                                                */
  /* ------------------------------------------------------------------ */

  function updateFileMeta() {
    const chips = [
      formatClock(state.duration),
      `${(state.sourceSampleRate / 1000).toFixed(state.sourceSampleRate % 1000 === 0 ? 0 : 1)} kHz`,
      state.sourceChannels === 1 ? '单声道' : state.sourceChannels === 2 ? '立体声' : `${state.sourceChannels} 声道`,
      formatBytes(state.fileSize)
    ];
    els.fileMeta.replaceChildren(...chips.map((text) => {
      const span = document.createElement('span');
      span.textContent = text;
      return span;
    }));
  }

  function updateRuler() {
    const labels = [];
    const fine = state.duration < 8;
    for (let i = 0; i <= 4; i++) {
      const span = document.createElement('span');
      span.textContent = formatClock((state.duration * i) / 4, fine);
      labels.push(span);
    }
    els.timeRuler.replaceChildren(...labels);
  }

  function updateWindowUI() {
    if (!state.buffer) return;
    const win = previewWindow();
    els.regionLabel.textContent = `片段 ${formatClock(win.start)} – ${formatClock(win.start + win.duration)}`;
    els.clipDuration.textContent = formatClock(win.duration);
    els.waveCanvas.setAttribute('aria-valuemax', state.duration.toFixed(2));
    els.waveCanvas.setAttribute('aria-valuenow', state.previewStart.toFixed(2));
    els.waveCanvas.setAttribute('aria-valuetext', `试听起点 ${formatClock(state.previewStart)}，片段长度 ${formatClock(win.duration)}`);
    updateInlineEstimate();
  }

  function getDisplayPosition() {
    if (!state.buffer) return 0;
    if (state.isPlaying) return getClipPosition();
    return state.pausedOffset;
  }

  function updateTimeUI() {
    if (!state.buffer) {
      els.currentTime.textContent = '0:00.0';
      return;
    }
    const pos = clamp(getDisplayPosition(), 0, previewWindow().duration);
    els.currentTime.textContent = formatClock(pos, true);
  }

  function updateTransportUI() {
    if (!state.buffer) {
      els.playBtn.disabled = true;
      return;
    }
    els.playBtn.disabled = false;
    els.playBtn.classList.toggle('is-playing', state.isPlaying);
    els.playBtn.classList.toggle('is-loading', state.rendering && !state.isPlaying);
    els.playBtn.setAttribute('aria-label', state.isPlaying ? '暂停试听' : '播放试听');
    els.loopBtn.classList.toggle('active', state.loop);
    els.loopBtn.setAttribute('aria-pressed', state.loop ? 'true' : 'false');

    els.transport.classList.toggle('is-rendering', state.rendering);
    els.renderFill.style.width = `${Math.round(state.renderProgress * 100)}%`;
    els.playerStatus.classList.toggle('is-live', state.isPlaying);
    els.playerStatus.classList.toggle('is-rendering', state.rendering && !state.isPlaying);

    let status = '试听已就绪';
    if (state.rendering) {
      status = `生成试听 ${Math.round(state.renderProgress * 100)}%`;
    } else if (state.isPlaying) {
      status = state.playMode === 'original' ? '播放原声片段' : '播放模拟片段';
    } else if (state.atEnd) {
      status = '片段播放完毕';
    } else if (state.pausedOffset > 0.05) {
      status = '已暂停';
    } else if (state.previewDirty) {
      status = '等待生成…';
    } else if (state.tweaked) {
      status = '模拟已应用';
    }
    els.statusText.textContent = status;
    updateTimeUI();
  }

  function estimateTrackBytes(track, format, bitrate) {
    if (!track) return 0;
    if (format === 'wav') {
      return Math.round(track.duration * trackOutputChannels(track) * track.sampleRate * 2 + 44);
    }
    return Math.round((track.duration * bitrate * 1000) / 8);
  }

  function updateInlineEstimate() {
    if (!state.tracks.length) {
      els.inlineEstimate.textContent = '载入音频后显示预计大小';
      return;
    }
    if (state.tracks.length === 1) {
      const track = state.tracks[0];
      const wav = estimateTrackBytes(track, 'wav', 128);
      const mp3 = estimateTrackBytes(track, 'mp3', 128);
      els.inlineEstimate.textContent = `MP3 约 ${formatBytes(mp3)} · WAV 约 ${formatBytes(wav)}`;
      return;
    }
    let wav = 0;
    let mp3 = 0;
    for (const track of state.tracks) {
      wav += estimateTrackBytes(track, 'wav', 128);
      mp3 += estimateTrackBytes(track, 'mp3', 128);
    }
    els.inlineEstimate.textContent = `共 ${state.tracks.length} 段 · MP3 约 ${formatBytes(mp3)} · WAV 约 ${formatBytes(wav)}`;
  }

  function computePeaks(channels, targetBins) {
    const length = channels[0] ? channels[0].length : 0;
    if (!length) return null;
    const bins = Math.min(targetBins, length);
    const mins = new Float32Array(bins);
    const maxs = new Float32Array(bins);
    const binSize = length / bins;
    for (let b = 0; b < bins; b++) {
      const start = Math.floor(b * binSize);
      const end = Math.min(length, Math.ceil((b + 1) * binSize));
      const stride = Math.max(1, Math.floor((end - start) / 240));
      let min = 0;
      let max = 0;
      for (let i = start; i < end; i += stride) {
        for (let ch = 0; ch < channels.length; ch++) {
          const v = channels[ch][i];
          if (v < min) min = v;
          if (v > max) max = v;
        }
      }
      mins[b] = min;
      maxs[b] = max;
    }
    return { bins, min: mins, max: maxs };
  }

  function computeBufferPeaks(buffer, targetBins) {
    const channels = [];
    const count = Math.min(2, buffer.numberOfChannels);
    for (let ch = 0; ch < count; ch++) channels.push(buffer.getChannelData(ch));
    return computePeaks(channels, targetBins);
  }

  function drawWaveform() {
    if (!state.buffer || !els.waveCanvas) return;
    const canvas = els.waveCanvas;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pixelWidth = Math.round(rect.width * dpr);
    const pixelHeight = Math.round(rect.height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width;
    const h = rect.height;
    const mid = h / 2;
    const amp = h * 0.37;
    const total = Math.max(0.001, state.duration);
    ctx.clearRect(0, 0, w, h);

    // 细微时间网格
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(157, 197, 201, 0.075)';
    for (let i = 1; i < 4; i++) {
      const x = Math.round((w * i) / 4) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(187, 219, 222, 0.1)';
    ctx.beginPath();
    ctx.moveTo(0, Math.round(mid) + 0.5);
    ctx.lineTo(w, Math.round(mid) + 0.5);
    ctx.stroke();

    const region = previewWindow();
    const x0 = (region.start / total) * w;
    const x1 = ((region.start + region.duration) / total) * w;

    // 试听窗口底色
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, 'rgba(255, 180, 94, 0.09)');
    gradient.addColorStop(0.5, 'rgba(255, 180, 94, 0.035)');
    gradient.addColorStop(1, 'rgba(255, 180, 94, 0.07)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x0, 0, Math.max(1, x1 - x0), h);

    // 原声波形
    const peaks = state.wavePeaks;
    if (peaks) {
      const stride = Math.max(1, Math.ceil(peaks.bins / (w * 1.5)));
      ctx.beginPath();
      for (let b = 0; b < peaks.bins; b += stride) {
        const x = ((b + 0.5) / peaks.bins) * w;
        const y1 = mid - peaks.max[b] * amp;
        const y2 = mid - peaks.min[b] * amp;
        ctx.moveTo(x, y1);
        ctx.lineTo(x, Math.max(y1 + 0.7, y2));
      }
      ctx.strokeStyle = 'rgba(132, 168, 174, 0.47)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 外侧柔光，让波形有层次
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = 'rgba(101, 216, 200, 0.25)';
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 处理后的波形（仅在试听窗口内，且参数已应用时）
    const preview = state.preview;
    if (preview && !state.previewDirty) {
      const p = preview.peaks;
      if (p) {
        const regionWidth = Math.max(1, x1 - x0);
        const pStride = Math.max(1, Math.ceil(p.bins / (regionWidth * 1.5)));
        ctx.beginPath();
        for (let b = 0; b < p.bins; b += pStride) {
          const x = x0 + ((b + 0.5) / p.bins) * regionWidth;
          const y1 = mid - p.max[b] * amp;
          const y2 = mid - p.min[b] * amp;
          ctx.moveTo(x, y1);
          ctx.lineTo(x, Math.max(y1 + 0.7, y2));
        }
        ctx.globalAlpha = state.playMode === 'original' ? 0.2 : 0.92;
        ctx.strokeStyle = 'rgba(255, 180, 94, 0.92)';
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    // 试听窗口边界
    ctx.strokeStyle = 'rgba(255, 180, 94, 0.42)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(Math.round(x0) + 0.5, 0);
    ctx.lineTo(Math.round(x0) + 0.5, h);
    ctx.moveTo(Math.round(x1) + 0.5, 0);
    ctx.lineTo(Math.round(x1) + 0.5, h);
    ctx.stroke();
    ctx.setLineDash([]);

    // 起点上的小把手
    ctx.fillStyle = 'rgba(255, 180, 94, 0.9)';
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + 7, 0);
    ctx.lineTo(x0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x1, h);
    ctx.lineTo(x1 - 7, h);
    ctx.lineTo(x1, h - 7);
    ctx.closePath();
    ctx.fill();

    // 播放头
    const position = state.isPlaying ? getClipPosition() : state.pausedOffset;
    const globalPos = clamp(region.start + position, 0, total);
    const px = (globalPos / total) * w;
    ctx.save();
    ctx.shadowColor = 'rgba(255, 196, 123, 0.65)';
    ctx.shadowBlur = 7;
    ctx.strokeStyle = 'rgba(255, 224, 180, 0.95)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#ffe0b4';
    ctx.beginPath();
    ctx.arc(px, 7, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  /* ------------------------------------------------------------------ */
  /* 音频上下文与文件加载                                                */
  /* ------------------------------------------------------------------ */

  function ensureAudioContext() {
    if (state.ctx) return state.ctx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) throw new Error('当前浏览器不支持 Web Audio，请换用 Chrome 或 Safari。');
    try {
      state.ctx = new Ctx({ latencyHint: 'interactive', sampleRate: 44100 });
    } catch (error) {
      state.ctx = new Ctx();
    }
    state.masterGain = state.ctx.createGain();
    state.masterGain.gain.value = 0.9;
    state.masterGain.connect(state.ctx.destination);
    return state.ctx;
  }

  function decodeAudioData(arrayBuffer) {
    const ctx = ensureAudioContext();
    return new Promise((resolve, reject) => {
      let settled = false;
      const done = (buffer) => {
        if (settled) return;
        settled = true;
        resolve(buffer);
      };
      const fail = (error) => {
        if (settled) return;
        settled = true;
        reject(error instanceof Error ? error : new Error('音频解码失败'));
      };
      try {
        const maybePromise = ctx.decodeAudioData(arrayBuffer, done, fail);
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(done).catch(fail);
        }
      } catch (error) {
        fail(error);
      }
    });
  }

  function openFilePicker() {
    els.fileInput.value = '';
    els.fileInput.click();
  }

  function setLoading(show, title, note) {
    if (show) {
      els.globalLoading.hidden = false;
      els.globalLoadingTitle.textContent = title || '正在读取音频…';
      els.globalLoadingNote.textContent = note || '文件只在本机处理';
      document.body.classList.add('modal-open');
    } else {
      els.globalLoading.hidden = true;
      if (!state.modalOpen) document.body.classList.remove('modal-open');
    }
  }

  function getActiveTrack() {
    return state.tracks.find((track) => track.id === state.activeTrackId) || null;
  }

  function totalTracksDuration() {
    return state.tracks.reduce((sum, track) => sum + track.duration, 0);
  }

  function trackOutputChannels(track) {
    if (!track) return 1;
    return state.params.quality.mono && track.channels > 1 ? 1 : Math.min(2, track.channels);
  }

  function createTrack(buffer, meta) {
    return {
      id: state.nextTrackId++,
      buffer,
      name: meta.name || '听力音频',
      size: meta.size || 0,
      duration: buffer.duration,
      sampleRate: buffer.sampleRate,
      channels: buffer.numberOfChannels,
      peaks: computeBufferPeaks(buffer, 1400),
      isDemo: !!meta.demo
    };
  }

  function clearExportResult() {
    if (!state.exportResult) return;
    try { URL.revokeObjectURL(state.exportResult.url); } catch (error) { /* ignore */ }
    state.exportResult = null;
  }

  function renderTrackList() {
    if (!els.trackRail) return;
    const frag = document.createDocumentFragment();
    state.tracks.forEach((track, index) => {
      const chip = document.createElement('div');
      chip.className = `track-chip${track.id === state.activeTrackId ? ' is-active' : ''}`;
      chip.dataset.trackId = String(track.id);

      const select = document.createElement('button');
      select.type = 'button';
      select.className = 'track-select';
      select.dataset.trackId = String(track.id);
      select.setAttribute('aria-pressed', track.id === state.activeTrackId ? 'true' : 'false');
      select.setAttribute('aria-label', `试听第 ${index + 1} 段 ${track.name}`);

      const number = document.createElement('span');
      number.className = 'track-number';
      number.textContent = String(index + 1);

      const info = document.createElement('span');
      info.className = 'track-info';
      const name = document.createElement('span');
      name.className = 'track-name';
      name.textContent = track.name;
      const meta = document.createElement('span');
      meta.className = 'track-meta';
      meta.textContent = `${formatClock(track.duration)} · ${track.channels === 1 ? '单声道' : '立体声'}`;
      info.append(name, meta);
      select.append(number, info);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'track-remove';
      remove.dataset.removeTrack = String(track.id);
      remove.setAttribute('aria-label', `移除 ${track.name}`);
      remove.title = '移除这段音频';
      remove.textContent = '×';

      chip.append(select, remove);
      frag.append(chip);
    });

    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'track-add-chip';
    add.dataset.addTrack = 'true';
    add.textContent = '+ 添加音频';
    frag.append(add);

    els.trackRail.replaceChildren(frag);
  }

  function updateBatchUI() {
    const count = state.tracks.length;
    const total = totalTracksDuration();
    if (els.batchCount) {
      els.batchCount.textContent = count ? `${count} 段${count > 1 ? ` · ${formatClock(total)}` : ''}` : '0 段';
    }
    const many = count > 1;
    if (els.batchAllBtn) {
      els.batchAllBtn.hidden = !many;
      els.batchAllBtn.disabled = state.exporting || state.savingExport;
    }
    if (els.batchExportInlineBtn) {
      els.batchExportInlineBtn.hidden = !many;
      els.batchExportInlineBtn.disabled = state.exporting || state.savingExport;
    }
    renderTrackList();
    updateInlineEstimate();
  }

  function activateTrack(track, options) {
    if (!track) return;
    if (state.exporting || state.savingExport) return;
    const opts = options || {};
    resetPlaybackState();

    state.activeTrackId = track.id;
    state.audioId = track.id;
    state.buffer = track.buffer;
    state.fileName = track.name;
    state.fileSize = track.size;
    state.duration = track.duration;
    state.sourceSampleRate = track.sampleRate;
    state.sourceChannels = track.channels;
    state.isDemo = track.isDemo;
    state.wavePeaks = track.peaks;
    state.previewStart = 0;
    state.preview = null;
    state.previewDirty = true;
    state.renderGeneration++;
    state.rendering = false;
    state.renderProgress = 0;
    state.resumeAfterRender = false;
    state.pausedOffset = 0;
    state.atEnd = false;

    els.fileName.textContent = state.fileName;
    els.fileName.title = state.fileName;
    displayWorkspace(true);
    updateFileMeta();
    updateRuler();
    updateDynamicHints();
    updateWindowUI();
    updateModeUI();
    updateLoopUI();
    updateTransportUI();
    updateBatchUI();
    drawWaveform();

    if (opts.scroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    schedulePreview(80, false);
  }

  function clearAllTracks() {
    resetPlaybackState();
    state.tracks = [];
    state.activeTrackId = null;
    state.buffer = null;
    state.fileName = '';
    state.fileSize = 0;
    state.duration = 0;
    state.sourceSampleRate = 0;
    state.sourceChannels = 0;
    state.isDemo = false;
    state.wavePeaks = null;
    state.preview = null;
    state.previewDirty = true;
    state.renderGeneration++;
    state.rendering = false;
    state.renderProgress = 0;
    state.pausedOffset = 0;
    state.atEnd = false;
    clearExportResult();
    updateBatchUI();
    displayWorkspace(false);
    els.fileInput.value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function loadFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    if (state.exporting || state.savingExport) {
      toast('正在导出或保存，暂时不能添加音频。', 'error');
      return;
    }
    if (state.isPlaying) pausePlayback();
    const generation = ++state.loadGeneration;
    const added = [];
    const failed = [];
    setLoading(true, files.length > 1 ? `正在读取 1/${files.length} 段…` : '正在读取音频…', '文件只在本机处理');
    try {
      if (state.ctx && state.ctx.state === 'suspended') {
        state.ctx.resume().catch(() => {});
      }
      ensureAudioContext();
      for (let index = 0; index < files.length; index++) {
        if (generation !== state.loadGeneration) return;
        const file = files[index];
        setLoading(
          true,
          files.length > 1 ? `正在读取 ${index + 1}/${files.length} 段…` : '正在读取音频…',
          `${file.name} · ${formatBytes(file.size)}`
        );
        await nextTick();
        try {
          const arrayBuffer = await file.arrayBuffer();
          if (generation !== state.loadGeneration) return;
          const buffer = await decodeAudioData(arrayBuffer);
          if (generation !== state.loadGeneration) return;
          if (!buffer || !buffer.length || buffer.duration < 0.05) throw new Error('音频过短或为空');
          added.push(createTrack(buffer, {
            name: file.name,
            size: file.size
          }));
        } catch (error) {
          console.warn('载入失败', file.name, error);
          failed.push(file.name);
        }
      }
      if (generation !== state.loadGeneration) return;

      if (added.length) {
        const hadTracks = state.tracks.length > 0;
        clearExportResult();
        state.tracks.push(...added);
        if (!state.activeTrackId) {
          activateTrack(added[0], { scroll: true });
        } else {
          updateBatchUI();
          updateDynamicHints();
        }
        const presetName = state.tweaked ? '当前自定义参数' : ((LL.PRESETS.find((item) => item.id === state.basePreset) || {}).name || '当前参数');
        if (hadTracks) {
          toast(`已添加 ${added.length} 段，共 ${state.tracks.length} 段。`, 'good', 3200);
        } else {
          toast(`已载入 ${added.length} 段 · 使用「${presetName}」，可用 A/B 对比原声。`, 'good', 3800);
        }
        const total = totalTracksDuration();
        if (total > 30 * 60) {
          toast(`当前音频总时长 ${formatClock(total)}，建议分批处理以节省手机内存。`, 'error', 5800);
        }
      }

      if (failed.length) {
        const names = failed.slice(0, 3).join('、');
        toast(`${failed.length} 段无法读取：${names}${failed.length > 3 ? ' 等' : ''}`, 'error', 5800);
      } else if (!added.length) {
        toast('没有成功载入音频，请尝试 MP3 / WAV / M4A 格式。', 'error', 5200);
      }
    } catch (error) {
      console.error(error);
      toast('读取音频失败，请检查文件格式或剩余内存。', 'error', 5200);
    } finally {
      if (generation === state.loadGeneration) {
        setLoading(false);
        els.fileInput.value = '';
      }
    }
  }

  async function loadDemo() {
    const base64 = window.__DEMO_AUDIO_B64__;
    if (!base64) return;
    if (state.exporting || state.savingExport) {
      toast('正在导出或保存，暂时不能添加音频。', 'error');
      return;
    }
    if (state.isPlaying) pausePlayback();
    ++state.loadGeneration;
    if (state.ctx && state.ctx.state === 'suspended') state.ctx.resume().catch(() => {});
    setLoading(true, '正在载入示例…', '合成语音，仅用于试听处理效果');
    try {
      ensureAudioContext();
      const bytes = base64ToBytes(base64);
      const demoSize = bytes.byteLength;
      const buffer = await decodeAudioData(bytes.buffer);
      if (!buffer || !buffer.length) throw new Error('示例解码失败');
      const track = createTrack(buffer, {
        name: '示例 · 英语听力对话（合成语音）',
        size: demoSize,
        demo: true
      });
      clearExportResult();
      state.tracks.push(track);
      if (!state.activeTrackId) {
        activateTrack(track, { scroll: true });
      } else {
        updateBatchUI();
        updateDynamicHints();
      }
      toast('示例已载入。先听「原声」，再切到「模拟」对比。', 'good', 3600);
    } catch (error) {
      console.error(error);
      toast('示例载入失败，请直接选择你的听力文件。', 'error');
    } finally {
      setLoading(false);
    }
  }

  function base64ToBytes(base64) {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function resetPlaybackState() {
    state.isPlaying = false;
    state.pausedOffset = 0;
    state.atEnd = false;
    state.playWindow = null;
    state.playStartedAt = 0;
    state.playStartOffset = 0;
    haltActiveSource();
    cancelAnimationFrame(state.rafId);
    state.rafId = 0;
    state.dragging = false;
  }

  function removeTrack(trackId) {
    if (state.exporting || state.savingExport) {
      toast('正在导出或保存，暂时不能移除音频。', 'error');
      return;
    }
    const index = state.tracks.findIndex((track) => track.id === trackId);
    if (index < 0) return;
    const wasActive = state.tracks[index].id === state.activeTrackId;
    const removedName = state.tracks[index].name;
    state.tracks.splice(index, 1);
    clearExportResult();
    if (!state.tracks.length) {
      clearAllTracks();
    } else if (wasActive) {
      activateTrack(state.tracks[Math.min(index, state.tracks.length - 1)], { scroll: false });
    } else {
      updateBatchUI();
    }
    toast(`已移除「${removedName}」`, 'good', 2400);
  }

  function displayWorkspace(show) {
    els.emptyView.hidden = show;
    els.workspace.hidden = !show;
  }

  /* ------------------------------------------------------------------ */
  /* 试听渲染                                                            */
  /* ------------------------------------------------------------------ */

  function invalidatePreview() {
    state.previewDirty = true;
    state.renderGeneration++;
    state.rendering = false;
    state.renderProgress = 0;
    state.renderPromise = null;
    updateTransportUI();
    drawWaveform();
  }

  function isPreviewValid() {
    if (!state.preview || state.previewDirty) return false;
    return state.preview.signature === makeSignature(previewWindow());
  }

  async function renderPreview() {
    if (!state.buffer) return false;
    const win = previewWindow();
    const signature = makeSignature(win);
    if (isPreviewValid()) return true;

    const generation = ++state.renderGeneration;
    state.rendering = true;
    state.renderProgress = 0.005;
    updateTransportUI();

    const promise = (async () => {
      try {
        const sr = state.sourceSampleRate;
        const startSample = Math.max(0, Math.min(state.buffer.length, Math.floor(win.start * sr)));
        const totalFrames = Math.min(state.buffer.length - startSample, Math.max(1, Math.round(win.duration * sr)));
        if (totalFrames <= 0) return false;

        const sourceChannels = Math.min(2, state.buffer.numberOfChannels);
        const inputChannels = [];
        for (let ch = 0; ch < sourceChannels; ch++) {
          inputChannels.push(state.buffer.getChannelData(ch).subarray(startSample, startSample + totalFrames));
        }

        const engine = new LL.Engine({
          sampleRate: sr,
          channels: sourceChannels,
          params: state.params
        });
        const out = Array.from({ length: engine.outChannels }, () => new Float32Array(totalFrames));
        const chunkFrames = Math.max(16, Math.floor((sr * 1.5) / 16) * 16);

        for (let offset = 0; offset < totalFrames; offset += chunkFrames) {
          if (generation !== state.renderGeneration) return false;
          const length = Math.min(chunkFrames, totalFrames - offset);
          const chunk = inputChannels.map((channel) => channel.subarray(offset, offset + length));
          const processed = engine.process(chunk);
          for (let ch = 0; ch < out.length; ch++) out[ch].set(processed[ch], offset);
          state.renderProgress = Math.min(0.98, (offset + length) / totalFrames);
          updateTransportUI();
          await nextTick();
        }

        if (generation !== state.renderGeneration) return false;

        const ctx = ensureAudioContext();
        const audioBuffer = ctx.createBuffer(engine.outChannels, totalFrames, sr);
        for (let ch = 0; ch < out.length; ch++) audioBuffer.copyToChannel(out[ch], ch);
        const peaks = computePeaks(out, 1200);

        if (generation !== state.renderGeneration) return false;

        state.preview = {
          buffer: audioBuffer,
          peaks,
          signature,
          start: win.start,
          duration: totalFrames / sr,
          channels: engine.outChannels
        };
        state.previewDirty = false;
        state.rendering = false;
        state.renderProgress = 1;
        updateTransportUI();
        updateWindowUI();
        drawWaveform();
        return true;
      } catch (error) {
        if (generation === state.renderGeneration) {
          console.error(error);
          state.rendering = false;
          state.previewDirty = true;
          state.renderProgress = 0;
          updateTransportUI();
          toast('试听生成失败，请尝试重新载入音频。', 'error');
        }
        return false;
      } finally {
        if (generation === state.renderGeneration) {
          state.rendering = false;
          state.renderPromise = null;
          updateTransportUI();
        }
      }
    })();

    state.renderPromise = promise;
    return promise;
  }

  async function ensurePreview() {
    if (isPreviewValid()) return true;
    clearTimeout(state.previewTimer);
    state.previewTimer = 0;
    if (state.rendering && state.renderPromise) {
      await state.renderPromise;
      if (isPreviewValid()) return true;
    }
    return renderPreview();
  }

  function schedulePreview(delay, resume) {
    if (!state.buffer) return;
    if (resume) {
      state.resumeAfterRender = true;
      state.resumeToken++;
    } else if (!state.isPlaying) {
      state.resumeAfterRender = false;
      state.resumeToken++;
    }
    clearTimeout(state.previewTimer);
    state.previewTimer = setTimeout(() => {
      state.previewTimer = 0;
      autoApplyPreview().catch((error) => console.error(error));
    }, Math.max(0, delay));
  }

  async function autoApplyPreview() {
    if (!state.buffer) return;
    const resumeToken = state.resumeToken;
    const wasPlaying = state.isPlaying && state.playMode === 'processed';
    const ok = await renderPreview();
    if (!ok) {
      if (state.resumeToken === resumeToken) state.resumeAfterRender = false;
      return;
    }
    if (wasPlaying && state.isPlaying && state.playMode === 'processed') {
      state.resumeAfterRender = false;
      const pos = getClipPosition();
      await playFrom(pos, { skipEnsure: true });
    } else if (state.resumeAfterRender && !state.isPlaying) {
      state.resumeAfterRender = false;
      await playFrom(0, { skipEnsure: state.playMode === 'original' });
    } else {
      state.resumeAfterRender = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* 播放控制                                                            */
  /* ------------------------------------------------------------------ */

  function haltActiveSource() {
    const source = state.activeSource;
    const gain = state.activeGain;
    state.activeSource = null;
    state.activeGain = null;
    if (!source) return;
    source.onended = null;
    try {
      const ctx = state.ctx;
      const now = ctx.currentTime;
      if (gain) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.035);
      }
      source.stop(now + 0.045);
    } catch (error) {
      /* 已经停止的 source 会抛错，忽略 */
    }
  }

  function getClipPosition() {
    if (!state.isPlaying || !state.playWindow) return state.pausedOffset;
    const win = state.playWindow;
    const elapsed = Math.max(0, state.ctx.currentTime - state.playStartedAt);
    let pos = state.playStartOffset + elapsed;
    if (win.duration <= 0) return 0;
    if (state.loop) pos %= win.duration;
    else pos = Math.min(pos, win.duration);
    return clamp(pos, 0, win.duration);
  }

  function startRaf() {
    if (state.rafId) return;
    let last = 0;
    const loop = (time) => {
      if (!state.isPlaying) {
        state.rafId = 0;
        return;
      }
      if (time - last > 32) {
        updateTimeUI();
        drawWaveform();
        last = time;
      }
      state.rafId = requestAnimationFrame(loop);
    };
    state.rafId = requestAnimationFrame(loop);
  }

  function stopRaf() {
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = 0;
  }

  async function playFrom(offset, options) {
    if (state.startingPlayback) return false;
    state.startingPlayback = true;
    try {
      const opts = options || {};
      if (!state.buffer) return false;
      ensureAudioContext();
      if (state.ctx.state === 'suspended') {
        try { await state.ctx.resume(); } catch (error) { /* 由浏览器策略决定 */ }
      }

      if (state.playMode === 'processed' && !opts.skipEnsure) {
        clearTimeout(state.previewTimer);
        state.previewTimer = 0;
        const ok = await ensurePreview();
        if (!ok) return false;
      }

      if (state.playMode === 'processed' && !isPreviewValid()) {
        return false;
      }

      const win = previewWindow();
      const playDuration = state.playMode === 'processed' && state.preview ? state.preview.duration : win.duration;
      if (playDuration <= 0) return false;
      offset = clamp(offset, 0, Math.max(0, playDuration - 0.01));

      const ctx = ensureAudioContext();
      const sourceBuffer = state.playMode === 'processed' ? state.preview.buffer : state.buffer;
      if (!sourceBuffer) return false;

      haltActiveSource();
      state.playWindow = { start: win.start, duration: playDuration };
      state.playStartedAt = ctx.currentTime + 0.02;
      state.playStartOffset = offset;
      state.pausedOffset = offset;
      state.atEnd = false;
      state.isPlaying = true;
      state.resumeAfterRender = false;
      state.resumeToken++;

      const source = ctx.createBufferSource();
      source.buffer = sourceBuffer;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain);
      gain.connect(state.masterGain);

      let sourceOffset;
      let remaining = playDuration - offset;
      if (state.playMode === 'processed') {
        sourceOffset = offset;
        source.loopStart = 0;
        source.loopEnd = sourceBuffer.duration;
      } else {
        sourceOffset = win.start + offset;
        source.loopStart = win.start;
        source.loopEnd = win.start + win.duration;
      }
      source.loop = state.loop;

      const when = state.playStartedAt;
      const fade = 0.028;
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(1, when + fade);

      try {
        if (state.loop) {
          source.start(when, sourceOffset);
        } else {
          source.start(when, sourceOffset, Math.max(0.02, remaining));
        }
      } catch (error) {
        console.error(error);
        state.isPlaying = false;
        updateTransportUI();
        return false;
      }

      state.activeSource = source;
      state.activeGain = gain;
      source.onended = () => {
        if (state.activeSource !== source) return;
        if (state.loop) return;
        state.isPlaying = false;
        state.atEnd = true;
        state.pausedOffset = state.playWindow ? state.playWindow.duration : playDuration;
        state.activeSource = null;
        state.activeGain = null;
        stopRaf();
        updateTimeUI();
        updateTransportUI();
        drawWaveform();
      };

      updateTransportUI();
      updateTimeUI();
      drawWaveform();
      startRaf();
      return true;
    } finally {
      state.startingPlayback = false;
    }
  }

  function pausePlayback() {
    if (!state.isPlaying) return;
    const pos = getClipPosition();
    state.pausedOffset = pos;
    state.isPlaying = false;
    state.resumeAfterRender = false;
    state.resumeToken++;
    haltActiveSource();
    stopRaf();
    updateTimeUI();
    updateTransportUI();
    drawWaveform();
  }

  async function togglePlay() {
    if (!state.buffer) {
      openFilePicker();
      return;
    }
    if (state.isPlaying) {
      pausePlayback();
      return;
    }
    ensureAudioContext();
    if (state.ctx.state === 'suspended') {
      try { await state.ctx.resume(); } catch (error) { /* 继续尝试播放 */ }
    }
    const win = previewWindow();
    let offset = state.pausedOffset;
    if (state.atEnd || offset >= win.duration - 0.03) offset = 0;
    await playFrom(offset);
  }

  async function switchPlayMode(mode) {
    if (mode !== 'original' && mode !== 'processed') return;
    if (mode === state.playMode) return;
    const wasPlaying = state.isPlaying;
    const position = wasPlaying ? getClipPosition() : state.pausedOffset;
    if (wasPlaying) {
      state.isPlaying = false;
      haltActiveSource();
      stopRaf();
    }
    state.playMode = mode;
    updateModeUI();
    updateWindowUI();

    if (mode === 'processed' && !isPreviewValid()) {
      schedulePreview(0);
    }

    if (wasPlaying) {
      if (mode === 'processed') {
        const ok = await ensurePreview();
        if (!ok) {
          updateTransportUI();
          return;
        }
      }
      await playFrom(position, { skipEnsure: mode === 'original' });
    } else {
      updateTransportUI();
      drawWaveform();
    }
  }

  async function toggleLoop() {
    const wasPlaying = state.isPlaying;
    const position = wasPlaying ? getClipPosition() : state.pausedOffset;
    state.loop = !state.loop;
    updateLoopUI();
    if (wasPlaying) {
      await playFrom(position, { skipEnsure: true });
    } else {
      updateTransportUI();
      drawWaveform();
    }
  }

  function seekTo(time, resume, options) {
    if (!state.buffer) return;
    const opts = options || {};
    const wasPlaying = state.isPlaying;
    if (wasPlaying) pausePlayback();
    state.previewStart = clamp(time, 0, Math.max(0, state.duration - 0.15));
    state.pausedOffset = 0;
    state.atEnd = false;
    state.previewDirty = true;
    state.renderGeneration++;
    state.rendering = false;
    state.renderProgress = 0;
    state.renderPromise = null;
    updateWindowUI();
    updateTransportUI();
    drawWaveform();
    if (!opts.deferRender) schedulePreview(120, resume || wasPlaying);
  }

  function pointerTime(event) {
    const rect = els.waveCanvas.getBoundingClientRect();
    const x = clamp(event.clientX - rect.left, 0, rect.width);
    return (x / Math.max(1, rect.width)) * state.duration;
  }

  function onWavePointerDown(event) {
    if (!state.buffer) return;
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    els.waveCanvas.focus({ preventScroll: true });
    state.dragging = true;
    state.dragWasPlaying = state.isPlaying;
    if (state.isPlaying) pausePlayback();
    if (els.waveCanvas.setPointerCapture) {
      try { els.waveCanvas.setPointerCapture(event.pointerId); } catch (error) { /* ignore */ }
    }
    seekTo(pointerTime(event), false, { deferRender: true });
  }

  function onWavePointerMove(event) {
    if (!state.dragging) return;
    event.preventDefault();
    const time = pointerTime(event);
    state.previewStart = clamp(time, 0, Math.max(0, state.duration - 0.15));
    state.pausedOffset = 0;
    updateWindowUI();
    drawWaveform();
  }

  function endWaveDrag(event) {
    if (!state.dragging) return;
    state.dragging = false;
    if (els.waveCanvas.releasePointerCapture && event && event.pointerId !== undefined) {
      try { els.waveCanvas.releasePointerCapture(event.pointerId); } catch (error) { /* ignore */ }
    }
    schedulePreview(120, state.dragWasPlaying);
    state.dragWasPlaying = false;
  }

  function onWaveKeyDown(event) {
    if (!state.buffer) return;
    const step = event.shiftKey ? 5 : 1;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const delta = event.key === 'ArrowLeft' ? -step : step;
      seekTo(state.previewStart + delta, state.isPlaying);
    } else if (event.key === 'Home') {
      event.preventDefault();
      seekTo(0, state.isPlaying);
    } else if (event.key === 'End') {
      event.preventDefault();
      seekTo(Math.max(0, state.duration - PREVIEW_SECONDS), state.isPlaying);
    } else if (event.key === ' ') {
      event.preventDefault();
      togglePlay();
    }
  }

  /* ------------------------------------------------------------------ */
  /* 参数交互                                                            */
  /* ------------------------------------------------------------------ */

  function paramChanged(section, key, value, options) {
    const opts = options || {};
    const oldValue = getParam(section, key);
    if (oldValue === value) return;
    setParamValue(section, key, value);
    if (!opts.silent) refreshTweaked();
    updateControlDisplay(section, key);
    updateSectionStates();
    updateNoiseMeter();
    updateDynamicHints();
    updateInlineEstimate();
    if (!opts.defer) {
      invalidatePreview();
      schedulePreview(300);
    }
  }

  function onEffectsInput(event) {
    const range = event.target.closest('input[type="range"]');
    if (!range) return;
    const control = range.closest('[data-control]');
    if (!control) return;
    const [section, key] = control.dataset.control.split('.');
    const def = CONTROL_MAP[section][key];
    const value = sliderToValue(def, range.value);
    setRangeFill(range);
    const number = $('input[type="number"]', control);
    if (number) number.value = formatNumber(value, def.step);
    setParamValue(section, key, value);
    refreshTweaked();
    updateSectionStates();
    updateNoiseMeter();
    updateDynamicHints();
    updateInlineEstimate();
    clearTimeout(state.previewTimer);
    state.previewTimer = 0;
    // 拖动过程中只更新数值，松手后再生成，避免反复占用 CPU
  }

  function onEffectsChange(event) {
    const target = event.target;
    if (target.matches('input[type="range"]')) {
      const control = target.closest('[data-control]');
      if (!control) return;
      const [section, key] = control.dataset.control.split('.');
      invalidatePreview();
      schedulePreview(220);
      return;
    }
    if (target.matches('input[type="number"]')) {
      const control = target.closest('[data-control]');
      if (!control) return;
      const [section, key] = control.dataset.control.split('.');
      const def = CONTROL_MAP[section][key];
      let value = Number(target.value);
      if (!Number.isFinite(value)) {
        target.value = formatNumber(getParam(section, key), def.step);
        return;
      }
      value = clamp(roundToStep(value, def.step), def.min, def.max);
      if (value === getParam(section, key)) {
        target.value = formatNumber(value, def.step);
        return;
      }
      target.value = formatNumber(value, def.step);
      paramChanged(section, key, value);
    }
  }

  function onEffectsClick(event) {
    const switchButton = event.target.closest('[data-switch]');
    if (switchButton) {
      const [section, key] = switchButton.dataset.switch.split('.');
      paramChanged(section, key, !getParam(section, key));
      return;
    }

    const choice = event.target.closest('[data-choice]');
    if (choice) {
      const [section, key] = choice.dataset.choice.split('.');
      paramChanged(section, key, Number(choice.dataset.value));
      return;
    }

    const toggle = event.target.closest('[data-card-toggle]');
    if (toggle) {
      const card = toggle.closest('.effect-card');
      if (!card) return;
      const collapsed = card.classList.toggle('is-collapsed');
      $$('[data-card-toggle]', card).forEach((button) => button.setAttribute('aria-expanded', collapsed ? 'false' : 'true'));
      const chevron = $('.chevron', card);
      if (chevron) chevron.setAttribute('aria-label', `${collapsed ? '展开' : '收起'}${card.dataset.section === 'noise' ? '环境噪声' : ''}`);
      updateCollapseAllButton();
      return;
    }

    const reset = event.target.closest('[data-reset-section]');
    if (reset) {
      resetSection(reset.dataset.resetSection);
      return;
    }

    if (event.target.closest('#newSeedBtn')) {
      const seed = Math.floor(1 + Math.random() * 99999998);
      state.params.seed = seed;
      const seedLabel = $('#seedValue');
      if (seedLabel) seedLabel.textContent = seed;
      invalidatePreview();
      schedulePreview(150);
      toast('已换一组噪声纹理。', 'good');
    }
  }

  function resetSection(sectionId) {
    const preset = LL.presetValues(state.basePreset);
    for (const def of CONTROL_MAP[sectionId]._section.controls) {
      state.params[sectionId][def.key] = preset[sectionId][def.key];
    }
    syncAllControls();
    refreshTweaked();
    updateSectionStates();
    updateInlineEstimate();
    invalidatePreview();
    schedulePreview(160);
    toast('本组参数已恢复为预设值。', 'good');
  }

  function applyPreset(id) {
    const seed = state.params.seed;
    state.params = LL.presetValues(id);
    state.params.seed = seed;
    state.basePreset = id;
    state.tweaked = false;
    syncAllControls();
    updatePresetUI();
    updateInlineEstimate();
    invalidatePreview();
    schedulePreview(100);
  }

  function resetAll() {
    const seed = state.params.seed;
    state.params = LL.presetValues(state.basePreset);
    state.params.seed = seed;
    state.tweaked = false;
    syncAllControls();
    updatePresetUI();
    updateInlineEstimate();
    invalidatePreview();
    schedulePreview(100);
    toast('已恢复当前预设的全部参数。', 'good');
  }

  function updateCollapseAllButton() {
    const cards = $$('.effect-card');
    const collapsed = cards.length > 0 && cards.every((card) => card.classList.contains('is-collapsed'));
    els.collapseAllBtn.textContent = collapsed ? '全部展开' : '全部收起';
    state.allCollapsed = collapsed;
  }

  function toggleAllCards() {
    const collapse = !state.allCollapsed;
    $$('.effect-card').forEach((card) => {
      card.classList.toggle('is-collapsed', collapse);
      $$('[data-card-toggle]', card).forEach((button) => button.setAttribute('aria-expanded', collapse ? 'false' : 'true'));
    });
    updateCollapseAllButton();
  }

  /* ------------------------------------------------------------------ */
  /* 导出                                                                */
  /* ------------------------------------------------------------------ */

  const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];
  const MP3_BITRATES = [96, 128, 192];

  function mp3AvailabilityForTracks(tracks) {
    if (!window.lamejs || !window.lamejs.Mp3Encoder) {
      return { available: false, reason: '当前环境缺少 MP3 编码器，请使用 WAV 导出。' };
    }
    const unsupported = tracks.find((track) => !MP3_RATES.includes(track.sampleRate));
    if (unsupported) {
      return { available: false, reason: `「${unsupported.name}」的采样率不在 MP3 支持范围内，请使用 WAV。` };
    }
    return { available: true, reason: '' };
  }

  function tracksForScope(scope) {
    if (scope === 'all') return state.tracks.slice();
    const active = getActiveTrack();
    return active ? [active] : [];
  }

  function channelsLabelForTracks(tracks) {
    if (!tracks.length) return '—';
    const values = new Set(tracks.map((track) => trackOutputChannels(track)));
    if (values.size === 1) return values.has(1) ? '单声道' : '立体声';
    return '按各段';
  }

  function rateLabelForTracks(tracks) {
    if (!tracks.length) return '';
    const values = new Set(tracks.map((track) => track.sampleRate));
    return values.size === 1 ? formatFrequency(tracks[0].sampleRate) : '混合采样率';
  }

  function estimateBytesForScope(scope, format, bitrate) {
    const tracks = tracksForScope(scope);
    let total = 0;
    for (const track of tracks) total += estimateTrackBytes(track, format, bitrate);
    if (scope === 'all' && tracks.length > 1) total += 160 + tracks.length * 120;
    return Math.round(total);
  }

  function presetNameForFilename() {
    return state.tweaked
      ? '自定义'
      : ((LL.PRESETS.find((item) => item.id === state.basePreset) || {}).name || '模拟');
  }

  function defaultOutputBase(track) {
    const original = (track && track.name ? track.name : '听力音频')
      .replace(/\.[^.]+$/, '')
      .replace(/[\s_-]+$/g, '')
      .trim();
    return sanitizeExportBase(`${original || '听力音频'}_副本`, '听力音频_副本');
  }

  function defaultZipBase(tracks) {
    return sanitizeExportBase(
      `听境_批量_考场模拟_${presetNameForFilename()}_${tracks.length}段`,
      '听境_批量_考场模拟'
    );
  }

  function sanitizeExportBase(raw, fallback) {
    let value = String(raw == null ? '' : raw).trim();
    value = value.replace(/[\\/:*?"<>|\r\n]/g, '_');
    value = value.replace(/\.(mp3|wav|m4a|aac|ogg|oga|flac|opus|webm|zip)$/i, '');
    value = value.replace(/^[.\s]+|[.\s]+$/g, '');
    if (!value) value = fallback;
    return value.slice(0, 80);
  }

  function normalizeExportBases(values, tracks) {
    const used = new Set();
    return tracks.map((track, index) => {
      const base = sanitizeExportBase(values[index], defaultOutputBase(track));
      let candidate = base;
      let suffix = 2;
      while (used.has(candidate.toLowerCase())) {
        candidate = `${base} (${suffix})`;
        suffix++;
      }
      used.add(candidate.toLowerCase());
      return candidate;
    });
  }

  function exportResultMessage(result) {
    if (!result) return '';
    if (result.scope === 'all') {
      return `${result.count} 段已打包 · ${result.filename} · ${formatBytes(result.size)}`;
    }
    return `${result.filename} · ${formatBytes(result.size)}`;
  }

  /* ---------- 批量 ZIP（不压缩，直接存储） ---------- */

  const ZIP_CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32Update(crc, bytes) {
    let value = crc;
    for (let i = 0; i < bytes.length; i++) {
      value = ZIP_CRC_TABLE[(value ^ bytes[i]) & 0xFF] ^ (value >>> 8);
    }
    return value >>> 0;
  }

  async function crc32OfBlob(blob, token) {
    let crc = 0xFFFFFFFF;
    if (blob.stream) {
      const reader = blob.stream().getReader();
      while (true) {
        if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
        const chunk = await reader.read();
        if (chunk.done) break;
        crc = crc32Update(crc, chunk.value);
      }
    } else {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
      crc = crc32Update(crc, bytes);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function dosDateTime(date) {
    const value = date || new Date();
    const year = Math.max(1980, value.getFullYear());
    return {
      time: (value.getHours() << 11) | (value.getMinutes() << 5) | (value.getSeconds() >> 1),
      date: ((year - 1980) << 9) | ((value.getMonth() + 1) << 5) | value.getDate()
    };
  }

  function uniqueZipName(original, used) {
    const dot = original.lastIndexOf('.');
    const base = dot > 0 ? original.slice(0, dot) : original;
    const ext = dot > 0 ? original.slice(dot) : '';
    let candidate = original;
    let index = 2;
    while (used.has(candidate.toLowerCase())) {
      candidate = `${base} (${index})${ext}`;
      index++;
    }
    used.add(candidate.toLowerCase());
    return candidate;
  }

  async function createZip(results, token, onProgress) {
    if (!window.TextEncoder) throw new Error('当前浏览器不支持 ZIP 打包');
    const parts = [];
    const entries = [];
    const usedNames = new Set();
    const stamp = dosDateTime(new Date());
    let offset = 0;

    for (let index = 0; index < results.length; index++) {
      if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
      const result = results[index];
      const filename = uniqueZipName(result.filename, usedNames);
      const nameBytes = new TextEncoder().encode(filename);
      const size = result.blob.size;
      if (size > 0xFFFFFFFF || offset > 0xFFFFFFFF) {
        throw new Error('批量文件超过 4 GB，请分批导出');
      }
      const crc = await crc32OfBlob(result.blob, token);
      const header = new Uint8Array(30 + nameBytes.length);
      const view = new DataView(header.buffer);
      view.setUint32(0, 0x04034B50, true);
      view.setUint16(4, 20, true);
      view.setUint16(6, 0x0800, true);
      view.setUint16(8, 0, true);
      view.setUint16(10, stamp.time, true);
      view.setUint16(12, stamp.date, true);
      view.setUint32(14, crc, true);
      view.setUint32(18, size, true);
      view.setUint32(22, size, true);
      view.setUint16(26, nameBytes.length, true);
      view.setUint16(28, 0, true);
      header.set(nameBytes, 30);

      parts.push(header, result.blob);
      entries.push({ filename, nameBytes, crc, size, offset });
      offset += header.length + size;
      if (onProgress) onProgress((index + 1) / results.length, `正在打包 ${index + 1}/${results.length}…`);
      await nextTick();
    }

    if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
    const centralParts = [];
    let centralSize = 0;
    for (const entry of entries) {
      const header = new Uint8Array(46 + entry.nameBytes.length);
      const view = new DataView(header.buffer);
      view.setUint32(0, 0x02014B50, true);
      view.setUint16(4, 20, true);
      view.setUint16(6, 20, true);
      view.setUint16(8, 0x0800, true);
      view.setUint16(10, 0, true);
      view.setUint16(12, stamp.time, true);
      view.setUint16(14, stamp.date, true);
      view.setUint32(16, entry.crc, true);
      view.setUint32(20, entry.size, true);
      view.setUint32(24, entry.size, true);
      view.setUint16(28, entry.nameBytes.length, true);
      view.setUint16(30, 0, true);
      view.setUint16(32, 0, true);
      view.setUint16(34, 0, true);
      view.setUint16(36, 0, true);
      view.setUint32(38, 0, true);
      view.setUint32(42, entry.offset, true);
      header.set(entry.nameBytes, 46);
      centralParts.push(header);
      centralSize += header.length;
    }

    if (centralSize > 0xFFFFFFFF || offset > 0xFFFFFFFF || entries.length > 0xFFFF) {
      throw new Error('批量文件超过 ZIP 限制，请分批导出');
    }

    const eocd = new Uint8Array(22);
    const endView = new DataView(eocd.buffer);
    endView.setUint32(0, 0x06054B50, true);
    endView.setUint16(4, 0, true);
    endView.setUint16(6, 0, true);
    endView.setUint16(8, entries.length, true);
    endView.setUint16(10, entries.length, true);
    endView.setUint32(12, centralSize, true);
    endView.setUint32(16, offset, true);
    endView.setUint16(20, 0, true);

    const blob = new Blob([...parts, ...centralParts, eocd], { type: 'application/zip' });
    return {
      blob,
      files: entries.map((entry) => ({ filename: entry.filename, size: entry.size }))
    };
  }

  /* ---------- 单段渲染 ---------- */

  async function renderTrackBlob(track, format, bitrate, token, filename, onProgress) {
    if (!track) throw new Error('没有可导出的音频');
    const totalFrames = track.buffer.length;
    const sourceChannels = Math.min(2, track.channels);
    const engine = new LL.Engine({
      sampleRate: track.sampleRate,
      channels: sourceChannels,
      params: state.params
    });
    const outChannels = engine.outChannels;
    const parts = [];
    const blockFrames = Math.max(16, Math.floor((track.sampleRate * 2) / 16) * 16);
    let encoder = null;
    let processedFrames = 0;

    if (format === 'mp3') {
      const availability = mp3AvailabilityForTracks([track]);
      if (!availability.available) throw new Error(availability.reason);
      encoder = new window.lamejs.Mp3Encoder(outChannels, track.sampleRate, bitrate);
    } else {
      parts.push(createWavHeader(totalFrames, outChannels, track.sampleRate));
    }

    for (let offset = 0; offset < totalFrames; offset += blockFrames) {
      if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
      const length = Math.min(blockFrames, totalFrames - offset);
      const input = [];
      for (let ch = 0; ch < sourceChannels; ch++) {
        input.push(track.buffer.getChannelData(ch).subarray(offset, offset + length));
      }
      const processed = engine.process(input);
      const int16 = processed.map((channel) => {
        const data = new Int16Array(channel.length);
        for (let i = 0; i < channel.length; i++) {
          const value = clamp(channel[i], -1, 1);
          data[i] = Math.round(value < 0 ? value * 32768 : value * 32767);
        }
        return data;
      });

      if (format === 'wav') {
        const interleaved = new Int16Array(length * outChannels);
        for (let i = 0; i < length; i++) {
          for (let ch = 0; ch < outChannels; ch++) {
            interleaved[i * outChannels + ch] = int16[ch][i];
          }
        }
        parts.push(interleaved.buffer);
      } else {
        const block = 1152;
        for (let i = 0; i < length; i += block) {
          if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
          const end = Math.min(length, i + block);
          const left = int16[0].subarray(i, end);
          const right = outChannels > 1 ? int16[1].subarray(i, end) : null;
          const encoded = outChannels > 1 ? encoder.encodeBuffer(left, right) : encoder.encodeBuffer(left);
          if (encoded.length) parts.push(new Uint8Array(encoded));
        }
      }

      processedFrames += length;
      if (onProgress) {
        const ratio = processedFrames / totalFrames;
        onProgress(
          ratio * 0.97,
          `正在处理 ${formatClock(processedFrames / track.sampleRate)} / ${formatClock(track.duration)}`
        );
      }
      await nextTick();
      if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
    }

    if (format === 'mp3') {
      const tail = encoder.flush();
      if (tail.length) parts.push(new Uint8Array(tail));
    }
    if (onProgress) onProgress(1, '正在封装本段…');
    await nextTick();
    if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');

    const blob = new Blob(parts, { type: format === 'mp3' ? 'audio/mpeg' : 'audio/wav' });
    return {
      blob,
      size: blob.size,
      filename,
      format,
      mime: format === 'mp3' ? 'audio/mpeg' : 'audio/wav'
    };
  }

  /* ---------- 批量渲染 ---------- */

  async function exportScope(scope, format, bitrate, names, zipBase, onProgress) {
    const tracks = tracksForScope(scope);
    if (!tracks.length) throw new Error('没有可导出的音频');
    const extension = format === 'mp3' ? 'mp3' : 'wav';
    const token = (state.exportToken || 0) + 1;
    state.exportToken = token;
    const startedAt = performance.now();

    if (scope === 'current') {
      const result = await renderTrackBlob(tracks[0], format, bitrate, token, `${names[0] || defaultOutputBase(tracks[0])}.${extension}`, onProgress);
      if (onProgress) onProgress(0.99, '正在封装文件…');
      await nextTick();
      if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
      const url = URL.createObjectURL(result.blob);
      if (onProgress) onProgress(1, '处理完成');
      return {
        ...result,
        url,
        scope: 'current',
        count: 1,
        signature: exportSignature(scope, format, bitrate, names, zipBase),
        nameBases: names.slice(),
        zipBase: '',
        durationMs: performance.now() - startedAt
      };
    }

    const totalDuration = tracks.reduce((sum, track) => sum + track.duration, 0);
    let done = 0;
    const results = [];
    for (let index = 0; index < tracks.length; index++) {
      if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
      const track = tracks[index];
      const result = await renderTrackBlob(track, format, bitrate, token, `${names[index] || defaultOutputBase(track)}.${extension}`, (ratio, text) => {
        if (!onProgress) return;
        const overall = totalDuration > 0 ? (done + clamp(ratio, 0, 1) * track.duration) / totalDuration : 0;
        onProgress(overall * 0.9, `第 ${index + 1}/${tracks.length} 段 · ${text}`);
      });
      results.push(result);
      done += track.duration;
      if (onProgress) onProgress(Math.min(0.9, (done / Math.max(0.001, totalDuration)) * 0.9), `已完成 ${index + 1}/${tracks.length} 段`);
      await nextTick();
    }

    if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
    if (onProgress) onProgress(0.91, '正在打包 ZIP…');
    const zip = await createZip(results, token, (ratio, text) => {
      if (onProgress) onProgress(0.91 + ratio * 0.08, text);
    });
    if (state.exportToken !== token) throw new Error('EXPORT_CANCELED');
    const filename = `${zipBase || defaultZipBase(tracks)}.zip`;
    const url = URL.createObjectURL(zip.blob);
    if (onProgress) onProgress(1, '处理完成');
    return {
      url,
      blob: zip.blob,
      size: zip.blob.size,
      filename,
      format: 'zip',
      sourceFormat: format,
      mime: 'application/zip',
      scope: 'all',
      count: results.length,
      files: zip.files,
      signature: exportSignature(scope, format, bitrate, names, zipBase),
      nameBases: names.slice(),
      zipBase,
      durationMs: performance.now() - startedAt
    };
  }

  /* ---------- 导出弹窗 ---------- */

  function openExportModal(scope) {
    const active = getActiveTrack();
    if (!active) return;
    if (state.exporting) {
      toast('正在导出，请稍候。', 'error');
      return;
    }
    scope = scope === 'all' && state.tracks.length > 1 ? 'all' : 'current';
    const scopeTracks = tracksForScope(scope);
    if (!scopeTracks.length) return;

    const availability = mp3AvailabilityForTracks(scopeTracks);
    const defaultFormat = availability.available ? 'mp3' : 'wav';
    let format = state.exportModal && state.exportModal.format ? state.exportModal.format : defaultFormat;
    if (!availability.available && format === 'mp3') format = 'wav';
    const bitrate = state.exportModal && state.exportModal.bitrate ? state.exportModal.bitrate : 128;
    const totalDuration = scopeTracks.reduce((sum, track) => sum + track.duration, 0);
    const rangeLabel = scope === 'all'
      ? `全部 ${scopeTracks.length} 段 · ${formatClock(totalDuration)}`
      : `当前 · ${formatClock(active.duration)}`;
    const channelLabel = channelsLabelForTracks(scopeTracks);
    const rateLabel = rateLabelForTracks(scopeTracks);
    const title = scope === 'all' ? `导出全部音频（${scopeTracks.length} 段）` : '导出考场版本';
    const estimateLabel = estimateBytesForScope(scope, format, bitrate);
    const rememberedNames = state.exportResult
      && state.exportResult.scope === scope
      && Array.isArray(state.exportResult.nameBases)
      && state.exportResult.nameBases.length === scopeTracks.length
      ? state.exportResult.nameBases
      : null;
    const initialNames = rememberedNames ? rememberedNames.slice() : scopeTracks.map(defaultOutputBase);
    const initialZipBase = rememberedNames && state.exportResult.zipBase
      ? state.exportResult.zipBase
      : defaultZipBase(scopeTracks);
    const nameRows = scopeTracks.map((track, index) => `
      <label class="export-name-row">
        <span class="export-name-source" title="${escapeHTML(track.name)}">${escapeHTML(track.name)}</span>
        <span class="export-name-field">
          <input type="text" data-export-name="${index}" value="${escapeHTML(initialNames[index])}" maxlength="80" autocomplete="off" spellcheck="false" aria-label="第 ${index + 1} 段输出文件名">
          <span class="export-name-ext export-name-ext-audio">.${format}</span>
        </span>
      </label>
    `).join('');
    const zipRow = scope === 'all' ? `
      <label class="export-name-row export-name-row-zip">
        <span class="export-name-source">ZIP 压缩包</span>
        <span class="export-name-field">
          <input type="text" data-export-zip value="${escapeHTML(initialZipBase)}" maxlength="80" autocomplete="off" spellcheck="false" aria-label="ZIP 文件名">
          <span class="export-name-ext">.zip</span>
        </span>
      </label>
    ` : '';
    const html = `
      <div class="export-summary">
        <div><span>处理范围</span><strong>${escapeHTML(rangeLabel)}</strong></div>
        <div><span>输出规格</span><strong>${escapeHTML(channelLabel)} · ${escapeHTML(rateLabel)}</strong></div>
        <div><span>预计文件</span><strong id="exportSizeEstimate">${formatBytes(estimateLabel)}${scope === 'all' ? '（ZIP）' : ''}</strong></div>
        <div><span>当前预设</span><strong>${escapeHTML(state.tweaked ? '自定义微调' : ((LL.PRESETS.find((item) => item.id === state.basePreset) || {}).name || '自定义'))}</strong></div>
      </div>
      <div class="field-group">
        <div class="field-label">文件格式 <small>${availability.available ? (scope === 'all' ? '全部处理完后打包为 ZIP' : 'MP3 体积更小，兼容性更好') : 'MP3 不可用'}</small></div>
        <div class="segmented" id="formatSwitch">
          <button type="button" data-export-format="mp3" class="${format === 'mp3' ? 'active' : ''}" ${availability.available ? '' : 'disabled'}>MP3</button>
          <button type="button" data-export-format="wav" class="${format === 'wav' ? 'active' : ''}">WAV 无损</button>
        </div>
        ${availability.available ? '' : `<p class="export-unavailable">${escapeHTML(availability.reason)}</p>`}
      </div>
      <div class="field-group" id="bitrateGroup" ${format === 'mp3' ? '' : 'hidden'}>
        <div class="field-label">MP3 码率 <small>听力人声 128 kbps 已足够</small></div>
        <div class="segmented" id="bitrateSwitch">
          ${MP3_BITRATES.map((rate) => `<button type="button" data-export-bitrate="${rate}" class="${rate === bitrate ? 'active' : ''}">${rate} kbps</button>`).join('')}
        </div>
      </div>
      <div class="field-group" id="nameGroup">
        <div class="field-label">输出文件名 <button class="text-btn" type="button" id="resetNamesBtn">恢复默认</button></div>
        <div class="name-list">${nameRows}</div>
        ${scope === 'all' ? `<div class="zip-name-box">${zipRow}</div>` : ''}
        <p class="name-hint">默认在原文件名后接「_副本」，可自行修改；扩展名随格式自动变化。修改名称或格式后，需要重新生成。</p>
      </div>
      <p class="export-hint">${scope === 'all'
        ? '会按列表顺序逐段渲染，最后打包成一个 ZIP。处理期间请保持屏幕开启。'
        : '处理时会按照当前全部参数渲染整段音频，噪声种子与试听一致。处理期间请保持屏幕开启。'}</p>
      <div class="export-progress" id="exportProgress" hidden>
        <div class="progress-top"><span id="exportStage">准备处理…</span><strong id="exportPercent">0%</strong></div>
        <div class="progress-bar"><span id="exportBar"></span></div>
      </div>
      <div class="export-result" id="exportResult" hidden>
        <strong id="exportResultTitle">文件已生成</strong>
        <p id="exportResultText"></p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-quiet" type="button" id="exportCancelBtn">取消</button>
        <a class="btn btn-primary" id="exportSaveLink" hidden>保存文件</a>
        <button class="btn btn-primary" type="button" id="exportStartBtn">开始生成</button>
      </div>
    `;

    state.exportModal = { format, bitrate, availability, scope };
    openModal(title, html);

    const formatSwitch = $('#formatSwitch');
    const bitrateGroup = $('#bitrateGroup');
    const sizeEstimate = $('#exportSizeEstimate');
    const startBtn = $('#exportStartBtn');
    const cancelBtn = $('#exportCancelBtn');
    const progress = $('#exportProgress');
    const progressBar = $('#exportBar');
    const stage = $('#exportStage');
    const percent = $('#exportPercent');
    const resultBox = $('#exportResult');
    const resultTitle = $('#exportResultTitle');
    const resultText = $('#exportResultText');
    const saveLink = $('#exportSaveLink');
    const nameGroup = $('#nameGroup');
    const resetNamesBtn = $('#resetNamesBtn');
    const zipInput = $('[data-export-zip]', nameGroup);

    function setNameInputsDisabled(disabled) {
      $$('input', nameGroup).forEach((input) => { input.disabled = disabled; });
      if (resetNamesBtn) resetNamesBtn.disabled = disabled;
    }

    function readNameState() {
      const inputs = $$('[data-export-name]', nameGroup);
      const names = normalizeExportBases(inputs.map((input) => input.value), scopeTracks);
      const zipBase = scope === 'all'
        ? sanitizeExportBase(zipInput ? zipInput.value : '', defaultZipBase(scopeTracks))
        : '';
      return { names, zipBase };
    }

    function updateNameExtensions() {
      const extension = state.exportModal.format === 'mp3' ? 'mp3' : 'wav';
      $$('.export-name-ext-audio', nameGroup).forEach((span) => { span.textContent = `.${extension}`; });
    }

    function enableExportOptions(enabled) {
      $$('[data-export-format]', formatSwitch).forEach((button) => {
        button.disabled = !enabled || (button.dataset.exportFormat === 'mp3' && !state.exportModal.availability.available);
      });
      $$('[data-export-bitrate]', bitrateGroup).forEach((button) => {
        button.disabled = !enabled;
      });
    }

    function setProgressUI(value, text) {
      progress.hidden = false;
      const pct = Math.round(clamp(value, 0, 1) * 100);
      progressBar.style.width = `${pct}%`;
      percent.textContent = `${pct}%`;
      if (text) stage.textContent = text;
    }

    function currentResult() {
      if (!state.exportResult) return null;
      const { names, zipBase } = readNameState();
      const signature = exportSignature(scope, state.exportModal.format, state.exportModal.bitrate, names, zipBase);
      return state.exportResult.signature === signature ? state.exportResult : null;
    }

    function applyResultUI() {
      const result = currentResult();
      if (state.exporting) {
        setNameInputsDisabled(true);
        resultBox.hidden = true;
        saveLink.hidden = true;
        startBtn.hidden = true;
        return;
      }
      setNameInputsDisabled(false);
      if (result) {
        resultBox.hidden = false;
        resultTitle.textContent = scope === 'all' ? '全部文件已打包' : '文件已生成';
        resultText.textContent = exportResultMessage(result);
        saveLink.href = result.url;
        saveLink.download = result.filename;
        saveLink.textContent = scope === 'all' ? '保存 ZIP' : '保存文件';
        saveLink.hidden = false;
        startBtn.textContent = '重新生成';
        startBtn.hidden = false;
        cancelBtn.textContent = '完成';
        enableExportOptions(true);
      } else {
        resultBox.hidden = true;
        saveLink.hidden = true;
        progress.hidden = true;
        startBtn.textContent = '开始生成';
        startBtn.hidden = false;
        cancelBtn.textContent = '取消';
        enableExportOptions(true);
      }
    }

    function refresh() {
      if (!state.exportModal) return;
      const selectedFormat = state.exportModal.format;
      const selectedBitrate = state.exportModal.bitrate;
      $$('[data-export-format]', formatSwitch).forEach((button) => {
        button.classList.toggle('active', button.dataset.exportFormat === selectedFormat);
      });
      bitrateGroup.hidden = selectedFormat !== 'mp3';
      $$('[data-export-bitrate]', bitrateGroup).forEach((button) => {
        button.classList.toggle('active', Number(button.dataset.exportBitrate) === selectedBitrate);
      });
      sizeEstimate.textContent = `${formatBytes(estimateBytesForScope(scope, selectedFormat, selectedBitrate))}${scope === 'all' ? '（ZIP）' : ''}`;
      updateNameExtensions();
      applyResultUI();
    }

    formatSwitch.addEventListener('click', (event) => {
      const button = event.target.closest('[data-export-format]');
      if (!button || button.disabled || !state.exportModal) return;
      state.exportModal.format = button.dataset.exportFormat;
      refresh();
    });
    bitrateGroup.addEventListener('click', (event) => {
      const button = event.target.closest('[data-export-bitrate]');
      if (!button || !state.exportModal) return;
      state.exportModal.bitrate = Number(button.dataset.exportBitrate);
      refresh();
    });
    nameGroup.addEventListener('input', (event) => {
      if (event.target.matches('input')) {
        updateNameExtensions();
        refresh();
      }
    });
    nameGroup.addEventListener('change', (event) => {
      const input = event.target.closest('input');
      if (!input) return;
      if (input.matches('[data-export-name]')) {
        const index = Number(input.dataset.exportName);
        input.value = sanitizeExportBase(input.value, defaultOutputBase(scopeTracks[index]));
      } else if (input.matches('[data-export-zip]')) {
        input.value = sanitizeExportBase(input.value, defaultZipBase(scopeTracks));
      }
      refresh();
    });
    resetNamesBtn.addEventListener('click', () => {
      $$('[data-export-name]', nameGroup).forEach((input, index) => {
        input.value = defaultOutputBase(scopeTracks[index]);
      });
      if (zipInput) zipInput.value = defaultZipBase(scopeTracks);
      updateNameExtensions();
      refresh();
    });
    cancelBtn.addEventListener('click', () => {
      if (state.exporting) cancelExport();
      else closeModal();
    });
    startBtn.addEventListener('click', () => {
      if (state.exporting || !state.exportModal) return;
      startExport();
    });
    saveLink.addEventListener('click', (event) => {
      if (typeof window.AndroidApp !== 'undefined' && window.AndroidApp && typeof window.AndroidApp.beginSave === 'function') {
        event.preventDefault();
        saveExportToAndroid(state.exportResult).catch((error) => {
          console.error(error);
          toast('保存失败：' + (error.message || '未知错误'), 'error', 5000);
        });
      } else {
        toast('开始下载，请到系统下载目录查看。', 'good');
      }
    });

    async function startExport() {
      if (state.exporting) return;
      if (state.isPlaying) pausePlayback();
      if (state.exportResult) {
        URL.revokeObjectURL(state.exportResult.url);
        state.exportResult = null;
      }
      state.exporting = true;
      progress.hidden = true;
      startBtn.hidden = true;
      saveLink.hidden = true;
      resultBox.hidden = true;
      enableExportOptions(false);
      cancelBtn.textContent = '取消处理';
      setProgressUI(0, '准备处理…');
      let completed = false;
      try {
        const formatValue = state.exportModal.format;
        const bitrateValue = state.exportModal.bitrate;
        const { names, zipBase } = readNameState();
        $$('[data-export-name]', nameGroup).forEach((input, index) => { input.value = names[index]; });
        if (zipInput) zipInput.value = zipBase;
        setNameInputsDisabled(true);
        const result = await exportScope(scope, formatValue, bitrateValue, names, zipBase, (value, text) => {
          setProgressUI(value, text);
        });
        state.exportResult = result;
        completed = true;
        setProgressUI(1, '处理完成');
      } catch (error) {
        if (error && error.message === 'EXPORT_CANCELED') {
          toast('已取消导出。', 'error');
        } else {
          console.error(error);
          toast(`导出失败：${error.message || '未知错误'}`, 'error', 6000);
        }
        progress.hidden = true;
      } finally {
        state.exporting = false;
        applyResultUI();
        updateBatchUI();
        if (completed) {
          requestAnimationFrame(() => resultBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
        }
      }
    }

    applyResultUI();
  }

  function cancelExport() {
    state.exportToken = (state.exportToken || 0) + 1;
    const stage = $('#exportStage');
    if (stage) stage.textContent = '正在取消…';
    const percent = $('#exportPercent');
    if (percent) percent.textContent = '…';
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return window.btoa(binary);
  }

  async function saveExportToAndroid(result) {
    if (!result || !result.blob) {
      toast('还没有可保存的文件。', 'error');
      return;
    }
    if (state.savingExport) {
      toast('正在保存，请稍候。', 'error');
      return;
    }
    const bridge = window.AndroidApp;
    if (!bridge || typeof bridge.beginSave !== 'function') return;
    state.savingExport = true;
    const saveLink = $('#exportSaveLink');
    const resultText = $('#exportResultText');
    const originalText = resultText ? resultText.textContent : '';
    if (saveLink) {
      saveLink.style.pointerEvents = 'none';
      saveLink.setAttribute('aria-disabled', 'true');
    }
    try {
      const mime = result.mime || (result.format === 'mp3' ? 'audio/mpeg' : result.format === 'zip' ? 'application/zip' : 'audio/wav');
      if (!bridge.beginSave(result.filename, mime, result.size)) {
        throw new Error((typeof bridge.getLastError === 'function' && bridge.getLastError()) || '无法在手机上下载目录创建文件');
      }
      const chunkSize = 256 * 1024;
      let offset = 0;
      while (offset < result.blob.size) {
        const end = Math.min(result.blob.size, offset + chunkSize);
        const buffer = await result.blob.slice(offset, end).arrayBuffer();
        const base64 = arrayBufferToBase64(buffer);
        if (!bridge.appendSaveChunk(base64)) {
          throw new Error((typeof bridge.getLastError === 'function' && bridge.getLastError()) || '写入文件失败');
        }
        offset = end;
        if (resultText) resultText.textContent = `正在保存到手机… ${Math.round((offset / result.blob.size) * 100)}%`;
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      const savedAt = bridge.finishSave();
      if (!savedAt) {
        throw new Error((typeof bridge.getLastError === 'function' && bridge.getLastError()) || '文件没有完成保存');
      }
      if (resultText) resultText.textContent = exportResultMessage(result);
      toast(savedAt, 'good', 5200);
    } catch (error) {
      try { bridge.cancelSave(); } catch (ignored) { /* ignore */ }
      if (resultText) resultText.textContent = originalText;
      toast('保存失败：' + (error.message || '未知错误'), 'error', 5600);
    } finally {
      state.savingExport = false;
      if (saveLink) {
        saveLink.style.pointerEvents = '';
        saveLink.removeAttribute('aria-disabled');
      }
      updateBatchUI();
    }
  }

  function createWavHeader(numFrames, channels, sampleRate) {
    const dataSize = numFrames * channels * 2;
    const buffer = new ArrayBuffer(44);
    const view = new DataView(buffer);
    const writeString = (offset, text) => {
      for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
    };
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * channels * 2, true);
    view.setUint16(32, channels * 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);
    return buffer;
  }


  /* ------------------------------------------------------------------ */
  /* 模态框 / 提示                                                       */
  /* ------------------------------------------------------------------ */

  function openModal(title, bodyHTML) {
    state.lastFocus = document.activeElement;
    els.toastRegion.replaceChildren();
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = bodyHTML;
    const actions = els.modalBody.querySelector('.modal-actions');
    if (actions) els.modalFooter.replaceChildren(actions);
    else els.modalFooter.replaceChildren();
    els.modalRoot.hidden = false;
    els.modalBody.scrollTop = 0;
    state.modalOpen = true;
    document.body.classList.add('modal-open');
    const topbar = document.querySelector('.topbar');
    if (topbar) topbar.inert = true;
    if (els.emptyView) els.emptyView.inert = true;
    if (els.workspace) els.workspace.inert = true;
    requestAnimationFrame(() => {
      const focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', els.modalRoot)
        .filter((el) => !el.disabled && el.offsetParent !== null);
      if (focusables.length) focusables[0].focus({ preventScroll: true });
      else els.modalRoot.querySelector('.modal-close').focus({ preventScroll: true });
    });
  }

  function closeModal(force) {
    if (state.exporting && !force) {
      toast('正在导出，请先点「取消处理」。', 'error');
      return;
    }
    if (state.savingExport && !force) {
      toast('正在保存到手机，请稍候。', 'error');
      return;
    }
    if (!state.modalOpen) return;
    state.modalOpen = false;
    els.modalRoot.hidden = true;
    els.modalBody.innerHTML = '';
    els.modalFooter.replaceChildren();
    document.body.classList.remove('modal-open');
    const topbar = document.querySelector('.topbar');
    if (topbar) topbar.inert = false;
    if (els.emptyView) els.emptyView.inert = false;
    if (els.workspace) els.workspace.inert = false;
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
      state.lastFocus.focus({ preventScroll: true });
    }
    state.lastFocus = null;
  }

  function openLicense() {
    const html = `
      <div class="help-section">
        <p>听境 v1.1 · 开发者：浦允y7。听境本身不依赖任何网络服务，第三方组件与素材说明如下。</p>
      </div>
      <div class="help-section">
        <h3>lamejs · MP3 编码</h3>
        <p>本应用内置 <strong>lamejs</strong>（未经修改）用于导出 MP3。lamejs 是 LAME 的 JavaScript 移植版，采用 LGPL-3.0 许可证。</p>
        <ul>
          <li>项目主页：<a href="https://github.com/shijinyu/lamejs" target="_blank" rel="noopener">github.com/shijinyu/lamejs</a></li>
          <li>上游项目：<a href="https://lame.sourceforge.net/" target="_blank" rel="noopener">lame.sourceforge.net</a></li>
          <li>完整许可证会随应用附带为 <a href="LGPL-3.0.txt" target="_blank" rel="noopener">LGPL-3.0.txt</a>；也可以查看 <a href="https://www.gnu.org/licenses/lgpl-3.0.html" target="_blank" rel="noopener">GNU 官方文本</a>。</li>
        </ul>
      </div>
      <div class="help-section">
        <h3>示例语音</h3>
        <p>内置示例由 <strong>eSpeak NG</strong> 离线合成，只用于演示处理前后的差异，不是真实考题录音。</p>
      </div>
      <div class="help-section">
        <h3>你的音频</h3>
        <p>所有解码、处理和导出都在浏览器内完成。应用不会发起上传请求，也不会保存你的原始音频。</p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" type="button" data-modal-close>知道了</button>
      </div>
    `;
    openModal('开源许可', html);
  }

  function openHelp() {
    const html = `
      <div class="help-section">
        <p>听境用来把普通听力音频，变成「在考场喇叭里可能听到」的版本。所有处理都在本机完成，音频不会上传。</p>
      </div>
      <div class="help-section">
        <h3>建议的使用顺序</h3>
        <ol class="help-steps">
          <li>载入一段听力音频，先点「原声」熟悉原始效果。</li>
          <li>从场景预设里选一个最接近你考场的情况，例如「标准考场」或「老旧广播」。</li>
          <li>在波形上点选 30 秒试听起点，调参后会自动更新试听片段。</li>
          <li>用 A/B 在原声与模拟之间切换，确认难度是否合适。</li>
          <li>导出整段音频，最后用教室里的实际喇叭复核一次。</li>
        </ol>
        <div class="help-callout"><strong>试听和导出范围不同：</strong>试听只处理从起点开始的 30 秒，下载会处理整段音频；两者使用同一套参数和噪声种子。</div>
      </div>
      <div class="help-section">
        <h3>多段音频与命名</h3>
        <ul>
          <li>一次选择或拖入多段音频，会出现在“听力列表”；点任意一段即可切换试听。</li>
          <li>“全部导出”会按列表顺序逐段处理，并打包成一个 ZIP；单段导出仍可直接保存音频文件。</li>
          <li>导出弹窗里可以修改输出文件名。默认在原文件名后接“_副本”，扩展名随格式自动变化。</li>
          <li>文件名中的非法字符会替换为下划线；空名称会恢复默认；重复名称会自动加序号。</li>
        </ul>
      </div>
      <div class="help-section">
        <h3>参数都在做什么</h3>
        <ul>
          <li><strong>环境噪声：</strong>底噪、人群低语、空调、窗外风雨和突发爆音。</li>
          <li><strong>喇叭音质：</strong>高低频截止、箱体共振、过载、位深、降采样和单声道。</li>
          <li><strong>音量起伏：</strong>整体音量、随机忽大忽小、瞬间掉音和峰值保护。</li>
          <li><strong>空间回声：</strong>礼堂混响、延迟回声，以及回声重复次数。</li>
          <li><strong>电气干扰：</strong>50/60 Hz 电流嗡声、高频啸叫和频率。</li>
        </ul>
      </div>
      <div class="help-section">
        <h3>小提示</h3>
        <ul>
          <li>「喇叭音量」只影响节目声，不会降低环境噪声；调低后噪声占比会变大，更像小音量广播。</li>
          <li>「高频截止」是最影响英语辅音清晰度的参数，建议从 8–10 kHz 开始尝试。</li>
          <li>如果导出的是 MP3，128 kbps 对听力人声已经足够；需要无损时选 WAV。</li>
          <li>处理较长音频时请保持屏幕开启，导出过程需要持续计算。</li>
        </ul>
        <p class="help-credits" style="margin-top:12px">听境 v1.1 · 开发者：浦允y7<br>快捷键：空格播放/暂停 · A 切换原声/模拟 · L 开关循环 · 方向键移动试听起点（波形聚焦时）。<br>MP3 编码由 lamejs（LGPL-3.0）提供。示例语音由 espeak-ng 合成。</p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" type="button" data-modal-close>知道了</button>
      </div>
    `;
    openModal('使用说明', html);
  }

  let toastTimer = 0;
  function toast(message, tone, duration) {
    const div = document.createElement('div');
    div.className = `toast${tone === 'error' ? ' is-error' : tone === 'good' ? ' is-good' : ''}`;
    div.textContent = message;
    els.toastRegion.appendChild(div);
    const timeout = duration || 3200;
    setTimeout(() => {
      div.classList.add('is-leaving');
      setTimeout(() => div.remove(), 230);
    }, timeout);
    while (els.toastRegion.children.length > 3) {
      els.toastRegion.firstElementChild.remove();
    }
  }

  function updateTheme(theme) {
    ROOT.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f2eee4' : '#0b1214');
    els.themeBtn.setAttribute('aria-label', theme === 'dark' ? '切换浅色主题' : '切换深色主题');
    try { localStorage.setItem('tingjing-theme', theme); } catch (error) { /* ignore */ }
    drawWaveform();
  }

  /* ------------------------------------------------------------------ */
  /* 事件绑定与初始化                                                    */
  /* ------------------------------------------------------------------ */

  function cacheElements() {
    els.emptyView = $('#emptyView');
    els.workspace = $('#workspace');
    els.dropzone = $('#dropzone');
    els.pickFileBtn = $('#pickFileBtn');
    els.demoBtn = $('#demoBtn');
    els.fileInput = $('#fileInput');
    els.replaceBtn = $('#replaceBtn');
    els.batchList = $('#batchList');
    els.batchCount = $('#batchCount');
    els.batchAllBtn = $('#batchAllBtn');
    els.trackRail = $('#trackRail');
    els.fileName = $('#fileName');
    els.fileMeta = $('#fileMeta');
    els.waveCanvas = $('#waveCanvas');
    els.waveModeBadge = $('#waveModeBadge');
    els.timeRuler = $('#timeRuler');
    els.regionLabel = $('#regionLabel');
    els.playerStatus = $('#playerStatus');
    els.statusText = $('#statusText');
    els.currentTime = $('#currentTime');
    els.clipDuration = $('#clipDuration');
    els.playBtn = $('#playBtn');
    els.loopBtn = $('#loopBtn');
    els.exportBtn = $('#exportBtn');
    els.exportInlineBtn = $('#exportInlineBtn');
    els.batchExportInlineBtn = $('#batchExportInlineBtn');
    els.inlineEstimate = $('#inlineEstimate');
    els.transport = $('#transport');
    els.renderFill = $('#renderFill');
    els.presetRail = $('#presetRail');
    els.presetDesc = $('#presetDesc');
    els.tweakBadge = $('#tweakBadge');
    els.effects = $('#effects');
    els.collapseAllBtn = $('#collapseAllBtn');
    els.resetAllBtn = $('#resetAllBtn');
    els.helpBtn = $('#helpBtn');
    els.themeBtn = $('#themeBtn');
    els.licenseBtn = $('#licenseBtn');
    els.toastRegion = $('#toastRegion');
    els.globalLoading = $('#globalLoading');
    els.globalLoadingTitle = $('#globalLoadingTitle');
    els.globalLoadingNote = $('#globalLoadingNote');
    els.modalRoot = $('#modalRoot');
    els.modalTitle = $('#modalTitle');
    els.modalBody = $('#modalBody');
    els.modalFooter = $('#modalFooter');
  }

  function bindEvents() {
    els.pickFileBtn.addEventListener('click', openFilePicker);
    els.replaceBtn.addEventListener('click', openFilePicker);
    els.dropzone.addEventListener('click', openFilePicker);
    els.dropzone.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openFilePicker();
      }
    });

    els.fileInput.addEventListener('change', () => {
      if (els.fileInput.files && els.fileInput.files.length) loadFiles(els.fileInput.files);
    });

    ['dragenter', 'dragover'].forEach((type) => {
      els.dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        els.dropzone.classList.add('is-dragging');
      });
    });
    ['dragleave', 'drop'].forEach((type) => {
      els.dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        if (type === 'dragleave' && event.relatedTarget && els.dropzone.contains(event.relatedTarget)) return;
        els.dropzone.classList.remove('is-dragging');
      });
    });
    els.dropzone.addEventListener('drop', (event) => {
      if (state.modalOpen || state.exporting) return;
      const files = event.dataTransfer && event.dataTransfer.files;
      if (files && files.length) loadFiles(files);
    });
    document.addEventListener('dragover', (event) => {
      if (event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files')) event.preventDefault();
    });
    document.addEventListener('drop', (event) => {
      if (state.modalOpen || state.exporting) return;
      if (event.target.closest && event.target.closest('#dropzone')) return;
      if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files.length) {
        event.preventDefault();
        loadFiles(event.dataTransfer.files);
      }
    });

    if (els.demoBtn && window.__DEMO_AUDIO_B64__) {
      els.demoBtn.hidden = false;
      els.demoBtn.addEventListener('click', loadDemo);
    }

    els.trackRail.addEventListener('click', (event) => {
      const add = event.target.closest('[data-add-track]');
      if (add) {
        openFilePicker();
        return;
      }
      const remove = event.target.closest('[data-remove-track]');
      if (remove) {
        event.stopPropagation();
        removeTrack(Number(remove.dataset.removeTrack));
        return;
      }
      const select = event.target.closest('[data-track-id]');
      if (select) {
        const track = state.tracks.find((item) => item.id === Number(select.dataset.trackId));
        if (track && track.id !== state.activeTrackId) activateTrack(track, { scroll: false });
      }
    });
    if (els.batchAllBtn) {
      els.batchAllBtn.addEventListener('click', () => openExportModal('all'));
    }
    if (els.batchExportInlineBtn) {
      els.batchExportInlineBtn.addEventListener('click', () => openExportModal('all'));
    }

    els.playBtn.addEventListener('click', togglePlay);
    $$('.ab-switch button').forEach((button) => {
      button.addEventListener('click', () => switchPlayMode(button.dataset.mode));
    });
    els.loopBtn.addEventListener('click', toggleLoop);
    els.exportBtn.addEventListener('click', () => openExportModal('current'));
    els.exportInlineBtn.addEventListener('click', () => openExportModal('current'));
    els.helpBtn.addEventListener('click', openHelp);
    if (els.licenseBtn) els.licenseBtn.addEventListener('click', openLicense);
    els.themeBtn.addEventListener('click', () => {
      updateTheme(ROOT.dataset.theme === 'dark' ? 'light' : 'dark');
    });

    els.presetRail.addEventListener('click', (event) => {
      const button = event.target.closest('[data-preset]');
      if (button) applyPreset(button.dataset.preset);
    });
    els.effects.addEventListener('input', onEffectsInput);
    els.effects.addEventListener('change', onEffectsChange);
    els.effects.addEventListener('click', onEffectsClick);
    els.collapseAllBtn.addEventListener('click', toggleAllCards);
    els.resetAllBtn.addEventListener('click', resetAll);

    els.waveCanvas.addEventListener('pointerdown', onWavePointerDown);
    els.waveCanvas.addEventListener('pointermove', onWavePointerMove);
    els.waveCanvas.addEventListener('pointerup', endWaveDrag);
    els.waveCanvas.addEventListener('pointercancel', endWaveDrag);
    els.waveCanvas.addEventListener('keydown', onWaveKeyDown);

    els.modalRoot.addEventListener('click', (event) => {
      if (event.target.closest('[data-modal-close]')) {
        if (state.exporting) {
          toast('正在导出，请先点「取消处理」。', 'error');
          return;
        }
        closeModal();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && state.modalOpen) {
        if (state.exporting) {
          toast('正在导出，请先点「取消处理」。', 'error');
          return;
        }
        closeModal();
        return;
      }
      if (event.key === 'Tab' && state.modalOpen) {
        const focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', els.modalRoot)
          .filter((el) => !el.disabled && el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
        return;
      }
      if (state.modalOpen) return;
      const target = event.target;
      if (target && target.closest && target.closest('input, textarea, select, button, a, [contenteditable="true"]')) return;
      if (event.key === ' ' && state.buffer) {
        event.preventDefault();
        togglePlay();
      } else if ((event.key === 'a' || event.key === 'A') && state.buffer) {
        switchPlayMode(state.playMode === 'original' ? 'processed' : 'original');
      } else if ((event.key === 'l' || event.key === 'L') && state.buffer) {
        toggleLoop();
      } else if (event.key === '?' || (event.key === '/' && event.shiftKey)) {
        event.preventDefault();
        openHelp();
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        openFilePicker();
      }
    });

    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(drawWaveform, 90);
    };
    window.addEventListener('resize', onResize);
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(onResize);
      ro.observe(els.waveCanvas.parentElement);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.buffer) {
        updateTimeUI();
        drawWaveform();
      }
    });
  }

  function init() {
    cacheElements();
    state.params.seed = Math.floor(1 + Math.random() * 99999998);
    buildPresets();
    buildEffects();
    bindEvents();
    updatePresetUI();
    updateModeUI();
    updateLoopUI();
    updateTheme(ROOT.dataset.theme === 'light' ? 'light' : 'dark');
    updateTransportUI();
    if (window.__DEMO_AUDIO_B64__ && els.demoBtn) els.demoBtn.hidden = false;
  }

  // APK 内按系统返回键时，优先关闭弹窗 / 暂停播放 / 阻止中断导出保存
  window.__androidBack = function () {
    if (els.globalLoading && !els.globalLoading.hidden) return true;
    if (state.exporting) {
      toast('正在导出，请先点「取消处理」。', 'error');
      return true;
    }
    if (state.savingExport) {
      toast('正在保存到手机，请稍候。', 'error');
      return true;
    }
    if (state.modalOpen) {
      closeModal();
      return true;
    }
    if (state.isPlaying) {
      pausePlayback();
      return true;
    }
    return false;
  };

  document.addEventListener('DOMContentLoaded', init);
})();
