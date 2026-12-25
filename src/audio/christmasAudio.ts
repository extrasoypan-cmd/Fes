/**
 * Pure Web Audio API instrumental Christmas music generator.
 * Zero external MP3 dependencies, works offline/statically, and respects browser autoplay policies.
 * Plays a gentle music-box & warm string pad arrangement of classic holiday melodies.
 */

interface NoteEvent {
  freq: number;
  beats: number;
  padChord?: number[];
}

// Notes (Hz)
const N = {
  REST: 0,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

// Warm lullaby arrangement of "Silent Night" (Noche de Paz) in C major
const SILENT_NIGHT_PHRASES: NoteEvent[] = [
  // "Silent night, holy night"
  { freq: N.G4, beats: 1.5, padChord: [N.C3, N.G3, N.E4] },
  { freq: N.A4, beats: 0.5 },
  { freq: N.G4, beats: 1.0 },
  { freq: N.E4, beats: 3.0 },

  { freq: N.G4, beats: 1.5, padChord: [N.C3, N.G3, N.E4] },
  { freq: N.A4, beats: 0.5 },
  { freq: N.G4, beats: 1.0 },
  { freq: N.E4, beats: 3.0 },

  // "All is calm, all is bright"
  { freq: N.D5, beats: 2.0, padChord: [N.G3, N.B3, N.F4] },
  { freq: N.D5, beats: 1.0 },
  { freq: N.B4, beats: 3.0 },

  { freq: N.C5, beats: 2.0, padChord: [N.C3, N.G3, N.E4] },
  { freq: N.C5, beats: 1.0 },
  { freq: N.G4, beats: 3.0 },

  // "Round yon virgin, mother and child"
  { freq: N.A4, beats: 2.0, padChord: [N.F3, N.A3, N.C4] },
  { freq: N.A4, beats: 1.0 },
  { freq: N.C5, beats: 1.5 },
  { freq: N.B4, beats: 0.5 },
  { freq: N.A4, beats: 1.0 },

  { freq: N.G4, beats: 1.5, padChord: [N.C3, N.G3, N.E4] },
  { freq: N.A4, beats: 0.5 },
  { freq: N.G4, beats: 1.0 },
  { freq: N.E4, beats: 3.0 },

  // "Sleep in heavenly peace"
  { freq: N.D5, beats: 2.0, padChord: [N.G3, N.B3, N.F4] },
  { freq: N.D5, beats: 1.0 },
  { freq: N.F5, beats: 1.5 },
  { freq: N.D5, beats: 0.5 },
  { freq: N.B4, beats: 1.0 },

  { freq: N.C5, beats: 3.0, padChord: [N.C3, N.G3, N.E4] },
  { freq: N.E5, beats: 3.0 },

  // Gentle resolving cadence
  { freq: N.C5, beats: 1.5, padChord: [N.C3, N.G3, N.E4] },
  { freq: N.G4, beats: 0.5 },
  { freq: N.E4, beats: 1.0 },
  { freq: N.G4, beats: 1.5, padChord: [N.G3, N.B3, N.F4] },
  { freq: N.F4, beats: 0.5 },
  { freq: N.D4, beats: 1.0 },
  { freq: N.C4, beats: 4.0, padChord: [N.C3, N.E3, N.G3] },
  { freq: N.REST, beats: 2.0 },
];

export class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private isPlaying = false;
  private noteIndex = 0;
  private readonly tempoMs = 460; // Gentle slow waltz feel

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public async toggle(): Promise<boolean> {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    await this.start();
    return this.isPlaying;
  }

  public async start(): Promise<void> {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }

      if (!this.masterGain) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.24, now + 0.6);

      this.isPlaying = true;
      this.scheduleNext();
    } catch {
      this.isPlaying = false;
    }
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    }
  }

  private playMusicBoxNote(freq: number, durationSec: number): void {
    if (!this.ctx || !this.masterGain || freq <= 0) return;
    const now = this.ctx.currentTime;

    // Warm celesta fundamental
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Subtle bell harmonic overtone
    const bell = this.ctx.createOscillator();
    bell.type = 'triangle';
    bell.frequency.setValueAtTime(freq * 2, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.36, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.45, durationSec * 1.45));

    const bellGain = this.ctx.createGain();
    bellGain.gain.setValueAtTime(0.06, now);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(env);
    bell.connect(bellGain);
    bellGain.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    bell.start(now);
    osc.stop(now + durationSec * 1.6);
    bell.stop(now + 0.55);
  }

  private playPadChord(freqs: number[], durationSec: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.65);
    env.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);

    filter.connect(env);
    env.connect(this.masterGain);

    freqs.forEach((f) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + durationSec + 0.1);
    });
  }

  private scheduleNext = (): void => {
    if (!this.isPlaying) return;
    const event = SILENT_NIGHT_PHRASES[this.noteIndex];
    const durationMs = event.beats * this.tempoMs;
    const durationSec = durationMs / 1000;

    if (event.freq > 0) {
      this.playMusicBoxNote(event.freq, durationSec);
    }
    if (event.padChord) {
      this.playPadChord(event.padChord, 3.2);
    }

    this.noteIndex = (this.noteIndex + 1) % SILENT_NIGHT_PHRASES.length;
    this.timerId = window.setTimeout(this.scheduleNext, durationMs);
  };

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
