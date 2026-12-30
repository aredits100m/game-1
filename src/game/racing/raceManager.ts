import * as THREE from 'three';
import { createDefaultCustomization, getVehicleSpec } from '../../data/vehicles';
import { clamp, dampAngle } from '../core/math';
import type { ActiveRaceResult, RaceEventDef, RaceHudSnapshot } from '../core/types';
import { calculateRaceReward } from '../economy/economy';
import { buildVehicleModel, type VehicleVisualRig } from '../vehicles/vehicleBuilder';

interface AiRacer {
  name: string;
  x: number;
  z: number;
  heading: number;
  speed: number;
  maxSpeed: number;
  lap: number;
  checkpointIdx: number;
  finished: boolean;
  finishTime: number;
  rig: VehicleVisualRig;
}

export class RaceManager {
  public activeEvent: RaceEventDef | null = null;
  public phase: 'idle' | 'countdown' | 'racing' | 'finished' = 'idle';
  private countdown = 3.0;
  private elapsedSec = 0;
  private playerLap = 1;
  private playerCp = 0;
  private driftScore = 0;
  private aiRacers: AiRacer[] = [];
  private gateGroup = new THREE.Group();
  private activeGateMesh: THREE.Mesh;
  private nextGateMesh: THREE.Mesh;
  private scene: THREE.Scene;
  private contactShadowMap: THREE.Texture;

