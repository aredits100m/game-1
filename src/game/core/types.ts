export type GameScreen =
  | 'title'
  | 'playing'
  | 'paused'
  | 'garage'
  | 'showroom'
  | 'map'
  | 'gameover';

export type DrivingMode = 'arcade' | 'sport' | 'simulation';

export type TransmissionMode = 'auto' | 'manual';

export type CameraMode =
  | 'chase'
  | 'close_chase'
  | 'drift'
  | 'hood'
  | 'cockpit'
  | 'bumper'
  | 'cinematic'
  | 'free'
  | 'replay';

export type WeatherType =
  | 'clear'
  | 'cloudy'
  | 'rain'
  | 'heavy_rain'
  | 'thunderstorm'
  | 'fog'
  | 'dust_storm'
  | 'snow';

export type MotionBlurLevel = 'off' | 'low' | 'medium' | 'high' | 'ultra';

export type GraphicsPreset =
  | 'potato'
  | 'low'
  | 'medium'
  | 'high'
  | 'ultra'
  | 'extreme'
  | 'auto'
  | 'performance'
  | 'mobile_battery_saver'
  | 'pc_ultra'
  | 'pc_high'
  | 'pc_medium'
  | 'pc_low'
  | 'android_high'
  | 'android_balanced'
  | 'android_performance';

export type VehicleCategory =
  | 'sports'
  | 'muscle'
  | 'monster_truck'
  | 'bus'
  | 'suv'
  | 'offroad'
  | 'supercar'
  | 'hypercar'
  | 'classic'
  | 'drift'
  | 'rally'
  | 'electric';

export type DriveType = 'RWD' | 'AWD' | 'FWD';

export type PaintFinish = 'metallic' | 'gloss' | 'matte' | 'satin' | 'pearl';

export type RimStyle = 'sport_5' | 'mesh_10' | 'aero_blade' | 'deep_dish';

export type SpoilerStyle = 'none' | 'lip' | 'gt_wing' | 'swan_neck';

export type BumperStyle = 'stock' | 'sport' | 'track_aero';

export type DecalStyle =
  | 'none'
  | 'center_stripe'
  | 'side_accent'
  | 'gt_livery'
  | 'monster_claw'
  | 'bus_transit'
  | 'retro_two_tone';

export type UpgradeKey =
  | 'engine'
  | 'transmission'
  | 'suspension'
  | 'tires'
  | 'brakes'
  | 'aero'
  | 'exhaust';

export interface VehicleUpgrades {
  engine: number;
  transmission: number;
  suspension: number;
  tires: number;
  brakes: number;
  aero: number;
  exhaust: number;
}

export interface VehicleCustomization {
  paintColor: string;
  paintFinish: PaintFinish;
  rimStyle: RimStyle;
  rimColor: string;
  spoiler: SpoilerStyle;
  bumper: BumperStyle;
  decal: DecalStyle;
  decalColor: string;
  windowTint: number; // 0 to 1
  underglowColor: string | null;
}

export interface VehicleSpec {
  id: string;
  name: string;
  manufacturer: string;
  category: VehicleCategory;
  price: number;
  year: number;
  description: string;
  driveType: DriveType;
  massKg: number;
  length: number;
  width: number;
  height: number;
  wheelBase: number;
  trackWidth: number;
  wheelRadius: number;
  maxSpeedKmh: number;
  horsepower: number;
  maxTorqueNm: number;
  redlineRpm: number;
  idleRpm: number;
  gearRatios: number[];
  finalDrive: number;
  dragCoefficient: number;
  downforceFactor: number;
  gripCoefficient: number;
  brakeForceN: number;
  suspensionStiffness: number;
  suspensionDamping: number;
  steerAngleDeg: number;
  isElectric: boolean;
  defaultColor: string;
  bodyStyle:
    | 'm4_coupe'
    | 'hyper'
    | 'super'
    | 'coupe'
    | 'muscle'
    | 'rally'
    | 'ev_gt'
    | 'monster_truck'
    | 'bus_city'
    | 'bus_coach'
    | 'bus_double'
    | 'suv'
    | 'classic';
  transmissionType?: string;
  steeringResponse?: number;
  driftFactor?: number;
  // Display base ratings 1-100
  baseStats: {
    speed: number;
    acceleration: number;
    handling: number;
    braking: number;
  };
}

export interface OwnedVehicleState {
  vehicleId: string;
  customization: VehicleCustomization;
  upgrades: VehicleUpgrades;
  purchasedAt: number;
  distanceKm: number;
}

