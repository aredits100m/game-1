import * as THREE from 'three';
import { clamp, damp } from '../core/math';
import type { CameraMode, GameScreen, VehicleDynamicState } from '../core/types';

export const CAMERA_MODE_ORDER: CameraMode[] = [
  'chase',
  'close_chase',
  'drift',
  'hood',
  'cockpit',
  'bumper',
  'cinematic',
  'free',
  'replay',
];

const _desiredPos = new THREE.Vector3();
const _desiredLook = new THREE.Vector3();

export class CameraController {
  private readonly currentPos = new THREE.Vector3(0, 5.5, 44);
  private readonly currentLook = new THREE.Vector3(0, 1.5, 20);
  private orbitYaw = 0.58;
  private orbitPitch = 0.22;
  private orbitDist = 9.8;
  private bayLookHeight = 0.2;
  private titleAngle = 0.42;
  private shakeTrauma = 0;
  private bayInteriorView = false;
  private freeCamActive = false;
  private readonly freePos = new THREE.Vector3();
  private freeYaw = 0;
  private freePitch = -0.14;
  private freeFov = 58;
  private freeSpeed = 28;

  public setFreeCamSpeed(speed: number): void {
    this.freeSpeed = clamp(speed, 8, 80);
  }

  public isFreeCam(): boolean {
    return this.freeCamActive;
  }

  public enterFreeCam(camera: THREE.PerspectiveCamera): void {
    this.freeCamActive = true;
    this.freePos.copy(camera.position);
    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    this.freeYaw = euler.y;
    this.freePitch = clamp(euler.x, -1.25, 1.25);
    this.freeFov = camera.fov || 58;
  }

  public exitFreeCam(): void {
    this.freeCamActive = false;
  }

  public resetFreeCam(car: VehicleDynamicState): void {
    const fx = -Math.sin(car.heading);
    const fz = -Math.cos(car.heading);
    this.freePos.set(car.x - fx * 10, 4.2, car.z - fz * 10);
    this.freeYaw = car.heading;
    this.freePitch = -0.18;
    this.freeFov = 58;
  }

  public moveFreeCam(forward: number, right: number, up: number, sprint: boolean, dt: number): void {
    if (!this.freeCamActive) return;
    const speed = this.freeSpeed * (sprint ? 2.4 : 1);
    const fx = -Math.sin(this.freeYaw);
    const fz = -Math.cos(this.freeYaw);
    const rx = Math.cos(this.freeYaw);
    const rz = -Math.sin(this.freeYaw);
    this.freePos.x += (fx * forward + rx * right) * speed * dt;
    this.freePos.z += (fz * forward + rz * right) * speed * dt;
    this.freePos.y = clamp(this.freePos.y + up * speed * dt, 0.65, 220);
  }

  public lookFreeCam(deltaX: number, deltaY: number): void {
    if (!this.freeCamActive) return;
    this.freeYaw -= deltaX * 0.0045;
    this.freePitch = clamp(this.freePitch - deltaY * 0.004, -1.25, 1.25);
  }

  public zoomFreeCam(delta: number): void {
    if (!this.freeCamActive) return;
    this.freeFov = clamp(this.freeFov + delta * 0.03, 28, 92);
  }

  public setBayInteriorView(enabled: boolean): void {
    this.bayInteriorView = enabled;
  }

  public getBayInteriorView(): boolean {
    return this.bayInteriorView;
  }

  public addShake(amount: number): void {
    this.shakeTrauma = clamp(this.shakeTrauma + amount, 0, 1);
  }

  public rotateOrbit(deltaX: number, deltaY: number): void {
    if (this.freeCamActive) {
      this.lookFreeCam(deltaX, deltaY);
      return;
    }
    this.orbitYaw -= deltaX * 0.008;
    this.orbitPitch = clamp(this.orbitPitch + deltaY * 0.006, 0.06, 0.85);
  }

  public zoomOrbit(delta: number): void {
    if (this.freeCamActive) {
      this.zoomFreeCam(delta);
      return;
    }
    this.orbitDist = clamp(this.orbitDist + delta * 0.005, 6.0, 22.0);
  }

