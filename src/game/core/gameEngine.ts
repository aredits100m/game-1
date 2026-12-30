import * as THREE from 'three';
import { ACHIEVEMENTS } from '../../data/economyData';
import { createDefaultCustomization, getVehicleSpec } from '../../data/vehicles';
import {
  buildWorldColliders,
  COLLECTIBLE_COINS,
  computeGpsRoute,
  GARAGE_LOCATIONS,
  getRegionAt,
  getSurfaceInfoAt,
  RACE_EVENTS,
  SHOWROOM_HUB,
  SPAWN_POINT,
  WORLD_HALF_SIZE,
} from '../../data/worldData';
import { AudioEngine } from '../audio/audioEngine';
import { CAMERA_MODE_ORDER, CameraController } from '../camera/cameraController';
import { awardCoinsAndXp } from '../economy/economy';
import { InputManager, type TouchInputPayload } from '../input/inputManager';
import { PoliceSystem } from '../police/policeSystem';
import { resolveCircleVsWorld, resolveVehiclePairCollision } from '../physics/collisionWorld';
import { createInitialVehicleState, stepVehiclePhysics } from '../physics/vehiclePhysics';
import { RaceManager } from '../racing/raceManager';
import { MotionBlurPipeline } from '../rendering/motionBlurPass';
import { PerformanceManager } from '../rendering/performanceManager';
import { createRendererBundle, scheduleAfterDraw, type RendererBundle } from '../rendering/rendererSetup';
import { createSkyWeatherSystem, type SkyWeatherSystem } from '../rendering/skyWeather';
import { createProceduralTextures, type ProceduralTextureSet } from '../rendering/textures';
import { TrafficSystem } from '../traffic/trafficSystem';
import { buildVehicleModel, type VehicleVisualRig } from '../vehicles/vehicleBuilder';
import { GpsGuide } from '../world/gpsGuide';
import { SkidMarkSystem } from '../world/skidMarks';
import { buildOpenWorld, type WorldVisualBundle } from '../world/worldBuilder';
import type {
  ActiveRaceResult,
  CameraMode,
  GameScreen,
  GameSettings,
  HudSnapshot,
  MinimapEntity,
  PlayerSaveData,
  RaceEventDef,
  VehicleCustomization,
  VehicleDynamicState,
  WorldBoxCollider,
} from './types';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot, minimapEntities: MinimapEntity[]) => void;
  onSaveChange: (save: PlayerSaveData) => void;
  onRaceFinished: (result: ActiveRaceResult) => void;
  onScreenChange: (screen: GameScreen) => void;
  onContextLost: (lost: boolean) => void;
  onOpenPhone?: () => void;
}

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
}

