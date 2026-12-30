import { clamp } from '../core/math';
import type { AudioSettings, WeatherType } from '../core/types';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineOsc3: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private skidGain: GainNode | null = null;
  private skidFilter: BiquadFilterNode | null = null;
  private turboGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private settings: AudioSettings;
  private unlocked = false;
  private sirenPhase = 0;

  constructor(settings: AudioSettings) {
    this.settings = { ...settings };
  }

  public updateSettings(settings: AudioSettings): void {
    this.settings = { ...settings };
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(settings.muted ? 0 : settings.masterVolume, this.ctx.currentTime, 0.04);
    }
  }

  public unlock(): void {
    if (this.unlocked || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.settings.muted ? 0 : this.settings.masterVolume;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Engine harmonic synth pair
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const engGain = ctx.createGain();
      engGain.gain.value = 0.0;
      filter.connect(engGain);
      engGain.connect(master);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 65;
      osc1.connect(filter);
      osc1.start();

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 130;
      osc2.connect(filter);
      osc2.start();

      const osc3 = ctx.createOscillator();
      osc3.type = 'sawtooth';
      osc3.frequency.value = 195;
      const osc3Gain = ctx.createGain();
      osc3Gain.gain.value = 0.28;
      osc3.connect(osc3Gain);
      osc3Gain.connect(filter);
      osc3.start();

      this.engineFilter = filter;
      this.engineGain = engGain;
      this.engineOsc1 = osc1;
      this.engineOsc2 = osc2;
      this.engineOsc3 = osc3;

      // Filtered white noise buffer shared by skid, turbo, wind, and rain
      const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      const skidSrc = ctx.createBufferSource();
      skidSrc.buffer = noiseBuf;
      skidSrc.loop = true;
      const skidBp = ctx.createBiquadFilter();
      skidBp.type = 'bandpass';
      skidBp.frequency.value = 1480;
      skidBp.Q.value = 3.5;
      const skidGain = ctx.createGain();
      skidGain.gain.value = 0;
      skidSrc.connect(skidBp);
      skidBp.connect(skidGain);
      skidGain.connect(master);
      skidSrc.start();
      this.skidGain = skidGain;
      this.skidFilter = skidBp;

      // Subtle twin-turbo spool whine
      const turboSrc = ctx.createBufferSource();
      turboSrc.buffer = noiseBuf;
      turboSrc.loop = true;
      const turboBp = ctx.createBiquadFilter();
      turboBp.type = 'bandpass';
      turboBp.frequency.value = 3200;
      turboBp.Q.value = 6.5;
      const turboGain = ctx.createGain();
      turboGain.gain.value = 0;
      turboSrc.connect(turboBp);
      turboBp.connect(turboGain);
      turboGain.connect(master);
      turboSrc.start();
      this.turboGain = turboGain;

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      const rainLp = ctx.createBiquadFilter();
      rainLp.type = 'highpass';
      rainLp.frequency.value = 950;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainLp);
      rainLp.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();
      this.rainGain = rainGain;

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      const windLp = ctx.createBiquadFilter();
      windLp.type = 'lowpass';
      windLp.frequency.value = 500;
      const windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSrc.connect(windLp);
      windLp.connect(windGain);
      windGain.connect(master);
      windSrc.start();
      this.windGain = windGain;

      // Police siren oscillator
      const sirenOsc = ctx.createOscillator();
      sirenOsc.type = 'sine';
      sirenOsc.frequency.value = 680;
      const sirenGain = ctx.createGain();
      sirenGain.gain.value = 0;
      sirenOsc.connect(sirenGain);
      sirenGain.connect(master);
      sirenOsc.start();
      this.sirenOsc = sirenOsc;
      this.sirenGain = sirenGain;

      this.unlocked = true;
    } catch {
      // Ignore Web Audio restriction failures gracefully
    }
  }

  public resumeIfSuspended(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public updateLoop(
    dt: number,
    active: boolean,
    rpm: number,
    redlineRpm: number,
    throttle: number,
    speedMs: number,
    isDrifting: boolean,
    weather: WeatherType,
    policeActive: boolean,
    isElectric: boolean,
    slipRatio = 0,
    surface = 'asphalt',
    vehicleCategory = 'sports'
  ): void {
    if (!this.ctx || !this.unlocked) return;
    const now = this.ctx.currentTime;

    if (!active || this.settings.muted) {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.08);
      this.skidGain?.gain.setTargetAtTime(0, now, 0.08);
      this.turboGain?.gain.setTargetAtTime(0, now, 0.08);
      this.windGain?.gain.setTargetAtTime(0, now, 0.08);
      this.rainGain?.gain.setTargetAtTime(0, now, 0.08);
      this.sirenGain?.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const rpmNorm = clamp(rpm / Math.max(2400, redlineRpm), 0, 1.05);
    const isHeavy = vehicleCategory === 'bus' || vehicleCategory === 'monster_truck';
    const isMuscle = vehicleCategory === 'muscle' || vehicleCategory === 'classic';
    if (this.engineOsc1 && this.engineOsc2 && this.engineFilter && this.engineGain) {
      const baseFreq = isElectric
        ? 140 + rpmNorm * 420
        : isHeavy
        ? (vehicleCategory === 'bus' ? 32 + rpmNorm * 95 : 42 + rpmNorm * 145)
        : isMuscle
        ? 44 + rpmNorm * 165
        : 54 + rpmNorm * 212;
      this.engineOsc1.type = isElectric ? 'sine' : isHeavy ? 'sawtooth' : 'sawtooth';
      this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.03);
      this.engineOsc2.frequency.setTargetAtTime(
        isElectric ? baseFreq * 1.5 : isHeavy ? baseFreq * 2.01 : baseFreq * 1.502,
        now,
        0.03
      );
      this.engineOsc3?.frequency.setTargetAtTime(
        isElectric ? baseFreq * 2.0 : isMuscle ? baseFreq * 2.5 : baseFreq * 3.005,
        now,
        0.03
      );
      const filterBase = isElectric ? 1400 : isHeavy ? 210 + rpmNorm * 580 : 300 + rpmNorm * 1080;
      this.engineFilter.frequency.setTargetAtTime(filterBase + throttle * 420, now, 0.04);
      const vol = (0.042 + throttle * 0.075 + rpmNorm * 0.038) * this.settings.engineVolume;
      this.engineGain.gain.setTargetAtTime(vol, now, 0.04);
    }

    const turboVol = !isElectric ? clamp((rpmNorm - 0.35) * throttle * 0.028, 0, 0.028) * this.settings.engineVolume : 0;
    this.turboGain?.gain.setTargetAtTime(turboVol, now, 0.08);

    const isLooseSurface = surface === 'dirt' || surface === 'gravel' || surface === 'sand' || surface === 'mud';
    if (this.skidFilter) {
      this.skidFilter.frequency.setTargetAtTime(isLooseSurface ? 480 : 1280 + slipRatio * 520, now, 0.05);
      this.skidFilter.Q.setTargetAtTime(isLooseSurface ? 0.9 : 3.6, now, 0.05);
    }
    const skidMag = isDrifting ? clamp(0.45 + slipRatio * 0.85, 0.35, 1.2) : 0;
    const skidVol = skidMag * 0.092 * this.settings.sfxVolume;
    this.skidGain?.gain.setTargetAtTime(skidVol, now, 0.05);

    const windVol = clamp((Math.abs(speedMs) - 10) / 70, 0, 1) * 0.055 * this.settings.ambienceVolume;
    this.windGain?.gain.setTargetAtTime(windVol, now, 0.08);

    const isRain = weather === 'rain' || weather === 'heavy_rain' || weather === 'thunderstorm';
    const rainVol = isRain ? (weather === 'rain' ? 0.045 : 0.08) * this.settings.ambienceVolume : 0;
    this.rainGain?.gain.setTargetAtTime(rainVol, now, 0.25);

    if (this.sirenOsc && this.sirenGain) {
      this.sirenPhase += dt * 4.2;
      const freq = 660 + Math.sin(this.sirenPhase) * 210;
      this.sirenOsc.frequency.setTargetAtTime(freq, now, 0.02);
      this.sirenGain.gain.setTargetAtTime(policeActive ? 0.045 * this.settings.sfxVolume : 0, now, 0.12);
    }
  }

  public playCollision(intensity: number): void {
    if (!this.ctx || !this.unlocked || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    g.gain.setValueAtTime(clamp(intensity * 0.02, 0.06, 0.28) * this.settings.sfxVolume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playHorn(): void {
    if (!this.ctx || !this.unlocked || this.settings.muted) return;
    const now = this.ctx.currentTime;
    for (const f of [370, 440]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.055 * this.settings.sfxVolume, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.28);
    }
  }

  public playCoinPickup(): void {
    if (!this.ctx || !this.unlocked || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1320, now + 0.07);
    g.gain.setValueAtTime(0.11 * this.settings.sfxVolume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playCountdownBeep(isGo: boolean): void {
    if (!this.ctx || !this.unlocked || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    g.gain.setValueAtTime(0.12 * this.settings.sfxVolume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.32 : 0.16));
    osc.connect(g);
    g.connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + (isGo ? 0.35 : 0.18));
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