  public snapToCar(car: VehicleDynamicState): void {
    const fx = -Math.sin(car.heading);
    const fz = -Math.cos(car.heading);
    this.currentPos.set(car.x - fx * 9.5, 3.8, car.z - fz * 9.5);
    this.currentLook.set(car.x + fx * 6, 1.4, car.z + fz * 6);
  }

  public snapToTitle(car: VehicleDynamicState): void {
    this.titleAngle = 0.42;
    this.currentPos.set(car.x + 5.2, 1.95, car.z + 6.4);
    this.currentLook.set(car.x - 1.1, 1.35, car.z - 5.5);
  }

  public setBayDistanceForVehicle(length: number, height: number): void {
    this.orbitDist = clamp(Math.max(10.6, length * 1.28 + height * 0.52), 9.6, 18.8);
    this.bayLookHeight = clamp(height * 0.24 - 0.15, 0.15, 1.35);
  }

  public snapToBay(bayOrigin: { x: number; y: number; z: number }): void {
    this.orbitYaw = 0.62;
    this.orbitPitch = 0.14;
    const ox = bayOrigin.x + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
    const oy = bayOrigin.y + Math.sin(this.orbitPitch) * this.orbitDist + 0.85;
    const oz = bayOrigin.z + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
    this.currentPos.set(ox, oy, oz);
    this.currentLook.set(bayOrigin.x, bayOrigin.y + this.bayLookHeight, bayOrigin.z - 1.2);
  }

  private lastSpeed = 0;
  private accelSurge = 0;

  public getAccelSurge(): number {
    return this.accelSurge;
  }

