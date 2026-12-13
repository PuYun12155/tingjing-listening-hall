/*
 * 听境 · 考场声场模拟
 * 可流式运行的听力音频劣化引擎（无外部依赖）
 * 处理顺序：喇叭频响 → 降采样/位深 → 过载 → 音量起伏 → 回声/混响
 *          → 环境噪声/电流/啸叫 → 峰值保护
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ListeningLab = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const TAU = Math.PI * 2;

  const DEFAULTS = {
    seed: 20260301,
    noise: {
      hiss: 0,
      babble: 0,
      hvac: 0,
      outdoor: 0,
      crackle: 0
    },
    quality: {
      lowCut: 20,
      highCut: 20000,
      peakFreq: 1200,
      peakGain: 0,
      drive: 0,
      bitDepth: 16,
      sampleRate: 48000,
      mono: false
    },
    level: {
      gainDb: 0,
      wobbleDepth: 0,
      wobbleRate: 0.4,
      dropoutDepth: 0,
      dropoutRate: 0,
      limiter: true
    },
    space: {
      reverbMix: 0,
      reverbDecay: 1.4,
      echoMix: 0,
      echoDelay: 180,
      echoFeedback: 25
    },
    interference: {
      hum: 0,
      humFreq: 50,
      whistle: 0,
      whistleFreq: 6200
    }
  };

  const PRESETS = [
    {
      id: 'reference',
      name: '原声参考',
      short: '不做处理',
      desc: '保留原始音频，用于 A/B 对照。',
      values: {}
    },
    {
      id: 'standard',
      name: '标准考场',
      short: '轻微底噪',
      desc: '有限频宽、轻微底噪和自然混响，接近普通教室广播。',
      values: {
        noise: { hiss: 12, babble: 7, hvac: 9, outdoor: 0, crackle: 2 },
        quality: { lowCut: 55, highCut: 10000, peakFreq: 800, peakGain: 1.5, drive: 7, bitDepth: 16, sampleRate: 44100, mono: true },
        level: { gainDb: -7, wobbleDepth: 1.2, wobbleRate: 0.25, dropoutDepth: 0, dropoutRate: 0, limiter: true },
        space: { reverbMix: 9, reverbDecay: 1.1, echoMix: 0, echoDelay: 180, echoFeedback: 20 },
        interference: { hum: 5, humFreq: 50, whistle: 0, whistleFreq: 6200 }
      }
    },
    {
      id: 'old-speaker',
      name: '老旧广播',
      short: '窄频 + 破音',
      desc: '老式喇叭的窄频带、低采样和过载破音。',
      values: {
        noise: { hiss: 24, babble: 4, hvac: 12, outdoor: 0, crackle: 5 },
        quality: { lowCut: 220, highCut: 4800, peakFreq: 1200, peakGain: 5, drive: 24, bitDepth: 10, sampleRate: 16000, mono: true },
        level: { gainDb: -12, wobbleDepth: 3.5, wobbleRate: 0.35, dropoutDepth: 10, dropoutRate: 2.5, limiter: true },
        space: { reverbMix: 15, reverbDecay: 1.5, echoMix: 8, echoDelay: 110, echoFeedback: 28 },
        interference: { hum: 16, humFreq: 50, whistle: 0, whistleFreq: 6200 }
      }
    },
    {
      id: 'classroom',
      name: '嘈杂教室',
      short: '人声 + 空调',
      desc: '人群低语、空调与桌面杂音，训练学生抓关键词。',
      values: {
        noise: { hiss: 10, babble: 62, hvac: 22, outdoor: 5, crackle: 7 },
        quality: { lowCut: 50, highCut: 9000, peakFreq: 1000, peakGain: 2, drive: 6, bitDepth: 14, sampleRate: 22050, mono: false },
        level: { gainDb: -6, wobbleDepth: 3.8, wobbleRate: 0.55, dropoutDepth: 7, dropoutRate: 3.5, limiter: true },
        space: { reverbMix: 12, reverbDecay: 1.2, echoMix: 4, echoDelay: 140, echoFeedback: 20 },
        interference: { hum: 4, humFreq: 50, whistle: 0, whistleFreq: 6200 }
      }
    },
    {
      id: 'hall',
      name: '空旷礼堂',
      short: '长混响 + 回声',
      desc: '体育馆或大礼堂的拖尾混响和反射回声。',
      values: {
        noise: { hiss: 8, babble: 7, hvac: 14, outdoor: 0, crackle: 2 },
        quality: { lowCut: 45, highCut: 7000, peakFreq: 650, peakGain: 4, drive: 10, bitDepth: 16, sampleRate: 32000, mono: true },
        level: { gainDb: -12, wobbleDepth: 3, wobbleRate: 0.2, dropoutDepth: 0, dropoutRate: 0, limiter: true },
        space: { reverbMix: 44, reverbDecay: 2.6, echoMix: 22, echoDelay: 270, echoFeedback: 38 },
        interference: { hum: 7, humFreq: 50, whistle: 1, whistleFreq: 6200 }
      }
    },
    {
      id: 'electric',
      name: '电流干扰',
      short: '嗡声 + 爆音',
      desc: '接地不良、插头接触不良带来的嗡声、爆音和啸叫。',
      values: {
        noise: { hiss: 30, babble: 4, hvac: 10, outdoor: 0, crackle: 22 },
        quality: { lowCut: 75, highCut: 8000, peakFreq: 1500, peakGain: 2.5, drive: 12, bitDepth: 12, sampleRate: 22050, mono: true },
        level: { gainDb: -9, wobbleDepth: 2, wobbleRate: 0.4, dropoutDepth: 9, dropoutRate: 2, limiter: true },
        space: { reverbMix: 8, reverbDecay: 1.1, echoMix: 5, echoDelay: 120, echoFeedback: 20 },
        interference: { hum: 46, humFreq: 50, whistle: 10, whistleFreq: 7300 }
      }
    },
    {
      id: 'extreme',
      name: '极限压力',
      short: '综合干扰',
      desc: '窄带、强噪声、明显掉音和回声叠加，用于拔高训练。',
      values: {
        noise: { hiss: 38, babble: 60, hvac: 30, outdoor: 20, crackle: 18 },
        quality: { lowCut: 280, highCut: 3800, peakFreq: 900, peakGain: 7, drive: 40, bitDepth: 8, sampleRate: 11025, mono: true },
        level: { gainDb: -14, wobbleDepth: 7, wobbleRate: 0.8, dropoutDepth: 22, dropoutRate: 9, limiter: true },
        space: { reverbMix: 28, reverbDecay: 2.0, echoMix: 16, echoDelay: 210, echoFeedback: 36 },
        interference: { hum: 26, humFreq: 50, whistle: 8, whistleFreq: 5200 }
      }
    }
  ];

  function deepClone(value) {
    if (Array.isArray(value)) return value.map(deepClone);
    if (value && typeof value === 'object') {
      const out = {};
      for (const key of Object.keys(value)) out[key] = deepClone(value[key]);
      return out;
    }
    return value;
  }

  function deepMerge(base, patch) {
    const out = deepClone(base);
    if (!patch) return out;
    for (const key of Object.keys(patch)) {
      const value = patch[key];
      if (value && typeof value === 'object' && !Array.isArray(value) && out[key] && typeof out[key] === 'object') {
        out[key] = deepMerge(out[key], value);
      } else {
        out[key] = deepClone(value);
      }
    }
    return out;
  }

  function defaultParams() {
    return deepClone(DEFAULTS);
  }

  function presetValues(id) {
    const preset = PRESETS.find((item) => item.id === id);
    return preset ? deepMerge(DEFAULTS, preset.values) : defaultParams();
  }

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function finite(value, fallback) {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  }

  function hashString(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRng(seed, label, channel) {
    return mulberry32((seed ^ hashString(label) ^ Math.imul(channel + 1, 0x9E3779B9)) >>> 0);
  }

  // 预计算正弦表，减少热循环里的 Math.sin 调用
  const SIN_BITS = 12;
  const SIN_SIZE = 1 << SIN_BITS;
  const SIN_MASK = SIN_SIZE - 1;
  const SIN_TABLE = new Float32Array(SIN_SIZE);
  for (let i = 0; i < SIN_SIZE; i++) {
    SIN_TABLE[i] = Math.sin((i / SIN_SIZE) * TAU);
  }

  function sinAt(phase) {
    return SIN_TABLE[Math.floor((phase - Math.floor(phase)) * SIN_SIZE) & SIN_MASK];
  }

  class Biquad {
    constructor(type, sampleRate, freq, q, gainDb) {
      this.type = type;
      this.x1 = [0, 0];
      this.x2 = [0, 0];
      this.y1 = [0, 0];
      this.y2 = [0, 0];
      const f = clamp(freq, 10, sampleRate * 0.49);
      const w0 = (TAU * f) / sampleRate;
      const cos = Math.cos(w0);
      const sin = Math.sin(w0);
      const alpha = sin / (2 * Math.max(0.1, q));
      let b0, b1, b2, a0, a1, a2;
      if (type === 'lowpass') {
        b0 = (1 - cos) / 2;
        b1 = 1 - cos;
        b2 = (1 - cos) / 2;
        a0 = 1 + alpha;
        a1 = -2 * cos;
        a2 = 1 - alpha;
      } else if (type === 'highpass') {
        b0 = (1 + cos) / 2;
        b1 = -(1 + cos);
        b2 = (1 + cos) / 2;
        a0 = 1 + alpha;
        a1 = -2 * cos;
        a2 = 1 - alpha;
      } else {
        const A = Math.pow(10, gainDb / 40);
        b0 = 1 + alpha * A;
        b1 = -2 * cos;
        b2 = 1 - alpha * A;
        a0 = 1 + alpha / A;
        a1 = -2 * cos;
        a2 = 1 - alpha / A;
      }
      this.b0 = b0 / a0;
      this.b1 = b1 / a0;
      this.b2 = b2 / a0;
      this.a1 = a1 / a0;
      this.a2 = a2 / a0;
    }

    process(data, n, ch) {
      const b0 = this.b0, b1 = this.b1, b2 = this.b2, a1 = this.a1, a2 = this.a2;
      let x1 = this.x1[ch], x2 = this.x2[ch], y1 = this.y1[ch], y2 = this.y2[ch];
      for (let i = 0; i < n; i++) {
        const x = data[i];
        const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1;
        x1 = x;
        y2 = y1;
        y1 = y;
        data[i] = y;
      }
      this.x1[ch] = x1;
      this.x2[ch] = x2;
      this.y1[ch] = y1;
      this.y2[ch] = y2;
    }
  }

  // Chamberlin 状态变量滤波器，用来合成人声频段的低语噪声
  class StateVariable {
    constructor(sampleRate, freq, q) {
      this.f = 2 * Math.sin((Math.PI * clamp(freq, 60, sampleRate * 0.24)) / sampleRate);
      this.q = 1 / Math.max(0.3, q);
      this.low = [0, 0];
      this.band = [0, 0];
    }

    process(x, ch) {
      this.low[ch] += this.f * this.band[ch];
      const high = x - this.low[ch] - this.q * this.band[ch];
      this.band[ch] += this.f * high;
      return this.band[ch];
    }
  }

  class Engine {
    constructor(options) {
      const opts = options || {};
      this.sampleRate = Math.max(8000, finite(opts.sampleRate, 44100));
      this.inputChannels = clamp(Math.round(finite(opts.channels, 1)), 1, 2);
      this.params = deepMerge(DEFAULTS, opts.params || {});
      this.p = this.params;

      const quality = this.p.quality;
      this.outChannels = quality.mono && this.inputChannels > 1 ? 1 : this.inputChannels;
      this.seed = Math.round(finite(this.p.seed, DEFAULTS.seed)) >>> 0;
      this.rngEvent = makeRng(this.seed, 'event', 0);

      this._setupFilters();
      this._setupDegrade();
      this._setupEcho();
      this._setupReverb();
      this._setupNoise();
      this._setupLevel();
    }

    _setupFilters() {
      const q = this.p.quality;
      const sr = this.sampleRate;
      this.filters = [];
      const lowCut = clamp(finite(q.lowCut, 20), 10, sr * 0.45);
      const highCut = clamp(finite(q.highCut, 20000), 400, sr * 0.49);
      if (lowCut > 22 && lowCut < highCut * 0.85) {
        this.filters.push(new Biquad('highpass', sr, lowCut, 0.72, 0));
      }
      if (highCut < sr * 0.48 && highCut < 19500) {
        this.filters.push(new Biquad('lowpass', sr, highCut, 0.72, 0));
      }
      const peakGain = clamp(finite(q.peakGain, 0), -15, 15);
      if (Math.abs(peakGain) >= 0.1) {
        const peakFreq = clamp(finite(q.peakFreq, 1200), 80, sr * 0.42);
        this.filters.push(new Biquad('peaking', sr, peakFreq, 1.1, peakGain));
      }
    }

    _setupDegrade() {
      const q = this.p.quality;
      const sr = this.sampleRate;
      const target = clamp(finite(q.sampleRate, sr), 3000, 48000);
      let factor = Math.round(sr / target);
      this.downsampleFactor = factor <= 1 ? 1 : clamp(factor, 1, 32);
      this.actualSampleRate = this.downsampleFactor > 1 ? sr / this.downsampleFactor : sr;
      this.bitDepth = clamp(Math.round(finite(q.bitDepth, 16)), 3, 16);
      this.quantLevels = Math.pow(2, this.bitDepth - 1);
      this.drive = clamp(finite(q.drive, 0), 0, 100) / 100;
      this.driveGain = 1 + this.drive * 26;
      this.driveNorm = this.drive > 0 ? 1 / Math.tanh(this.driveGain) : 1;
      this.holdValue = [0, 0];
      this.holdCount = [0, 0];
    }

    _setupEcho() {
      this.echo = null;
      const s = this.p.space;
      const mix = clamp(finite(s.echoMix, 0), 0, 100) / 100;
      if (mix <= 0.0001) return;
      const delayMs = clamp(finite(s.echoDelay, 180), 20, 700);
      const max = Math.ceil((0.75 * this.sampleRate)) + 2;
      const delay = clamp(Math.round((delayMs / 1000) * this.sampleRate), 1, max - 2);
      this.echo = {
        mix: mix * 0.85,
        feedback: clamp(finite(s.echoFeedback, 25), 0, 75) / 100,
        delay,
        bufs: Array.from({ length: this.outChannels }, () => new Float32Array(max)),
        idx: new Array(this.outChannels).fill(0),
        lp: new Array(this.outChannels).fill(0),
        size: max
      };
    }

    _setupReverb() {
      this.reverb = null;
      const s = this.p.space;
      const mix = clamp(finite(s.reverbMix, 0), 0, 100) / 100;
      if (mix <= 0.0001) return;
      const sr = this.sampleRate;
      const rt60 = clamp(finite(s.reverbDecay, 1.4), 0.2, 5);
      const scale = sr / 44100;
      const combBase = [1116, 1188, 1277, 1356];
      const apBase = [556, 441];
      const channels = this.outChannels;
      const combBufs = [];
      const combIdx = [];
      const combFilter = [];
      const combFb = [];
      const apBufs = [];
      const apIdx = [];
      for (let ch = 0; ch < channels; ch++) {
        const delays = combBase.map((base) => Math.max(32, Math.round(base * scale) + ch * 23));
        combBufs.push(delays.map((len) => new Float32Array(len)));
        combIdx.push(new Array(4).fill(0));
        combFilter.push(new Array(4).fill(0));
        combFb.push(delays.map((len) => clamp(Math.pow(10, (-3 * len) / (rt60 * sr)), 0, 0.94)));
        apBufs.push(apBase.map((base) => new Float32Array(Math.max(16, Math.round(base * scale) + ch * 11))));
        apIdx.push(new Array(2).fill(0));
      }
      this.reverb = {
        mix: mix * 0.8,
        damp: 0.22,
        combBufs,
        combIdx,
        combFilter,
        combFb,
        apBufs,
        apIdx
      };
    }

    _setupLevel() {
      this.control = 16;
      const l = this.p.level;
      this.baseGain = Math.pow(10, clamp(finite(l.gainDb, 0), -36, 12) / 20);
      this.wobbleDepth = clamp(finite(l.wobbleDepth, 0), 0, 24);
      this.wobbleRate = clamp(finite(l.wobbleRate, 0.4), 0.01, 8);
      this.dropoutDepth = clamp(finite(l.dropoutDepth, 0), 0, 40);
      this.dropoutRate = clamp(finite(l.dropoutRate, 0), 0, 60);
      this.limiter = !!l.limiter;
      this.lfo = this.rngEvent() * 2 - 1;
      this.wobbleTarget = this.rngEvent() * 2 - 1;
      this.wobbleHold = 0;
      this.wobbleSmooth = 1 - Math.exp(-this.control / (0.09 * this.sampleRate));
      this.dropGain = 1;
      this.dropTarget = 1;
      this.dropHold = 0;
      this.lastLevelGain = this.baseGain;
    }

    _setupNoise() {
      const chs = this.outChannels;
      const sr = this.sampleRate;
      const n = this.p.noise;
      const noise = {};
      noise.hiss = {
        gain: 0.10 * Math.pow(clamp(finite(n.hiss, 0), 0, 100) / 100, 1.6),
        prev: new Array(chs).fill(0),
        hp: new Array(chs).fill(0),
        lp: new Array(chs).fill(0),
        hpCoef: Math.exp((-TAU * 1400) / sr),
        lpAlpha: 1 - Math.exp((-TAU * 7200) / sr),
        rng: Array.from({ length: chs }, (_, ch) => makeRng(this.seed, 'hiss', ch))
      };

      noise.babble = {
        gain: 0.34 * Math.pow(clamp(finite(n.babble, 0), 0, 100) / 100, 1.35),
        filters: [new StateVariable(sr, 430, 1.6), new StateVariable(sr, 860, 2.1), new StateVariable(sr, 1750, 2.6)],
        weights: [0.62, 0.48, 0.25],
        gate: 0.4,
        gateTarget: 0.4,
        gateCount: 0,
        gateRng: makeRng(this.seed, 'babble-gate', 0),
        rng: Array.from({ length: chs }, (_, ch) => makeRng(this.seed, 'babble', ch)),
        swellPhase: 0
      };

      noise.hvac = {
        gain: 0.20 * Math.pow(clamp(finite(n.hvac, 0), 0, 100) / 100, 1.45),
        brown: new Array(chs).fill(0),
        lp: new Array(chs).fill(0),
        fanPhase: 0,
        rng: Array.from({ length: chs }, (_, ch) => makeRng(this.seed, 'hvac', ch)),
        lpAlpha: 1 - Math.exp((-TAU * 210) / sr)
      };

      noise.outdoor = {
        gain: 0.18 * Math.pow(clamp(finite(n.outdoor, 0), 0, 100) / 100, 1.4),
        brown: new Array(chs).fill(0),
        lp: new Array(chs).fill(0),
        rain: new Array(chs).fill(0),
        rainPrev: new Array(chs).fill(0),
        gust: new Array(chs).fill(0.6),
        gustTarget: new Array(chs).fill(0.6),
        gustCount: new Array(chs).fill(0),
        rng: Array.from({ length: chs }, (_, ch) => makeRng(this.seed, 'outdoor', ch)),
        hpCoef: Math.exp((-TAU * 2200) / sr),
        lpAlpha: 1 - Math.exp((-TAU * 650) / sr)
      };

      noise.crackle = {
        level: clamp(finite(n.crackle, 0), 0, 100) / 100,
        burst: new Array(chs).fill(0),
        lp: new Array(chs).fill(0),
        rng: Array.from({ length: chs }, (_, ch) => makeRng(this.seed, 'crackle', ch)),
        clickAlpha: 1 - Math.exp((-TAU * 4200) / sr)
      };
      this.noise = noise;

      const humLevel = clamp(finite(this.p.interference.hum, 0), 0, 100) / 100;
      this.hum = {
        gain: 0.06 * Math.pow(humLevel, 1.5),
        phase: 0,
        step: clamp(finite(this.p.interference.humFreq, 50), 40, 70) / sr,
        table: (() => {
          const table = new Float32Array(4096);
          let peak = 0;
          for (let i = 0; i < table.length; i++) {
            const t = i / table.length;
            const v = Math.sin(TAU * t) + 0.42 * Math.sin(TAU * 2 * t) + 0.2 * Math.sin(TAU * 3 * t) + 0.1 * Math.sin(TAU * 5 * t);
            table[i] = v;
            peak = Math.max(peak, Math.abs(v));
          }
          for (let i = 0; i < table.length; i++) table[i] /= peak;
          return table;
        })()
      };

      const whistleLevel = clamp(finite(this.p.interference.whistle, 0), 0, 100) / 100;
      this.whistle = {
        gain: 0.075 * whistleLevel,
        phase: 0,
        vibPhase: 0,
        gate: 0,
        target: 0,
        hold: 0,
        freq: clamp(finite(this.p.interference.whistleFreq, 6200), 1200, Math.min(12000, sr * 0.42)),
        gateRng: makeRng(this.seed, 'whistle-gate', 0)
      };
    }

    _buildEnvelope(n) {
      const env = new Float32Array(n);
      const base = this.baseGain;
      if (this.wobbleDepth <= 0 && this.dropoutDepth <= 0) {
        env.fill(base);
        this.lastLevelGain = base;
        return env;
      }
      const control = this.control;
      const dropProb = (this.dropoutRate / 60) * (control / this.sampleRate);
      const attack = 1 - Math.exp(-control / (0.006 * this.sampleRate));
      const release = 1 - Math.exp(-control / (0.09 * this.sampleRate));
      let prev = this.lastLevelGain;
      for (let i = 0; i < n; i += control) {
        if (this.wobbleDepth > 0) {
          this.wobbleHold -= control;
          if (this.wobbleHold <= 0) {
            this.wobbleTarget = this.rngEvent() * 2 - 1;
            const period = this.sampleRate / Math.max(0.05, this.wobbleRate);
            this.wobbleHold = period * (0.7 + this.rngEvent() * 0.6);
          }
          this.lfo += (this.wobbleTarget - this.lfo) * this.wobbleSmooth;
        }
        if (this.dropoutDepth > 0 && this.rngEvent() < dropProb) {
          this.dropTarget = Math.pow(10, -this.dropoutDepth / 20);
          this.dropHold = (0.09 + this.rngEvent() * 0.22) * this.sampleRate;
        }
        if (this.dropHold > 0) {
          this.dropHold -= control;
          this.dropTarget = Math.pow(10, -this.dropoutDepth / 20);
        } else {
          this.dropTarget = 1;
        }
        const coef = this.dropTarget < this.dropGain ? attack : release;
        this.dropGain += (this.dropTarget - this.dropGain) * coef;

        const wobble = this.wobbleDepth > 0 ? Math.tanh(this.lfo * 2.25) * this.wobbleDepth : 0;
        const dropDb = 20 * Math.log10(Math.max(1e-4, this.dropGain));
        const gain = base * Math.pow(10, (wobble + dropDb) / 20);
        const len = Math.min(control, n - i);
        for (let j = 0; j < len; j++) {
          env[i + j] = prev + ((gain - prev) * (j + 1)) / len;
        }
        prev = gain;
      }
      this.lastLevelGain = prev;
      return env;
    }

    _applyFilters(out, n) {
      if (!this.filters.length) return;
      for (const filter of this.filters) {
        for (let ch = 0; ch < out.length; ch++) filter.process(out[ch], n, ch);
      }
    }

    _applyDegrade(out, n) {
      const factor = this.downsampleFactor;
      const bits = this.bitDepth;
      const levels = this.quantLevels;
      for (let ch = 0; ch < out.length; ch++) {
        const data = out[ch];
        if (factor > 1) {
          let hold = this.holdValue[ch];
          let count = this.holdCount[ch];
          for (let i = 0; i < n; i++) {
            if (count <= 0) {
              hold = data[i];
              count = factor;
            }
            count--;
            data[i] = hold;
          }
          this.holdValue[ch] = hold;
          this.holdCount[ch] = count;
        }
        if (bits < 16) {
          for (let i = 0; i < n; i++) data[i] = Math.round(data[i] * levels) / levels;
        }
      }
    }

    _applyDrive(out, n) {
      if (this.drive <= 0) return;
      const g = this.driveGain;
      const norm = this.driveNorm;
      for (let ch = 0; ch < out.length; ch++) {
        const data = out[ch];
        for (let i = 0; i < n; i++) data[i] = Math.tanh(data[i] * g) * norm;
      }
    }

    _applyLevel(out, n) {
      const env = this._buildEnvelope(n);
      for (let ch = 0; ch < out.length; ch++) {
        const data = out[ch];
        for (let i = 0; i < n; i++) data[i] *= env[i];
      }
    }

    _applyEcho(out, n) {
      const echo = this.echo;
      if (!echo) return;
      const size = echo.size;
      const delay = echo.delay;
      const mix = echo.mix;
      const fb = echo.feedback;
      for (let ch = 0; ch < out.length; ch++) {
        const data = out[ch];
        const buf = echo.bufs[ch];
        let idx = echo.idx[ch];
        let lp = echo.lp[ch];
        for (let i = 0; i < n; i++) {
          let read = idx - delay;
          if (read < 0) read += size;
          const d = buf[read];
          lp += (d - lp) * 0.35;
          buf[idx] = data[i] + lp * fb;
          data[i] += d * mix;
          idx++;
          if (idx >= size) idx = 0;
        }
        echo.idx[ch] = idx;
        echo.lp[ch] = lp;
      }
    }

    _applyReverb(out, n) {
      const r = this.reverb;
      if (!r) return;
      const damp = r.damp;
      for (let ch = 0; ch < out.length; ch++) {
        const data = out[ch];
        const combBufs = r.combBufs[ch];
        const combIdx = r.combIdx[ch];
        const combFilter = r.combFilter[ch];
        const combFb = r.combFb[ch];
        const apBufs = r.apBufs[ch];
        const apIdx = r.apIdx[ch];
        const mix = r.mix;

        for (let i = 0; i < n; i++) {
          const x = data[i];
          let wet = 0;
          for (let k = 0; k < 4; k++) {
            const buf = combBufs[k];
            let idx = combIdx[k];
            const y = buf[idx];
            combFilter[k] = y * (1 - damp) + combFilter[k] * damp;
            buf[idx] = x + combFilter[k] * combFb[k];
            idx++;
            if (idx >= buf.length) idx = 0;
            combIdx[k] = idx;
            wet += y;
          }
          wet *= 0.25;
          for (let k = 0; k < 2; k++) {
            const buf = apBufs[k];
            let idx = apIdx[k];
            const y = buf[idx];
            const outValue = -wet + y;
            buf[idx] = wet + y * 0.5;
            idx++;
            if (idx >= buf.length) idx = 0;
            apIdx[k] = idx;
            wet = outValue;
          }
          data[i] = x + wet * mix;
        }
      }
    }

    _addNoise(out, n) {
      const chs = out.length;
      const noise = this.noise;

      // 设备嘶声
      if (noise.hiss.gain > 0.00001) {
        const h = noise.hiss;
        for (let ch = 0; ch < chs; ch++) {
          const data = out[ch];
          const rng = h.rng[ch];
          let prev = h.prev[ch];
          let hp = h.hp[ch];
          let lp = h.lp[ch];
          for (let i = 0; i < n; i++) {
            const w = rng() * 2 - 1;
            hp = h.hpCoef * (hp + w - prev);
            prev = w;
            lp += (hp - lp) * h.lpAlpha;
            data[i] += lp * h.gain;
          }
          h.prev[ch] = prev;
          h.hp[ch] = hp;
          h.lp[ch] = lp;
        }
      }

      // 人群低语：三个共振频段 + 音节包络
      if (noise.babble.gain > 0.00001) {
        const b = noise.babble;
        const gateValues = new Float32Array(n);
        let gate = b.gate;
        let target = b.gateTarget;
        let count = b.gateCount;
        let phase = b.swellPhase;
        const gateRng = b.gateRng;
        for (let i = 0; i < n; i++) {
          if (count <= 0) {
            target = 0.16 + gateRng() * 0.84;
            count = Math.round(this.sampleRate * (0.09 + gateRng() * 0.22));
          }
          count--;
          gate += (target - gate) * 0.0028;
          phase += 0.07 / this.sampleRate;
          if (phase >= 1) phase -= 1;
          gateValues[i] = gate * (0.82 + 0.18 * sinAt(phase)) * 0.78;
        }
        b.gate = gate;
        b.gateTarget = target;
        b.gateCount = count;
        b.swellPhase = phase;
        for (let ch = 0; ch < chs; ch++) {
          const data = out[ch];
          const rng = b.rng[ch];
          const filters = b.filters;
          const weights = b.weights;
          for (let i = 0; i < n; i++) {
            const white = rng() * 2 - 1;
            let v = 0;
            for (let k = 0; k < 3; k++) v += filters[k].process(white, ch) * weights[k];
            data[i] += v * gateValues[i] * b.gain;
          }
        }
      }

      // 空调 / 风机
      if (noise.hvac.gain > 0.00001) {
        const h = noise.hvac;
        const fanStep = 0.21 / this.sampleRate;
        const fanStart = h.fanPhase;
        for (let ch = 0; ch < chs; ch++) {
          const data = out[ch];
          const rng = h.rng[ch];
          let brown = h.brown[ch];
          let lp = h.lp[ch];
          let fanPhase = fanStart;
          for (let i = 0; i < n; i++) {
            const w = rng() * 2 - 1;
            brown = brown * 0.996 + w * 0.02;
            lp += (brown - lp) * h.lpAlpha;
            fanPhase += fanStep;
            if (fanPhase >= 1) fanPhase -= 1;
            const fan = 0.82 + 0.18 * sinAt(fanPhase);
            data[i] += (brown * 0.38 + lp * 0.62) * h.gain * fan * 0.85;
          }
          h.brown[ch] = brown;
          h.lp[ch] = lp;
          if (ch === 0) h.fanPhase = fanPhase;
        }
      }

      // 窗外风雨 / 远处交通
      if (noise.outdoor.gain > 0.00001) {
        const o = noise.outdoor;
        for (let ch = 0; ch < chs; ch++) {
          const data = out[ch];
          const rng = o.rng[ch];
          let brown = o.brown[ch];
          let lp = o.lp[ch];
          let rain = o.rain[ch];
          let prev = o.rainPrev[ch];
          let gust = o.gust[ch];
          let target = o.gustTarget[ch];
          let count = o.gustCount[ch];
          for (let i = 0; i < n; i++) {
            const w = rng() * 2 - 1;
            brown = brown * 0.997 + w * 0.013;
            lp += (brown - lp) * o.lpAlpha;
            rain = o.hpCoef * (rain + w - prev);
            prev = w;
            if (count <= 0) {
              target = 0.45 + rng() * 0.7;
              count = Math.round(this.sampleRate * (0.4 + rng() * 1.6));
            }
            count--;
            gust += (target - gust) * 0.0004;
            data[i] += (lp * 0.52 + brown * 0.32 + rain * 0.16) * o.gain * gust;
          }
          o.brown[ch] = brown;
          o.lp[ch] = lp;
          o.rain[ch] = rain;
          o.rainPrev[ch] = prev;
          o.gust[ch] = gust;
          o.gustTarget[ch] = target;
          o.gustCount[ch] = count;
        }
      }

      // 爆音 / 接触不良
      if (noise.crackle.level > 0.0001) {
        const c = noise.crackle;
        const p = c.level * c.level * 7 / this.sampleRate;
        for (let ch = 0; ch < chs; ch++) {
          const data = out[ch];
          const rng = c.rng[ch];
          let burst = c.burst[ch];
          let lp = c.lp[ch];
          for (let i = 0; i < n; i++) {
            if (rng() < p) {
              burst = (rng() < 0.5 ? -1 : 1) * (0.12 + rng() * 0.7);
            }
            burst *= 0.996;
            lp += (burst - lp) * c.clickAlpha;
            data[i] += lp * 0.75;
          }
          c.burst[ch] = burst;
          c.lp[ch] = lp;
        }
      }

      // 电流嗡声（所有声道同相）
      if (this.hum.gain > 0.00001) {
        const h = this.hum;
        let phase = h.phase;
        for (let i = 0; i < n; i++) {
          const v = h.table[Math.floor(phase * 4096) & 4095] * h.gain;
          for (let ch = 0; ch < chs; ch++) out[ch][i] += v;
          phase += h.step;
          if (phase >= 1) phase -= 1;
        }
        h.phase = phase;
      }

      // 啸叫 / 高频自激
      if (this.whistle.gain > 0.00001) {
        const w = this.whistle;
        const rng = w.gateRng;
        let phase = w.phase;
        let vib = w.vibPhase;
        let gate = w.gate;
        let target = w.target;
        let hold = w.hold;
        const baseStep = w.freq / this.sampleRate;
        const vibStep = 4.7 / this.sampleRate;
        for (let i = 0; i < n; i++) {
          if (hold <= 0) {
            target = rng() < 0.58 ? 0.55 + rng() * 0.45 : 0;
            hold = Math.round(this.sampleRate * (0.7 + rng() * 2.4));
          }
          hold--;
          gate += (target - gate) * 0.0009;
          vib += vibStep;
          if (vib >= 1) vib -= 1;
          const step = baseStep * (1 + 0.006 * sinAt(vib));
          const v = (sinAt(phase) + 0.12 * sinAt(phase * 2)) * gate * w.gain;
          for (let ch = 0; ch < chs; ch++) out[ch][i] += v;
          phase += step;
          if (phase >= 1) phase -= 1;
        }
        w.phase = phase;
        w.vibPhase = vib;
        w.gate = gate;
        w.target = target;
        w.hold = hold;
      }
    }

    _applyMaster(out, n) {
      const limit = this.limiter;
      const threshold = 0.96;
      const span = 1 - threshold;
      for (let ch = 0; ch < out.length; ch++) {
        const data = out[ch];
        for (let i = 0; i < n; i++) {
          let x = data[i];
          if (!Number.isFinite(x)) x = 0;
          if (limit) {
            if (x > threshold) x = threshold + span * Math.tanh((x - threshold) / span);
            else if (x < -threshold) x = -threshold - span * Math.tanh((-x - threshold) / span);
          } else {
            if (x > 1) x = 1;
            else if (x < -1) x = -1;
          }
          data[i] = x;
        }
      }
    }

    process(input) {
      if (!input || !input.length || !input[0]) throw new Error('没有可处理的音频数据');
      const n = input[0].length;
      if (!n) return Array.from({ length: this.outChannels }, () => new Float32Array(0));

      let src = input;
      if (this.outChannels === 1 && input.length > 1) {
        const mono = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          let sum = 0;
          for (let ch = 0; ch < input.length; ch++) sum += input[ch][i] || 0;
          mono[i] = sum / input.length;
        }
        src = [mono];
      }

      const out = [];
      for (let ch = 0; ch < this.outChannels; ch++) {
        const source = src[Math.min(ch, src.length - 1)];
        out.push(new Float32Array(source));
      }

      this._applyFilters(out, n);
      this._applyDegrade(out, n);
      this._applyDrive(out, n);
      this._applyLevel(out, n);
      this._applyEcho(out, n);
      this._applyReverb(out, n);
      this._addNoise(out, n);
      this._applyMaster(out, n);
      return out;
    }
  }

  return {
    Engine,
    DEFAULTS,
    PRESETS,
    defaultParams,
    presetValues,
    deepClone,
    deepMerge,
    clamp
  };
});
