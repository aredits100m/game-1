import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { GraphicsPreset, GraphicsSettings } from '../core/types';

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) ?? '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function isWebGL2Supported(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export interface GraphicsPresetConfig extends GraphicsSettings {
  label: string;
  description: string;
}

export const GRAPHICS_PRESETS: Record<GraphicsPreset, GraphicsPresetConfig> = {
  potato: {
    preset: 'potato',
    label: 'Potato',
    description: 'Ultra-light mode for integrated GPUs & older phones: lowest scale, no shadows/reflections/blur.',
    resolutionScale: 0.55,
    shadowQuality: 'off',
    reflectionQuality: 'off',
    trafficDensity: 0.2,
    vegetationDensity: 0.3,
    particleQuality: 'low',
    antialiasing: false,
    fpsLimit: 30,
    viewDistance: 240,
    motionBlur: 'off',
    motionBlurStrength: 0,
    adaptiveResolution: true,
    autoPerformance: false,
    cinematicEffects: false,
  },
  auto: {
    preset: 'auto',
    label: 'Auto FPS',
    description: 'Dynamically adjusts resolution, shadows, traffic, and draw distance to maintain smooth FPS.',
    resolutionScale: 0.9,
    shadowQuality: 'medium',
    reflectionQuality: 'medium',
    trafficDensity: 0.7,
    vegetationDensity: 0.85,
    particleQuality: 'medium',
    antialiasing: true,
    fpsLimit: 60,
    viewDistance: 600,
    motionBlur: 'low',
    motionBlurStrength: 0.55,
    adaptiveResolution: true,
    autoPerformance: true,
    cinematicEffects: true,
  },
  pc_ultra: {
    preset: 'pc_ultra',
    label: 'PC Ultra',
    description: 'Tuned for RTX 3080 Ti: crisp resolution, full shadows, rich effects, and Ultra motion blur.',
    resolutionScale: 1.2,
    shadowQuality: 'high',
    trafficDensity: 1.0,
    vegetationDensity: 1.0,
    particleQuality: 'high',
    antialiasing: true,
    fpsLimit: 0,
    viewDistance: 860,
    motionBlur: 'ultra',
    motionBlurStrength: 1.0,
    adaptiveResolution: false,
    cinematicEffects: true,
  },
  pc_high: {
    preset: 'pc_high',
    label: 'PC High',
    description: 'Balanced high-quality desktop visuals, shadows, reflections, and smooth motion blur.',
    resolutionScale: 1.0,
    shadowQuality: 'high',
    trafficDensity: 0.85,
    vegetationDensity: 0.95,
    particleQuality: 'high',
    antialiasing: true,
    fpsLimit: 0,
    viewDistance: 720,
    motionBlur: 'medium',
    motionBlurStrength: 0.85,
    adaptiveResolution: true,
    cinematicEffects: true,
  },
  pc_medium: {
    preset: 'pc_medium',
    label: 'PC Medium',
    description: 'Reduced reflections and shadow range for smooth laptop performance.',
    resolutionScale: 0.85,
    shadowQuality: 'medium',
    trafficDensity: 0.6,
    vegetationDensity: 0.75,
    particleQuality: 'medium',
    antialiasing: true,
    fpsLimit: 60,
    viewDistance: 540,
    motionBlur: 'low',
    motionBlurStrength: 0.6,
    adaptiveResolution: true,
    cinematicEffects: true,
  },
  pc_low: {
    preset: 'pc_low',
    label: 'PC Low',
    description: 'Minimal expensive effects and shorter streaming distance for older PCs.',
    resolutionScale: 0.72,
    shadowQuality: 'low',
    trafficDensity: 0.35,
    vegetationDensity: 0.5,
    particleQuality: 'low',
    antialiasing: false,
    fpsLimit: 60,
    viewDistance: 380,
    motionBlur: 'off',
    motionBlurStrength: 0,
    adaptiveResolution: true,
    cinematicEffects: false,
  },
  android_high: {
    preset: 'android_high',
    label: 'Android High',
    description: 'Scalable graphics tuned for flagship phones with crisp rendering and subtle blur.',
    resolutionScale: 0.9,
    shadowQuality: 'medium',
    trafficDensity: 0.55,
    vegetationDensity: 0.75,
    particleQuality: 'medium',
    antialiasing: true,
    fpsLimit: 60,
    viewDistance: 460,
    motionBlur: 'low',
    motionBlurStrength: 0.5,
    adaptiveResolution: true,
    cinematicEffects: true,
  },
  android_balanced: {
    preset: 'android_balanced',
    label: 'Android Balanced',
    description: 'Balanced framerate, chunk distance, and clean visibility on mid-range phones.',
    resolutionScale: 0.78,
    shadowQuality: 'low',
    trafficDensity: 0.4,
    vegetationDensity: 0.6,
    particleQuality: 'medium',
    antialiasing: false,
    fpsLimit: 60,
    viewDistance: 360,
    motionBlur: 'off',
    motionBlurStrength: 0,
    adaptiveResolution: true,
    cinematicEffects: false,
  },
  android_performance: {
    preset: 'android_performance',
    label: 'Android Performance',
    description: 'Maximum FPS and battery savings: no shadows, light traffic, zero post-processing.',
    resolutionScale: 0.62,
    shadowQuality: 'off',
    trafficDensity: 0.25,
    vegetationDensity: 0.4,
    particleQuality: 'low',
    antialiasing: false,
    fpsLimit: 30,
    viewDistance: 280,
    motionBlur: 'off',
    motionBlurStrength: 0,
    adaptiveResolution: true,
    cinematicEffects: false,
  },
  // Legacy preset aliases preserved for existing saved profiles
  extreme: {
    preset: 'extreme',
    label: 'Extreme',
    description: 'Maximum resolution, full shadows, dense traffic and distant skyline.',
    resolutionScale: 1.25,
    shadowQuality: 'high',
    trafficDensity: 1.0,
    vegetationDensity: 1.0,
    particleQuality: 'high',
    antialiasing: true,
    fpsLimit: 0,
    viewDistance: 860,
    motionBlur: 'ultra',
    motionBlurStrength: 1.0,
    adaptiveResolution: false,
    cinematicEffects: true,
  },
  ultra: {
    preset: 'ultra',
    label: 'Ultra',
    description: 'Crisp native-plus rendering tuned for high-end desktop GPUs.',
    resolutionScale: 1.1,
    shadowQuality: 'high',
    trafficDensity: 0.9,
    vegetationDensity: 1.0,
    particleQuality: 'high',
    antialiasing: true,
    fpsLimit: 0,
    viewDistance: 760,
    motionBlur: 'high',
    motionBlurStrength: 0.9,
    adaptiveResolution: false,
    cinematicEffects: true,
  },
  high: {
    preset: 'high',
    label: 'High',
    description: 'Balanced desktop visuals with dynamic shadows and full traffic.',
    resolutionScale: 1.0,
    shadowQuality: 'high',
    trafficDensity: 0.75,
    vegetationDensity: 0.9,
    particleQuality: 'high',
    antialiasing: true,
    fpsLimit: 0,
    viewDistance: 680,
    motionBlur: 'medium',
    motionBlurStrength: 0.8,
    adaptiveResolution: true,
    cinematicEffects: true,
  },
  medium: {
    preset: 'medium',
    label: 'Medium',
    description: 'Smooth framerate across laptops and modern tablets.',
    resolutionScale: 0.85,
    shadowQuality: 'medium',
    trafficDensity: 0.55,
    vegetationDensity: 0.7,
    particleQuality: 'medium',
    antialiasing: true,
    fpsLimit: 60,
    viewDistance: 500,
    motionBlur: 'low',
    motionBlurStrength: 0.55,
    adaptiveResolution: true,
    cinematicEffects: true,
  },
  low: {
    preset: 'low',
    label: 'Low',
    description: 'Reduced shadow cost and draw distance for older hardware.',
    resolutionScale: 0.75,
    shadowQuality: 'low',
    trafficDensity: 0.35,
    vegetationDensity: 0.5,
    particleQuality: 'low',
    antialiasing: false,
    fpsLimit: 60,
    viewDistance: 360,
    motionBlur: 'off',
    motionBlurStrength: 0,
    adaptiveResolution: true,
    cinematicEffects: false,
  },
  performance: {
    preset: 'performance',
    label: 'Performance',
    description: 'Prioritizes frame rate over visual effects in browser tabs.',
    resolutionScale: 0.65,
    shadowQuality: 'off',
    trafficDensity: 0.25,
    vegetationDensity: 0.35,
    particleQuality: 'low',
    antialiasing: false,
    fpsLimit: 60,
    viewDistance: 300,
    motionBlur: 'off',
    motionBlurStrength: 0,
    adaptiveResolution: true,
    cinematicEffects: false,
  },
  mobile_battery_saver: {
    preset: 'mobile_battery_saver',
    label: 'Mobile Battery Saver',
    description: '30 FPS cap, minimal shadows and gentle resolution scaling for phones.',
    resolutionScale: 0.6,
    shadowQuality: 'off',
    trafficDensity: 0.2,
    vegetationDensity: 0.3,
    particleQuality: 'low',
    antialiasing: false,
    fpsLimit: 30,
    viewDistance: 260,
    motionBlur: 'off',
    motionBlurStrength: 0,
    adaptiveResolution: true,
    cinematicEffects: false,
  },
};

