import type {
  BuildingDef,
  CollectibleCoinDef,
  GarageLocationDef,
  RaceEventDef,
  RegionDef,
  RoadSegmentDef,
  WorldBoxCollider,
} from '../game/core/types';

// Expanded 2,100m x 2,100m (~4.41 km²) modular playable zone inside a vast 4.8km horizon terrain.
// Long-term chunk-streaming architecture targets 100–150 km²; all 10 biome regions are now unlocked & drivable!
export const WORLD_HALF_SIZE = 1050;
export const CHUNK_SIZE = 300; // 7x7 = 49 modular streaming chunks covering the playable world

// 3 Enterable Physical Garages across the open world
export const GARAGE_LOCATIONS: GarageLocationDef[] = [
  {
    id: 'apex_mega_city',
    label: 'Apex Garage Hub',
    region: 'Modern Mega City',
    x: -56,
    z: -20,
    doorX: -42,
    doorZ: -38,
    exitX: -42,
    exitZ: -44,
    exitHeading: 0,
    accentHex: '#f59e0b',
    floorHex: '#181e28',
  },
  {
    id: 'pacific_bay_garage',
    label: 'Pacific Bay Garage',
    region: 'Coastal Paradise',
    x: -260,
    z: 215,
    doorX: -260,
    doorZ: 196,
    exitX: -260,
    exitZ: 185,
    exitHeading: 0,
    accentHex: '#0ea5e9',
    floorHex: '#15202b',
  },
  {
    id: 'secret_alpine_garage',
    label: 'Secret Alpine Garage',
    region: 'Hidden Exploration Zone',
    x: -70,
    z: -930,
    doorX: -70,
    doorZ: -910,
    exitX: -70,
    exitZ: -898,
    exitHeading: Math.PI,
    accentHex: '#a855f7',
    floorHex: '#191426',
    isSecret: true,
  },
];

// Preserved primary landmarks (backward compatible exports)
export const GARAGE_HUB = { x: -42, z: -26, label: 'Apex Garage Hub' };
export const SHOWROOM_HUB = { x: 44, z: -26, label: 'Veloce Showroom' };
export const SPAWN_POINT = { x: 0, z: 32, heading: 0 }; // Facing north (-Z) down Grand Boulevard toward skyline & cable-stayed bridge!

// All 10 Major Interconnected Drivable Regions
export const WORLD_REGIONS: RegionDef[] = [
  { id: 'mega_city', name: 'Modern Mega City', centerX: 0, centerZ: -70, radius: 195, unlocked: true, description: 'Skyscrapers, glass malls, neon intersections, underground-deck plaza, Apex Garage & Showroom.', paletteColor: '#38bdf8' },
  { id: 'coastal_paradise', name: 'Coastal Paradise', centerX: 0, centerZ: 165, radius: 260, unlocked: true, description: 'Ocean highway, golden beaches, palm promenade, harbor docks, boardwalk pier & bay bridge.', paletteColor: '#0ea5e9' },
  { id: 'industrial_zone', name: 'Industrial Zone', centerX: -460, centerZ: -60, radius: 240, unlocked: true, description: 'Freight terminals, factories, colorful shipping containers, cranes & wide drift yards.', paletteColor: '#f59e0b' },
  { id: 'racing_valley', name: 'Racing Valley', centerX: 460, centerZ: -60, radius: 250, unlocked: true, description: 'High-speed Grand Prix circuit, straight-line drag strip, grandstands & open drift skidpad.', paletteColor: '#ef4444' },
  { id: 'mountain_region', name: 'Mountain Region', centerX: 0, centerZ: -520, radius: 280, unlocked: true, description: 'Towering alpine peaks, winding cliffside switchbacks, mountain tunnel & village overlooks.', paletteColor: '#a3e635' },
  { id: 'tropical_forest', name: 'Tropical Forest', centerX: 540, centerZ: 340, radius: 280, unlocked: true, description: 'Dense emerald canopy trails, blue river channel, cascading waterfall cliff & wooden bridges.', paletteColor: '#10b981' },
  { id: 'countryside', name: 'Countryside', centerX: -540, centerZ: 340, radius: 280, unlocked: true, description: 'Rolling green farmland, cottages, silos, spinning wind turbines & sweeping rural loops.', paletteColor: '#84cc16' },
  { id: 'desert_region', name: 'Desert Region', centerX: -580, centerZ: -560, radius: 300, unlocked: true, description: 'Red-rock mesas, amber sand dunes, wide desert expressway & open off-road salt flats.', paletteColor: '#fb923c' },
  { id: 'luxury_district', name: 'Luxury District', centerX: 580, centerZ: -540, radius: 290, unlocked: true, description: 'White-and-gold waterfront hotels, glass towers, palm boulevards & night accent lights.', paletteColor: '#e879f9' },
  { id: 'hidden_zone', name: 'Hidden Exploration Zone', centerX: 0, centerZ: -910, radius: 190, unlocked: true, description: 'Secret mountain trail leading to the Alpine Observatory, rare coins & Secret Garage.', paletteColor: '#c084fc' },
];

