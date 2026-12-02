// Synthesised sound effects and a tiny music loop, built on WebAudio only — no audio files.
// Everything is generated with oscillators and filtered noise, so the game ships zero assets.
const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0, C5: 523.25, E5: 659.25, G5: 783.99 };

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  /** Create the AudioContext on the first user gesture (browsers block it before then). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  tone(freq, seconds, type, volume, slideTo) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  noise(seconds, volume, lowpass) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  shoot() {
    this.tone(880, 0.07, 'square', 0.05, 520);
  }

  explosion(big) {
    this.noise(big ? 0.45 : 0.22, big ? 0.5 : 0.3, big ? 900 : 1400);
    this.tone(160, 0.3, 'sawtooth', 0.16, 40);
  }

  pickup(chain) {
    const base = 620 + Math.min(chain, 8) * 55;
    this.tone(base, 0.09, 'sine', 0.16);
    this.tone(base * 1.5, 0.12, 'sine', 0.12);
  }

  graze() {
    this.tone(1400, 0.05, 'sine', 0.07, 1800);
  }

  hit() {
    this.noise(0.3, 0.45, 700);
    this.tone(220, 0.4, 'sawtooth', 0.2, 55);
  }

  powerup() {
    [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5].forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.14, 'triangle', 0.16), i * 70);
    });
  }

  waveClear() {
    [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C5].forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.16, 'triangle', 0.15), i * 90);
    });
  }

  gameOver() {
    [NOTE.G4, NOTE.E4, NOTE.D4, NOTE.C4].forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.32, 'triangle', 0.18), i * 200);
    });
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const bass = [NOTE.C4, NOTE.C4, NOTE.A4, NOTE.G4, NOTE.C4, NOTE.C4, NOTE.E4, NOTE.G4];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const freq = bass[this.musicStep % bass.length];
      this.musicStep += 1;
      this.tone(freq / 2, 0.42, 'triangle', 0.07);
      if (this.musicStep % 4 === 0) this.tone(freq * 2, 0.1, 'sine', 0.03);
    }, 240);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