  public update(
    camera: THREE.PerspectiveCamera,
    screen: GameScreen,
    mode: CameraMode,
    car: VehicleDynamicState,
    distanceScale: number,
    dt: number,
    elapsedTime: number,
    bayOrigin?: { x: number; y: number; z: number },
    colliders?: { minX: number; maxX: number; minZ: number; maxZ: number; height: number }[]
  ): void {
    // Track smooth longitudinal acceleration surge for dynamic FOV, camera pull-back & motion blur
    const rawAccel = (Math.abs(car.speed) - Math.abs(this.lastSpeed)) / Math.max(0.01, dt);
    this.lastSpeed = car.speed;
    this.accelSurge = damp(this.accelSurge, clamp(rawAccel / 22, -1, 1.5), 6, dt);

    // Independent Free Camera (completely decoupled from vehicle driving & yaw)
    if (this.freeCamActive && screen === 'playing') {
      const euler = new THREE.Euler(this.freePitch, this.freeYaw, 0, 'YXZ');
      camera.position.copy(this.freePos);
      camera.quaternion.setFromEuler(euler);
      camera.fov = damp(camera.fov, this.freeFov, 10, dt);
      camera.updateProjectionMatrix();
      this.currentPos.copy(this.freePos);
      return;
    }

    // Showcase orbit or Cockpit Interior inspection for Garage & Showroom bays
    if ((screen === 'garage' || screen === 'showroom') && bayOrigin) {
      if (this.bayInteriorView && screen === 'garage') {
        _desiredPos.set(bayOrigin.x - 0.34, bayOrigin.y + 1.05, bayOrigin.z + 0.56);
        _desiredLook.set(bayOrigin.x - 0.24, bayOrigin.y + 0.96, bayOrigin.z - 1.35);
      } else {
        this.orbitYaw += dt * 0.14;
        const ox = bayOrigin.x + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
        const oy = bayOrigin.y + Math.sin(this.orbitPitch) * this.orbitDist + this.bayLookHeight + 0.72;
        const oz = bayOrigin.z + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
        _desiredPos.set(ox, oy, oz);
        _desiredLook.set(bayOrigin.x, bayOrigin.y + this.bayLookHeight, bayOrigin.z - 1.2);
      }
      this.currentPos.set(
        damp(this.currentPos.x, _desiredPos.x, 12, dt),
        damp(this.currentPos.y, _desiredPos.y, 12, dt),
        damp(this.currentPos.z, _desiredPos.z, 12, dt)
      );
      this.currentLook.set(
        damp(this.currentLook.x, _desiredLook.x, 12, dt),
        damp(this.currentLook.y, _desiredLook.y, 12, dt),
        damp(this.currentLook.z, _desiredLook.z, 12, dt)
      );
      camera.position.copy(this.currentPos);
      camera.lookAt(this.currentLook);
      camera.fov = damp(camera.fov, 50, 6, dt);
      camera.updateProjectionMatrix();
      return;
    }

    // Live World Camera Tour on Title Screen framing hero car 3/4 profile + boulevard + skyline arch
    if (screen === 'title') {
      this.titleAngle += dt * 0.1;
      const sway = Math.sin(this.titleAngle) * 0.25;
      _desiredPos.set(
        car.x + 5.2 + sway * 1.4,
        1.95 + Math.sin(elapsedTime * 0.45) * 0.12,
        car.z + 6.4
      );
      _desiredLook.set(car.x - 1.1, 1.35, car.z - 5.5);
      this.currentPos.set(
        damp(this.currentPos.x, _desiredPos.x, 6, dt),
        damp(this.currentPos.y, _desiredPos.y, 6, dt),
        damp(this.currentPos.z, _desiredPos.z, 6, dt)
      );
      this.currentLook.set(
        damp(this.currentLook.x, _desiredLook.x, 6, dt),
        damp(this.currentLook.y, _desiredLook.y, 6, dt),
        damp(this.currentLook.z, _desiredLook.z, 6, dt)
      );
      camera.position.copy(this.currentPos);
      camera.lookAt(this.currentLook);
      camera.fov = damp(camera.fov, 50, 6, dt);
      camera.updateProjectionMatrix();
      return;
    }

    // Driving Camera Modes
    const fx = -Math.sin(car.heading);
    const fz = -Math.cos(car.heading);
    const rx = Math.cos(car.heading);
    const rz = -Math.sin(car.heading);
    const speedRatio = clamp(Math.abs(car.speed) / 85, 0, 1);
    // Subtle lateral drift camera swing so apex turns read cinematically
    const driftSwing = clamp(car.lateralSpeed * 0.08, -1.6, 1.6);
    const accelOffset = clamp(this.accelSurge * 0.65, -0.55, 1.15);

    let dampK = 9.5;
    let targetFov = 58 + speedRatio * 18 + Math.max(0, this.accelSurge) * 3.5;

    if (mode === 'chase') {
      const dist = (8.8 + speedRatio * 1.45 + accelOffset) * distanceScale;
      _desiredPos.set(
        car.x - fx * dist + rx * driftSwing,
        3.35 + speedRatio * 0.35 - Math.min(0, this.accelSurge) * 0.15,
        car.z - fz * dist + rz * driftSwing
      );
      _desiredLook.set(car.x + fx * 10 + rx * driftSwing * 0.4, 1.25, car.z + fz * 10 + rz * driftSwing * 0.4);
    } else if (mode === 'close_chase') {
      const dist = (6.2 + accelOffset * 0.5) * distanceScale;
      _desiredPos.set(car.x - fx * dist + rx * driftSwing * 0.65, 2.35, car.z - fz * dist + rz * driftSwing * 0.65);
      _desiredLook.set(car.x + fx * 9, 1.15, car.z + fz * 9);
      targetFov = 62 + speedRatio * 16 + Math.max(0, this.accelSurge) * 3;
    } else if (mode === 'drift') {
      // Wide responsive drift camera following actual velocity direction so slip angle & exit line stay clear
      const vMag = Math.hypot(car.vx, car.vz);
      const vxDir = vMag > 3.5 ? car.vx / vMag : fx;
      const vzDir = vMag > 3.5 ? car.vz / vMag : fz;
      const blendFx = vxDir * 0.58 + fx * 0.42;
      const blendFz = vzDir * 0.58 + fz * 0.42;
      const dist = (9.6 + speedRatio * 1.4) * distanceScale;
      _desiredPos.set(car.x - blendFx * dist, 3.25 + speedRatio * 0.25, car.z - blendFz * dist);
      _desiredLook.set(car.x + blendFx * 9.5, 1.18, car.z + blendFz * 9.5);
      dampK = 8.5;
      targetFov = 64 + speedRatio * 15 + (car.isDrifting ? 4 : 0);
    } else if (mode === 'hood') {
      _desiredPos.set(car.x + fx * 0.85, 1.42, car.z + fz * 0.85);
      _desiredLook.set(car.x + fx * 22, 1.1, car.z + fz * 22);
      dampK = 28;
      targetFov = 66 + speedRatio * 16;
    } else if (mode === 'cockpit') {
      _desiredPos.set(car.x - fx * 0.12 - rx * 0.35, 1.26, car.z - fz * 0.12 - rz * 0.35);
      _desiredLook.set(car.x + fx * 22, 1.08, car.z + fz * 22);
      dampK = 32;
      targetFov = 64 + speedRatio * 12;
    } else if (mode === 'bumper') {
      _desiredPos.set(car.x + fx * 2.15, 0.78, car.z + fz * 2.15);
      _desiredLook.set(car.x + fx * 25, 0.75, car.z + fz * 25);
      dampK = 32;
      targetFov = 70 + speedRatio * 14;
    } else if (mode === 'cinematic') {
      const ang = car.heading + 0.68 + Math.sin(elapsedTime * 0.34) * 0.58;
      const dist = 10.5 + speedRatio * 2.5;
      _desiredPos.set(car.x + Math.sin(ang) * dist, 2.55 + Math.sin(elapsedTime * 0.5) * 0.65, car.z + Math.cos(ang) * dist);
      _desiredLook.set(car.x + fx * 3.5, 1.1, car.z + fz * 3.5);
      dampK = 5;
      targetFov = 52 + speedRatio * 14;
    } else if (mode === 'free') {
      _desiredPos.set(
        car.x + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist * 1.15,
        Math.sin(this.orbitPitch) * this.orbitDist + 1.4,
        car.z + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist * 1.15
      );
      _desiredLook.set(car.x, 1.1, car.z);
      dampK = 10;
    } else {
      // replay sweeping low trackside angle
      _desiredPos.set(car.x + rx * 10 - fx * 6, 1.9, car.z + rz * 10 - fz * 6);
      _desiredLook.set(car.x + fx * 4, 1.0, car.z + fz * 4);
      dampK = 4.5;
    }

    // Simple building collision avoidance clamp for chase cameras so walls never occlude view
    if (colliders && (mode === 'chase' || mode === 'close_chase' || mode === 'cinematic')) {
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        if (b.height < 3.5) continue;
        if (
          _desiredPos.x > b.minX - 1.2 &&
          _desiredPos.x < b.maxX + 1.2 &&
          _desiredPos.z > b.minZ - 1.2 &&
          _desiredPos.z < b.maxZ + 1.2
        ) {
          // Pull camera cleanly forward toward the vehicle outside the building wall
          _desiredPos.lerp(new THREE.Vector3(car.x, Math.max(2.6, _desiredPos.y), car.z), 0.58);
          break;
        }
      }
    }