// Large Connected Multi-Region Road Network
export const ROAD_SEGMENTS: RoadSegmentDef[] = [
  // === 1. MODERN MEGA CITY CORE ===
  { id: 'grand_blvd', x1: 0, z1: 185, x2: 0, z2: -210, width: 22, type: 'boulevard', lanes: 4, hasLines: true, hasCurb: true },
  { id: 'west_ave', x1: -120, z1: 140, x2: -120, z2: -195, width: 16, type: 'street', lanes: 2, hasLines: true, hasCurb: true },
  { id: 'east_ave', x1: 120, z1: 140, x2: 120, z2: -195, width: 18, type: 'circuit', lanes: 2, hasLines: true, hasCurb: true },
  { id: 'drag_strip', x1: 195, z1: 90, x2: 195, z2: -195, width: 18, type: 'drag', lanes: 2, hasLines: true, hasCurb: true },
  { id: 'west_dock', x1: -195, z1: 90, x2: -195, z2: -165, width: 15, type: 'street', lanes: 2, hasLines: true, hasCurb: false },
  { id: 'coastal_hwy', x1: -195, z1: 140, x2: 195, z2: 140, width: 20, type: 'coastal', lanes: 4, hasLines: true, hasCurb: true },
  { id: 'downtown_south', x1: -195, z1: 40, x2: 195, z2: 40, width: 16, type: 'street', lanes: 2, hasLines: true, hasCurb: true },
  { id: 'central_cross', x1: -195, z1: -50, x2: 195, z2: -50, width: 18, type: 'boulevard', lanes: 2, hasLines: true, hasCurb: true },
  { id: 'midtown_cross', x1: -195, z1: -125, x2: 195, z2: -125, width: 16, type: 'street', lanes: 2, hasLines: true, hasCurb: true },
  { id: 'north_expwy', x1: -195, z1: -195, x2: 195, z2: -195, width: 20, type: 'highway', lanes: 4, hasLines: true, hasCurb: true },
  { id: 'west_south_link', x1: -195, z1: 140, x2: -195, z2: 90, width: 15, type: 'street', lanes: 2, hasLines: true },
  { id: 'east_south_link', x1: 195, z1: 140, x2: 195, z2: 90, width: 16, type: 'circuit', lanes: 2, hasLines: true },

  // === 2. COASTAL PARADISE EXPANSION (South West & South East Ocean Highway) ===
  { id: 'coastal_west_ext', x1: -195, z1: 140, x2: -760, z2: 140, width: 20, type: 'coastal', lanes: 4, hasLines: true, hasCurb: true },
  { id: 'coastal_east_ext', x1: 195, z1: 140, x2: 760, z2: 140, width: 20, type: 'coastal', lanes: 4, hasLines: true, hasCurb: true },
  { id: 'bay_garage_spur', x1: -260, z1: 140, x2: -260, z2: 196, width: 14, type: 'street', lanes: 2, hasLines: true },

  // === 3. INDUSTRIAL ZONE (West: x in [-760..-195]) ===
  { id: 'ind_main_w', x1: -195, z1: -50, x2: -760, z2: -50, width: 20, type: 'highway', lanes: 4, hasLines: true },
  { id: 'ind_north_link', x1: -195, z1: -195, x2: -760, z2: -195, width: 18, type: 'highway', lanes: 4, hasLines: true },
  { id: 'ind_outer_loop', x1: -760, z1: 140, x2: -760, z2: -195, width: 18, type: 'street', lanes: 2, hasLines: true },
  { id: 'ind_mid_street', x1: -480, z1: 140, x2: -480, z2: -195, width: 16, type: 'street', lanes: 2, hasLines: true },
  { id: 'ind_yard_cross', x1: -760, z1: 40, x2: -195, z2: 40, width: 16, type: 'street', lanes: 2, hasLines: true },

  // === 4. RACING VALLEY (East: x in [195..760]) ===
  { id: 'race_main_e', x1: 195, z1: -50, x2: 760, z2: -50, width: 20, type: 'circuit', lanes: 4, hasLines: true },
  { id: 'race_north_straight', x1: 195, z1: -195, x2: 760, z2: -195, width: 20, type: 'circuit', lanes: 4, hasLines: true },
  { id: 'race_outer_back', x1: 760, z1: 140, x2: 760, z2: -195, width: 20, type: 'drag', lanes: 4, hasLines: true },
  { id: 'race_gp_west', x1: 480, z1: 140, x2: 480, z2: -195, width: 18, type: 'circuit', lanes: 2, hasLines: true },
  { id: 'race_south_cross', x1: 195, z1: 40, x2: 760, z2: 40, width: 16, type: 'circuit', lanes: 2, hasLines: true },

  // === 5. MOUNTAIN REGION (North: z in [-860..-195]) ===
  { id: 'mtn_spine_1', x1: 0, z1: -195, x2: 0, z2: -380, width: 20, type: 'mountain', lanes: 4, hasLines: true },
  { id: 'mtn_switch_1', x1: 0, z1: -380, x2: -140, z2: -500, width: 16, type: 'mountain', lanes: 2, hasLines: true },
  { id: 'mtn_switch_2', x1: -140, z1: -500, x2: 140, z2: -620, width: 16, type: 'mountain', lanes: 2, hasLines: true },
  { id: 'mtn_tunnel_run', x1: 140, z1: -620, x2: 0, z2: -760, width: 18, type: 'mountain', lanes: 2, hasLines: true },
  { id: 'mtn_ridge_west', x1: -140, z1: -500, x2: -540, z2: -500, width: 16, type: 'mountain', lanes: 2, hasLines: true },
  { id: 'mtn_ridge_east', x1: 140, z1: -620, x2: 540, z2: -620, width: 16, type: 'mountain', lanes: 2, hasLines: true },
  { id: 'mtn_summit_loop', x1: 0, z1: -760, x2: 0, z2: -880, width: 14, type: 'dirt', lanes: 2, hasLines: false },

  // === 6. DESERT REGION (North-West: x in [-860..-195], z in [-820..-195]) ===
  { id: 'desert_hwy_w', x1: -760, z1: -195, x2: -760, z2: -740, width: 20, type: 'highway', lanes: 4, hasLines: true },
  { id: 'desert_cross_n', x1: -760, z1: -740, x2: -220, z2: -740, width: 18, type: 'highway', lanes: 4, hasLines: true },
  { id: 'desert_canyon_link', x1: -220, z1: -740, x2: 0, z2: -760, width: 16, type: 'dirt', lanes: 2, hasLines: false },
  { id: 'desert_dunes_trail', x1: -540, z1: -195, x2: -540, z2: -740, width: 14, type: 'dirt', lanes: 2, hasLines: false },

  // === 7. LUXURY DISTRICT (North-East: x in [195..860], z in [-820..-195]) ===
  { id: 'lux_blvd_e', x1: 760, z1: -195, x2: 760, z2: -740, width: 22, type: 'boulevard', lanes: 4, hasLines: true, hasCurb: true },
  { id: 'lux_north_ave', x1: 760, z1: -740, x2: 220, z2: -740, width: 20, type: 'boulevard', lanes: 4, hasLines: true, hasCurb: true },
  { id: 'lux_ridge_link', x1: 220, z1: -740, x2: 0, z2: -760, width: 18, type: 'boulevard', lanes: 2, hasLines: true },
  { id: 'lux_marina_ave', x1: 540, z1: -195, x2: 540, z2: -740, width: 18, type: 'boulevard', lanes: 2, hasLines: true },

  // === 8. COUNTRYSIDE (South-West: x in [-780..-195], z in [140..620]) ===
  { id: 'country_south_w', x1: -760, z1: 140, x2: -760, z2: 540, width: 15, type: 'street', lanes: 2, hasLines: true },
  { id: 'country_loop_s', x1: -760, z1: 540, x2: -280, z2: 540, width: 15, type: 'street', lanes: 2, hasLines: true },
  { id: 'country_east_ret', x1: -280, z1: 540, x2: -280, z2: 140, width: 14, type: 'dirt', lanes: 2, hasLines: false },
  { id: 'country_farm_mid', x1: -520, z1: 140, x2: -520, z2: 540, width: 12, type: 'dirt', lanes: 2, hasLines: false },

  // === 9. TROPICAL FOREST (South-East: x in [195..780], z in [140..620]) ===
  { id: 'forest_east_road', x1: 760, z1: 140, x2: 760, z2: 540, width: 15, type: 'street', lanes: 2, hasLines: true },
  { id: 'forest_south_trail', x1: 760, z1: 540, x2: 280, z2: 540, width: 14, type: 'dirt', lanes: 2, hasLines: false },
  { id: 'forest_river_bridge', x1: 280, z1: 540, x2: 280, z2: 140, width: 15, type: 'coastal', lanes: 2, hasLines: true },
  { id: 'forest_waterfall_spur', x1: 520, z1: 140, x2: 520, z2: 540, width: 12, type: 'dirt', lanes: 2, hasLines: false },

  // === 10. SECRET EXPLORATION AREA (Far North Alpine Plateau: z in [-1000..-840]) ===
  { id: 'secret_trail_w', x1: 0, z1: -880, x2: -70, z2: -900, width: 12, type: 'dirt', lanes: 2, hasLines: false },
  { id: 'secret_trail_e', x1: 0, z1: -880, x2: 95, z2: -920, width: 12, type: 'dirt', lanes: 2, hasLines: false },
];

