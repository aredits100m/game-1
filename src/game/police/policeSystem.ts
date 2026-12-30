import * as THREE from 'three';
import { createDefaultCustomization, getVehicleSpec } from '../../data/vehicles';
import { clamp, dampAngle } from '../core/math';
import { buildVehicleModel, type VehicleVisualRig } from '../vehicles/vehicleBuilder';

export type WantedState = 'clear' | 'attention' | 'pursuit' | 'searching' | 'evaded';

export interface PoliceUnit {
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number;
  speed: number;
  radius: number;
  mass: number;
  rig: VehicleVisualRig;
}

export class PoliceSystem {
  public wantedLevel = 0;
  public wantedState: WantedState = 'clear';
  public readonly units: PoliceUnit[] = [];
  private readonly group = new THREE.Group();
  private heatTimer = 0;
  private evadeTimer = 0;
  private flashClock = 0;
  private onEvaded?: () => void;

  constructor(scene: THREE.Scene, contactShadowMap: THREE.Texture, onEvaded?: () => void) {
    this.onEvaded = onEvaded;
    scene.add(this.group);

    const spec = getVehicleSpec('nordic_rally_xr');
    const custom = { ...createDefaultCustomization('#f8fafc'), spoiler: 'none' as const };

    const spawns = [
      { x: -120, z: -50, h: 0 },
      { x: 120, z: -125, h: Math.PI / 2 },
    ];
    for (const sp of spawns) {
      const rig = buildVehicleModel(spec, custom, contactShadowMap, { isPolice: true });
      rig.root.position.set(sp.x, 0, sp.z);
      rig.root.rotation.y = sp.h;
      this.group.add(rig.root);
      this.units.push({
        x: sp.x,
        z: sp.z,
        vx: 0,
        vz: 0,
        heading: sp.h,
        speed: 0,
        radius: 1.95,
        mass: 1620,
        rig,
      });
    }
  }

  public reportIncident(severity: number): void {
    this.heatTimer = Math.min(25, this.heatTimer + severity);
    if (this.wantedLevel === 0 && severity >= 1.5) {
      this.wantedLevel = 1;
      this.wantedState = 'attention';
    } else if (this.heatTimer > 6) {
      this.wantedLevel = Math.min(5, Math.max(this.wantedLevel, 2));
      this.wantedState = 'pursuit';
    }
    if (this.heatTimer > 12) this.wantedLevel = Math.max(this.wantedLevel, 3);
    if (this.heatTimer > 18) this.wantedLevel = Math.max(this.wantedLevel, 4);
    this.evadeTimer = 0;
  }

  public clearWanted(): void {
    this.wantedLevel = 0;
    this.wantedState = 'clear';
    this.heatTimer = 0;
    this.evadeTimer = 0;
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    playerSpeedMs: number,
    inRace: boolean,
    nightFactor: number
  ): boolean {
    if (inRace) {
      this.clearWanted();
    }

    this.flashClock += dt * 9;
    const redOn = Math.sin(this.flashClock) > 0;

    // Trigger attention if speeding past a patrolling police car above 150 km/h
    const speedKmh = Math.abs(playerSpeedMs) * 3.6;
    let closestDist = 9999;

    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      const dist = Math.hypot(playerX - u.x, playerZ - u.z);
      closestDist = Math.min(closestDist, dist);

      if (!inRace && speedKmh > 155 && dist < 38) {
        this.reportIncident(dt * 3.2);
      }

      const activePursuit = this.wantedLevel >= 1 && (i === 0 || this.wantedLevel >= 2);
      let targetX = u.x;
      let targetZ = u.z;
      let targetSpeed = 12;

      if (activePursuit) {
        targetX = playerX;
        targetZ = playerZ;
        targetSpeed = 24 + this.wantedLevel * 3.5;
      } else {
        // Calm rectangular city patrol
        const patrolAngle = this.flashClock * 0.04 + i * Math.PI;
        targetX = Math.cos(patrolAngle) * 120;
        targetZ = Math.sin(patrolAngle) * 120 - 40;
        targetSpeed = 13;
      }

      const dx = targetX - u.x;
      const dz = targetZ - u.z;
      const d = Math.hypot(dx, dz);
      if (d > 4) {
        const desiredHeading = Math.atan2(-dx, -dz);
        u.heading = dampAngle(u.heading, desiredHeading, activePursuit ? 4.8 : 2.5, dt);
      }

      const fx = -Math.sin(u.heading);
      const fz = -Math.cos(u.heading);
      const cruise = activePursuit && d < 6 ? 4 : targetSpeed;
      u.speed += clamp(cruise - u.speed, -10 * dt, 10 * dt);
      u.vx = fx * u.speed;
      u.vz = fz * u.speed;
      u.x += u.vx * dt;
      u.z += u.vz * dt;

      // Keep inside starter bounds
      u.x = clamp(u.x, -260, 260);
      u.z = clamp(u.z, -240, 175);

      u.rig.root.position.set(u.x, 0, u.z);
      u.rig.root.rotation.y = u.heading;
      for (const w of u.rig.wheels) {
        w.spin.rotation.x -= (u.speed / 0.35) * dt;
      }
      u.rig.setLights(nightFactor > 0.35 || activePursuit, false);

      if (u.rig.policeLightRed && u.rig.policeLightBlue) {
        u.rig.policeLightRed.emissiveIntensity = activePursuit ? (redOn ? 4.2 : 0.2) : 0.5;
        u.rig.policeLightBlue.emissiveIntensity = activePursuit ? (!redOn ? 4.2 : 0.2) : 0.5;
      }
    }

    // Escape / cooldown state machine
    if (this.wantedLevel > 0) {
      if (closestDist > 68) {
        this.wantedState = 'searching';
        this.evadeTimer += dt;
        if (this.evadeTimer > 7.5) {
          this.wantedLevel = 0;
          this.wantedState = 'evaded';
          this.heatTimer = 0;
          this.evadeTimer = 0;
          this.onEvaded?.();
        }
      } else {
        this.evadeTimer = 0;
        this.wantedState = this.wantedLevel >= 2 ? 'pursuit' : 'attention';
      }
    } else if (this.wantedState === 'evaded') {
      this.evadeTimer += dt;
      if (this.evadeTimer > 2.5) this.wantedState = 'clear';
    }

    return this.wantedLevel >= 1 && closestDist < 85;
  }

  public dispose(): void {
    for (const u of this.units) u.rig.dispose();
    this.group.parent?.remove(this.group);
  }
}