export class GameEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly bundle: RendererBundle;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: ProceduralTextureSet;
  private readonly sky: SkyWeatherSystem;
  private readonly world: WorldVisualBundle;
  private readonly gpsGuide: GpsGuide;
  private readonly skidMarks: SkidMarkSystem;
  private readonly motionBlur: MotionBlurPipeline;
  private readonly traffic: TrafficSystem;
  private readonly police: PoliceSystem;
  private readonly races: RaceManager;
  private readonly audio: AudioEngine;
  private readonly input: InputManager;
  private readonly camCtrl: CameraController;
  private readonly colliders: WorldBoxCollider[];

  private save: PlayerSaveData;
  private screen: GameScreen = 'title';
  private cameraMode: CameraMode = 'chase';
  private activeGarageId: string = GARAGE_LOCATIONS[0].id;
  private vehicleState: VehicleDynamicState;
  private playerRig: VehicleVisualRig;
  private activeRigVehicleId: string;
  private showcaseRig: VehicleVisualRig | null = null;
  private showcaseVehicleId: string | null = null;
  private bayLight: THREE.PointLight;
  private bayRimLight: THREE.PointLight;

  // Zero-GC pooled tire smoke / dust / rain spray particles (InstancedMesh)
  private readonly particleCount = 96;
  private readonly particles: PooledParticle[] = [];
  private readonly particleMesh: THREE.InstancedMesh;
  private particleCursor = 0;
  private readonly _pDummy = new THREE.Object3D();

  private collectedSet = new Set<string>();
  private waypoint: { x: number; z: number; label: string } | null = null;
  private gpsRoute: { x: number; z: number }[] = [];
  private gpsDistanceM = 0;
  private gpsAccum = 0;
  private activeChunkCount = 0;
  private totalChunkCount = 0;
  private lastBlurAmount = 0;
  private lastSteerInput = 0;
  private adaptiveScaleOffset = 0;
  private notification: { id: number; text: string; tone: 'info' | 'reward' | 'alert'; ttl: number } | null = null;
  private notifSeq = 1;
  private driftBuffer = 0;
  private driftDistanceM = 0;
  private driftCombo = 1;
  private driftModeLabel = 'Street Drift';
  private driftBanner: string | null = null;
  private lastSurface = 'asphalt';
  private skidAccum = 0;
  private hitstopTimer = 0;
  private autosaveAccum = 0;
  private hudAccum = 0;
  private readonly perf = new PerformanceManager();
  private visibleTrafficCount = 0;
  private freeCamTouchMove = { forward: 0, right: 0, up: 0, sprint: false };
  private currentFps = 60;
  private lastFrameMs = 0;
  private elapsedTime = 0;
  private frameId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;
  private draggingOrbit = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  constructor(container: HTMLElement, initialSave: PlayerSaveData, callbacks: EngineCallbacks) {
    this.container = container;
    this.save = initialSave;
    this.callbacks = callbacks;
    this.collectedSet = new Set(initialSave.collectedCoins);

    this.bundle = createRendererBundle(container, initialSave.settings.graphics);
    const { renderer, isSoftwareGl, envTarget } = this.bundle;

    this.scene = new THREE.Scene();
    const initRefl = initialSave.settings.graphics.reflectionQuality ?? (initialSave.settings.graphics.preset === 'potato' ? 'off' : 'medium');
    this.scene.environment = initRefl === 'off' ? null : envTarget.texture;
    this.perf.setTierFromPreset(initialSave.settings.graphics.preset);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(56, w / Math.max(1, h), 0.25, 2600);

    this.textures = createProceduralTextures(renderer);
    this.sky = createSkyWeatherSystem(this.scene, isSoftwareGl);
    this.world = buildOpenWorld(this.textures, isSoftwareGl);
    this.scene.add(this.world.group);

    this.gpsGuide = new GpsGuide();
    this.scene.add(this.gpsGuide.group);
    this.skidMarks = new SkidMarkSystem(this.scene, isSoftwareGl ? 180 : 520);
    this.motionBlur = new MotionBlurPipeline(renderer, this.scene, this.camera, isSoftwareGl);

    this.colliders = buildWorldColliders();
    this.audio = new AudioEngine(initialSave.settings.audio);
    this.input = new InputManager(() => {
      this.audio.unlock();
      this.audio.resumeIfSuspended();
    });
    this.input.attach();
    this.camCtrl = new CameraController();
    this.camCtrl.setFreeCamSpeed(initialSave.settings.controls.freeCamSpeed ?? 28);

    this.vehicleState = createInitialVehicleState(SPAWN_POINT.x, SPAWN_POINT.z, SPAWN_POINT.heading);
    const spec = getVehicleSpec(initialSave.selectedVehicleId);
    const owned = initialSave.ownedVehicles[initialSave.selectedVehicleId];
    this.playerRig = buildVehicleModel(
      spec,
      owned?.customization ?? createDefaultCustomization(spec.defaultColor),
      this.textures.contactShadowMap,
      { includeSpotlights: true, pbrTextures: this.textures }
    );
    this.activeRigVehicleId = spec.id;
    this.playerRig.root.position.set(this.vehicleState.x, 0, this.vehicleState.z);
    this.scene.add(this.playerRig.root);

    this.traffic = new TrafficSystem(this.scene, this.textures.contactShadowMap, isSoftwareGl ? 10 : 22);
    this.police = new PoliceSystem(this.scene, this.textures.contactShadowMap, () => {
      this.save = awardCoinsAndXp(
        {
          ...this.save,
          profile: { ...this.save.profile, policeEvaded: this.save.profile.policeEvaded + 1 },
        },
        450,
        120
      );
      this.pushNotification('Pursuit evaded! +450 Velocity Coins', 'reward');
      this.unlockAchievement('evade_police');
      this.callbacks.onSaveChange(this.save);
    });
    this.races = new RaceManager(this.scene, this.textures.contactShadowMap);

    // Showcase bay lighting
    this.bayLight = new THREE.PointLight(0xffffff, 180, 40, 1.4);
    this.bayLight.position.set(2400, 6.2, 4);
    this.bayRimLight = new THREE.PointLight(0x7dd3fc, 110, 35, 1.5);
    this.bayRimLight.position.set(2400, 4.5, -6);
    this.scene.add(this.bayLight, this.bayRimLight);

    // Pre-allocated smoke/spark particle pool
    const pGeo = new THREE.SphereGeometry(0.32, 6, 5);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.42, depthWrite: false });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.particleCount);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push({ active: false, x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1, scale: 0.01 });
      this._pDummy.position.set(0, -100, 0);
      this._pDummy.scale.setScalar(0.01);
      this._pDummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this._pDummy.matrix);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    // Pointer orbit interaction for Garage / Showroom / Free Cam
    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onWebGLContextLost, false);
    dom.addEventListener('webglcontextrestored', this.onWebGLContextRestored, false);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    window.addEventListener('resize', this.handleResize);

    // Pre-warm shaders only on real GPUs
    if (!isSoftwareGl) {
      renderer.compile(this.scene, this.camera);
    }

    this.camCtrl.snapToTitle(this.vehicleState);
    this.camCtrl.update(this.camera, 'title', 'chase', this.vehicleState, 1, 0.016, 0);
    this.lastFrameMs = performance.now();
    this.syncBodyState();
    this.emitHud();
    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__vwState = () => ({
        screen: this.screen,
        x: Number(this.vehicleState.x.toFixed(3)),
        z: Number(this.vehicleState.z.toFixed(3)),
        vx: Number(this.vehicleState.vx.toFixed(3)),
        vz: Number(this.vehicleState.vz.toFixed(3)),
        heading: Number(this.vehicleState.heading.toFixed(4)),
        speedKmh: Math.round(Math.abs(this.vehicleState.speed) * 3.6),
        signedSpeed: Number(this.vehicleState.speed.toFixed(3)),
        gear: this.vehicleState.gear,
        rpm: Math.round(this.vehicleState.rpm),
        steerAngle: Number(this.vehicleState.steerAngle.toFixed(4)),
        wheelSpinAngle: Number(this.vehicleState.wheelSpinAngle.toFixed(4)),
        throttleOut: this.vehicleState.throttleOut,
        brakeOut: this.vehicleState.brakeOut,
        handbrakeOut: this.vehicleState.handbrakeOut,
        lastImpactForce: Number(this.vehicleState.lastImpactForce.toFixed(2)),
        lastImpactTime: this.vehicleState.lastImpactTime,
        cameraPos: {
          x: Number(this.camera.position.x.toFixed(2)),
          y: Number(this.camera.position.y.toFixed(2)),
          z: Number(this.camera.position.z.toFixed(2)),
        },
        cameraMode: this.cameraMode,
        region: getRegionAt(this.vehicleState.x, this.vehicleState.z),
        activeChunks: this.activeChunkCount,
        totalChunks: this.totalChunkCount,
        motionBlur: Number(this.lastBlurAmount.toFixed(3)),
        gpsDistanceM: this.gpsDistanceM,
        activeGarageId: this.activeGarageId,
        fps: this.currentFps,
        avgFps: this.perf.getAvgFps(),
        qualityTier: this.perf.getActiveTier().tier,
        drawCalls: this.bundle.renderer.info.render.calls,
        freeCamActive: this.camCtrl.isFreeCam(),
        gearCount: getVehicleSpec(this.save.selectedVehicleId).gearRatios.length,
        vehicleCategory: getVehicleSpec(this.save.selectedVehicleId).category,
      });
    }
    this.startLoop();
  }

  private syncBodyState(): void {
    if (typeof document === 'undefined') return;
    document.body.dataset.state =
      this.screen === 'garage' || this.screen === 'showroom' || this.screen === 'map'
        ? 'paused'
        : this.screen;
    document.body.dataset.lowFx =
      this.save.settings.graphics.preset === 'potato' ? 'true' : 'false';
  }

  public setScreen(next: GameScreen, garageId?: string): void {
    const prevScreen = this.screen;
    this.screen = next;
    if (next === 'playing') {
      this.input.clearHeld();
      this.bundle.renderer.domElement.focus();
      if (this.showcaseRig) {
        this.scene.remove(this.showcaseRig.root);
        this.showcaseRig.dispose();
        this.showcaseRig = null;
        this.showcaseVehicleId = null;
      }
      // If exiting from a physical garage, place the car neatly outside that garage door!
      if (prevScreen === 'garage') {
        const gLoc = GARAGE_LOCATIONS.find((g) => g.id === this.activeGarageId);
        if (gLoc) {
          this.vehicleState = createInitialVehicleState(gLoc.exitX, gLoc.exitZ, gLoc.exitHeading);
        }
      }
      this.camCtrl.snapToCar(this.vehicleState);
    } else if (next === 'title') {
      this.camCtrl.snapToTitle(this.vehicleState);
    }
    if (next === 'garage') {
      if (garageId) this.activeGarageId = garageId;
      const gLoc = GARAGE_LOCATIONS.find((g) => g.id === this.activeGarageId) ?? GARAGE_LOCATIONS[0];
      this.world.garageBay.setAccent(gLoc.accentHex, gLoc.floorHex);
      const spec = getVehicleSpec(this.save.selectedVehicleId);
      this.camCtrl.setBayDistanceForVehicle(spec.length, spec.height);
      this.ensureShowcaseVehicle(this.save.selectedVehicleId, 2400);
      this.camCtrl.snapToBay({ x: 2400, y: 0.14, z: 0 });
    } else if (next === 'showroom') {
      const id = this.showcaseVehicleId ?? this.save.selectedVehicleId;
      const spec = getVehicleSpec(id);
      this.camCtrl.setBayDistanceForVehicle(spec.length, spec.height);
      this.ensureShowcaseVehicle(id, 2600);
      this.camCtrl.snapToBay({ x: 2600, y: 0.14, z: 0 });
    }
    this.syncBodyState();
    this.callbacks.onScreenChange(next);
    this.emitHud();
  }

  public previewShowroomVehicle(vehicleId: string): void {
    const spec = getVehicleSpec(vehicleId);
    this.camCtrl.setBayDistanceForVehicle(spec.length, spec.height);
    if (this.screen === 'showroom') {
      this.ensureShowcaseVehicle(vehicleId, 2600);
    } else if (this.screen === 'garage') {
      this.ensureShowcaseVehicle(vehicleId, 2400);
    }
  }

  private ensureShowcaseVehicle(vehicleId: string, bayX: number): void {
    const spec = getVehicleSpec(vehicleId);
    const owned = this.save.ownedVehicles[vehicleId];
    const custom: VehicleCustomization = owned?.customization ?? createDefaultCustomization(spec.defaultColor);

    if (this.showcaseRig && this.showcaseVehicleId === vehicleId) {
      this.showcaseRig.root.position.set(bayX, 0.12, 0);
      this.showcaseRig.applyCustomization(custom);
    } else {
      if (this.showcaseRig) {
        this.scene.remove(this.showcaseRig.root);
        this.showcaseRig.dispose();
      }
      this.showcaseRig = buildVehicleModel(spec, custom, this.textures.contactShadowMap, { pbrTextures: this.textures });
      this.showcaseRig.root.position.set(bayX, 0.12, 0);
      this.showcaseRig.root.rotation.y = Math.PI * 0.82;
      this.scene.add(this.showcaseRig.root);
      this.showcaseVehicleId = vehicleId;
    }

    this.bayLight.position.set(bayX, 6.2, 4.5);
    this.bayRimLight.position.set(bayX - 4, 4.5, -5.5);
    this.showcaseRig.setLights(true, false);
  }

  public updateSave(nextSave: PlayerSaveData): void {
    const prevSelected = this.save.selectedVehicleId;
    this.save = nextSave;
    this.collectedSet = new Set(nextSave.collectedCoins);
    this.audio.updateSettings(nextSave.settings.audio);

    // Update renderer resolution, shadows, reflections & perf tier if settings changed
    const g = nextSave.settings.graphics;
    this.perf.setTierFromPreset(g.preset);
    this.camCtrl.setFreeCamSpeed(nextSave.settings.controls.freeCamSpeed ?? 28);
    const refl = g.reflectionQuality ?? (g.preset === 'potato' ? 'off' : 'medium');
    this.scene.environment = refl === 'off' ? null : this.bundle.envTarget.texture;
    this.syncBodyState();
    if (!this.bundle.isSoftwareGl) {
      this.bundle.renderer.shadowMap.enabled = g.shadowQuality !== 'off';
      const pr = Math.min(window.devicePixelRatio || 1, 2) * Math.min(Math.max(g.resolutionScale, 0.5), 1.35);
      this.bundle.renderer.setPixelRatio(Math.min(pr, 2));
      this.handleResize();
    }

    // Swap or update active player vehicle rig
    if (nextSave.selectedVehicleId !== prevSelected || this.activeRigVehicleId !== nextSave.selectedVehicleId) {
      const spec = getVehicleSpec(nextSave.selectedVehicleId);
      const owned = nextSave.ownedVehicles[nextSave.selectedVehicleId];
      this.scene.remove(this.playerRig.root);
      this.playerRig.dispose();
      this.playerRig = buildVehicleModel(
        spec,
        owned?.customization ?? createDefaultCustomization(spec.defaultColor),
        this.textures.contactShadowMap,
        { includeSpotlights: true, pbrTextures: this.textures }
      );
      this.activeRigVehicleId = spec.id;
      this.playerRig.root.position.set(this.vehicleState.x, 0, this.vehicleState.z);
      this.playerRig.root.rotation.y = this.vehicleState.heading;
      this.scene.add(this.playerRig.root);
    } else {
      const owned = nextSave.ownedVehicles[nextSave.selectedVehicleId];
      if (owned) {
        this.playerRig.applyCustomization(owned.customization);
      }
    }

    // Refresh showcase bay rig if open
    if (this.screen === 'garage') {
      this.ensureShowcaseVehicle(nextSave.selectedVehicleId, 2400);
    } else if (this.screen === 'showroom' && this.showcaseVehicleId) {
      this.ensureShowcaseVehicle(this.showcaseVehicleId, 2600);
    }
  }

  public startRaceEvent(eventId: string): void {
    const ev = RACE_EVENTS.find((e) => e.id === eventId);
    if (!ev) return;
    this.audio.unlock();
    this.police.clearWanted();
    const start = this.races.startEvent(ev);
    this.vehicleState = createInitialVehicleState(start.startX, start.startZ, start.startHeading);
    this.waypoint = null;
    this.setScreen('playing');
    this.camCtrl.snapToCar(this.vehicleState);
    this.pushNotification(`${ev.name} — Get Ready!`, 'info');
  }

  public cancelRace(): void {
    this.races.stopEvent();
    this.emitHud();
  }

  public setGarageInteriorView(enabled: boolean): void {
    this.camCtrl.setBayInteriorView(enabled);
    if (this.showcaseRig && enabled) {
      this.showcaseRig.root.rotation.y = 0;
    } else if (this.showcaseRig) {
      this.showcaseRig.root.rotation.y = Math.PI * 0.82;
    }
  }

  public teleportTo(x: number, z: number, heading = 0, label?: string): void {
    this.vehicleState = createInitialVehicleState(x, z, heading);
    this.camCtrl.snapToCar(this.vehicleState);
    if (this.screen !== 'playing') this.setScreen('playing');
    if (label) this.pushNotification(`Arrived at ${label}`, 'info');
  }

  public setWaypoint(x: number, z: number, label: string): void {
    this.waypoint = { x, z, label };
    const r = computeGpsRoute(this.vehicleState.x, this.vehicleState.z, x, z);
    this.gpsRoute = r.points;
    this.gpsDistanceM = r.distanceM;
    this.pushNotification(`GPS route set: ${label} (${r.distanceM}m)`, 'info');
    this.emitHud();
  }

  public clearWaypoint(): void {
    this.waypoint = null;
    this.gpsRoute = [];
    this.gpsDistanceM = 0;
    this.emitHud();
  }

  public cycleCamera(): void {
    const idx = CAMERA_MODE_ORDER.indexOf(this.cameraMode);
    this.cameraMode = CAMERA_MODE_ORDER[(idx + 1) % CAMERA_MODE_ORDER.length];
    const pretty = this.cameraMode.replace('_', ' ');
    this.pushNotification(`Camera: ${pretty.charAt(0).toUpperCase() + pretty.slice(1)}`, 'info');
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.emitHud();
  }

  public setTouchInput(partial: Partial<TouchInputPayload>): void {
    this.input.setTouchInput(partial);
  }

  public triggerQuickAction(
    action: 'camera' | 'pause' | 'horn' | 'map' | 'phone' | 'interact' | 'mute' | 'reset' | 'shiftUp' | 'shiftDown'
  ): void {
    this.input.triggerAction(action);
  }

  public toggleFreeCam(): void {
    if (this.screen !== 'playing') return;
    if (this.camCtrl.isFreeCam()) {
      this.camCtrl.exitFreeCam();
      this.freeCamTouchMove = { forward: 0, right: 0, up: 0, sprint: false };
      this.pushNotification('Free Camera closed', 'info');
    } else {
      this.camCtrl.enterFreeCam(this.camera);
      this.pushNotification('Free Camera active — Vehicle parked', 'info');
    }
    this.input.clearHeld();
    this.emitHud();
  }

  public setFreeCamMove(partial: Partial<{ forward: number; right: number; up: number; sprint: boolean }>): void {
    this.freeCamTouchMove = { ...this.freeCamTouchMove, ...partial };
  }

  public adjustFreeCamZoom(delta: number): void {
    this.camCtrl.zoomFreeCam(delta);
  }

  public resetFreeCam(): void {
    this.camCtrl.resetFreeCam(this.vehicleState);
  }

  public resetVehiclePosition(): void {
    if (this.races.activeEvent) {
      const cp = this.races.getCurrentCheckpoint();
      if (cp) {
        this.vehicleState = createInitialVehicleState(cp.x, cp.z, this.vehicleState.heading);
      }
    } else {
      this.vehicleState = createInitialVehicleState(SPAWN_POINT.x, SPAWN_POINT.z, SPAWN_POINT.heading);
    }
    this.camCtrl.snapToCar(this.vehicleState);
    this.pushNotification('Vehicle reset to road', 'info');
  }

  public updateSettingsPartial(next: GameSettings): void {
    this.save = { ...this.save, settings: next, lastSavedAt: Date.now() };
    this.updateSave(this.save);
    this.callbacks.onSaveChange(this.save);
  }

  private pushNotification(text: string, tone: 'info' | 'reward' | 'alert'): void {
    this.notification = { id: this.notifSeq++, text, tone, ttl: 3.4 };
  }

  private unlockAchievement(id: string): void {
    if (this.save.achievements.includes(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    this.save = awardCoinsAndXp(
      { ...this.save, achievements: [...this.save.achievements, id] },
      def.rewardCoins,
      150
    );
    this.pushNotification(`Achievement: ${def.title} (+${def.rewardCoins} VC)`, 'reward');
    this.callbacks.onSaveChange(this.save);
  }

  private spawnParticle(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, scale: number): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % this.particleCount;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.age = 0;
    p.life = life;
    p.scale = scale;
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const g = this.save.settings.graphics;

      // Frame-rate limit pacing (real GPUs only)
      if (!this.perf.shouldRenderFrame(now, g.fpsLimit, this.bundle.isSoftwareGl)) {
        this.frameId = requestAnimationFrame(tick);
        return;
      }

      const rawDt = (now - this.lastFrameMs) / 1000;
      this.lastFrameMs = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.12);
      this.elapsedTime += dt;

      // Smoothed FPS & Auto Performance tier management (with hysteresis + cooldown)
      this.perf.recordFrame(rawDt);
      this.currentFps = this.perf.getFps();
      const autoEnabled = Boolean(g.autoPerformance ?? g.preset === 'auto');
      if (this.screen === 'playing' && this.perf.evaluateAutoTier(dt, autoEnabled, this.bundle.isSoftwareGl, g.fpsLimit)) {
        const tier = this.perf.getActiveTier();
        if (!this.bundle.isSoftwareGl) {
          this.bundle.renderer.shadowMap.enabled = tier.shadowEnabled && g.shadowQuality !== 'off';
          this.scene.environment = tier.reflectionEnabled && g.reflectionQuality !== 'off' ? this.bundle.envTarget.texture : null;
          this.adaptiveScaleOffset = tier.resolutionScaleMult - 1;
          this.handleResize();
        }
      }

      this.stepSimulation(dt);
      const speedKmh = Math.abs(this.vehicleState.speed) * 3.6;
      const tier = this.perf.getActiveTier();
      const allowBlur =
        this.screen === 'playing' &&
        !this.camCtrl.isFreeCam() &&
        this.cameraMode !== 'free' &&
        g.preset !== 'potato' &&
        (!autoEnabled || tier.postFxEnabled);
      this.lastBlurAmount = this.motionBlur.render(
        allowBlur ? g.motionBlur : 'off',
        g.motionBlurStrength,
        speedKmh,
        this.camCtrl.getAccelSurge(),
        this.lastSteerInput,
        allowBlur
      );

      if (this.bundle.isSoftwareGl) {
        scheduleAfterDraw(this.bundle.renderer, tick, (id) => {
          this.frameId = id;
        });
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.bundle.isSoftwareGl) {
      scheduleAfterDraw(this.bundle.renderer, tick, (id) => {
        this.frameId = id;
      });
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private stepSimulation(dt: number): void {
    const input = this.input.poll();

    // Global shortcut handling
    if (input.muteJustPressed) {
      const nextAudio = { ...this.save.settings.audio, muted: !this.save.settings.audio.muted };
      this.updateSettingsPartial({ ...this.save.settings, audio: nextAudio });
    }

    if (this.screen === 'playing') {
      if (input.pauseJustPressed) {
        if (this.camCtrl.isFreeCam()) {
          this.toggleFreeCam();
          return;
        }
        this.setScreen('paused');
        return;
      }
      if (input.mapJustPressed) {
        if (this.camCtrl.isFreeCam()) this.camCtrl.exitFreeCam();
        this.setScreen('map');
        return;
      }
      if (input.phoneJustPressed) {
        this.callbacks.onOpenPhone?.();
      }
      if (input.cameraJustPressed && !this.camCtrl.isFreeCam()) {
        this.cycleCamera();
      }
      if (input.horn && !this.camCtrl.isFreeCam()) {
        this.audio.playHorn();
      }
      if (input.resetJustPressed) {
        if (this.camCtrl.isFreeCam()) this.resetFreeCam();
        else this.resetVehiclePosition();
      }
      if (input.interactJustPressed) {
        const prompt = this.computeNearbyPrompt();
        if (prompt) {
          if (prompt.action === 'garage') this.setScreen('garage', prompt.garageId);
          else if (prompt.action === 'showroom') this.setScreen('showroom');
          else if (prompt.action === 'race' && prompt.eventId) this.startRaceEvent(prompt.eventId);
        }
      }
    } else if (this.screen === 'paused' || this.screen === 'map') {
      if (input.pauseJustPressed || (this.screen === 'map' && input.mapJustPressed)) {
        this.setScreen('playing');
        return;
      }
    }

    // Dynamic time-of-day
    if (this.save.settings.dynamicTime && this.screen === 'playing') {
      this.save.settings.timeOfDay = (this.save.settings.timeOfDay + dt * 0.08) % 24;
    }

    // Update sky, weather, lighting, and wet road material
    const skyOut = this.sky.update(
      dt,
      this.save.settings.timeOfDay,
      this.save.settings.weather,
      this.screen === 'garage' ? 2400 : this.screen === 'showroom' ? 2600 : this.vehicleState.x,
      this.screen === 'garage' || this.screen === 'showroom' ? 0 : this.vehicleState.z,
      this.save.settings.graphics.viewDistance
    );

    this.lastSteerInput = input.steer;

    const activeTier = this.perf.getActiveTier();
    const autoEnabled = Boolean(this.save.settings.graphics.autoPerformance ?? this.save.settings.graphics.preset === 'auto');
    const effViewDist = Math.round(
      this.save.settings.graphics.viewDistance * (autoEnabled ? activeTier.viewDistanceMult : 1)
    );
    const effTrafficDensity =
      this.save.settings.graphics.trafficDensity * (autoEnabled ? activeTier.trafficScale : 1);

    const chunkOut = this.world.update(
      this.elapsedTime,
      skyOut.nightFactor,
      skyOut.wetness,
      this.collectedSet,
      this.screen === 'garage' || this.screen === 'showroom' ? 0 : this.vehicleState.x,
      this.screen === 'garage' || this.screen === 'showroom' ? 0 : this.vehicleState.z,
      effViewDist
    );
    this.activeChunkCount = chunkOut.activeChunks;
    this.totalChunkCount = chunkOut.totalChunks;

    // Refresh GPS route periodically toward waypoint or active race checkpoint
    const liveDest = this.races.getCurrentCheckpoint() ?? this.waypoint;
    if (liveDest && this.screen === 'playing') {
      this.gpsAccum += dt;
      if (this.gpsAccum >= 0.45 || this.gpsRoute.length === 0) {
        this.gpsAccum = 0;
        const r = computeGpsRoute(this.vehicleState.x, this.vehicleState.z, liveDest.x, liveDest.z);
        this.gpsRoute = r.points;
        this.gpsDistanceM = r.distanceM;
        if (this.waypoint && !this.races.activeEvent && r.distanceM < 18) {
          this.pushNotification(`Arrived at ${this.waypoint.label}!`, 'reward');
          this.waypoint = null;
          this.gpsRoute = [];
          this.gpsDistanceM = 0;
        }
      }
      this.gpsGuide.update(this.gpsRoute, this.elapsedTime);
    } else {
      this.gpsGuide.update([], this.elapsedTime);
    }

    const spec = getVehicleSpec(this.save.selectedVehicleId);
    const owned = this.save.ownedVehicles[this.save.selectedVehicleId];
    let policeSirenActive = false;

    if (this.screen === 'playing') {
      // Sim hitstop freeze for heavy collision juice
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        const raceTick = this.races.update(
          dt,
          this.vehicleState.x,
          this.vehicleState.z,
          this.vehicleState.heading,
          this.vehicleState.isDrifting,
          this.vehicleState.speed,
          (n) => this.audio.playCountdownBeep(n === 0),
          () => this.audio.playCoinPickup()
        );

        if (raceTick.result) {
          this.handleRaceFinished(raceTick.result);
        }

        // When Free Cam is active, drive the camera independently and isolate vehicle controls!
        if (this.camCtrl.isFreeCam()) {
          const kb = this.input.getFreeCamMove();
          const fwd = Math.max(-1, Math.min(1, kb.forward + this.freeCamTouchMove.forward));
          const rgt = Math.max(-1, Math.min(1, kb.right + this.freeCamTouchMove.right));
          const up = Math.max(-1, Math.min(1, kb.up + this.freeCamTouchMove.up));
          this.camCtrl.moveFreeCam(fwd, rgt, up, kb.sprint || this.freeCamTouchMove.sprint, dt);
        }

        const effectiveInput =
          raceTick.freezePlayer || this.camCtrl.isFreeCam()
            ? {
                ...input,
                throttle: 0,
                brake: this.camCtrl.isFreeCam() ? 0 : 1,
                steer: 0,
                handbrake: this.camCtrl.isFreeCam(),
                shiftUpJustPressed: false,
                shiftDownJustPressed: false,
              }
            : input;

        // Sub-stepped physics & world collision keeps acceleration and walls deterministic even during frame dips
        const surfInfo = getSurfaceInfoAt(this.vehicleState.x, this.vehicleState.z, skyOut.wetness);
        this.lastSurface = surfInfo.surface;
        this.vehicleState.surfaceType = surfInfo.surface;

        const subSteps = Math.max(1, Math.ceil(dt / 0.04));
        const subDt = dt / subSteps;
        const playerUpgrades = owned?.upgrades ?? { engine: 0, transmission: 0, suspension: 0, tires: 0, brakes: 0, aero: 0, exhaust: 0 };
        for (let s = 0; s < subSteps; s++) {
          stepVehiclePhysics(
            this.vehicleState,
            spec,
            playerUpgrades,
            effectiveInput,
            this.save.settings.controls,
            this.save.settings.weather,
            subDt,
            surfInfo.gripMult,
            surfInfo.dragMult
          );

          const worldHit = resolveCircleVsWorld(this.vehicleState, 1.85, this.colliders, WORLD_HALF_SIZE - 4);
          if (worldHit.collided && worldHit.impactForce > 1.5) {
            this.vehicleState.lastImpactForce = Math.max(this.vehicleState.lastImpactForce, worldHit.impactForce);
            this.vehicleState.lastImpactTime = this.elapsedTime;
            if (worldHit.impactForce > 4) {
              this.onVehicleImpact(worldHit.impactForce, false);
            }
          }
        }

        // Traffic & police simulation (culled beyond effective view distance)
        this.visibleTrafficCount = this.traffic.update(
          dt,
          this.vehicleState.x,
          this.vehicleState.z,
          effTrafficDensity,
          skyOut.nightFactor,
          effViewDist
        );
        for (const t of this.traffic.agents) {
          if (!t.rig.root.visible) continue;
          const hit = resolveVehiclePairCollision(this.vehicleState, 1.85, spec.massKg, t, t.radius, t.mass);
          if (hit.collided && hit.impactForce > 3.5) {
            this.onVehicleImpact(hit.impactForce, true);
          }
        }

        policeSirenActive = this.police.update(
          dt,
          this.vehicleState.x,
          this.vehicleState.z,
          this.vehicleState.speed,
          this.races.activeEvent !== null,
          skyOut.nightFactor
        );
        for (const p of this.police.units) {
          const hit = resolveVehiclePairCollision(this.vehicleState, 1.85, spec.massKg, p, p.radius, p.mass);
          if (hit.collided && hit.impactForce > 2.5) {
            this.police.reportIncident(3.5);
            this.onVehicleImpact(hit.impactForce, true);
          }
        }

        // Collectible Velocity Coins pickup
        for (const c of COLLECTIBLE_COINS) {
          if (this.collectedSet.has(c.id)) continue;
          if (Math.hypot(this.vehicleState.x - c.x, this.vehicleState.z - c.z) < 4.5) {
            this.collectedSet.add(c.id);
            this.save = awardCoinsAndXp(
              { ...this.save, collectedCoins: [...this.save.collectedCoins, c.id] },
              c.value,
              50
            );
            this.audio.playCoinPickup();
            this.pushNotification(`Collected +${c.value} Velocity Coins!`, 'reward');
            if (this.collectedSet.size >= 3) this.unlockAchievement('coin_hunter');
            this.callbacks.onSaveChange(this.save);
          }
        }

        // Track stats & achievements
        const speedKmh = Math.abs(this.vehicleState.speed) * 3.6;
        const distStepKm = (Math.abs(this.vehicleState.speed) * dt) / 1000;
        this.save.profile.totalDistanceKm += distStepKm;
        if (speedKmh > this.save.profile.topSpeedKmh) this.save.profile.topSpeedKmh = speedKmh;
        if (speedKmh >= 100) this.unlockAchievement('first_drive');
        if (speedKmh >= 200) this.unlockAchievement('speed_demon');

        const region = getRegionAt(this.vehicleState.x, this.vehicleState.z);
        if (!this.save.discoveredRegions.includes(region)) {
          this.save.discoveredRegions.push(region);
          this.save = awardCoinsAndXp(this.save, 350, 90);
          this.pushNotification(`Discovered ${region}! +350 VC`, 'reward');
        }

        // Drift Modes, Combo Scoring & Persistent Rear Tire Skid Marks
        if (this.vehicleState.isDrifting) {
          this.driftDistanceM += Math.abs(this.vehicleState.speed) * dt;
          const angle = this.vehicleState.driftAngleDeg;
          this.driftCombo = Math.min(8, 1 + Math.floor(this.driftDistanceM / 45));
          this.driftModeLabel = this.vehicleState.handbrakeOut
            ? 'Handbrake Drift'
            : speedKmh > 135
            ? 'High-Speed Drift'
            : this.driftDistanceM > 85
            ? 'Long Corner Drift'
            : Math.abs(this.vehicleState.angularVel) > 1.8 && speedKmh < 55
            ? 'Controlled Donut'
            : angle > 32
            ? 'Pro Drift'
            : 'Street Drift';

          const pts = Math.abs(this.vehicleState.speed) * (8 + angle * 0.35) * this.driftCombo * dt;
          this.driftBuffer += pts;
          this.save.profile.totalDriftPoints += pts;
          this.driftBanner = `${this.driftModeLabel.toUpperCase()} +${Math.round(this.driftBuffer)}`;
          if (this.save.profile.totalDriftPoints >= 2000) this.unlockAchievement('drift_king');

          // Stamp rear tire skid marks on road / sand / gravel!
          this.skidAccum += dt;
          if (this.skidAccum >= 0.045) {
            this.skidAccum = 0;
            const halfTrk = spec.trackWidth * 0.5;
            const rx = Math.cos(this.vehicleState.heading) * halfTrk;
            const rz = -Math.sin(this.vehicleState.heading) * halfTrk;
            const bx = Math.sin(this.vehicleState.heading) * (spec.wheelBase * 0.5);
            const bz = Math.cos(this.vehicleState.heading) * (spec.wheelBase * 0.5);
            this.skidMarks.stamp(
              this.vehicleState.x + bx + rx,
              this.vehicleState.z + bz + rz,
              this.vehicleState.heading,
              this.lastSurface,
              this.vehicleState.slipRatio
            );
            this.skidMarks.stamp(
              this.vehicleState.x + bx - rx,
              this.vehicleState.z + bz - rz,
              this.vehicleState.heading,
              this.lastSurface,
              this.vehicleState.slipRatio
            );
          }

          // Surface-tuned rear tire smoke particles (kept subtle so visibility stays crisp)
          const pMat = this.particleMesh.material as THREE.MeshBasicMaterial;
          pMat.color.setHex(getSurfaceInfoAt(this.vehicleState.x, this.vehicleState.z, skyOut.wetness).dustHex);
          if (Math.random() < 0.58) {
            const rx = Math.cos(this.vehicleState.heading) * 0.85;
            const rz = -Math.sin(this.vehicleState.heading) * 0.85;
            const bx = Math.sin(this.vehicleState.heading) * 1.45;
            const bz = Math.cos(this.vehicleState.heading) * 1.45;
            this.spawnParticle(
              this.vehicleState.x + bx + rx,
              0.24,
              this.vehicleState.z + bz + rz,
              (Math.random() - 0.5) * 1.1,
              0.75 + Math.random() * 0.45,
              (Math.random() - 0.5) * 1.1,
              0.55,
              0.55 + this.vehicleState.slipRatio * 0.45
            );
          }
        } else if (this.driftBuffer > 120) {
          const bonus = Math.min(350, Math.round(this.driftBuffer * 0.14));
          this.save = awardCoinsAndXp(this.save, bonus, Math.round(bonus * 0.25));
          this.pushNotification(`${this.driftModeLabel} banked! +${bonus} VC`, 'reward');
          this.driftBuffer = 0;
          this.driftDistanceM = 0;
          this.driftCombo = 1;
          this.driftBanner = null;
        } else {
          this.driftBuffer = 0;
          this.driftDistanceM = 0;
          this.driftCombo = 1;
          this.driftBanner = null;
        }
        // Tire smoke, off-road desert/dirt dust, and wet-road rain spray emitters!
        if (
          this.save.settings.graphics.cinematicEffects &&
          speedKmh > 38 &&
          (skyOut.wetness > 0.3 || region === 'Desert Region' || region === 'Countryside' || region === 'Tropical Forest')
        ) {
          if (Math.random() < (skyOut.wetness > 0.3 ? 0.55 : 0.4)) {
            const bx = Math.sin(this.vehicleState.heading) * 1.9;
            const bz = Math.cos(this.vehicleState.heading) * 1.9;
            const side = Math.random() < 0.5 ? -0.85 : 0.85;
            const rx = Math.cos(this.vehicleState.heading) * side;
            const rz = -Math.sin(this.vehicleState.heading) * side;
            this.spawnParticle(
              this.vehicleState.x + bx + rx,
              0.28,
              this.vehicleState.z + bz + rz,
              (Math.random() - 0.5) * 1.4,
              0.55 + Math.random() * 0.5,
              (Math.random() - 0.5) * 1.4,
              0.42,
              0.55 + Math.random() * 0.35
            );
          }
        }
      }
    } else if (this.screen === 'title') {
      // Gentle living traffic orbit on Title Screen!
      this.traffic.update(dt, this.vehicleState.x, this.vehicleState.z, 0.6, skyOut.nightFactor);
    }

    // Update player 3D rig transform, suspension tilt, steering, wheel spin & lights
    this.playerRig.root.position.set(this.vehicleState.x, this.vehicleState.suspensionHeave, this.vehicleState.z);
    this.playerRig.root.rotation.y = this.vehicleState.heading;
    this.playerRig.bodyGroup.rotation.x = this.vehicleState.suspensionPitch;
    this.playerRig.bodyGroup.rotation.z = this.vehicleState.suspensionRoll;
    for (const w of this.playerRig.wheels) {
      if (w.isFront) w.pivot.rotation.y = this.vehicleState.steerAngle;
      w.spin.rotation.x = -this.vehicleState.wheelSpinAngle;
    }
    this.playerRig.setLights(
      skyOut.nightFactor > 0.35 || this.save.settings.weather !== 'clear',
      this.vehicleState.brakeOut > 0.2,
      this.vehicleState.gear === -1
    );
    this.playerRig.setWetness?.(skyOut.wetness);

    // Update pooled particles
    let anyParticle = false;
    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this._pDummy.position.set(0, -100, 0);
        this._pDummy.scale.setScalar(0.01);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const s = p.scale * (1 + (p.age / p.life) * 1.8);
        this._pDummy.position.set(p.x, p.y, p.z);
        this._pDummy.scale.setScalar(s);
      }
      this._pDummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this._pDummy.matrix);
      anyParticle = true;
    }
    if (anyParticle) this.particleMesh.instanceMatrix.needsUpdate = true;

    // Camera update
    const bayOrigin =
      this.screen === 'garage'
        ? { x: 2400, y: 0.2, z: 0 }
        : this.screen === 'showroom'
        ? { x: 2600, y: 0.2, z: 0 }
        : undefined;
    this.camCtrl.update(
      this.camera,
      this.screen,
      this.cameraMode,
      this.vehicleState,
      this.save.settings.controls.cameraDistance,
      dt,
      this.elapsedTime,
      bayOrigin,
      this.colliders
    );

    // Audio loop update
    this.audio.updateLoop(
      dt,
      this.screen === 'playing',
      this.vehicleState.rpm,
      spec.redlineRpm,
      this.vehicleState.throttleOut,
      this.vehicleState.speed,
      this.vehicleState.isDrifting,
      this.save.settings.weather,
      policeSirenActive,
      spec.isElectric,
      this.vehicleState.slipRatio,
      this.lastSurface,
      spec.category
    );

    // Notification TTL
    if (this.notification) {
      this.notification.ttl -= dt;
      if (this.notification.ttl <= 0) this.notification = null;
    }

    // Periodic autosave every 15s while playing
    if (this.screen === 'playing') {
      this.autosaveAccum += dt;
      if (this.autosaveAccum >= 15) {
        this.autosaveAccum = 0;
        this.callbacks.onSaveChange(this.save);
      }
    }

    // Throttled HUD update (~10Hz) so React never fights 60Hz render loop
    this.hudAccum += dt;
    if (this.hudAccum >= 0.1) {
      this.hudAccum = 0;
      this.emitHud();
    }
  }

  private onVehicleImpact(force: number, isTraffic: boolean): void {
    this.vehicleState.lastImpactForce = force;
    this.vehicleState.lastImpactTime = this.elapsedTime;
    this.audio.playCollision(force);
    this.camCtrl.addShake(Math.min(0.85, force * 0.04));
    if (force > 14) this.hitstopTimer = 0.04;
    if (isTraffic && force > 7) this.police.reportIncident(2.2);
  }

  private handleRaceFinished(result: ActiveRaceResult): void {
    const prev = this.save.raceRecords[result.eventId];
    const nextRec = {
      completedCount: (prev?.completedCount ?? 0) + 1,
      bestPosition: Math.min(prev?.bestPosition ?? 99, result.position),
      bestTimeSec: Math.min(prev?.bestTimeSec ?? 9999, result.timeSec),
      bestDriftScore: Math.max(prev?.bestDriftScore ?? 0, result.driftScore),
    };
    this.save = awardCoinsAndXp(
      {
        ...this.save,
        profile: {
          ...this.save.profile,
          racesCompleted: this.save.profile.racesCompleted + 1,
          racesWon: this.save.profile.racesWon + (result.position === 1 ? 1 : 0),
        },
        raceRecords: { ...this.save.raceRecords, [result.eventId]: nextRec },
      },
      result.rewardCoins,
      result.rewardXp
    );
    if (result.position === 1) this.unlockAchievement('first_win');
    this.callbacks.onSaveChange(this.save);
    this.setScreen('gameover');
    this.callbacks.onRaceFinished(result);
  }

  private computeNearbyPrompt(): HudSnapshot['nearbyPrompt'] {
    if (this.races.activeEvent) return null;
    for (const gLoc of GARAGE_LOCATIONS) {
      if (Math.hypot(this.vehicleState.x - gLoc.doorX, this.vehicleState.z - gLoc.doorZ) < 10.5) {
        return { label: `Enter ${gLoc.label}`, action: 'garage', garageId: gLoc.id };
      }
    }
    if (Math.hypot(this.vehicleState.x - SHOWROOM_HUB.x, this.vehicleState.z - (SHOWROOM_HUB.z - 12)) < 10.5) {
      return { label: 'Enter Veloce Showroom', action: 'showroom' };
    }
    return null;
  }

  private emitHud(): void {
    const spec = getVehicleSpec(this.save.selectedVehicleId);
    const raceSnap = this.races.activeEvent
      ? {
          eventId: this.races.activeEvent.id,
          eventName: this.races.activeEvent.name,
          mode: this.races.activeEvent.mode,
          phase: this.races.phase === 'idle' ? 'racing' : this.races.phase,
          countdown: 0,
          lap: 1,
          totalLaps: this.races.activeEvent.laps,
          checkpointIndex: 0,
          totalCheckpoints: this.races.activeEvent.checkpoints.length,
          elapsedSec: 0,
          position: 1,
          totalRacers: 1,
          driftScore: 0,
          wrongWay: false,
        }
      : null;

    // Fetch live race snapshot without mutating timers
    const liveCp = this.races.getCurrentCheckpoint();
    const liveSnap = this.races.activeEvent
      ? this.races.update(0, this.vehicleState.x, this.vehicleState.z, this.vehicleState.heading, false, this.vehicleState.speed).snapshot
      : raceSnap;

    const entities: MinimapEntity[] = [];
    for (const t of this.traffic.agents) {
      if (t.rig.root.visible) entities.push({ x: t.x, z: t.z, kind: 'traffic', heading: t.heading });
    }
    for (const p of this.police.units) {
      entities.push({ x: p.x, z: p.z, kind: 'police', heading: p.heading });
    }
    for (const o of this.races.getOpponentPositions()) {
      entities.push({ x: o.x, z: o.z, kind: 'opponent', heading: o.heading });
    }
    for (const c of COLLECTIBLE_COINS) {
      if (!this.collectedSet.has(c.id)) entities.push({ x: c.x, z: c.z, kind: 'coin' });
    }
    if (liveCp) entities.push({ x: liveCp.x, z: liveCp.z, kind: 'checkpoint' });

    this.callbacks.onHudUpdate(
      {
        screen: this.screen,
        speedKmh: Math.round(Math.abs(this.vehicleState.speed) * 3.6),
        rpm: Math.round(this.vehicleState.rpm),
        redlineRpm: spec.redlineRpm,
        gear: this.vehicleState.gear,
        throttle: this.vehicleState.throttleOut,
        brake: this.vehicleState.brakeOut,
        handbrake: this.vehicleState.handbrakeOut,
        isDrifting: this.vehicleState.isDrifting,
        absActive: this.vehicleState.absActive,
        tcsActive: this.vehicleState.tcsActive,
        cameraMode: this.cameraMode,
        coins: this.save.profile.coins,
        level: this.save.profile.level,
        regionName: getRegionAt(this.vehicleState.x, this.vehicleState.z),
        wantedLevel: this.police.wantedLevel,
        wantedState: this.police.wantedState,
        playerX: this.vehicleState.x,
        playerZ: this.vehicleState.z,
        playerHeading: this.vehicleState.heading,
        waypoint: liveCp ? { x: liveCp.x, z: liveCp.z, label: 'Checkpoint' } : this.waypoint,
        race: liveSnap,
        fps: this.currentFps,
        timeOfDay: this.save.settings.timeOfDay,
        weather: this.save.settings.weather,
        selectedVehicleName: spec.name,
        activeCarId: spec.id,
        driftBanner: this.driftBanner,
        driftTelemetry: {
          active: this.vehicleState.isDrifting,
          angleDeg: Math.round(this.vehicleState.driftAngleDeg),
          speedKmh: Math.round(Math.abs(this.vehicleState.speed) * 3.6),
          distanceM: Math.round(this.driftDistanceM),
          combo: this.driftCombo,
          score: Math.round(this.driftBuffer),
          modeLabel: this.driftModeLabel,
          surface: this.lastSurface,
        },
        notification: this.notification ? { id: this.notification.id, text: this.notification.text, tone: this.notification.tone } : null,
        nearbyPrompt: this.computeNearbyPrompt(),
        gpsRoute: this.gpsRoute,
        gpsDistanceM: this.gpsDistanceM,
        activeGarageName: GARAGE_LOCATIONS.find((g) => g.id === this.activeGarageId)?.label ?? 'Apex Garage Hub',
        activeChunkCount: this.activeChunkCount,
        totalChunkCount: this.totalChunkCount,
        motionBlurAmount: Number(this.lastBlurAmount.toFixed(2)),
        gearCount: spec.gearRatios.length,
        transmissionType: spec.transmissionType ?? (spec.isElectric ? '1-SPD EV' : `${spec.gearRatios.length}-SPD AUTO`),
        vehicleCategory: spec.category,
        freeCamActive: this.camCtrl.isFreeCam(),
        perf: this.perf.getDiagnostics(
          Boolean(this.save.settings.graphics.autoPerformance ?? this.save.settings.graphics.preset === 'auto'),
          this.visibleTrafficCount,
          this.activeChunkCount,
          this.bundle.renderer.info.render.calls
        ),
      },
      entities
    );
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    const g = this.save.settings.graphics;
    const targetScale = this.bundle.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, 2) *
        Math.min(Math.max(g.resolutionScale + this.adaptiveScaleOffset, 0.5), 1.35);
    const pr = Math.min(targetScale, 2);
    this.bundle.renderer.setPixelRatio(pr);
    this.bundle.renderer.setSize(w, h);
    this.motionBlur.setSize(w, h, pr);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.draggingOrbit = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.audio.unlock();
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.draggingOrbit) return;
    if (this.screen === 'garage' || this.screen === 'showroom' || this.cameraMode === 'free' || this.camCtrl.isFreeCam()) {
      this.camCtrl.rotateOrbit(e.clientX - this.lastPointerX, e.clientY - this.lastPointerY);
    }
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerUp = (): void => {
    this.draggingOrbit = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.screen === 'garage' || this.screen === 'showroom' || this.cameraMode === 'free' || this.camCtrl.isFreeCam()) {
      this.camCtrl.zoomOrbit(e.deltaY);
    }
  };

  private onWebGLContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onWebGLContextRestored = (): void => {
    this.callbacks.onContextLost(false);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.input.detach();
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.bundle.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.bundle.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.bundle.renderer.domElement.removeEventListener('webglcontextlost', this.onWebGLContextLost);
    this.bundle.renderer.domElement.removeEventListener('webglcontextrestored', this.onWebGLContextRestored);

    this.playerRig.dispose();
    this.showcaseRig?.dispose();
    this.traffic.dispose();
    this.police.dispose();
    this.races.dispose();
    this.world.dispose();
    this.gpsGuide.dispose();
    this.motionBlur.dispose();
    this.sky.dispose();
    this.skidMarks.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    if (typeof window !== 'undefined') {
      delete (window as unknown as Record<string, unknown>).__vwState;
    }
    this.bundle.dispose();
  }
}