// Traffic navigation loop waypoints across Mega City + Outer Expressway + Racing Valley + Industrial
export const TRAFFIC_LOOPS: { x: number; z: number; speedLimit: number }[][] = [
  // Main Mega City Inner Loop
  [
    { x: 5.5, z: 134, speedLimit: 19 },
    { x: 5.5, z: -44, speedLimit: 19 },
    { x: 115, z: -44, speedLimit: 18 },
    { x: 115, z: 134, speedLimit: 19 },
  ],
  // Downtown North Skyline Loop
  [
    { x: -5.5, z: -190, speedLimit: 22 },
    { x: -5.5, z: -55, speedLimit: 18 },
    { x: -115, z: -55, speedLimit: 17 },
    { x: -115, z: -190, speedLimit: 21 },
  ],
  // City Cross Loop
  [
    { x: -116, z: 35, speedLimit: 16 },
    { x: 116, z: 35, speedLimit: 16 },
    { x: 116, z: -120, speedLimit: 18 },
    { x: -116, z: -120, speedLimit: 18 },
  ],
  // Industrial Highway Ring
  [
    { x: -200, z: -190, speedLimit: 24 },
    { x: -754, z: -190, speedLimit: 25 },
    { x: -754, z: 134, speedLimit: 22 },
    { x: -200, z: 134, speedLimit: 22 },
  ],
  // Racing Valley & Luxury Grand Tour
  [
    { x: 200, z: 134, speedLimit: 24 },
    { x: 754, z: 134, speedLimit: 26 },
    { x: 754, z: -190, speedLimit: 28 },
    { x: 200, z: -190, speedLimit: 26 },
  ],
  // Luxury District Boulevard Loop
  [
    { x: 754, z: -205, speedLimit: 22 },
    { x: 754, z: -734, speedLimit: 22 },
    { x: 545, z: -734, speedLimit: 20 },
    { x: 545, z: -205, speedLimit: 20 },
  ],
];