export interface GraphicsSettings {
  preset: GraphicsPreset;
  resolutionScale: number;
  shadowQuality: 'off' | 'low' | 'medium' | 'high';
  reflectionQuality?: 'off' | 'low' | 'medium' | 'high';
  trafficDensity: number; // 0 to 1
  vegetationDensity: number; // 0 to 1
  particleQuality: 'low' | 'medium' | 'high';
  antialiasing: boolean;
  fpsLimit: 0 | 30 | 40 | 45 | 60 | 90 | 120;
  viewDistance: number; // 180 to 900
  motionBlur: MotionBlurLevel;
  motionBlurStrength: number; // 0 to 1.5
  adaptiveResolution: boolean;
  autoPerformance?: boolean;
  showPerfOverlay?: boolean;
  cinematicEffects: boolean;
}

export interface PerfDiagnostics {
  currentFps: number;
  avgFps: number;
  frameTimeMs: number;
  qualityTier: 'potato' | 'low' | 'medium' | 'high' | 'ultra';
  autoActive: boolean;
  activeTraffic: number;
  visibleObjects: number;
  drawCalls: number;
}

export interface AudioSettings {
  masterVolume: number;
  engineVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  muted: boolean;
}

export interface ControlSettings {
  drivingMode: DrivingMode;
  transmission: TransmissionMode;
  absEnabled: boolean;
  tcsEnabled: boolean;
  escEnabled: boolean;
  steerSensitivity: number;
  touchLayout: 'right' | 'left';
  touchSteeringType: 'buttons' | 'wheel';
  touchButtonScale: number;
  touchOpacity: number;
  cameraDistance: number;
  showTouchControls: 'auto' | 'always' | 'never';
  speedUnit?: 'kmh' | 'mph';
  shiftLights?: boolean;
  tiltSteering?: boolean;
  freeCamSpeed?: number;
}

export interface GameSettings {
  graphics: GraphicsSettings;
  audio: AudioSettings;
  controls: ControlSettings;
  weather: WeatherType;
  timeOfDay: number; // 0 to 24 hours
  dynamicTime: boolean;
}

export interface RaceEventDef {
  id: string;
  name: string;
  mode: 'street' | 'circuit' | 'drag' | 'drift' | 'time_trial';
  region: string;
  description: string;
  laps: number;
  rewardCoins: number;
  rewardXp: number;
  aiCount: number;
  difficulty: 'easy' | 'medium' | 'hard';
  checkpoints: { x: number; z: number; radius: number }[];
  startHeading: number;
  targetScore?: number; // for drift
  targetTimeSec?: number; // for time trial
}

export interface RaceProgressRecord {
  bestTimeSec?: number;
  bestPosition?: number;
  bestDriftScore?: number;
  completedCount: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
}

export interface NpcMessage {
  id: string;
  sender: string;
  role: string;
  subject: string;
  body: string;
  eventId?: string;
  timestamp: string;
  read: boolean;
}

export interface PlayerSaveData {
  version: number;
  profile: {
    name: string;
    level: number;
    xp: number;
    coins: number;
    totalDistanceKm: number;
    topSpeedKmh: number;
    racesWon: number;
    racesCompleted: number;
    totalDriftPoints: number;
    policeEvaded: number;
  };
  selectedVehicleId: string;
  ownedVehicles: Record<string, OwnedVehicleState>;
  collectedCoins: string[];
  discoveredRegions: string[];
  raceRecords: Record<string, RaceProgressRecord>;
  achievements: string[];
  readMessages: string[];
  settings: GameSettings;
  lastSavedAt: number;
}

export interface RaceHudSnapshot {
  eventId: string;
  eventName: string;
  mode: RaceEventDef['mode'];
  phase: 'countdown' | 'racing' | 'finished';
  countdown: number;
  lap: number;
  totalLaps: number;
  checkpointIndex: number;
  totalCheckpoints: number;
  elapsedSec: number;
  position: number;
  totalRacers: number;
  driftScore: number;
  finishedPosition?: number;
  rewardCoins?: number;
  rewardXp?: number;
  wrongWay: boolean;
}

