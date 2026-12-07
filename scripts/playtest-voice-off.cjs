// Voice-over pause regression: dialogue must not speak, fetch recordings, or block progression.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
let speech = 0, downloads = 0, oscillators = 0;
const node = () => ({ connect() {}, start() {}, stop() {},
  gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} },
  frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
  Q: { value: 0 }, threshold: {}, ratio: {} });
class AudioContext {
  constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 100; this.destination = {}; }
  createGain() { return node(); }
  createDynamicsCompressor() { return node(); }
  createBuffer() { return { getChannelData: () => new Float32Array(200) }; }
  createOscillator() { oscillators++; return node(); }
  createBufferSource() { return node(); }
  createBiquadFilter() { return node(); }
}
const FF = { C: { voiceFiles: { puzzleOpening: 'voice.wav' } }, clamp: (n, a, b) => Math.min(b, Math.max(a, n)) };
const context = { window: { FF, AudioContext }, Math, Promise, Map, Float32Array, setTimeout, clearTimeout, setInterval, clearInterval,
  fetch() { downloads++; throw Error('Voice must not be fetched'); },
  SpeechSynthesisUtterance() { speech++; }, speechSynthesis: { speak() { speech++; }, cancel() {} } };
vm.runInNewContext(fs.readFileSync('js/audio.js', 'utf8'), context);
(async () => {
  FF.audio.init();
  let playback = false;
  await Promise.all([FF.audio.prefetchVoice('puzzleOpening'), FF.audio.preloadVoice('puzzleOpening'),
    FF.audio.say('Kya khelega puzzle?', { key: 'puzzleOpening', onPlayback() { playback = true; } })]);
  assert.equal(speech, 0); assert.equal(downloads, 0); assert.equal(playback, false);
  FF.audio.sfx('yes'); assert.ok(oscillators > 0, 'Success sound effects must remain enabled');
  assert.equal(FF.audio.voiceEnabled, false);
  console.log('Voice disabled without downloads, speech, mouth callbacks, or blocked dialogue; SFX preserved.');
})();