// Buildings & Landmarks strictly outside road corridors across all 10 regions
export const BUILDINGS: BuildingDef[] = [
  // === MODERN MEGA CITY CORE ===
  { id: 'garage_hub_bldg', x: -56, z: -20, w: 30, d: 24, h: 11, color: '#1e293b', accentColor: '#f59e0b', style: 'garage_hub', region: 'Modern Mega City' },
  { id: 'showroom_hub_bldg', x: 56, z: -20, w: 30, d: 24, h: 13, color: '#0f172a', accentColor: '#38bdf8', style: 'showroom_hub', region: 'Modern Mega City' },
  { id: 'tower_nw_1', x: -46, z: -88, w: 28, d: 28, h: 76, color: '#243447', accentColor: '#38bdf8', style: 'tower', region: 'Modern Mega City' },
  { id: 'tower_nw_2', x: -84, z: -88, w: 26, d: 26, h: 56, color: '#334155', accentColor: '#f59e0b', style: 'tower', region: 'Modern Mega City' },
  { id: 'tower_ne_1', x: 46, z: -88, w: 28, d: 28, h: 86, color: '#1e293b', accentColor: '#0ea5e9', style: 'tower', region: 'Modern Mega City' },
  { id: 'tower_ne_2', x: 84, z: -88, w: 26, d: 26, h: 62, color: '#293548', accentColor: '#fbbf24', style: 'tower', region: 'Modern Mega City' },
  { id: 'tower_nw_3', x: -44, z: -160, w: 30, d: 26, h: 98, color: '#1e293b', accentColor: '#38bdf8', style: 'tower', region: 'Modern Mega City' },
  { id: 'tower_nw_4', x: -86, z: -160, w: 26, d: 24, h: 58, color: '#475569', accentColor: '#e2e8f0', style: 'midrise', region: 'Modern Mega City' },
  { id: 'tower_ne_3', x: 44, z: -160, w: 30, d: 28, h: 112, color: '#0f172a', accentColor: '#f59e0b', style: 'tower', region: 'Modern Mega City' },
  { id: 'tower_ne_4', x: 86, z: -160, w: 26, d: 24, h: 66, color: '#334155', accentColor: '#38bdf8', style: 'midrise', region: 'Modern Mega City' },
  { id: 'mall_central_w', x: -64, z: 8, w: 36, d: 24, h: 20, color: '#334155', accentColor: '#38bdf8', style: 'mall', region: 'Modern Mega City' },
  { id: 'plaza_w_2', x: -92, z: -20, w: 22, d: 20, h: 26, color: '#243447', accentColor: '#38bdf8', style: 'midrise', region: 'Modern Mega City' },
  { id: 'mall_central_e', x: 64, z: 8, w: 36, d: 24, h: 22, color: '#1e293b', accentColor: '#f59e0b', style: 'mall', region: 'Modern Mega City' },
  { id: 'plaza_e_3', x: 92, z: -20, w: 22, d: 20, h: 28, color: '#1e293b', accentColor: '#0ea5e9', style: 'midrise', region: 'Modern Mega City' },

  // === COASTAL PARADISE ===
  { id: 'coastal_w_1', x: -46, z: 86, w: 34, d: 26, h: 30, color: '#cbd5e1', accentColor: '#0ea5e9', style: 'hotel', region: 'Coastal Paradise' },
  { id: 'coastal_w_2', x: -88, z: 86, w: 28, d: 24, h: 18, color: '#e2e8f0', accentColor: '#f59e0b', style: 'villa', region: 'Coastal Paradise' },
  { id: 'coastal_e_1', x: 46, z: 86, w: 34, d: 26, h: 34, color: '#cbd5e1', accentColor: '#f59e0b', style: 'hotel', region: 'Coastal Paradise' },
  { id: 'coastal_e_2', x: 88, z: 86, w: 28, d: 24, h: 20, color: '#e2e8f0', accentColor: '#38bdf8', style: 'villa', region: 'Coastal Paradise' },
  { id: 'pacific_garage_bldg', x: -260, z: 215, w: 32, d: 24, h: 11, color: '#15202b', accentColor: '#0ea5e9', style: 'garage_hub', region: 'Coastal Paradise' },
  { id: 'coastal_resort_w', x: -390, z: 92, w: 40, d: 28, h: 24, color: '#f1f5f9', accentColor: '#0ea5e9', style: 'hotel', region: 'Coastal Paradise' },
  { id: 'coastal_villa_w1', x: -620, z: 92, w: 26, d: 22, h: 12, color: '#e2e8f0', accentColor: '#38bdf8', style: 'villa', region: 'Coastal Paradise' },
  { id: 'coastal_resort_e', x: 390, z: 92, w: 42, d: 28, h: 22, color: '#f1f5f9', accentColor: '#10b981', style: 'hotel', region: 'Coastal Paradise' },

  // === INDUSTRIAL ZONE (West) ===
  { id: 'ind_1', x: -158, z: -10, w: 38, d: 34, h: 15, color: '#475569', accentColor: '#f59e0b', style: 'warehouse', region: 'Industrial Zone' },
  { id: 'ind_2', x: -158, z: -88, w: 38, d: 32, h: 18, color: '#334155', accentColor: '#ef4444', style: 'warehouse', region: 'Industrial Zone' },
  { id: 'ind_3', x: -158, z: -158, w: 38, d: 28, h: 20, color: '#3f3f46', accentColor: '#f59e0b', style: 'warehouse', region: 'Industrial Zone' },
  { id: 'ind_fac_1', x: -340, z: -120, w: 58, d: 44, h: 24, color: '#374151', accentColor: '#f59e0b', style: 'factory', region: 'Industrial Zone' },
  { id: 'ind_fac_2', x: -620, z: -120, w: 64, d: 46, h: 28, color: '#27272a', accentColor: '#ef4444', style: 'factory', region: 'Industrial Zone' },
  { id: 'ind_wh_1', x: -340, z: -5, w: 52, d: 34, h: 16, color: '#475569', accentColor: '#0ea5e9', style: 'warehouse', region: 'Industrial Zone' },
  { id: 'ind_wh_2', x: -620, z: -5, w: 48, d: 36, h: 18, color: '#3f3f46', accentColor: '#f59e0b', style: 'warehouse', region: 'Industrial Zone' },
  { id: 'ind_cont_1', x: -330, z: 85, w: 28, d: 12, h: 8, color: '#b91c1c', accentColor: '#ef4444', style: 'container', region: 'Industrial Zone' },
  { id: 'ind_cont_2', x: -370, z: 85, w: 28, d: 12, h: 11, color: '#0369a1', accentColor: '#38bdf8', style: 'container', region: 'Industrial Zone' },
  { id: 'ind_cont_3', x: -600, z: 85, w: 28, d: 12, h: 8, color: '#ca8a04', accentColor: '#facc15', style: 'container', region: 'Industrial Zone' },
  { id: 'ind_cont_4', x: -640, z: 85, w: 28, d: 12, h: 12, color: '#0f766e', accentColor: '#14b8a6', style: 'container', region: 'Industrial Zone' },

  // === RACING VALLEY (East) ===
  { id: 'paddock_1', x: 158, z: -10, w: 26, d: 46, h: 12, color: '#1e293b', accentColor: '#ef4444', style: 'commercial', region: 'Racing Valley' },
  { id: 'paddock_2', x: 158, z: -88, w: 26, d: 34, h: 16, color: '#334155', accentColor: '#f59e0b', style: 'midrise', region: 'Racing Valley' },
  { id: 'grandstand_e1', x: 340, z: -120, w: 72, d: 28, h: 20, color: '#0f172a', accentColor: '#ef4444', style: 'grandstand', region: 'Racing Valley' },
  { id: 'grandstand_e2', x: 620, z: -120, w: 68, d: 26, h: 18, color: '#1e293b', accentColor: '#f59e0b', style: 'grandstand', region: 'Racing Valley' },
  { id: 'race_pit_1', x: 340, z: -5, w: 62, d: 20, h: 10, color: '#e2e8f0', accentColor: '#ef4444', style: 'commercial', region: 'Racing Valley' },
  { id: 'race_tower_1', x: 620, z: -5, w: 24, d: 24, h: 36, color: '#1e293b', accentColor: '#ef4444', style: 'tower', region: 'Racing Valley' },

  // === LUXURY DISTRICT (North-East) ===
  { id: 'lux_hotel_1', x: 370, z: -360, w: 46, d: 38, h: 78, color: '#f8fafc', accentColor: '#e879f9', style: 'hotel', region: 'Luxury District' },
  { id: 'lux_hotel_2', x: 650, z: -380, w: 50, d: 42, h: 96, color: '#e2e8f0', accentColor: '#f59e0b', style: 'hotel', region: 'Luxury District' },
  { id: 'lux_tower_1', x: 650, z: -520, w: 38, d: 38, h: 120, color: '#1e293b', accentColor: '#e879f9', style: 'tower', region: 'Luxury District' },
  { id: 'lux_tower_2', x: 370, z: -520, w: 36, d: 36, h: 88, color: '#f1f5f9', accentColor: '#38bdf8', style: 'tower', region: 'Luxury District' },
  { id: 'lux_villa_1', x: 420, z: -670, w: 34, d: 26, h: 14, color: '#f8fafc', accentColor: '#fbbf24', style: 'villa', region: 'Luxury District' },
  { id: 'lux_villa_2', x: 650, z: -670, w: 36, d: 28, h: 16, color: '#f1f5f9', accentColor: '#e879f9', style: 'villa', region: 'Luxury District' },

  // === MOUNTAIN REGION (Alpine Village) ===
  { id: 'mtn_chalet_1', x: -75, z: -320, w: 22, d: 18, h: 10, color: '#785a46', accentColor: '#a3e635', style: 'farmhouse', region: 'Mountain Region' },
  { id: 'mtn_chalet_2', x: 85, z: -330, w: 24, d: 18, h: 11, color: '#6b4f3d', accentColor: '#f59e0b', style: 'farmhouse', region: 'Mountain Region' },
  { id: 'mtn_lodge_1', x: -200, z: -600, w: 34, d: 24, h: 14, color: '#5c4033', accentColor: '#fbbf24', style: 'hotel', region: 'Mountain Region' },

  // === COUNTRYSIDE (Farms, Red Barns, Silos & Rural Homes) ===
  { id: 'farm_barn_1', x: -410, z: 310, w: 30, d: 22, h: 13, color: '#991b1b', accentColor: '#f8fafc', style: 'barn', region: 'Countryside' },
  { id: 'farm_house_1', x: -640, z: 280, w: 22, d: 18, h: 9, color: '#e7e5e4', accentColor: '#84cc16', style: 'suburban_house', region: 'Countryside' },
  { id: 'farm_barn_2', x: -640, z: 420, w: 32, d: 24, h: 14, color: '#854d0e', accentColor: '#f59e0b', style: 'barn', region: 'Countryside' },
  { id: 'farm_house_2', x: -390, z: 450, w: 20, d: 18, h: 9, color: '#fef3c7', accentColor: '#65a30d', style: 'farmhouse', region: 'Countryside' },

  // === TROPICAL FOREST (Eco Lodges & Waterfall Restaurant) ===
  { id: 'forest_lodge_1', x: 350, z: 320, w: 26, d: 20, h: 10, color: '#5c4033', accentColor: '#10b981', style: 'villa', region: 'Tropical Forest' },
  { id: 'forest_lodge_2', x: 640, z: 380, w: 28, d: 22, h: 11, color: '#4a3728', accentColor: '#34d399', style: 'suburban_house', region: 'Tropical Forest' },
  { id: 'lake_restaurant', x: -248, z: -340, w: 26, d: 20, h: 10, color: '#f1f5f9', accentColor: '#0ea5e9', style: 'restaurant', region: 'Mountain Region' },

  // === DESERT REGION (Outposts, Service Station & Airport Hangar) ===
  { id: 'desert_station_1', x: -420, z: -380, w: 28, d: 20, h: 9, color: '#b45309', accentColor: '#fb923c', style: 'service_station', region: 'Desert Region' },
  { id: 'desert_outpost_2', x: -660, z: -610, w: 34, d: 24, h: 12, color: '#9a3412', accentColor: '#fbbf24', style: 'commercial', region: 'Desert Region' },
  { id: 'ind_airport_hangar', x: -630, z: 88, w: 54, d: 34, h: 18, color: '#64748b', accentColor: '#38bdf8', style: 'airport_hangar', region: 'Industrial Zone' },

  // === MEGA CITY, LUXURY & RACING SPECIAL LANDMARKS ===
  { id: 'city_museum', x: -64, z: 96, w: 46, d: 34, h: 18, color: '#e2e8f0', accentColor: '#f59e0b', style: 'museum', region: 'Modern Mega City' },
  { id: 'city_townhouse_row', x: 64, z: 96, w: 46, d: 24, h: 14, color: '#d6d3d1', accentColor: '#0ea5e9', style: 'townhouse', region: 'Modern Mega City' },
  { id: 'racing_stadium', x: 620, z: -120, w: 74, d: 52, h: 24, color: '#334155', accentColor: '#ef4444', style: 'stadium', region: 'Racing Valley' },
  { id: 'coastal_service_stn', x: 255, z: 182, w: 28, d: 18, h: 8, color: '#e2e8f0', accentColor: '#10b981', style: 'service_station', region: 'Coastal Paradise' },

  // === SECRET EXPLORATION AREA ===
  { id: 'secret_garage_bldg', x: -70, z: -930, w: 30, d: 24, h: 11, color: '#1e162e', accentColor: '#a855f7', style: 'garage_hub', region: 'Hidden Exploration Zone' },
  { id: 'secret_observatory', x: 105, z: -945, w: 32, d: 32, h: 28, color: '#cbd5e1', accentColor: '#c084fc', style: 'observatory', region: 'Hidden Exploration Zone' },
];

