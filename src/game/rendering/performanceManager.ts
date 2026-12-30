import type { GraphicsPreset, PerfDiagnostics } from '../core/types';

export interface AutoTierParams {
  tier: 'potato' | 'low' | 'medium' | 'high' | 'ultra';
  resolutionScaleMult: number;
  shadowEnabled: boolean;
  reflectionEnabled: boolean;
  trafficScale: number;
  vegetationScale: number;
  particleScale: number;
  viewDistanceMult: number;
  postFxEnabled: boolean;
}

const AUTO_TIERS: AutoTierParams[] = [
  {
    tier: 'potato',
    resolutionScaleMult: 0.56,
    shadowEnabled: false,
    reflectionEnabled: false,
    trafficScale: 0.25,
    vegetationScale: 0.35,
    particleScale: 0.2,
    viewDistanceMult: 0.5,
    postFxEnabled: false,
  },
  {
    tier: 'low',
    resolutionScaleMult: 0.72,
    shadowEnabled: false,
    reflectionEnabled: false,
    trafficScale: 0.45,
    vegetationScale: 0.55,
    particleScale: 0.45,
    viewDistanceMult: 0.68,
    postFxEnabled: false,
  },
  {
    tier: 'medium',
    resolutionScaleMult: 0.85,
    shadowEnabled: true,
    reflectionEnabled: true,
    trafficScale: 0.7,
    vegetationScale: 0.75,
    particleScale: 0.7,
    viewDistanceMult: 0.82,
    postFxEnabled: true,
  },
  {
    tier: 'high',
    resolutionScaleMult: 1.0,
    shadowEnabled: true,
    reflectionEnabled: true,
    trafficScale: 0.9,
    vegetationScale: 0.95,
    particleScale: 0.9,
    viewDistanceMult: 0.95,
    postFxEnabled: true,
  },
  {
    tier: 'ultra',
    resolutionScaleMult: 1.0,
    shadowEnabled: true,
    reflectionEnabled: true,
    trafficScale: 1.0,
    vegetationScale: 1.0,
    particleScale: 1.0,
    viewDistanceMult: 1.0,
    postFxEnabled: true,
  },
];

export class PerformanceManager {
  private readonly sampleWindow: number[] = [];
  private readonly maxSamples = 40;
  private smoothedFrameMs = 16.6;
  private currentFps = 60;
  private avgFps = 60;
  private tierIndex = 3; // starts at 'high'
  private evalAccum = 0;
  private lowStreakSec = 0;
  private highStreakSec = 0;
  private cooldownSec = 0;

  // Frame pacing state
  private lastRenderMs = 0;

  constructor(initialTierIndex = 3) {
    this.tierIndex = Math.max(0, Math.min(AUTO_TIERS.length - 1, initialTierIndex));
  }

  public shouldRenderFrame(nowMs: number, fpsLimit: number, isSoftwareGl: boolean): boolean {
    if (isSoftwareGl || fpsLimit <= 0) {
      this.lastRenderMs = nowMs;
      return true;
    }
    const minIntervalMs = 1000 / fpsLimit;
    // Allow 1ms tolerance so 60Hz VSync never skips alternate frames
    if (nowMs - this.lastRenderMs >= minIntervalMs - 1.2) {
      this.lastRenderMs = nowMs;
      return true;
    }
    return false;
  }

  public recordFrame(rawDtSec: number): void {
    const dtMs = Math.max(1, Math.min(250, rawDtSec * 1000));
    this.smoothedFrameMs = this.smoothedFrameMs * 0.88 + dtMs * 0.12;
    const instFps = 1000 / this.smoothedFrameMs;
    this.currentFps = Math.round(instFps);

    this.sampleWindow.push(dtMs);
    if (this.sampleWindow.length > this.maxSamples) {
      this.sampleWindow.shift();
    }
    let sum = 0;
    for (let i = 0; i < this.sampleWindow.length; i++) sum += this.sampleWindow[i];
    const avgMs = sum / Math.max(1, this.sampleWindow.length);
    this.avgFps = Math.round(1000 / Math.max(1, avgMs));
  }

  /**
   * Evaluates smoothed performance with hysteresis & cooldown so quality never flaps frame-to-frame.
   * Returns true if the active quality tier changed.
   */
  public evaluateAutoTier(
    dtSec: number,
    autoEnabled: boolean,
    isSoftwareGl: boolean,
    targetFps: number
  ): boolean {
    if (this.cooldownSec > 0) this.cooldownSec = Math.max(0, this.cooldownSec - dtSec);
    if (!autoEnabled || isSoftwareGl || this.sampleWindow.length < 15) {
      this.lowStreakSec = 0;
      this.highStreakSec = 0;
      return false;
    }

    this.evalAccum += dtSec;
    if (this.evalAccum < 0.5) return false;
    const step = this.evalAccum;
    this.evalAccum = 0;

    const goal = targetFps > 0 ? Math.min(60, targetFps) : 52;
    const downgradeBelow = Math.max(24, goal * 0.68);
    const upgradeAbove = Math.max(36, goal * 1.06);

    if (this.avgFps < downgradeBelow) {
      this.lowStreakSec += step;
      this.highStreakSec = 0;
    } else if (this.avgFps > upgradeAbove) {
      this.highStreakSec += step;
      this.lowStreakSec = 0;
    } else {
      this.lowStreakSec = Math.max(0, this.lowStreakSec - step * 0.5);
      this.highStreakSec = Math.max(0, this.highStreakSec - step * 0.5);
    }

    if (this.cooldownSec > 0) return false;

    if (this.lowStreakSec >= 2.2 && this.tierIndex > 0) {
      this.tierIndex -= 1;
      this.lowStreakSec = 0;
      this.cooldownSec = 5.5;
      return true;
    }
    if (this.highStreakSec >= 4.5 && this.tierIndex < AUTO_TIERS.length - 1) {
      this.tierIndex += 1;
      this.highStreakSec = 0;
      this.cooldownSec = 6.5;
      return true;
    }
    return false;
  }

  public setTierFromPreset(preset: GraphicsPreset): void {
    if (preset === 'potato' || preset === 'android_performance' || preset === 'mobile_battery_saver') this.tierIndex = 0;
    else if (preset === 'low' || preset === 'pc_low' || preset === 'performance' || preset === 'android_balanced') this.tierIndex = 1;
    else if (preset === 'medium' || preset === 'pc_medium' || preset === 'android_high') this.tierIndex = 2;
    else if (preset === 'high' || preset === 'pc_high' || preset === 'auto') this.tierIndex = 3;
    else this.tierIndex = 4;
  }

  public getActiveTier(): AutoTierParams {
    return AUTO_TIERS[this.tierIndex];
  }

  public getFps(): number {
    return this.currentFps;
  }

  public getAvgFps(): number {
    return this.avgFps;
  }

  public getFrameTimeMs(): number {
    return Number(this.smoothedFrameMs.toFixed(1));
  }

  public getDiagnostics(
    autoActive: boolean,
    activeTraffic: number,
    visibleObjects: number,
    drawCalls: number
  ): PerfDiagnostics {
    return {
      currentFps: this.currentFps,
      avgFps: this.avgFps,
      frameTimeMs: this.getFrameTimeMs(),
      qualityTier: this.getActiveTier().tier,
      autoActive,
      activeTraffic,
      visibleObjects,
      drawCalls,
    };
  }
}
