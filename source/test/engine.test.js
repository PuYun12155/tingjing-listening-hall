'use strict';
const assert = require('assert');
const L = require('../src/audio-engine.js');
const sr = 44100;
function sine(freq, seconds, amp, phase=0) {
  const n = Math.round(seconds*sr); const a = new Float32Array(n);
  for (let i=0;i<n;i++) a[i] = amp*Math.sin(2*Math.PI*freq*i/sr + phase);
  return a;
}
function add(a,b){const n=Math.max(a.length,b.length);const o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=(a[i]||0)+(b[i]||0);return o;}
function process(params, chans) {
  const e = new L.Engine({sampleRate:sr,channels:chans.length,params});
  return e.process(chans);
}
function rms(a,start=0,end=a.length){let s=0;for(let i=start;i<end;i++)s+=a[i]*a[i];return Math.sqrt(s/Math.max(1,end-start));}
function goertzel(a, freq, start=0, end=a.length) {
  const k = Math.round((end-start)*freq/sr); const w = 2*Math.PI*k/(end-start);
  const c = 2*Math.cos(w); let s0=0,s1=0,s2=0;
  for(let i=start;i<end;i++){s0=a[i]+c*s1-s2;s2=s1;s1=s0;}
  return Math.sqrt(s1*s1+s2*s2-c*s1*s2)/Math.max(1,end-start);
}
function maxDiff(a,b){let m=0;for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b[i]));return m;}

// 1. reference transparency
const mix = add(sine(1000,1,0.25), sine(8000,1,0.08));
const ref = process(L.defaultParams(), [mix])[0];
assert(maxDiff(ref, mix) < 0.08, 'reference should be near transparent, diff='+maxDiff(ref,mix));

// 2. high cut
let p = L.defaultParams(); p.quality.highCut = 3000;
const hc = process(p, [mix])[0];
const highBefore = goertzel(mix, 8000), highAfter = goertzel(hc, 8000);
assert(highAfter < highBefore*0.25, `high cut failed ${highBefore} -> ${highAfter}`);

// 3. low cut
p = L.defaultParams(); p.quality.lowCut = 500;
const lowMix = add(sine(100,1,0.3), sine(1200,1,0.2));
const lc = process(p, [lowMix])[0];
assert(goertzel(lc,100) < goertzel(lowMix,100)*0.05, 'low cut failed');

// 4. echo
p = L.defaultParams(); p.space.echoMix = 50; p.space.echoDelay = 100; p.space.echoFeedback = 20;
const imp = new Float32Array(sr); imp[100] = 0.5;
const echo = process(p,[imp])[0];
assert(Math.abs(echo[100])>0.05, 'dry impulse missing');
const echoTap = 100 + Math.round(0.1*sr);
assert(Math.abs(echo[echoTap])>0.01, 'echo tap missing at '+echoTap+' got '+echo[echoTap]);

// 5. reverb tail
p = L.defaultParams(); p.space.reverbMix = 50; p.space.reverbDecay = 1.5;
const rev = process(p,[imp])[0];
let tail=0; for(let i=100+Math.round(0.2*sr);i<sr;i++) tail+=Math.abs(rev[i]);
assert(tail>0.01, 'reverb tail missing');

// 6. hum at 50 Hz
p = L.defaultParams(); p.interference.hum = 100;
const hum = process(p,[new Float32Array(sr)])[0];
assert(goertzel(hum,50) > goertzel(hum,60)*5, 'hum frequency wrong');
assert(rms(hum) > 0.02, 'hum too quiet');

// 7. whistle at 6200 Hz
p = L.defaultParams(); p.interference.whistle = 100;
const whistle = process(p,[new Float32Array(sr*10)])[0];
assert(goertzel(whistle,6200) > goertzel(whistle,3000)*2, 'whistle tone missing');

// 8. wobble creates envelope change
p = L.defaultParams(); p.level.wobbleDepth = 12; p.level.wobbleRate = 1.5;
const steady = sine(800,8,0.3);
const wob = process(p,[steady])[0];
let minR=1,maxR=0; for(let t=0;t<7;t+=0.5){const r=rms(wob,Math.floor(t*sr),Math.floor((t+0.5)*sr));minR=Math.min(minR,r);maxR=Math.max(maxR,r);}
assert(maxR/minR > 1.5, 'wobble too weak '+minR+' '+maxR);

// 9. dropout
p = L.defaultParams(); p.level.dropoutDepth = 30; p.level.dropoutRate = 60;
const drop = process(p,[steady])[0];
assert(Math.min(...Array.from({length:200},(_,i)=>Math.abs(drop[i*1000]))) < 0.08, 'dropouts missing');

// 10. quantization noise on low-level signal
p = L.defaultParams(); p.quality.bitDepth = 4;
const quiet = sine(1000,1,0.01);
const q = process(p,[quiet])[0];
assert(maxDiff(q,quiet) > 0.002, 'bit crush had no effect');

// 11. chunk continuity with a heavy preset
const heavy = L.presetValues('extreme');
const signal = sine(440,4,0.3);
const wholeEngine = new L.Engine({sampleRate:sr,channels:1,params:heavy});
const whole = wholeEngine.process([signal])[0];
const chunkEngine = new L.Engine({sampleRate:sr,channels:1,params:heavy});
const parts=[]; const block=Math.floor((sr*0.37)/16)*16;
for(let off=0;off<signal.length;off+=block){parts.push(...chunkEngine.process([signal.subarray(off,Math.min(signal.length,off+block))])[0]);}
const chunked = Float32Array.from(parts);
assert(maxDiff(whole,chunked) < 1e-6, 'chunk processing not continuous diff='+maxDiff(whole,chunked));

// 12. mono downmix
const l=sine(500,0.5,0.2), r=sine(500,0.5,0.2);
p=L.defaultParams(); p.quality.mono=true;
const mono=process(p,[l,r]);
assert.strictEqual(mono.length,1,'mono channel count');
assert(rms(mono[0]) > 0.1, 'mono downmix too quiet');

console.log('All engine tests passed.');