export const COLLECTIBLE_COINS: CollectibleCoinDef[] = [
  { id: 'coin_blvd_1', x: 0, z: -20, value: 250, region: 'Modern Mega City' },
  { id: 'coin_blvd_2', x: 0, z: -100, value: 250, region: 'Modern Mega City' },
  { id: 'coin_blvd_3', x: 0, z: -180, value: 350, region: 'Mountain Region' },
  { id: 'coin_coast_1', x: -70, z: 140, value: 300, region: 'Coastal Paradise' },
  { id: 'coin_coast_2', x: 70, z: 140, value: 300, region: 'Coastal Paradise' },
  { id: 'coin_coast_3', x: -450, z: 140, value: 400, region: 'Coastal Paradise' },
  { id: 'coin_coast_4', x: 450, z: 140, value: 400, region: 'Coastal Paradise' },
  { id: 'coin_ind_1', x: -195, z: -50, value: 350, region: 'Industrial Zone' },
  { id: 'coin_ind_2', x: -480, z: -50, value: 450, region: 'Industrial Zone' },
  { id: 'coin_ind_3', x: -760, z: -50, value: 500, region: 'Industrial Zone' },
  { id: 'coin_drag_1', x: 195, z: 20, value: 300, region: 'Racing Valley' },
  { id: 'coin_drag_2', x: 480, z: -50, value: 450, region: 'Racing Valley' },
  { id: 'coin_drag_3', x: 760, z: -50, value: 500, region: 'Racing Valley' },
  { id: 'coin_mtn_1', x: -70, z: -440, value: 550, region: 'Mountain Region' },
  { id: 'coin_mtn_2', x: 70, z: -690, value: 600, region: 'Mountain Region' },
  { id: 'coin_desert_1', x: -540, z: -500, value: 650, region: 'Desert Region' },
  { id: 'coin_desert_2', x: -760, z: -740, value: 750, region: 'Desert Region' },
  { id: 'coin_lux_1', x: 540, z: -500, value: 650, region: 'Luxury District' },
  { id: 'coin_lux_2', x: 760, z: -740, value: 750, region: 'Luxury District' },
  { id: 'coin_country_1', x: -520, z: 340, value: 550, region: 'Countryside' },
  { id: 'coin_forest_1', x: 520, z: 340, value: 600, region: 'Tropical Forest' },
  { id: 'coin_secret_1', x: 0, z: -880, value: 1000, region: 'Hidden Exploration Zone' },
  { id: 'coin_secret_2', x: 95, z: -920, value: 1500, region: 'Hidden Exploration Zone' },
];

