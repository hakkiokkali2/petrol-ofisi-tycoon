/**
 * Soft synthesized Web Audio API sound engine following audio-design best practices:
 * - Bus routing (Master -> SFX / UI)
 * - Squared perceptual volume mapping (slider^2)
 * - Pitch variation to prevent "machine-gun" fatigue
 * - Clean mobile background suspend/resume lifecycle
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private uiGain: GainNode | null = null;
  private enabled = true;
  private volume = 0.65;
  private backgroundMuted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.uiGain = this.ctx.createGain();

      this.sfxGain.gain.value = 0.85;
      this.uiGain.gain.value = 0.7;

      this.sfxGain.connect(this.masterGain);
      this.uiGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyMasterGain();
    }
    if (this.ctx.state === 'suspended' && this.enabled && !this.backgroundMuted) {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public configure(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    this.applyMasterGain();
  }

  public setBackgroundPaused(paused: boolean): void {
    this.backgroundMuted = paused;
    this.applyMasterGain();
    if (!this.ctx) return;
    if (paused && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {});
    } else if (!paused && this.enabled && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private applyMasterGain(): void {
    if (!this.masterGain || !this.ctx) return;
    const effective = this.enabled && !this.backgroundMuted ? this.volume * this.volume * 0.42 : 0;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(effective, now, 0.015);
  }

  private playTone(
    bus: 'sfx' | 'ui',
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    peak = 0.25,
    delay = 0,
    endFreq?: number
  ): void {
    if (!this.enabled || this.backgroundMuted || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.uiGain) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + Math.min(0.014, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(bus === 'sfx' ? this.sfxGain : this.uiGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playUiClick(): void {
    const jitter = 0.96 + Math.random() * 0.08;
    this.playTone('ui', 520 * jitter, 0.045, 'triangle', 0.14, 0, 390 * jitter);
  }

  public playFuelTap(combo: number): void {
    // Gentle ascending pentatonic droplet
    const scale = [392, 440, 493.88, 587.33, 659.25];
    const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    const jitter = 0.98 + Math.random() * 0.04;
    this.playTone('sfx', base * jitter, 0.09, 'sine', 0.22, 0, base * 1.18 * jitter);
  }

  public playCashRegister(isVip = false): void {
    const jitter = 0.97 + Math.random() * 0.06;
    if (isVip) {
      this.playTone('sfx', 587.33 * jitter, 0.14, 'triangle', 0.22, 0);
      this.playTone('sfx', 739.99 * jitter, 0.16, 'sine', 0.22, 0.06);
      this.playTone('sfx', 880 * jitter, 0.24, 'sine', 0.24, 0.12);
    } else {
      this.playTone('sfx', 523.25 * jitter, 0.1, 'sine', 0.18, 0);
      this.playTone('sfx', 783.99 * jitter, 0.18, 'triangle', 0.2, 0.065);
    }
  }

  public playUpgradeBuy(): void {
    this.playTone('ui', 440, 0.1, 'triangle', 0.18, 0);
    this.playTone('ui', 554.37, 0.11, 'triangle', 0.18, 0.055);
    this.playTone('ui', 659.25, 0.18, 'sine', 0.2, 0.11);
  }

  public playTankerHorn(): void {
    // Warm low mellow dual-tone truck horn
    this.playTone('sfx', 185, 0.24, 'triangle', 0.2, 0, 178);
    this.playTone('sfx', 233, 0.24, 'sine', 0.16, 0, 226);
    this.playTone('sfx', 185, 0.18, 'triangle', 0.16, 0.28, 180);
  }

  public playPumpAlert(): void {
    this.playTone('sfx', 330, 0.12, 'triangle', 0.2, 0, 290);
    this.playTone('sfx', 290, 0.14, 'triangle', 0.18, 0.15, 250);
  }

  public playRepairTap(): void {
    this.playTone('sfx', 480, 0.06, 'triangle', 0.2, 0, 620);
  }

  public playRepairDone(): void {
    this.playTone('sfx', 523.25, 0.11, 'sine', 0.2, 0);
    this.playTone('sfx', 659.25, 0.12, 'sine', 0.2, 0.06);
    this.playTone('sfx', 1046.5, 0.22, 'triangle', 0.2, 0.12);
  }

  public playEventStart(): void {
    this.playTone('sfx', 493.88, 0.12, 'triangle', 0.18, 0);
    this.playTone('sfx', 659.25, 0.12, 'triangle', 0.18, 0.08);
    this.playTone('sfx', 783.99, 0.24, 'sine', 0.22, 0.16);
  }

  public playError(): void {
    this.playTone('ui', 220, 0.11, 'sine', 0.16, 0, 185);
  }
}

export const soundEngine = new SoundEngine();
