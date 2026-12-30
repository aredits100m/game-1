# Velocity World — Development Status Report

**Physics Engine Choice**: Pure TypeScript deterministic rigid-body vehicle solver (`vehiclePhysics.ts` + `collisionWorld.ts`) selected over `@dimforge/rapier3d-compat` WASM for instant browser startup, full offline PWA reliability, zero WASM load failures, and deterministic `node:test` unit testing.

## COMPLETED
- **Core Game Shell & Title Screen**: Full-viewport Three.js canvas with live golden-hour coastal boulevard orbit, bespoke SVG emblem lockup, `?autostart=1`, Enter/Space start handshake.
- **Playable Vehicle Physics & Controls**: Acceleration, braking, reverse, steering, wheel rotation & front steer pivots, suspension squat/dive/roll, RPM/gear shifting (auto & manual), handbrake drifting, ABS/TCS/ESC, Arcade/Sport/Simulation modes, PC keyboard (WASD/Arrows/Space/C/H/M/Tab/Esc), optional Gamepad API, Android multi-touch buttons & virtual steering wheel.
- **Starter Open World**: Modern Mega City skyline, Coastal Paradise beach & ocean, suspension bridge arch landmark, Industrial Zone, Racing Valley drag strip, Mountain ridge backdrop, connected road network, instanced trees/streetlamps/mountains, night emissive windows, spinning Velocity Coin collectibles.
- **Vehicle Collection, Showroom & Garage**: 6 distinct original procedural vehicles, interactive 3D turntable bays, paint swatches + custom picker, metallic/gloss/matte/satin/pearl finishes, rim styles/colors, spoilers, front bumpers, decals, window tint, 7 upgrade categories with live before/after ratings, validated buy/sell economy.
- **Traffic & Fictional Police AI**: Lane-following traffic with collision avoidance, headlights, and scalable density. Wanted levels 0–5 pursuit AI with patrol, detection, pursuit, search, and evasion rewards.
- **Dynamic Weather & Day-Night Cycle**: Clear, Cloudy, Rain, Heavy Rain, Thunderstorm (lightning flash), Fog, Dust Storm, Snow + wet road roughness reflections and grip multipliers.
- **Racing Modes**: Street Sprint, Circuit Race, Drag Strip, Drift Challenge, Time Trial with AI rivals, countdown, glowing checkpoint arches, lap/position/timer HUD, results screen, and rewards.
- **Interactive Smartphone UI**: 7 functional apps (GPS Map, Racing, Garage, Messages, Profile, Friends, Settings).
- **Audio Engine**: Procedural Web Audio engine synth (RPM pitch, electric/ICE mode), tire skid, wind, rain, police siren, horn, collision, coin chime, and volume controls.
- **Local Persistence (IndexedDB)**: Auto-save, schema validation, recovery fallback to `localStorage`, and reset save.
- **PWA Configuration**: Web App Manifest, custom SVG & PNG icons (`192x192`, `512x512`, `maskable`, `180x180` apple-touch), Workbox service worker config, in-app install prompt hook, offline banner.

## PARTIALLY COMPLETED
- **Expanded Open World (100–150 km²)**: 5 starter regions are playable; remaining 5 regions are mapped in the 10-region atlas as planned Phase 5 expansion.
- **World Streaming**: Current starter region renders in-memory with instancing and distance fog; chunk streaming for a 100+ km² map is planned for Phase 5.

## NOT IMPLEMENTED
- **Online Multiplayer & Backend Services**: Explicitly marked as Offline Single-Player in the Friends app — no fake lobbies or fake players.
- **Native Godot 4.7 Build / APK**: Web-first PWA only; Godot portability guide included for future separate native project.

## NOT TESTED (Hardware Dependent)
- **Physical Android Phone Multi-Touch & Installed PWA Launch**: Requires manual device testing on Android Chrome.
- **Dedicated RTX 3080 Ti GPU Benchmark**: Tested under software WebGL in container; real desktop GPU frame times remain to be measured locally.