export const RACE_EVENTS: RaceEventDef[] = [
  {
    id: 'harbor_sprint',
    name: 'Harbor Boulevard Sprint',
    mode: 'street',
    region: 'Coastal Paradise',
    description: 'High-speed point-to-point run from the coastal promenade straight through the mega city skyline.',
    laps: 1,
    rewardCoins: 1800,
    rewardXp: 240,
    aiCount: 3,
    difficulty: 'easy',
    startHeading: 0,
    checkpoints: [
      { x: 0, z: 110, radius: 16 },
      { x: 0, z: 20, radius: 16 },
      { x: 0, z: -50, radius: 16 },
      { x: 0, z: -125, radius: 16 },
      { x: 0, z: -195, radius: 18 },
      { x: 120, z: -195, radius: 18 },
      { x: 120, z: -50, radius: 18 },
    ],
  },
  {
    id: 'metro_circuit',
    name: 'Skyline Grand Circuit',
    mode: 'circuit',
    region: 'Modern Mega City',
    description: 'Two-lap technical city circuit combining fast boulevard straights and 90-degree apex braking zones.',
    laps: 2,
    rewardCoins: 2800,
    rewardXp: 380,
    aiCount: 4,
    difficulty: 'medium',
    startHeading: Math.PI / 2,
    checkpoints: [
      { x: -120, z: 140, radius: 18 },
      { x: -120, z: 40, radius: 16 },
      { x: -120, z: -125, radius: 16 },
      { x: -120, z: -195, radius: 18 },
      { x: 0, z: -195, radius: 18 },
      { x: 120, z: -195, radius: 18 },
      { x: 120, z: -50, radius: 16 },
      { x: 120, z: 140, radius: 18 },
      { x: 0, z: 140, radius: 18 },
    ],
  },
  {
    id: 'valley_drag',
    name: 'Velocity Valley Drag',
    mode: 'drag',
    region: 'Racing Valley',
    description: 'Pure flat-out quarter-mile sprint along the dedicated Racing Valley drag strip.',
    laps: 1,
    rewardCoins: 1400,
    rewardXp: 190,
    aiCount: 2,
    difficulty: 'easy',
    startHeading: 0,
    checkpoints: [
      { x: 195, z: 80, radius: 16 },
      { x: 195, z: 0, radius: 16 },
      { x: 195, z: -90, radius: 16 },
      { x: 195, z: -185, radius: 18 },
    ],
  },
  {
    id: 'dockyard_drift',
    name: 'Dockyard Drift Masters',
    mode: 'drift',
    region: 'Industrial Zone',
    description: 'Chain wide handbrake drifts through the industrial freight yards to beat the target score.',
    laps: 1,
    rewardCoins: 2400,
    rewardXp: 320,
    aiCount: 0,
    difficulty: 'medium',
    startHeading: Math.PI / 2,
    targetScore: 3000,
    checkpoints: [
      { x: -195, z: -50, radius: 18 },
      { x: -480, z: -50, radius: 20 },
      { x: -760, z: -50, radius: 20 },
      { x: -760, z: -195, radius: 20 },
      { x: -480, z: -195, radius: 20 },
      { x: -195, z: -195, radius: 20 },
    ],
  },
  {
    id: 'ridge_time_trial',
    name: 'Mountain Tunnel Time Attack',
    mode: 'time_trial',
    region: 'Mountain Region',
    description: 'Climb the winding switchback highway through the mountain tunnel to the hidden plateau.',
    laps: 1,
    rewardCoins: 3800,
    rewardXp: 480,
    aiCount: 0,
    difficulty: 'hard',
    startHeading: 0,
    targetTimeSec: 42,
    checkpoints: [
      { x: 0, z: -195, radius: 20 },
      { x: 0, z: -380, radius: 20 },
      { x: -140, z: -500, radius: 22 },
      { x: 140, z: -620, radius: 22 },
      { x: 0, z: -760, radius: 22 },
      { x: 0, z: -880, radius: 22 },
    ],
  },
  {
    id: 'desert_cannonball',
    name: 'Red Rock Desert Run',
    mode: 'street',
    region: 'Desert Region',
    description: 'Flat-out desert expressway battle past amber dunes and red-rock canyon mesas.',
    laps: 1,
    rewardCoins: 3600,
    rewardXp: 450,
    aiCount: 4,
    difficulty: 'hard',
    startHeading: 0,
    checkpoints: [
      { x: -760, z: -195, radius: 22 },
      { x: -760, z: -480, radius: 22 },
      { x: -760, z: -740, radius: 22 },
      { x: -480, z: -740, radius: 22 },
      { x: -220, z: -740, radius: 22 },
      { x: 0, z: -760, radius: 22 },
    ],
  },
  {
    id: 'luxury_grand_tour',
    name: 'Luxury Night Grand Tour',
    mode: 'street',
    region: 'Luxury District',
    description: 'High-speed sweep through the illuminated hotel towers and palm boulevards.',
    laps: 1,
    rewardCoins: 3500,
    rewardXp: 440,
    aiCount: 3,
    difficulty: 'medium',
    startHeading: 0,
    checkpoints: [
      { x: 760, z: -195, radius: 22 },
      { x: 760, z: -500, radius: 22 },
      { x: 760, z: -740, radius: 22 },
      { x: 540, z: -740, radius: 22 },
      { x: 220, z: -740, radius: 22 },
      { x: 0, z: -760, radius: 22 },
    ],
  },
  {
    id: 'mountain_drift_pass',
    name: 'Mountain Drift Pass',
    mode: 'drift',
    region: 'Mountain Region',
    description: 'Link sweeping alpine switchbacks through the mountain pass and stack massive RWD drift multipliers.',
    laps: 1,
    rewardCoins: 3400,
    rewardXp: 460,
    aiCount: 0,
    difficulty: 'hard',
    startHeading: 0,
    targetScore: 4500,
    checkpoints: [
      { x: 0, z: -260, radius: 20 },
      { x: 0, z: -380, radius: 20 },
      { x: -140, z: -500, radius: 22 },
      { x: 140, z: -620, radius: 22 },
      { x: 0, z: -760, radius: 22 },
    ],
  },
  {
    id: 'coastal_drift_run',
    name: 'Coastal Drift Promenade',
    mode: 'drift',
    region: 'Coastal Paradise',
    description: 'Slide smoothly along the oceanfront promenade past golden beaches, palm trees, and the harbor pier.',
    laps: 1,
    rewardCoins: 2600,
    rewardXp: 340,
    aiCount: 0,
    difficulty: 'easy',
    startHeading: Math.PI / 2,
    targetScore: 2800,
    checkpoints: [
      { x: -240, z: 140, radius: 18 },
      { x: -120, z: 140, radius: 18 },
      { x: 0, z: 140, radius: 18 },
      { x: 120, z: 140, radius: 18 },
      { x: 260, z: 140, radius: 18 },
    ],
  },
];

