import Phaser from 'phaser';
import { SaveSystem } from './SaveSystem';

export type SfxKey =
  | 'jump'
  | 'slide'
  | 'collision'
  | 'level_complete'
  | 'button_click'
  | 'character_select'
  | 'game_over'
  | 'door_exit'
  | 'coin'
  | 'land'
  | 'powerup'
  | 'growl'
  | 'near_miss'
  | 'smash'
  | 'step';

/**
 * Synthetischer Sound (WebAudio) – keine Dateien nötig.
 * Der AudioContext ist global geteilt (iOS erlaubt nur wenige Kontexte).
 */
export class AudioSystem {
  private static ctx: AudioContext | null = null;
  private static noiseBuf: AudioBuffer | null = null;
  private static musicTimer: number | null = null;
  private static nextStepTime = 0;
  private static step = 0;
  private static bar = 0;
  private static bpm = 128;

  constructor(_scene?: Phaser.Scene) {}

  private static ensure(): AudioContext | null {
    if (!AudioSystem.ctx) {
      try {
        const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        AudioSystem.ctx = new Ctor();
      } catch {
        return null;
      }
    }
    return AudioSystem.ctx;
  }

  static unlock() {
    const c = AudioSystem.ensure();
    if (c && c.state !== 'running') c.resume().catch(() => undefined);
  }

  static suspend() {
    AudioSystem.ctx?.suspend().catch(() => undefined);
  }

  private getCtx(): AudioContext | null {
    if (!SaveSystem.isSoundEnabled()) return null;
    const c = AudioSystem.ensure();
    if (!c) return null;
    if (c.state === 'suspended') c.resume().catch(() => undefined);
    return c;
  }

  private tone(
    c: AudioContext,
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    opts: { slideTo?: number; delay?: number } = {}
  ) {
    const t0 = c.currentTime + (opts.delay ?? 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(c: AudioContext, dur: number, vol: number, freq: number, opts: { delay?: number; type?: BiquadFilterType } = {}) {
    if (!AudioSystem.noiseBuf) {
      const len = c.sampleRate;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      AudioSystem.noiseBuf = buf;
    }
    const t0 = c.currentTime + (opts.delay ?? 0);
    const src = c.createBufferSource();
    src.buffer = AudioSystem.noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = opts.type ?? 'lowpass';
    filter.frequency.value = freq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  play(key: SfxKey, pitch = 1) {
    const c = this.getCtx();
    if (!c) return;
    switch (key) {
      case 'jump':
        this.tone(c, 330, 0.16, 'square', 0.07, { slideTo: 700 });
        break;
      case 'slide':
        this.noise(c, 0.25, 0.12, 1800, { type: 'bandpass' });
        this.tone(c, 300, 0.2, 'sawtooth', 0.04, { slideTo: 120 });
        break;
      case 'land':
        this.noise(c, 0.08, 0.09, 500);
        break;
      case 'step':
        this.noise(c, 0.07, 0.06, 220);
        break;
      case 'coin':
        this.tone(c, 988 * pitch, 0.09, 'square', 0.06);
        this.tone(c, 1318 * pitch, 0.16, 'square', 0.06, { delay: 0.07 });
        break;
      case 'near_miss':
        this.tone(c, 600, 0.12, 'triangle', 0.08, { slideTo: 1200 });
        break;
      case 'powerup':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(c, f, 0.14, 'square', 0.06, { delay: i * 0.07 }));
        break;
      case 'smash':
        this.noise(c, 0.25, 0.2, 1200);
        this.tone(c, 160, 0.2, 'square', 0.1, { slideTo: 50 });
        break;
      case 'collision':
        this.noise(c, 0.35, 0.28, 900);
        this.tone(c, 140, 0.3, 'square', 0.14, { slideTo: 45 });
        break;
      case 'growl':
        this.tone(c, 90, 0.7, 'sawtooth', 0.12, { slideTo: 45 });
        this.tone(c, 96, 0.7, 'square', 0.06, { slideTo: 50 });
        this.noise(c, 0.6, 0.08, 300);
        break;
      case 'level_complete':
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(c, f, 0.22, 'triangle', 0.1, { delay: i * 0.1 }));
        break;
      case 'door_exit':
        this.tone(c, 400, 0.25, 'triangle', 0.1, { slideTo: 900 });
        break;
      case 'game_over':
        [392, 330, 262, 196].forEach((f, i) => this.tone(c, f, 0.32, 'sawtooth', 0.08, { delay: i * 0.22 }));
        break;
      case 'button_click':
        this.tone(c, 520, 0.07, 'sine', 0.1, { slideTo: 700 });
        break;
      case 'character_select':
        this.tone(c, 660, 0.1, 'triangle', 0.1);
        this.tone(c, 880, 0.12, 'triangle', 0.1, { delay: 0.06 });
        break;
    }
  }

  // ---------- Musik ----------

  startMusic(level = 1) {
    if (!SaveSystem.isSoundEnabled() || !SaveSystem.isMusicEnabled()) return;
    const c = AudioSystem.ensure();
    if (!c) return;
    AudioSystem.stopMusic();
    AudioSystem.bpm = 118 + level * 5;
    AudioSystem.step = 0;
    AudioSystem.bar = 0;
    AudioSystem.nextStepTime = c.currentTime + 0.1;
    AudioSystem.musicTimer = window.setInterval(() => this.scheduleMusic(), 50);
  }

  static stopMusic() {
    if (AudioSystem.musicTimer !== null) {
      window.clearInterval(AudioSystem.musicTimer);
      AudioSystem.musicTimer = null;
    }
  }

  private scheduleMusic() {
    const c = AudioSystem.ctx;
    if (!c || c.state !== 'running') {
      if (c) AudioSystem.nextStepTime = Math.max(AudioSystem.nextStepTime, c.currentTime);
      return;
    }
    const stepLen = 60 / AudioSystem.bpm / 4;
    while (AudioSystem.nextStepTime < c.currentTime + 0.2) {
      this.musicStep(c, AudioSystem.step, AudioSystem.bar, AudioSystem.nextStepTime - c.currentTime);
      AudioSystem.nextStepTime += stepLen;
      AudioSystem.step++;
      if (AudioSystem.step >= 16) {
        AudioSystem.step = 0;
        AudioSystem.bar = (AudioSystem.bar + 1) % 4;
      }
    }
  }

  private musicStep(c: AudioContext, step: number, bar: number, delay: number) {
    const roots = [55, 55, 65.4, 49];
    const root = roots[bar];
    if (step % 4 === 0) {
      this.tone(c, 150, 0.14, 'sine', 0.2, { slideTo: 45, delay });
    }
    if (step % 4 === 2) {
      this.noise(c, 0.04, 0.05, 7000, { delay, type: 'highpass' });
    }
    if (step === 4 || step === 12) {
      this.noise(c, 0.1, 0.07, 2200, { delay, type: 'bandpass' });
    }
    const bassPattern = [1, 0, 1, 0, 2, 0, 1, 0, 1.5, 0, 1, 0, 2, 0, 1.5, 0];
    const b = bassPattern[step];
    if (b) this.tone(c, root * b, 0.16, 'triangle', 0.16, { delay });
    const lead = [440, 523, 659, 784, 659, 523];
    if (step % 2 === 0 && (step + bar * 3) % 4 !== 0) {
      const f = lead[(step / 2 + bar * 2) % lead.length] * (bar === 2 ? 1.19 : 1);
      this.tone(c, f, 0.1, 'square', 0.022, { delay });
    }
  }
}
