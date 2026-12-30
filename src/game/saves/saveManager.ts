import { SAVE_SCHEMA_VERSION, STARTING_COINS } from '../../data/economyData';
import { createDefaultCustomization, createDefaultUpgrades, VEHICLE_SPECS } from '../../data/vehicles';
import type { GameSettings, PlayerSaveData } from '../core/types';

const DB_NAME = 'velocity_world_db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const SAVE_KEY = 'player_primary';
const LS_FALLBACK_KEY = 'velocity_world_save_fallback';

export function createDefaultSettings(): GameSettings {
  const isTouchLikely =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || (navigator.maxTouchPoints ?? 0) > 0 || window.innerWidth <= 900);

  return {
    graphics: {
      preset: isTouchLikely ? 'low' : 'auto',
      resolutionScale: isTouchLikely ? 0.75 : 0.9,
      shadowQuality: isTouchLikely ? 'off' : 'medium',
      reflectionQuality: isTouchLikely ? 'low' : 'medium',
      trafficDensity: isTouchLikely ? 0.4 : 0.75,
      vegetationDensity: isTouchLikely ? 0.55 : 0.85,
      particleQuality: isTouchLikely ? 'low' : 'medium',
      antialiasing: !isTouchLikely,
      fpsLimit: isTouchLikely ? 30 : 60,
      viewDistance: isTouchLikely ? 320 : 640,
      motionBlur: isTouchLikely ? 'off' : 'low',
      motionBlurStrength: isTouchLikely ? 0 : 0.65,
      adaptiveResolution: true,
      autoPerformance: true,
      showPerfOverlay: false,
      cinematicEffects: !isTouchLikely,
    },
    audio: {
      masterVolume: 0.75,
      engineVolume: 0.75,
      sfxVolume: 0.8,
      ambienceVolume: 0.55,
      muted: false,
    },
    controls: {
      drivingMode: 'sport',
      transmission: 'auto',
      absEnabled: true,
      tcsEnabled: true,
      escEnabled: true,
      steerSensitivity: 1.0,
      touchLayout: 'right',
      touchSteeringType: 'buttons',
      touchButtonScale: 1.0,
      touchOpacity: 0.82,
      cameraDistance: 1.0,
      showTouchControls: 'auto',
      speedUnit: 'kmh',
      shiftLights: true,
      tiltSteering: false,
      freeCamSpeed: 28,
    },
    weather: 'clear',
    timeOfDay: 16.5, // Warm golden-hour coastal sunlight on first boot!
    dynamicTime: false,
  };
}

export function createDefaultSaveData(): PlayerSaveData {
  const starter = VEHICLE_SPECS[0];
  const solaris = VEHICLE_SPECS[1];
  return {
    version: SAVE_SCHEMA_VERSION,
    profile: {
      name: 'Driver One',
      level: 1,
      xp: 0,
      coins: STARTING_COINS,
      totalDistanceKm: 0,
      topSpeedKmh: 0,
      racesWon: 0,
      racesCompleted: 0,
      totalDriftPoints: 0,
      policeEvaded: 0,
    },
    selectedVehicleId: starter.id,
    ownedVehicles: {
      [starter.id]: {
        vehicleId: starter.id,
        customization: createDefaultCustomization(starter.defaultColor),
        upgrades: createDefaultUpgrades(),
        purchasedAt: Date.now(),
        distanceKm: 0,
      },
      [solaris.id]: {
        vehicleId: solaris.id,
        customization: createDefaultCustomization(solaris.defaultColor),
        upgrades: createDefaultUpgrades(),
        purchasedAt: Date.now(),
        distanceKm: 0,
      },
    },
    collectedCoins: [],
    discoveredRegions: ['Coastal Paradise', 'Modern Mega City'],
    raceRecords: {},
    achievements: [],
    readMessages: [],
    settings: createDefaultSettings(),
    lastSavedAt: Date.now(),
  };
}

export function validateAndMigrateSave(raw: unknown): PlayerSaveData {
  const fallback = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') return fallback;

  const data = raw as Partial<PlayerSaveData>;
  const profile = data.profile && typeof data.profile === 'object'
    ? {
        ...fallback.profile,
        ...data.profile,
        coins: Number.isFinite(data.profile.coins) && (data.profile.coins ?? 0) >= 0
          ? Math.round(data.profile.coins!)
          : fallback.profile.coins,
      }
    : fallback.profile;

  const ownedVehicles = data.ownedVehicles && typeof data.ownedVehicles === 'object' && Object.keys(data.ownedVehicles).length > 0
    ? { ...data.ownedVehicles }
    : { ...fallback.ownedVehicles };

  // Grant new flagship M4-inspired coupe on migration while preserving player's active choice
  const m4 = VEHICLE_SPECS[0];
  if (!ownedVehicles[m4.id]) {
    ownedVehicles[m4.id] = {
      vehicleId: m4.id,
      customization: createDefaultCustomization(m4.defaultColor),
      upgrades: createDefaultUpgrades(),
      purchasedAt: Date.now(),
      distanceKm: 0,
    };
  }

  const selectedVehicleId =
    data.selectedVehicleId && ownedVehicles[data.selectedVehicleId]
      ? data.selectedVehicleId
      : Object.keys(ownedVehicles)[0];

  const defaultSettings = createDefaultSettings();
  const settings: GameSettings = {
    graphics: { ...defaultSettings.graphics, ...(data.settings?.graphics ?? {}) },
    audio: { ...defaultSettings.audio, ...(data.settings?.audio ?? {}) },
    controls: { ...defaultSettings.controls, ...(data.settings?.controls ?? {}) },
    weather: data.settings?.weather ?? defaultSettings.weather,
    timeOfDay: Number.isFinite(data.settings?.timeOfDay) ? data.settings!.timeOfDay : defaultSettings.timeOfDay,
    dynamicTime: Boolean(data.settings?.dynamicTime),
  };

  return {
    version: SAVE_SCHEMA_VERSION,
    profile,
    selectedVehicleId,
    ownedVehicles,
    collectedCoins: Array.isArray(data.collectedCoins) ? data.collectedCoins : [],
    discoveredRegions: Array.isArray(data.discoveredRegions) && data.discoveredRegions.length > 0
      ? data.discoveredRegions
      : fallback.discoveredRegions,
    raceRecords: data.raceRecords && typeof data.raceRecords === 'object' ? data.raceRecords : {},
    achievements: Array.isArray(data.achievements) ? data.achievements : [],
    readMessages: Array.isArray(data.readMessages) ? data.readMessages : [],
    settings,
    lastSavedAt: Number.isFinite(data.lastSavedAt) ? data.lastSavedAt! : Date.now(),
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadSaveData(): Promise<PlayerSaveData> {
  try {
    const db = await openDB();
    const record = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SAVE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record) {
      return validateAndMigrateSave(record);
    }
  } catch {
    // Fall back to localStorage if IndexedDB is blocked
  }

  try {
    const text = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_FALLBACK_KEY) : null;
    if (text) {
      return validateAndMigrateSave(JSON.parse(text));
    }
  } catch {
    // Ignore corrupted JSON and return fresh save
  }

  return createDefaultSaveData();
}

export async function persistSaveData(save: PlayerSaveData): Promise<void> {
  const stamped: PlayerSaveData = { ...save, lastSavedAt: Date.now() };
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(stamped, SAVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Always mirror fallback
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(stamped));
    }
  } catch {
    // Ignore quota errors
  }
}

export async function clearSaveData(): Promise<PlayerSaveData> {
  const fresh = createDefaultSaveData();
  await persistSaveData(fresh);
  return fresh;
}
