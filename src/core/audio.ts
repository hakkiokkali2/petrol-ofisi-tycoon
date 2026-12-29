import { forecourtAudio, type Field } from "./forecourtAudio";
/**
 * Soft synthesized Web Audio API sound engine following audio-design best practices:
 * - Bus routing: Master <- [SFX, UI, Ambience]
 * - Squared perceptual volume mapping (slider^2) on sfxVolume (SFX + UI) and ambientVolume (Ambience)
 * - Lazy zero-asset continuous ambience (rain + night lo-fi synth pad) started only after unlock()
 * - Pitch variation to prevent "machine-gun" fatigue
 * - Clean mobile background suspend/resume lifecycle and safe haptic vibration helper
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private uiGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;

  private rainGain: GainNode | null = null;
  private nightGain: GainNode | null = null;
  private field?: (f:Field)=>void;
  public updateField(f:Field):void { this.field?.(f); }
  private ambienceInitialized = false;
  private unlocked = false;

  private enabled = true;
  private sfxVolume = 0.65;
  private ambientVolume = 0.45;
  private hapticsEnabled = true;
  private backgroundMuted = false;

  private targetNightFactor = 0;
  private targetIsRain = false;
  private targetAmbienceActive = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }

      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.uiGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.uiGain.connect(this.masterGain);
      this.ambienceGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyBusGains();
    }
    if (
      this.ctx.state !== 'running' &&
      this.ctx.state !== 'closed' &&
      this.enabled &&
      !this.backgroundMuted
    ) {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureAmbience(ctx: AudioContext): void {
    if (this.ambienceInitialized || !this.ambienceGain) return;
    this.ambienceInitialized = true;

    // 1. Rain ambience: 2s seamless looping pinkish noise -> bandpass (900 Hz, Q 0.7) -> lowpass (2400 Hz)
    const bufferLength = Math.max(1, Math.floor(ctx.sampleRate * 2));
    const noiseBuffer = ctx.createBuffer(1, bufferLength, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferLength; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      const pink = (b0 + b1 + b2 + white * 0.1848) * 0.18;
      data[i] = Math.max(-1, Math.min(1, pink));
    }
    // Gentle crossfade across loop seam to eliminate loop clicks
    const fadeSamples = Math.min(256, Math.floor(bufferLength * 0.05));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = bufferLength - fadeSamples + i;
      const head = data[i];
      const tail = data[tailIdx];
      data[i] = head * t + tail * (1 - t);
      data[tailIdx] = tail * t + head * (1 - t);
    }

    this.field = forecourtAudio(ctx,noiseBuffer,this.ambienceGain);
    const rainSource = ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;

    const rainBandpass = ctx.createBiquadFilter();
    rainBandpass.type = 'bandpass';
    rainBandpass.frequency.value = 900;
    rainBandpass.Q.value = 0.7;

    const rainLowpass = ctx.createBiquadFilter();
    rainLowpass.type = 'lowpass';
    rainLowpass.frequency.value = 2400;

    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;

    rainSource.connect(rainBandpass);
    rainBandpass.connect(rainLowpass);
    rainLowpass.connect(this.rainGain);
    this.rainGain.connect(this.ambienceGain);
    rainSource.start();

    // 2. Night lo-fi synth pad: detuned D3 sine + A3 triangle -> lowpass (380 Hz)
    const nightOscD3 = ctx.createOscillator();
    nightOscD3.type = 'sine';
    nightOscD3.frequency.value = 146.83;
    nightOscD3.detune.value = -3;

    const nightOscA3 = ctx.createOscillator();
    nightOscA3.type = 'triangle';
    nightOscA3.frequency.value = 220;
    nightOscA3.detune.value = 3;

    const nightLowpass = ctx.createBiquadFilter();
    nightLowpass.type = 'lowpass';
    nightLowpass.frequency.value = 380;

    this.nightGain = ctx.createGain();
    this.nightGain.gain.value = 0;

    nightOscD3.connect(nightLowpass);
    nightOscA3.connect(nightLowpass);
    nightLowpass.connect(this.nightGain);
    this.nightGain.connect(this.ambienceGain);

    nightOscD3.start();
    nightOscA3.start();
  }

  public unlock(): void {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureAmbience(ctx);
    this.applyBusGains();
    this.applyAmbienceTargets();
  }

  public configure(
    enabled: boolean,
    sfxVolume: number,
    ambientVolume = 0.45,
    hapticsEnabled = true
  ): void {
    this.enabled = enabled;
    this.sfxVolume = Number.isFinite(sfxVolume) ? Math.max(0, Math.min(1, sfxVolume)) : 0;
    this.ambientVolume = Number.isFinite(ambientVolume) ? Math.max(0, Math.min(1, ambientVolume)) : 0;
    this.hapticsEnabled = hapticsEnabled;
    this.applyBusGains();
    this.applyAmbienceTargets();
  }

  public setBackgroundPaused(paused: boolean): void {
    this.backgroundMuted = paused;
    this.applyBusGains();
    this.applyAmbienceTargets();
    if (!this.ctx) return;
    if (paused && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {});
    } else if (!paused && this.enabled && this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public updateAmbience(nightFactor: number, isRain: boolean, active: boolean): void {
    this.targetNightFactor = Number.isFinite(nightFactor) ? Math.max(0, Math.min(1, nightFactor)) : 0;
    this.targetIsRain = isRain;
    this.targetAmbienceActive = active;
    if (!this.unlocked || !this.ctx || !this.ambienceInitialized) return;
    this.applyAmbienceTargets();
  }

  public triggerHaptic(pattern: number | number[] = 12): void {
    if (!this.hapticsEnabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore blocked or unsupported vibration calls on mobile browsers
    }
  }

  private applyBusGains(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.uiGain || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const masterLevel = this.enabled && !this.backgroundMuted ? 0.42 : 0;
    const sfxCurve = this.sfxVolume <= 0 ? 0 : this.sfxVolume * this.sfxVolume;
    const ambCurve = this.ambientVolume <= 0 ? 0 : this.ambientVolume * this.ambientVolume;

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(masterLevel, now, 0.015);

    this.sfxGain.gain.cancelScheduledValues(now);
    this.sfxGain.gain.setTargetAtTime(sfxCurve * 0.85, now, 0.02);

    this.uiGain.gain.cancelScheduledValues(now);
    this.uiGain.gain.setTargetAtTime(sfxCurve * 0.7, now, 0.02);

    this.ambienceGain.gain.cancelScheduledValues(now);
    this.ambienceGain.gain.setTargetAtTime(ambCurve, now, 0.05);
  }

  private applyAmbienceTargets(): void {
    if (!this.ctx || !this.rainGain || !this.nightGain || !this.ambienceInitialized) return;
    const canPlay =
      this.enabled && !this.backgroundMuted && this.targetAmbienceActive && this.ambientVolume > 0.001;
    const rainTarget = canPlay && this.targetIsRain ? 0.26 : 0;
    const nightStrength =
      this.targetNightFactor > 0.45 ? Math.min(1, (this.targetNightFactor - 0.45) / 0.55) : 0;
    const nightTarget = canPlay ? 0.075 * nightStrength : 0;
    const now = this.ctx.currentTime;

    this.rainGain.gain.cancelScheduledValues(now);
    this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.35);

    this.nightGain.gain.cancelScheduledValues(now);
    this.nightGain.gain.setTargetAtTime(nightTarget, now, 0.35);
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
    if (!this.enabled || this.backgroundMuted || this.sfxVolume <= 0.001) return;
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
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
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

  public playOverdriveStart(): void {
    // Warm ascending Cmaj9 arpeggio chime (C5 - E5 - G5 - B5 - D6)
    this.playTone('sfx', 523.25, 0.26, 'triangle', 0.18, 0);
    this.playTone('sfx', 659.25, 0.26, 'triangle', 0.17, 0.055);
    this.playTone('sfx', 783.99, 0.28, 'sine', 0.18, 0.11);
    this.playTone('sfx', 987.77, 0.3, 'sine', 0.17, 0.165);
    this.playTone('sfx', 1174.66, 0.42, 'sine', 0.2, 0.22);
  }

  public playCleanSparkle(): void {
    // Soft bright dual sparkle pluck
    const jitter = 0.97 + Math.random() * 0.06;
    this.playTone('sfx', 1046.5 * jitter, 0.11, 'sine', 0.15, 0, 1318.5 * jitter);
    this.playTone('sfx', 1567.98 * jitter, 0.16, 'sine', 0.13, 0.055, 1760 * jitter);
  }

  public playEvChime(): void {
    // Clean futuristic rising cyan sine chime
    const jitter = 0.98 + Math.random() * 0.04;
    this.playTone('sfx', 440 * jitter, 0.18, 'sine', 0.17, 0, 659.25 * jitter);
    this.playTone('sfx', 880 * jitter, 0.24, 'sine', 0.15, 0.08, 1318.51 * jitter);
    this.playTone('sfx', 1760 * jitter, 0.2, 'sine', 0.06, 0.12);
  }

  public playWashBubbles(): void {
    // Gentle playful 3-bubble pitch pops
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone('sfx', 340 * jitter, 0.065, 'sine', 0.16, 0, 640 * jitter);
    this.playTone('sfx', 430 * jitter, 0.065, 'sine', 0.16, 0.07, 810 * jitter);
    this.playTone('sfx', 520 * jitter, 0.08, 'sine', 0.17, 0.145, 980 * jitter);
  }

  public playEmergencyChime(): void {
    // Soft two-tone priority arrival chime (no harsh siren)
    const jitter = 0.98 + Math.random() * 0.04;
    this.playTone('sfx', 659.25 * jitter, 0.11, 'triangle', 0.16, 0);
    this.playTone('sfx', 880 * jitter, 0.13, 'sine', 0.16, 0.11);
  }

  public playCampaignFanfare(): void {
    // Warm upbeat triad for campaign or loyalty tier unlock
    this.playTone('ui', 523.25, 0.11, 'triangle', 0.17, 0);
    this.playTone('ui', 659.25, 0.12, 'triangle', 0.17, 0.06);
    this.playTone('ui', 783.99, 0.14, 'sine', 0.18, 0.12);
    this.playTone('ui', 1046.5, 0.22, 'sine', 0.19, 0.18);
  }

  public playEvPlugIn(): void {
    // Soft emerald dual chime for EV cable plug-in
    const jitter = 0.98 + Math.random() * 0.04;
    this.playTone('sfx', 523.25 * jitter, 0.14, 'sine', 0.16, 0, 659.25 * jitter);
    this.playTone('sfx', 783.99 * jitter, 0.2, 'sine', 0.14, 0.075, 1046.5 * jitter);
  }

  public playVipPolish(): void {
    // Gentle airy shimmer sweep for VIP detail garage finish
    const jitter = 0.97 + Math.random() * 0.06;
    this.playTone('sfx', 880 * jitter, 0.22, 'sine', 0.12, 0, 1760 * jitter);
    this.playTone('sfx', 1174.66 * jitter, 0.26, 'triangle', 0.1, 0.06, 2093 * jitter);
  }

  public playGiftUnwrap(): void {
    // Celebratory ascending 4-note arpeggio for gift box reveal
    this.playTone('ui', 523.25, 0.12, 'triangle', 0.17, 0);
    this.playTone('ui', 659.25, 0.13, 'triangle', 0.18, 0.065);
    this.playTone('ui', 783.99, 0.15, 'sine', 0.19, 0.13);
    this.playTone('ui', 1046.5, 0.28, 'sine', 0.21, 0.195);
  }

  public playAlertHorn(): void {
    // Crisp double-tap alert for fuel-theft event
    this.playTone('sfx', 440, 0.11, 'triangle', 0.2, 0, 370);
    this.playTone('sfx', 440, 0.13, 'triangle', 0.2, 0.16, 370);
  }

  public playCatchCulprit(): void {
    // Upbeat cash-reward confirmation chime for catching fuel thief
    const jitter = 0.98 + Math.random() * 0.04;
    this.playTone('sfx', 587.33 * jitter, 0.1, 'triangle', 0.19, 0);
    this.playTone('sfx', 880 * jitter, 0.14, 'sine', 0.2, 0.06);
    this.playTone('sfx', 1174.66 * jitter, 0.24, 'sine', 0.22, 0.12);
  }

  public playHelicopterRotor(): void {
    // Rhythmic soft low-frequency rotor chop pulses
    const jitter = 0.96 + Math.random() * 0.08;
    const baseFreq = 98 * jitter;
    for (let i = 0; i < 5; i++) {
      const delay = i * 0.085;
      const peak = i === 2 ? 0.19 : 0.14;
      this.playTone('sfx', baseFreq + i * 3, 0.072, 'triangle', peak, delay, baseFreq * 0.78);
      this.playTone('sfx', baseFreq * 2.02, 0.055, 'sine', peak * 0.45, delay + 0.01, baseFreq * 1.65);
    }
  }

  public playCashRegisterChime(): void {
    // Bright metallic cash-drawer bell chime for checkout & diner sales
    const jitter = 0.98 + Math.random() * 0.04;
    this.playTone('sfx', 659.25 * jitter, 0.09, 'triangle', 0.18, 0);
    this.playTone('sfx', 987.77 * jitter, 0.14, 'sine', 0.2, 0.045);
    this.playTone('sfx', 1318.51 * jitter, 0.24, 'sine', 0.19, 0.095);
    this.playTone('sfx', 2637.02 * jitter, 0.18, 'sine', 0.08, 0.105);
  }

  public playCatalogUnlock(): void {
    // Celebratory ascending 4-note discovery fanfare for vehicle catalog unlock
    this.playTone('ui', 523.25, 0.11, 'triangle', 0.17, 0);
    this.playTone('ui', 659.25, 0.12, 'triangle', 0.18, 0.06);
    this.playTone('ui', 783.99, 0.14, 'sine', 0.19, 0.12);
    this.playTone('ui', 1046.5, 0.28, 'sine', 0.22, 0.185);
    this.playTone('ui', 1567.98, 0.22, 'sine', 0.1, 0.21);
  }

  public playTruckUnload(): void {
    // Soft hydraulic cargo ramp thud + pneumatic latch release
    const jitter = 0.97 + Math.random() * 0.06;
    this.playTone('sfx', 142 * jitter, 0.15, 'triangle', 0.2, 0, 86 * jitter);
    this.playTone('sfx', 210 * jitter, 0.11, 'sine', 0.14, 0.11, 148 * jitter);
    this.playTone('sfx', 540 * jitter, 0.08, 'sine', 0.11, 0.19, 720 * jitter);
  }

  public playError(): void {
    this.playTone('ui', 220, 0.11, 'sine', 0.16, 0, 185);
  }
}

export const soundEngine = new SoundEngine();