export function buildWorldColliders(): WorldBoxCollider[] {
  const colliders: WorldBoxCollider[] = [];
  for (const b of BUILDINGS) {
    colliders.push({
      id: b.id,
      minX: b.x - b.w / 2,
      maxX: b.x + b.w / 2,
      minZ: b.z - b.d / 2,
      maxZ: b.z + b.d / 2,
      height: b.h,
      kind: 'building',
    });
  }
  // Centered Mega City boardwalk seawall allowing smooth access west to Countryside and east to Tropical Forest
  colliders.push({
    id: 'seawall_south_city',
    minX: -220,
    maxX: 220,
    minZ: 186,
    maxZ: 198,
    height: 2.2,
    kind: 'barrier',
  });
  return colliders;
}

export interface SurfaceInfo {
  surface: 'asphalt' | 'wet_asphalt' | 'concrete' | 'gravel' | 'dirt' | 'sand' | 'mud' | 'circuit';
  gripMult: number;
  dragMult: number;
  dustHex: number;
}

export function getSurfaceInfoAt(x: number, z: number, wetness = 0): SurfaceInfo {
  // Check proximity to nearest road segment first
  for (const seg of ROAD_SEGMENTS) {
    const dx = seg.x2 - seg.x1;
    const dz = seg.z2 - seg.z1;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 1) continue;
    const t = Math.max(0, Math.min(1, ((x - seg.x1) * dx + (z - seg.z1) * dz) / lenSq));
    const px = seg.x1 + dx * t;
    const pz = seg.z1 + dz * t;
    if (Math.hypot(x - px, z - pz) <= seg.width * 0.56) {
      if (seg.type === 'dirt') return { surface: 'dirt', gripMult: 0.78, dragMult: 1.25, dustHex: 0xa68358 };
      if (seg.type === 'circuit' || seg.type === 'drag') {
        return {
          surface: wetness > 0.3 ? 'wet_asphalt' : 'circuit',
          gripMult: wetness > 0.3 ? 0.88 : 1.08,
          dragMult: 0.96,
          dustHex: wetness > 0.3 ? 0xcbe9ff : 0xe2e8f0,
        };
      }
      return {
        surface: wetness > 0.3 ? 'wet_asphalt' : 'asphalt',
        gripMult: wetness > 0.3 ? 0.84 : 1.0,
        dragMult: 1.0,
        dustHex: wetness > 0.3 ? 0xdbeafe : 0xe2e8f0,
      };
    }
  }

  // Off-road surface by biome
  const region = getRegionAt(x, z);
  if (region === 'Desert Region') return { surface: 'sand', gripMult: 0.66, dragMult: 1.48, dustHex: 0xd4a36a };
  if (region === 'Countryside') return { surface: 'gravel', gripMult: 0.76, dragMult: 1.24, dustHex: 0x9c8b68 };
  if (region === 'Tropical Forest') return { surface: 'mud', gripMult: 0.68, dragMult: 1.42, dustHex: 0x5c4632 };
  if (region === 'Industrial Zone') return { surface: 'concrete', gripMult: 0.96, dragMult: 1.02, dustHex: 0xcbd5e1 };
  if (region === 'Mountain Region') return { surface: 'gravel', gripMult: 0.8, dragMult: 1.18, dustHex: 0x94a3b8 };
  return { surface: 'concrete', gripMult: 0.92, dragMult: 1.05, dustHex: 0xd1d5db };
}

