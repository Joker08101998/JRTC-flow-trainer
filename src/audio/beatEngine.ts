export type SoundMode = 'groove' | 'drums' | 'metronome';

export interface BeatStateSnapshot {
  isPlaying: boolean;
  /** 0-based beat inside current 4/4 bar: 0, 1, 2, 3 */
  currentBeat: number;
  /** Continuous fractional beat [0, 4) for smooth teleprompter cursor interpolation */
  fractionalBeatInBar: number;
  /** 0-based bar counter since playback started */
  barIndex: number;
}

export class BeatEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private bpm = 92;
  private volume = 0.75;
  private soundMode: SoundMode = 'groove';

  // 8th-note grid scheduler (8 steps per 4/4 bar)
  private nextStepTime = 0;
  private currentStep = 0; // 0..7 within bar
  private scheduledBarIndex = 0;
  private timerId: number | null = null;

  // Timeline tracking for smooth fractional beat interpolation
  private barStartTime = 0;
  private activeBarIndex = 0;
  private onBeatChange?: (beat: number, bar: number) => void;
  private lastReportedStep = -1;

  constructor(onBeatChange?: (beat: number, bar: number) => void) {
    this.onBeatChange = onBeatChange;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const bufferSize = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public setBpm(newBpm: number): void {
    this.bpm = Math.max(60, Math.min(160, Math.round(newBpm)));
  }

  public setVolume(newVolume: number): void {
    this.volume = Math.max(0, Math.min(1, newVolume));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.015);
    }
  }

  public setSoundMode(mode: SoundMode): void {
    this.soundMode = mode;
  }

  public start(startAtBar = 0): void {
    if (this.isPlaying) {
      return;
    }
    const ctx = this.ensureContext();
    this.isPlaying = true;
    this.currentStep = 0;
    this.scheduledBarIndex = startAtBar;
    this.activeBarIndex = startAtBar;
    this.lastReportedStep = -1;

    const startOffset = 0.04;
    this.nextStepTime = ctx.currentTime + startOffset;
    this.barStartTime = this.nextStepTime;

    this.scheduler();
    this.timerId = window.setInterval(() => this.scheduler(), 20);
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.lastReportedStep = -1;
  }

  public jumpToBar(barIndex: number): void {
    this.scheduledBarIndex = Math.max(0, barIndex);
    this.activeBarIndex = this.scheduledBarIndex;
    if (this.ctx && this.isPlaying) {
      this.currentStep = 0;
      this.nextStepTime = this.ctx.currentTime + 0.03;
      this.barStartTime = this.nextStepTime;
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }

  public getSnapshot(): BeatStateSnapshot {
    if (!this.isPlaying || !this.ctx) {
      return {
        isPlaying: false,
        currentBeat: 0,
        fractionalBeatInBar: 0,
        barIndex: this.activeBarIndex,
      };
    }

    const secondsPerBeat = 60 / this.bpm;
    const barDuration = secondsPerBeat * 4;
    const elapsedInBar = Math.max(0, this.ctx.currentTime - this.barStartTime);
    const barsElapsed = Math.floor(elapsedInBar / barDuration);
    const currentBar = this.activeBarIndex + barsElapsed;
    const remainderSec = elapsedInBar % barDuration;
    const fractionalBeat = Math.min(3.999, remainderSec / secondsPerBeat);
    const currentBeat = Math.floor(fractionalBeat) % 4;

    return {
      isPlaying: true,
      currentBeat,
      fractionalBeatInBar: fractionalBeat,
      barIndex: currentBar,
    };
  }

  private scheduler(): void {
    if (!this.isPlaying || !this.ctx) {
      return;
    }

    const scheduleAheadTime = 0.1; // 100ms lookahead
    const secondsPerEighth = 60 / this.bpm / 2;

    while (this.nextStepTime < this.ctx.currentTime + scheduleAheadTime) {
      this.scheduleStep(this.currentStep, this.nextStepTime, this.scheduledBarIndex);

      if (this.currentStep === 0) {
        this.barStartTime = this.nextStepTime;
        this.activeBarIndex = this.scheduledBarIndex;
      }

      this.nextStepTime += secondsPerEighth;
      this.currentStep += 1;
      if (this.currentStep >= 8) {
        this.currentStep = 0;
        this.scheduledBarIndex += 1;
      }
    }

    // Fire beat UI callback cleanly when crossing quarter-note boundaries
    const snap = this.getSnapshot();
    const stepKey = snap.barIndex * 4 + snap.currentBeat;
    if (stepKey !== this.lastReportedStep) {
      this.lastReportedStep = stepKey;
      this.onBeatChange?.(snap.currentBeat, snap.barIndex);
    }
  }

  private scheduleStep(step: number, time: number, _barIdx: number): void {
    if (!this.ctx || !this.masterGain) {
      return;
    }

    const isQuarterBeat = step % 2 === 0;
    const beatNum = Math.floor(step / 2); // 0, 1, 2, 3 -> Beat 1, 2, 3, 4

    // Drums: Kick on 1 & 3 (step 0, 4), Snare on 2 & 4 (step 2, 6), Closed Hi-Hat on every 8th note
    if (this.soundMode === 'groove' || this.soundMode === 'drums') {
      if (step === 0 || step === 4) {
        this.triggerKick(time);
      }
      if (step === 2 || step === 6) {
        this.triggerSnare(time);
      }
      this.triggerHiHat(time, isQuarterBeat ? 0.24 : 0.14);
    }

    // Metronome click: strong accent on Beat 1, softer click on Beats 2, 3, 4
    if (
      (this.soundMode === 'metronome' && isQuarterBeat) ||
      (this.soundMode === 'groove' && isQuarterBeat)
    ) {
      const clickVol = this.soundMode === 'metronome' ? 0.6 : 0.18;
      this.triggerMetronomeClick(time, beatNum === 0, clickVol);
    }
  }

  private triggerKick(time: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);

    gain.gain.setValueAtTime(0.95, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.3);
  }

  private triggerSnare(time: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    // Snare noise snap
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.setValueAtTime(1100, time);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.62, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.17);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    noise.start(time);
    noise.stop(time + 0.18);

    // Snare body punch
    const body = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, time);
    body.frequency.exponentialRampToValueAtTime(110, time + 0.08);

    bodyGain.gain.setValueAtTime(0.45, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    body.connect(bodyGain);
    bodyGain.connect(this.masterGain);

    body.start(time);
    body.stop(time + 0.11);
  }

  private triggerHiHat(time: number, level: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start(time);
    noise.stop(time + 0.06);
  }

  private triggerMetronomeClick(time: number, isDownbeat: boolean, level: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDownbeat ? 1320 : 880, time);

    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.05);
  }
}
