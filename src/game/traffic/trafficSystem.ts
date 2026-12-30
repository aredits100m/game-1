import * as THREE from 'three';
import { TRAFFIC_LOOPS } from '../../data/worldData';
import { clamp, dampAngle } from '../core/math';
import type { VehicleSpec } from '../core/types';
import { buildVehicleModel, type VehicleVisualRig } from '../vehicles/vehicleBuilder';
import { createDefaultCustomization, getVehicleSpec } from '../../data/vehicles';

export interface TrafficAgent {
  id: string;
  loopIndex: number;
  waypointIndex: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number;
  speed: number;
  targetSpeed: number;
  mass: number;
  radius: number;
  rig: VehicleVisualRig;
}

const TRAFFIC_COLORS = ['#94a3b8', '#e2e8f0', '#334155', '#2563eb', '#dc2626', '#0d9488', '#d97706', '#475569'];

export class TrafficSystem {
  public readonly agents: TrafficAgent[] = [];
  private readonly group = new THREE.Group();

  constructor(scene: THREE.Scene, contactShadowMap: THREE.Texture, maxAgents = 12) {
    scene.add(this.group);

    const poolSpecs: VehicleSpec[] = [
      getVehicleSpec('solaris_gt'),
      getVehicleSpec('nordic_rally_xr'),
      getVehicleSpec('apex_v8_muscle'),
      getVehicleSpec('kuro_drift_rs'),
    ];

    for (let i = 0; i < maxAgents; i++) {
      const loopIndex = i % TRAFFIC_LOOPS.length;
      const loop = TRAFFIC_LOOPS[loopIndex];
      const rankInLoop = Math.floor(i / TRAFFIC_LOOPS.length);
      const wpIdx = (rankInLoop * 2 + loopIndex) % loop.length;
      const nextWp = loop[(wpIdx + 1) % loop.length];
      const startWp = loop[wpIdx];
      const t = ((rankInLoop * 0.37 + 0.18) % 0.72) + 0.14;
      const x = startWp.x + (nextWp.x - startWp.x) * t;
      const z = startWp.z + (nextWp.z - startWp.z) * t;
      const heading = Math.atan2(-(nextWp.x - startWp.x), -(nextWp.z - startWp.z));

      const spec = poolSpecs[i % poolSpecs.length];
      const color = TRAFFIC_COLORS[i % TRAFFIC_COLORS.length];
      const custom = {
        ...createDefaultCustomization(color),
        spoiler: 'none' as const,
        bumper: 'stock' as const,
      };
      const rig = buildVehicleModel(spec, custom, contactShadowMap);
      rig.root.position.set(x, 0, z);
      rig.root.rotation.y = heading;
      this.group.add(rig.root);

      this.agents.push({
        id: `traffic_${i}`,
        loopIndex,
        waypointIndex: (wpIdx + 1) % loop.length,
        x,
        z,
        vx: 0,
        vz: 0,
        heading,
        speed: 8,
        targetSpeed: startWp.speedLimit,
        mass: spec.massKg,
        radius: 1.9,
        rig,
      });
    }
  }

  private frameTick = 0;

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    density: number,
    nightFactor: number,
    viewDistance = 680
  ): number {
    this.frameTick += 1;
    const activeCount = Math.max(0, Math.round(this.agents.length * clamp(density, 0, 1)));
    const headlightsOn = nightFactor > 0.35;
    let visibleCount = 0;
    const cullDist = Math.max(160, viewDistance * 0.92);

    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      const active = i < activeCount;
      if (!active) {
        a.rig.root.visible = false;
        continue;
      }

      const pdx = playerX - a.x;
      const pdz = playerZ - a.z;
      const pDist = Math.hypot(pdx, pdz);
      const isVisible = pDist <= cullDist;
      a.rig.root.visible = isVisible;
      if (isVisible) visibleCount += 1;

      // Distant agents update every 4th frame with simplified kinematics (zero expensive N^2 checks!)
      const isDistant = pDist > 180;
      if (isDistant && (this.frameTick + i) % 4 !== 0) continue;
      const stepDt = isDistant ? dt * 4 : dt;

      const loop = TRAFFIC_LOOPS[a.loopIndex];
      const wp = loop[a.waypointIndex];
      const dx = wp.x - a.x;
      const dz = wp.z - a.z;
      const distToWp = Math.hypot(dx, dz);

      if (distToWp < 12) {
        a.waypointIndex = (a.waypointIndex + 1) % loop.length;
      }

      const desiredHeading = Math.atan2(-dx, -dz);
      a.heading = dampAngle(a.heading, desiredHeading, 3.2, stepDt);

      let cruise = wp.speedLimit;
      const fx = -Math.sin(a.heading);
      const fz = -Math.cos(a.heading);
      let braking = false;

      if (!isDistant) {
        // Check player ahead
        if (pDist < 16 && (pdx * fx + pdz * fz) / Math.max(0.1, pDist) > 0.72) {
          cruise = pDist < 8 ? 0 : cruise * 0.35;
          braking = true;
        }
        // Check nearby traffic ahead
        for (let j = 0; j < activeCount; j++) {
          if (i === j) continue;
          const o = this.agents[j];
          const odx = o.x - a.x;
          const odz = o.z - a.z;
          const oDist = Math.hypot(odx, odz);
          if (oDist < 14 && (odx * fx + odz * fz) / Math.max(0.1, oDist) > 0.8) {
            cruise = oDist < 7 ? 0 : Math.min(cruise, o.speed * 0.7);
            braking = true;
          }
        }
      }

      const accelRate = cruise > a.speed ? 4.5 : 8.5;
      a.speed += clamp(cruise - a.speed, -accelRate * stepDt, accelRate * stepDt);
      a.vx = fx * a.speed;
      a.vz = fz * a.speed;
      a.x += a.vx * stepDt;
      a.z += a.vz * stepDt;

      if (isVisible) {
        a.rig.root.position.set(a.x, 0, a.z);
        a.rig.root.rotation.y = a.heading;
        if (!isDistant) {
          for (const w of a.rig.wheels) {
            w.spin.rotation.x -= (a.speed / 0.35) * stepDt;
          }
        }
        a.rig.setLights(headlightsOn, braking);
      }
    }
    return visibleCount;
  }

  public dispose(): void {
    for (const a of this.agents) {
      a.rig.dispose();
    }
    this.group.parent?.remove(this.group);
  }
}