export function getRegionAt(x: number, z: number): string {
  if (z < -830 && Math.abs(x) < 230) return 'Hidden Exploration Zone';
  if (z < -220) {
    if (x < -240) return 'Desert Region';
    if (x > 240) return 'Luxury District';
    return 'Mountain Region';
  }
  if (z > 220) {
    if (x < -200) return 'Countryside';
    if (x > 200) return 'Tropical Forest';
    return 'Coastal Paradise';
  }
  if (z > 75 && Math.abs(x) <= 220) return 'Coastal Paradise';
  if (x < -215) return 'Industrial Zone';
  if (x > 215) return 'Racing Valley';
  return 'Modern Mega City';
}

// Compute a lightweight road-network GPS polyline from player (sx, sz) to destination (tx, tz)
export function computeGpsRoute(
  sx: number,
  sz: number,
  tx: number,
  tz: number
): { points: { x: number; z: number }[]; distanceM: number } {
  // Build adjacency graph from ROAD_SEGMENTS endpoints
  const key = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`;
  const nodes = new Map<string, { x: number; z: number }>();
  const adj = new Map<string, { to: string; w: number }[]>();

  const ensure = (x: number, z: number) => {
    const k = key(x, z);
    if (!nodes.has(k)) {
      nodes.set(k, { x, z });
      adj.set(k, []);
    }
    return k;
  };

  for (const seg of ROAD_SEGMENTS) {
    const a = ensure(seg.x1, seg.z1);
    const b = ensure(seg.x2, seg.z2);
    const w = Math.hypot(seg.x2 - seg.x1, seg.z2 - seg.z1);
    adj.get(a)!.push({ to: b, w });
    adj.get(b)!.push({ to: a, w });
  }

  let startKey = '';
  let endKey = '';
  let bestS = Infinity;
  let bestE = Infinity;
  for (const [k, n] of nodes) {
    const ds = Math.hypot(n.x - sx, n.z - sz);
    const de = Math.hypot(n.x - tx, n.z - tz);
    if (ds < bestS) {
      bestS = ds;
      startKey = k;
    }
    if (de < bestE) {
      bestE = de;
      endKey = k;
    }
  }

  if (!startKey || !endKey || Math.hypot(tx - sx, tz - sz) < 40) {
    return { points: [{ x: sx, z: sz }, { x: tx, z: tz }], distanceM: Math.round(Math.hypot(tx - sx, tz - sz)) };
  }

  // Dijkstra shortest road path
  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const visited = new Set<string>();
  for (const k of nodes.keys()) dist.set(k, Infinity);
  dist.set(startKey, 0);

  while (visited.size < nodes.size) {
    let u = '';
    let uDist = Infinity;
    for (const [k, d] of dist) {
      if (!visited.has(k) && d < uDist) {
        uDist = d;
        u = k;
      }
    }
    if (!u || u === endKey) break;
    visited.add(u);
    for (const edge of adj.get(u) ?? []) {
      const alt = uDist + edge.w;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, u);
      }
    }
  }

  const pts: { x: number; z: number }[] = [];
  let cur: string | undefined = endKey;
  while (cur) {
    pts.unshift(nodes.get(cur)!);
    if (cur === startKey) break;
    cur = prev.get(cur);
  }
  const route = [{ x: sx, z: sz }, ...pts, { x: tx, z: tz }];
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    total += Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z);
  }
  return { points: route, distanceM: Math.round(total) };
}
