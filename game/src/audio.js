// Procedural temple audio: stone steps, struck crystal, fire and portal hum.

export class TempleAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.windNodes = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startWind();
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, duration, type = 'sine', gain = 0.12, slide = 0, delay = 0) {
    if (!this.ensure()) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), start + duration);
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(gain, start + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp).connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  noise(duration, gain = 0.08, filterFreq = 700, delay = 0) {
    if (!this.ensure()) return;
    const start = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = this.ctx.createGain();
    amp.gain.value = gain;
    source.connect(filter).connect(amp).connect(this.master);
    source.start(start);
  }

  startWind() {
    if (!this.ctx || this.windNodes) return;
    const length = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.985 + white * 0.015;
      data[i] = last * 5;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.45;
    const amp = this.ctx.createGain();
    amp.gain.value = 0.035;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(amp.gain);
    source.connect(filter).connect(amp).connect(this.master);
    source.start();
    lfo.start();
    this.windNodes = { source, amp };
  }

  step() { this.noise(0.09, 0.045, 520); }
  shard(combo = 1) {
    const base = 740 + combo * 90;
    this.tone(base, 0.34, 'sine', 0.11);
    this.tone(base * 1.5, 0.42, 'sine', 0.07, 0, 0.045);
    this.tone(base * 2, 0.28, 'triangle', 0.045, 0, 0.09);
  }
  torch() {
    this.noise(0.35, 0.09, 1400);
    this.tone(196, 0.4, 'triangle', 0.05, 80);
  }
  door() {
    this.noise(1.15, 0.16, 240);
    this.tone(74, 1.2, 'sawtooth', 0.055, -18);
    this.tone(523, 0.7, 'sine', 0.06, 0, 0.35);
  }
  deny() { this.tone(138, 0.28, 'square', 0.045, -30); }
  crack() { this.noise(0.22, 0.10, 900); }
  fall() {
    this.tone(320, 0.65, 'sine', 0.10, -230);
    this.noise(0.5, 0.12, 420, 0.18);
  }
  wind() { this.noise(0.75, 0.13, 1100); }
  hit() {
    this.tone(96, 0.42, 'sawtooth', 0.13, -42);
    this.noise(0.3, 0.11, 650);
  }
  portal() {
    for (const [freq, delay] of [[392, 0], [523, 0.12], [659, 0.24], [784, 0.38], [1046, 0.56]]) {
      this.tone(freq, 0.85, 'sine', 0.09, 0, delay);
    }
    this.noise(1.1, 0.05, 2400);
  }
  select() { this.tone(659, 0.22, 'triangle', 0.07); }
}