  constructor(scene: THREE.Scene, contactShadowMap: THREE.Texture) {
    this.scene = scene;
    this.contactShadowMap = contactShadowMap;

    const ringGeo = new THREE.TorusGeometry(6.5, 0.35, 10, 32, Math.PI);
    const activeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const nextMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.5,
    });
    this.activeGateMesh = new THREE.Mesh(ringGeo, activeMat);
    this.nextGateMesh = new THREE.Mesh(ringGeo, nextMat);
    this.gateGroup.add(this.activeGateMesh, this.nextGateMesh);
    this.gateGroup.visible = false;
    scene.add(this.gateGroup);
  }

  public startEvent(ev: RaceEventDef): { startX: number; startZ: number; startHeading: number } {
    this.stopEvent();
    this.activeEvent = ev;
    this.phase = 'countdown';
    this.countdown = 3.0;
    this.elapsedSec = 0;
    this.playerLap = 1;
    this.playerCp = 1; // cp[0] is the start line
    this.driftScore = 0;

    const startCp = ev.checkpoints[0];
    const startHeading = ev.startHeading;

    // Spawn AI opponents beside/ahead in grid formation
    const aiPalette = ['#0284c7', '#b91c1c', '#15803d', '#e2e8f0'];
    const aiSpecs = ['kuro_drift_rs', 'apex_v8_muscle', 'nordic_rally_xr', 'solaris_gt'];
    const rx = Math.cos(startHeading);
    const rz = -Math.sin(startHeading);
    const fx = -Math.sin(startHeading);
    const fz = -Math.cos(startHeading);

    for (let i = 0; i < ev.aiCount; i++) {
      const side = (i % 2 === 0 ? 1 : -1) * 3.8;
      const back = Math.floor(i / 2 + 1) * 6.5 - 3.0;
      const ax = startCp.x + rx * side - fx * back;
      const az = startCp.z + rz * side - fz * back;
      const spec = getVehicleSpec(aiSpecs[i % aiSpecs.length]);
      const rig = buildVehicleModel(spec, createDefaultCustomization(aiPalette[i % aiPalette.length]), this.contactShadowMap);
      rig.root.position.set(ax, 0, az);
      rig.root.rotation.y = startHeading;
      this.scene.add(rig.root);

      const diffSpeed = ev.difficulty === 'easy' ? 28 : ev.difficulty === 'medium' ? 35 : 42;
      this.aiRacers.push({
        name: `Rival ${i + 1}`,
        x: ax,
        z: az,
        heading: startHeading,
        speed: 0,
        maxSpeed: diffSpeed + i * 2.2,
        lap: 1,
        checkpointIdx: 1,
        finished: false,
        finishTime: 0,
        rig,
      });
    }

    this.gateGroup.visible = true;
    this.positionGates();
    return { startX: startCp.x, startZ: startCp.z, startHeading };
  }

  public stopEvent(): void {
    for (const r of this.aiRacers) {
      this.scene.remove(r.rig.root);
      r.rig.dispose();
    }
    this.aiRacers = [];
    this.activeEvent = null;
    this.phase = 'idle';
    this.gateGroup.visible = false;
  }

  public getCurrentCheckpoint(): { x: number; z: number; radius: number } | null {
    if (!this.activeEvent) return null;
    return this.activeEvent.checkpoints[this.playerCp % this.activeEvent.checkpoints.length] ?? null;
  }

  public getOpponentPositions(): { x: number; z: number; heading: number }[] {
    return this.aiRacers.map((a) => ({ x: a.x, z: a.z, heading: a.heading }));
  }

  private positionGates(): void {
    if (!this.activeEvent) return;
    const cps = this.activeEvent.checkpoints;
    const curr = cps[this.playerCp % cps.length];
    const next = cps[(this.playerCp + 1) % cps.length];
    if (curr) {
      this.activeGateMesh.visible = true;
      this.activeGateMesh.position.set(curr.x, 0.2, curr.z);
      if (next) {
        this.activeGateMesh.rotation.y = Math.atan2(next.x - curr.x, next.z - curr.z);
      }
    }
    if (next && (this.playerLap < this.activeEvent.laps || this.playerCp + 1 < cps.length)) {
      this.nextGateMesh.visible = true;
      this.nextGateMesh.position.set(next.x, 0.2, next.z);
    } else {
      this.nextGateMesh.visible = false;
    }
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    playerHeading: number,
    isDrifting: boolean,
    playerSpeedMs: number,
    onCountdownTick?: (n: number) => void,
    onCheckpoint?: () => void
  ): { result?: ActiveRaceResult; snapshot: RaceHudSnapshot | null; freezePlayer: boolean } {
    const ev = this.activeEvent;
    if (!ev || this.phase === 'idle') {
      return { snapshot: null, freezePlayer: false };
    }

    if (this.phase === 'countdown') {
      const prevCeil = Math.ceil(this.countdown);
      this.countdown -= dt;
      const newCeil = Math.ceil(this.countdown);
      if (newCeil < prevCeil && newCeil >= 0) {
        onCountdownTick?.(newCeil);
      }
      if (this.countdown <= 0) {
        this.phase = 'racing';
        this.countdown = 0;
      }
      return {
        freezePlayer: true,
        snapshot: {
          eventId: ev.id,
          eventName: ev.name,
          mode: ev.mode,
          phase: 'countdown',
          countdown: Math.max(0, Math.ceil(this.countdown)),
          lap: 1,
          totalLaps: ev.laps,
          checkpointIndex: this.playerCp,
          totalCheckpoints: ev.checkpoints.length,
          elapsedSec: 0,
          position: this.computePosition(playerX, playerZ),
          totalRacers: this.aiRacers.length + 1,
          driftScore: 0,
          wrongWay: false,
        },
      };
    }

    if (this.phase === 'racing') {
      this.elapsedSec += dt;

      if (ev.mode === 'drift' && isDrifting && Math.abs(playerSpeedMs) > 6) {
        this.driftScore += Math.abs(playerSpeedMs) * 16 * dt;
      }

      // Check player checkpoint progression
      const currCp = ev.checkpoints[this.playerCp % ev.checkpoints.length];
      const distToCp = Math.hypot(playerX - currCp.x, playerZ - currCp.z);
      let wrongWay = false;
      if (distToCp > 4) {
        const toCpAngle = Math.atan2(-(currCp.x - playerX), -(currCp.z - playerZ));
        const diff = Math.abs(Math.atan2(Math.sin(toCpAngle - playerHeading), Math.cos(toCpAngle - playerHeading)));
        wrongWay = diff > Math.PI * 0.68 && Math.abs(playerSpeedMs) > 5;
      }

      if (distToCp < currCp.radius) {
        onCheckpoint?.();
        this.playerCp += 1;
        if (this.playerCp >= ev.checkpoints.length) {
          if (this.playerLap < ev.laps) {
            this.playerLap += 1;
            this.playerCp = 0;
          } else {
            // Player finished!
            this.phase = 'finished';
            const finalPos = this.computePosition(playerX, playerZ);
            const rewardCoins = calculateRaceReward(ev.rewardCoins, finalPos, ev.mode, this.driftScore);
            const rewardXp = Math.round(ev.rewardXp * (finalPos === 1 ? 1.0 : 0.65));
            this.gateGroup.visible = false;
            return {
              freezePlayer: false,
              result: {
                eventId: ev.id,
                eventName: ev.name,
                mode: ev.mode,
                position: finalPos,
                totalRacers: this.aiRacers.length + 1,
                timeSec: this.elapsedSec,
                driftScore: Math.round(this.driftScore),
                rewardCoins,
                rewardXp,
                isNewBest: true,
              },
              snapshot: {
                eventId: ev.id,
                eventName: ev.name,
                mode: ev.mode,
                phase: 'finished',
                countdown: 0,
                lap: this.playerLap,
                totalLaps: ev.laps,
                checkpointIndex: ev.checkpoints.length,
                totalCheckpoints: ev.checkpoints.length,
                elapsedSec: this.elapsedSec,
                position: finalPos,
                totalRacers: this.aiRacers.length + 1,
                driftScore: Math.round(this.driftScore),
                finishedPosition: finalPos,
                rewardCoins,
                rewardXp,
                wrongWay: false,
              },
            };
          }
        }
        this.positionGates();
      }

      // Advance AI opponents along checkpoints
      for (const ai of this.aiRacers) {
        if (ai.finished) continue;
        const cp = ev.checkpoints[ai.checkpointIdx % ev.checkpoints.length];
        const dx = cp.x - ai.x;
        const dz = cp.z - ai.z;
        const dist = Math.hypot(dx, dz);
        const desiredH = Math.atan2(-dx, -dz);
        ai.heading = dampAngle(ai.heading, desiredH, 5.0, dt);
        const turnPenalty = Math.abs(Math.atan2(Math.sin(desiredH - ai.heading), Math.cos(desiredH - ai.heading)));
        const targetS = ai.maxSpeed * clamp(1 - turnPenalty * 0.45, 0.45, 1.0);
        ai.speed += clamp(targetS - ai.speed, -14 * dt, 11 * dt);
        ai.x += -Math.sin(ai.heading) * ai.speed * dt;
        ai.z += -Math.cos(ai.heading) * ai.speed * dt;
        ai.rig.root.position.set(ai.x, 0, ai.z);
        ai.rig.root.rotation.y = ai.heading;
        for (const w of ai.rig.wheels) w.spin.rotation.x -= (ai.speed / 0.35) * dt;

        if (dist < cp.radius * 0.9) {
          ai.checkpointIdx += 1;
          if (ai.checkpointIdx >= ev.checkpoints.length) {
            if (ai.lap < ev.laps) {
              ai.lap += 1;
              ai.checkpointIdx = 0;
            } else {
              ai.finished = true;
              ai.finishTime = this.elapsedSec;
            }
          }
        }
      }

      return {
        freezePlayer: false,
        snapshot: {
          eventId: ev.id,
          eventName: ev.name,
          mode: ev.mode,
          phase: 'racing',
          countdown: 0,
          lap: this.playerLap,
          totalLaps: ev.laps,
          checkpointIndex: this.playerCp,
          totalCheckpoints: ev.checkpoints.length,
          elapsedSec: this.elapsedSec,
          position: this.computePosition(playerX, playerZ),
          totalRacers: this.aiRacers.length + 1,
          driftScore: Math.round(this.driftScore),
          wrongWay,
        },
      };
    }

    return { snapshot: null, freezePlayer: false };
  }

  private computePosition(playerX: number, playerZ: number): number {
    const ev = this.activeEvent;
    if (!ev) return 1;
    const cps = ev.checkpoints;
    const pCp = cps[this.playerCp % cps.length];
    const pProgress = this.playerLap * 10000 + this.playerCp * 100 - Math.hypot(playerX - pCp.x, playerZ - pCp.z) * 0.25;

    let rank = 1;
    for (const ai of this.aiRacers) {
      const aCp = cps[ai.checkpointIdx % cps.length];
      const aProgress = ai.finished
        ? 999999 - ai.finishTime
        : ai.lap * 10000 + ai.checkpointIdx * 100 - Math.hypot(ai.x - aCp.x, ai.z - aCp.z) * 0.25;
      if (aProgress > pProgress) rank += 1;
    }
    return rank;
  }

  public dispose(): void {
    this.stopEvent();
    this.scene.remove(this.gateGroup);
    this.activeGateMesh.geometry.dispose();
    (this.activeGateMesh.material as THREE.Material).dispose();
    (this.nextGateMesh.material as THREE.Material).dispose();
  }
}
