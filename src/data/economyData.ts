import type { AchievementDef, NpcMessage, UpgradeKey } from '../game/core/types';

export interface UpgradeCategoryDef {
  key: UpgradeKey;
  label: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  effectSummary: string;
}

export const UPGRADE_CATEGORIES: UpgradeCategoryDef[] = [
  {
    key: 'engine',
    label: 'Engine',
    description: 'High-flow intake, ECU calibration, and forged internals.',
    maxLevel: 5,
    baseCost: 850,
    costMultiplier: 1.55,
    effectSummary: '+Torque & Top Speed',
  },
  {
    key: 'transmission',
    label: 'Transmission',
    description: 'Close-ratio sequential gearbox and quicker shift actuation.',
    maxLevel: 5,
    baseCost: 700,
    costMultiplier: 1.5,
    effectSummary: '+Acceleration & Shift Speed',
  },
  {
    key: 'suspension',
    label: 'Suspension',
    description: 'Adjustable coilovers and stiffer anti-roll geometry.',
    maxLevel: 5,
    baseCost: 650,
    costMultiplier: 1.45,
    effectSummary: '+Corner Stability',
  },
  {
    key: 'tires',
    label: 'Tires',
    description: 'Semi-slick compound optimized for dry and wet tarmac.',
    maxLevel: 5,
    baseCost: 750,
    costMultiplier: 1.5,
    effectSummary: '+Lateral Grip & Launch',
  },
  {
    key: 'brakes',
    label: 'Brakes',
    description: 'Carbon-ceramic rotors and 6-piston monoblock calipers.',
    maxLevel: 5,
    baseCost: 600,
    costMultiplier: 1.45,
    effectSummary: '+Stopping Force',
  },
  {
    key: 'aero',
    label: 'Aerodynamics',
    description: 'Underbody diffuser and wind-tunnel balanced downforce.',
    maxLevel: 5,
    baseCost: 700,
    costMultiplier: 1.5,
    effectSummary: '+High-Speed Grip',
  },
  {
    key: 'exhaust',
    label: 'Exhaust',
    description: 'Titanium cat-back system freeing mid-range power.',
    maxLevel: 5,
    baseCost: 550,
    costMultiplier: 1.4,
    effectSummary: '+Power & Throttle Response',
  },
];

export const PAINT_SWATCHES = [
  { name: 'Solaris Amber', hex: '#d97706' },
  { name: 'Crimson Apex', hex: '#b91c1c' },
  { name: 'Pacific Cobalt', hex: '#0284c7' },
  { name: 'Obsidian Carbon', hex: '#1e293b' },
  { name: 'Arctic Pearl', hex: '#e2e8f0' },
  { name: 'Emerald Touring', hex: '#15803d' },
  { name: 'Signal Yellow', hex: '#eab308' },
  { name: 'Titanium Slate', hex: '#64748b' },
  { name: 'Midnight Indigo', hex: '#312e81' },
  { name: 'Bronze Metallic', hex: '#92400e' },
];

export const RIM_SWATCHES = [
  { name: 'Brushed Alloy', hex: '#cbd5e1' },
  { name: 'Satin Black', hex: '#1e293b' },
  { name: 'Race Gold', hex: '#d97706' },
  { name: 'Gunmetal', hex: '#64748b' },
  { name: 'Gloss White', hex: '#f8fafc' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_drive', title: 'First Launch', description: 'Reach 100 km/h on any road.', rewardCoins: 300 },
  { id: 'speed_demon', title: 'Double Ton', description: 'Break 200 km/h in free roam or a race.', rewardCoins: 600 },
  { id: 'first_win', title: 'Checkered Flag', description: 'Win your first racing event.', rewardCoins: 1000 },
  { id: 'collector', title: 'Growing Fleet', description: 'Own at least 2 vehicles in your garage.', rewardCoins: 800 },
  { id: 'tuner', title: 'Tuner Spec', description: 'Install any performance upgrade.', rewardCoins: 400 },
  { id: 'drift_king', title: 'Sideways Style', description: 'Score 2,000+ cumulative drift points.', rewardCoins: 750 },
  { id: 'coin_hunter', title: 'City Scavenger', description: 'Collect 3 Velocity Coin tokens in the world.', rewardCoins: 500 },
  { id: 'evade_police', title: 'Outrun the Sirens', description: 'Evade a police pursuit.', rewardCoins: 900 },
];

export const INITIAL_MESSAGES: NpcMessage[] = [
  {
    id: 'msg_welcome',
    sender: 'Maya Chen',
    role: 'Event Director',
    subject: 'Welcome to Velocity World',
    body: 'Your Solaris GT-R is fueled and waiting on Coastal Boulevard. Check the Racing app for the Harbor Boulevard Sprint whenever you are ready.',
    eventId: 'harbor_sprint',
    timestamp: 'Just now',
    read: false,
  },
  {
    id: 'msg_garage',
    sender: 'Tomasz Nowak',
    role: 'Chief Mechanic',
    subject: 'Garage Bay Open',
    body: 'Drive west to the Apex Garage Hub or open Garage from your phone to install upgrades, custom metallic paint, spoilers, and wheels.',
    timestamp: '2m ago',
    read: false,
  },
  {
    id: 'msg_drag',
    sender: 'Riku Sato',
    role: 'Valley Coordinator',
    subject: 'Drag Strip Active',
    body: 'The east Racing Valley strip is clear. Bring your fastest build and see what you can run over 270 meters.',
    eventId: 'valley_drag',
    timestamp: '5m ago',
    read: false,
  },
];

export const STARTING_COINS = 6500;
export const SAVE_SCHEMA_VERSION = 1;

export function getUpgradeCost(key: UpgradeKey, currentLevel: number): number {
  const def = UPGRADE_CATEGORIES.find((c) => c.key === key);
  if (!def || currentLevel >= def.maxLevel) return Infinity;
  return Math.round(def.baseCost * Math.pow(def.costMultiplier, currentLevel));
}