export const UI_PRESET_KEYS: GraphicsPreset[] = [
  'potato',
  'low',
  'medium',
  'high',
  'ultra',
  'extreme',
  'auto',
];

export interface RendererBundle {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  envTarget: THREE.WebGLRenderTarget;
  dispose: () => void;
}

export function createRendererBundle(container: HTMLElement, settings: GraphicsSettings): RendererBundle {
  const isSoftwareGl = detectSoftwareWebGL();
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && settings.antialiasing,
    powerPreference: 'high-performance',
    stencil: false,
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const targetRatio = isSoftwareGl
    ? 1
    : Math.min(window.devicePixelRatio || 1, 2) * Math.min(Math.max(settings.resolutionScale, 0.5), 1.35);
  renderer.setPixelRatio(Math.min(targetRatio, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

  renderer.shadowMap.enabled = !isSoftwareGl && settings.shadowQuality !== 'off';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.setAttribute('data-testid', 'game-canvas');
  renderer.domElement.tabIndex = 0;

  // Mandatory procedural Studio Environment Reflection (RoomEnvironment)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envTarget = pmremGenerator.fromScene(envScene, 0.04);
  envScene.dispose();
  pmremGenerator.dispose();

  return {
    renderer,
    isSoftwareGl,
    envTarget,
    dispose: () => {
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}

export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  setTimerId: (id: number) => void
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext | null;
  if (!gl || typeof gl.fenceSync !== 'function') {
    setTimerId(window.setTimeout(cb, 80));
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
    if (state === gl.UNSIGNALED) {
      setTimerId(window.setTimeout(poll, 6));
    } else {
      if (sync) gl.deleteSync(sync);
      setTimerId(window.setTimeout(cb, 80));
    }
  };
  setTimerId(window.setTimeout(poll, 6));
}