    this.currentPos.set(
      damp(this.currentPos.x, _desiredPos.x, dampK, dt),
      damp(this.currentPos.y, _desiredPos.y, dampK, dt),
      damp(this.currentPos.z, _desiredPos.z, dampK, dt)
    );
    this.currentLook.set(
      damp(this.currentLook.x, _desiredLook.x, dampK * 1.25, dt),
      damp(this.currentLook.y, _desiredLook.y, dampK * 1.25, dt),
      damp(this.currentLook.z, _desiredLook.z, dampK * 1.25, dt)
    );

    // Impact + subtle high-speed engine/road trauma shake
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.2);
    const highSpeedVib = speedRatio > 0.5 ? (speedRatio - 0.5) * 0.045 : 0;
    const shake = this.shakeTrauma * this.shakeTrauma * 0.42 + highSpeedVib;
    const sx = shake > 0.001 ? (Math.random() - 0.5) * shake : 0;
    const sy = shake > 0.001 ? (Math.random() - 0.5) * shake : 0;

    camera.position.set(this.currentPos.x + sx, Math.max(0.55, this.currentPos.y + sy), this.currentPos.z);
    camera.lookAt(this.currentLook);
    camera.fov = damp(camera.fov, targetFov, 7, dt);
    camera.updateProjectionMatrix();
  }
}
