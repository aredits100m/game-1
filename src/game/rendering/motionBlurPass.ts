import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import type { MotionBlurLevel } from '../core/types';

// Lightweight directional / radial screen-space motion blur driven by
// vehicle speed, acceleration surge, and camera angular velocity.
// Keeps the central car body silhouette sharp and never blurs HTML HUD elements.
const SpeedMotionBlurShader = {
  uniforms: {
    tDiffuse: { value: null },
    uIntensity: { value: 0.0 },
    uDir: { value: new THREE.Vector2(0.0, 0.0) },
    uCenter: { value: new THREE.Vector2(0.5, 0.56) },
    uSamples: { value: 6.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uIntensity;
    uniform vec2 uDir;
    uniform vec2 uCenter;
    uniform float uSamples;
    varying vec2 vUv;

    void main() {
      if (uIntensity <= 0.001) {
        gl_FragColor = texture2D(tDiffuse, vUv);
        return;
      }

      // Radial direction from optical center + subtle camera pan direction
      vec2 toEdge = vUv - uCenter;
      float dist = length(toEdge);

      // Protect central vehicle silhouette so the car stays razor sharp while edges streak!
      float carMask = smoothstep(0.16, 0.58, dist);
      float strength = uIntensity * carMask;

      vec2 blurVec = normalize(toEdge + vec2(0.0001)) * (dist * 0.045 * strength) + uDir * strength;

      vec4 accum = texture2D(tDiffuse, vUv) * 0.25;
      float totalW = 0.25;

      // Fixed max loop capped cleanly for WebGL 2 / Android compatibility
      for (int i = 1; i <= 8; i++) {
        float fi = float(i);
        if (fi > uSamples) break;
        float t = fi / uSamples;
        float w = (1.0 - t * 0.65);
        accum += texture2D(tDiffuse, clamp(vUv - blurVec * t, 0.001, 0.999)) * w;
        totalW += w;
      }

      gl_FragColor = accum / totalW;
    }
  `,
};

const LEVEL_MULTIPLIER: Record<MotionBlurLevel, { mult: number; samples: number }> = {
  off: { mult: 0.0, samples: 0 },
  low: { mult: 0.35, samples: 4 },
  medium: { mult: 0.62, samples: 5 },
  high: { mult: 0.88, samples: 7 },
  ultra: { mult: 1.15, samples: 8 },
};

export class MotionBlurPipeline {
  private readonly composer: EffectComposer | null;
  private readonly blurPass: ShaderPass | null;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;
  private currentBlurAmount = 0;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    isSoftwareGl: boolean
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.isSoftwareGl = isSoftwareGl;

    if (isSoftwareGl) {
      // Skip multi-pass composer on CPU WebGL (SwiftShader) so frames stay responsive
      this.composer = null;
      this.blurPass = null;
      return;
    }

    const w = renderer.domElement.clientWidth || window.innerWidth;
    const h = renderer.domElement.clientHeight || window.innerHeight;
    this.composer = new EffectComposer(renderer);
    this.composer.setSize(w, h);
    this.composer.setPixelRatio(renderer.getPixelRatio());

    const renderPass = new RenderPass(scene, camera);
    this.composer.addPass(renderPass);

    this.blurPass = new ShaderPass(SpeedMotionBlurShader);
    this.composer.addPass(this.blurPass);

    // OutputPass restores ACES Filmic tone mapping + SRGB conversion accurately
    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);
  }

  public computeIntensity(
    level: MotionBlurLevel,
    strengthSetting: number,
    speedKmh: number,
    accelSurge: number,
    steerRate: number,
    isPlaying: boolean
  ): number {
    if (!isPlaying || level === 'off' || strengthSetting <= 0.01) return 0;
    const cfg = LEVEL_MULTIPLIER[level];
    // Virtually zero blur below 28 km/h; ramps smoothly across medium/high speeds
    const speedFactor = Math.max(0, Math.min(1, (speedKmh - 28) / 210));
    const speedCurve = speedFactor * speedFactor * 0.85 + speedFactor * 0.15;
    const surgeBoost = Math.max(0, Math.min(0.45, accelSurge * 0.3));
    const raw = (speedCurve + surgeBoost * speedFactor) * cfg.mult * Math.min(1.5, strengthSetting);
    const turnExtra = Math.abs(steerRate) * speedFactor * 0.16 * cfg.mult;
    return Math.min(1.0, raw + turnExtra);
  }

  public render(
    level: MotionBlurLevel,
    strengthSetting: number,
    speedKmh: number,
    accelSurge: number,
    steerRate: number,
    isPlaying: boolean
  ): number {
    const target = this.computeIntensity(level, strengthSetting, speedKmh, accelSurge, steerRate, isPlaying);
    this.currentBlurAmount += (target - this.currentBlurAmount) * 0.18;

    if (this.isSoftwareGl || !this.composer || !this.blurPass || level === 'off' || this.currentBlurAmount < 0.01) {
      this.renderer.render(this.scene, this.camera);
      return this.currentBlurAmount;
    }

    const cfg = LEVEL_MULTIPLIER[level];
    this.blurPass.uniforms.uIntensity.value = this.currentBlurAmount;
    this.blurPass.uniforms.uSamples.value = cfg.samples;
    this.blurPass.uniforms.uDir.value.set(-steerRate * 0.012, 0.0);
    this.composer.render();
    return this.currentBlurAmount;
  }

  public setSize(width: number, height: number, pixelRatio: number): void {
    if (!this.composer) return;
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
  }

  public getCurrentBlur(): number {
    return this.currentBlurAmount;
  }

  public dispose(): void {
    this.composer?.dispose();
  }
}
