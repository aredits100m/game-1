# Velocity World — Godot 4.7 Portability Guide

This web-first implementation is built with **React + TypeScript + Three.js + IndexedDB + Web Audio + PWA**. It is **not** a Godot project and cannot be imported directly into Godot. Instead, all gameplay data and physics constants are intentionally decoupled so a separate Godot 4.7 native project (Windows / Android / iOS) can reuse them directly.

## 1. Web-Specific Systems (Rebuild in Godot)
- **Rendering**: `src/game/rendering/*` (`WebGLRenderer`, `RoomEnvironment`, `CanvasTexture`, `skyWeather.ts`) → Rebuild with Godot Forward+ / Mobile renderer, `WorldEnvironment`, `ProceduralSkyMaterial`, and PBR `.tres` materials.
- **UI & Shell**: `src/components/*` (React + Tailwind) → Rebuild using Godot `Control` scenes (`CanvasLayer`, `Theme`, touch virtual controls).
- **Audio**: `src/game/audio/audioEngine.ts` (Web Audio API) → Rebuild using `AudioStreamPlayer3D` + pitch-shifted engine loops / buses.
- **Persistence**: `src/game/saves/saveManager.ts` (IndexedDB) → Rebuild using `FileAccess` JSON under `user://save.json`.
- **Input**: `src/game/input/inputManager.ts` → Rebuild using Godot `InputMap` actions + Android touch nodes.

## 2. Engine-Independent Portable Data (Reuse Directly)
Export or mirror these files into JSON under Godot `res://data/`:
- `src/data/vehicles.ts` — Full vehicle catalog, dimensions, gear ratios, torque/grip/mass specs, default ratings.
- `src/data/worldData.ts` — 10-region master atlas, road segment graph, building bounding boxes, collectible coordinates, race checkpoints.
- `src/data/economyData.ts` — Upgrade categories, level cost multipliers, achievements, paint swatches, NPC messages.

## 3. Physics Notes (Rapier 3D vs Pure TS Solver)
This web build uses a **deterministic pure-TypeScript rigid-body vehicle solver** (`src/game/physics/vehiclePhysics.ts` + `collisionWorld.ts`) instead of `@dimforge/rapier3d-compat` WASM to guarantee instant browser/offline PWA boot, zero WASM initialization errors, and fast `node:test` verification.
When porting to Godot 4.7, map each `VehicleSpec` directly onto `VehicleBody3D` + `VehicleWheel3D` or a custom Jolt/Godot Physics raycast suspension script using the exact same `massKg`, `wheelRadius`, `gearRatios`, `suspensionStiffness`, `gripCoefficient`, and `brakeForceN` fields.

## 4. Save Migration
Save payloads follow a flat versioned schema (`PlayerSaveData`, `version: 1`). Exporting/importing JSON preserves player coins, owned vehicles, upgrades, paint finishes, race records, and achievements cleanly across engines.