export interface HudSnapshot {
  screen: GameScreen;
  speedKmh: number;
  rpm: number;
  redlineRpm: number;
  gear: number; // -1 = R, 0 = N, 1..8
  throttle: number;
  brake: number;
  handbrake: boolean;
  isDrifting: boolean;
  absActive: boolean;
  tcsActive: boolean;
  cameraMode: CameraMode;
  coins: number;
  level: number;
  regionName: string;
  wantedLevel: number;
  wantedState: 'clear' | 'attention' | 'pursuit' | 'searching' | 'evaded';
  playerX: number;
  playerZ: number;
  playerHeading: number;
  waypoint: { x: number; z: number; label: string } | null;
  race: RaceHudSnapshot | null;
  fps: number;
  timeOfDay: number;
  weather: WeatherType;
  selectedVehicleName: string;
  activeCarId: string;
  driftBanner: string | null;
  driftTelemetry?: {
    active: boolean;
    angleDeg: number;
    speedKmh: number;
    distanceM: number;
    combo: number;
    score: number;
    modeLabel: string;
    surface: string;
  };
  notification: { id: number; text: string; tone: 'info' | 'reward' | 'alert' } | null;
  nearbyPrompt: { label: string; action: 'garage' | 'showroom' | 'race'; garageId?: string; eventId?: string } | null;
  gpsRoute: { x: number; z: number }[];
  gpsDistanceM: number;
  activeGarageName: string;
  activeChunkCount: number;
  totalChunkCount: number;
  motionBlurAmount: number;
  gearCount?: number;
  transmissionType?: string;
  vehicleCategory?: VehicleCategory;
  perf?: PerfDiagnostics;
  freeCamActive?: boolean;
}

export interface MinimapEntity {
  x: number;
  z: number;
  kind: 'traffic' | 'police' | 'opponent' | 'coin' | 'checkpoint';
  heading?: number;
}

export interface ActiveRaceResult {
  eventId: string;
  eventName: string;
  mode: RaceEventDef['mode'];
  position: number;
  totalRacers: number;
  timeSec: number;
  driftScore: number;
  rewardCoins: number;
  rewardXp: number;
  isNewBest: boolean;
}

export interface VehicleDynamicState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  heading: number; // radians, 0 = facing -Z (north)
  angularVel: number;
  speed: number; // m/s signed along forward vector
  lateralSpeed: number; // m/s
  rpm: number;
  gear: number; // -1 R, 0 N, 1..N
  shiftTimer: number;
  steerAngle: number; // current front wheel radians
  wheelSpinAngle: number;
  suspensionPitch: number; // radians (squat/dive)
  suspensionRoll: number; // radians
  suspensionHeave: number; // meters
  pitchVel: number;
  rollVel: number;
  heaveVel: number;
  slipRatio: number;
  isDrifting: boolean;
  driftAngleDeg: number;
  signedSlipDeg?: number;
  surfaceType?: string;
  absActive: boolean;
  tcsActive: boolean;
  throttleOut: number;
  brakeOut: number;
  handbrakeOut: boolean;
  lastImpactForce: number;
  lastImpactTime: number;
}

export interface InputState {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (left) .. 1 (right)
  handbrake: boolean;
  horn: boolean;
  cameraJustPressed: boolean;
  pauseJustPressed: boolean;
  shiftUpJustPressed: boolean;
  shiftDownJustPressed: boolean;
  interactJustPressed: boolean;
  resetJustPressed: boolean;
  mapJustPressed: boolean;
  phoneJustPressed: boolean;
  muteJustPressed: boolean;
}

export interface WorldBoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  kind: 'building' | 'barrier' | 'pillar' | 'wall';
}

export interface RoadSegmentDef {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  type: 'highway' | 'boulevard' | 'street' | 'coastal' | 'mountain' | 'drag' | 'dirt' | 'circuit';
  lanes: number;
  hasLines: boolean;
  hasCurb?: boolean;
}

export interface BuildingDef {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
  accentColor: string;
  style:
    | 'tower'
    | 'midrise'
    | 'commercial'
    | 'villa'
    | 'suburban_house'
    | 'townhouse'
    | 'warehouse'
    | 'garage_hub'
    | 'showroom_hub'
    | 'factory'
    | 'farmhouse'
    | 'barn'
    | 'hotel'
    | 'observatory'
    | 'container'
    | 'mall'
    | 'grandstand'
    | 'stadium'
    | 'museum'
    | 'airport_hangar'
    | 'service_station'
    | 'restaurant';
  region?: string;
}

export interface GarageLocationDef {
  id: string;
  label: string;
  region: string;
  x: number;
  z: number;
  doorX: number;
  doorZ: number;
  exitX: number;
  exitZ: number;
  exitHeading: number;
  accentHex: string;
  floorHex: string;
  isSecret?: boolean;
}

export interface RegionDef {
  id: string;
  name: string;
  centerX: number;
  centerZ: number;
  radius: number;
  unlocked: boolean;
  description: string;
  paletteColor: string;
}

export interface CollectibleCoinDef {
  id: string;
  x: number;
  z: number;
  value: number;
  region: string;
}
