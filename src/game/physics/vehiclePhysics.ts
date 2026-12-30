import { clamp, degToRad, lerp, radToDeg } from '../core/math';
import type {
  ControlSettings,
  InputState,
  VehicleDynamicState,
  VehicleSpec,
  VehicleUpgrades,
  WeatherType,
} from '../core/types';

export interface DerivedVehiclePhysics {
  massKg: number;
  maxTorqueNm: number;
  maxSpeedMs: number;
  grip: number;
  brakeForceN: number;
  downforce: number;
  shiftDuration: number;
  suspStiff: number;
  suspDamp: number;
}

export function deriveVehiclePhysics(spec: VehicleSpec, upgrades: VehicleUpgrades): DerivedVehiclePhysics {
  const engineMult = 1 + upgrades.engine * 0.08 + upgrades.exhaust * 0.035;
  const transSpeedMult = 1 + upgrades.transmission * 0.035;
  const gripMult = 1 + upgrades.tires * 0.08 + upgrades.aero * 0.025;
  const brakeMult = 1 + upgrades.brakes * 0.1 + upgrades.tires * 0.03;
  const downforceMult = 1 + upgrades.aero * 0.14;
  const shiftDuration = Math.max(0.06, 0.22 - upgrades.transmission * 0.028);

  return {
    massKg: spec.massKg,
    maxTorqueNm: spec.maxTorqueNm * engineMult,
    maxSpeedMs: ((spec.maxSpeedKmh * (1 + upgrades.engine * 0.03 + upgrades.exhaust * 0.015)) * transSpeedMult) / 3.6,
    grip: spec.gripCoefficient * gripMult,
    brakeForceN: spec.brakeForceN * brakeMult,
    downforce: spec.downforceFactor * downforceMult,
    shiftDuration,
    suspStiff: spec.suspensionStiffness * (1 + upgrades.suspension * 0.09),
    suspDamp: spec.suspensionDamping * (1 + upgrades.suspension * 0.07),
  };
}

export function getWeatherGripMultiplier(weather: WeatherType): number {
  switch (weather) {
    case 'clear':
      return 1.0;
    case 'cloudy':
      return 0.97;
    case 'fog':
      return 0.94;
    case 'dust_storm':
      return 0.85;
    case 'rain':
      return 0.84;
    case 'heavy_rain':
      return 0.74;
    case 'thunderstorm':
      return 0.7;
    case 'snow':
      return 0.64;
  }
}

export function createInitialVehicleState(x: number, z: number, heading = 0): VehicleDynamicState {
  return {
    x,
    y: 0,
    z,
    vx: 0,
    vz: 0,
    heading,
    angularVel: 0,
    speed: 0,
    lateralSpeed: 0,
    rpm: 950,
    gear: 1,
    shiftTimer: 0,
    steerAngle: 0,
    wheelSpinAngle: 0,
    suspensionPitch: 0,
    suspensionRoll: 0,
    suspensionHeave: 0,
    pitchVel: 0,
    rollVel: 0,
    heaveVel: 0,
    slipRatio: 0,
    isDrifting: false,
    driftAngleDeg: 0,
    absActive: false,
    tcsActive: false,
    throttleOut: 0,
    brakeOut: 0,
    handbrakeOut: false,
    lastImpactForce: 0,
    lastImpactTime: 0,
  };
}

// Smooth bell-like torque curve normalized to 0..1 of maxTorqueNm
function evaluateTorqueCurve(rpmRatio: number, isElectric: boolean): number {
  if (isElectric) {
    // Full torque from 0 RPM, gentle taper past 70%
    return rpmRatio < 0.7 ? 1.0 : lerp(1.0, 0.58, (rpmRatio - 0.7) / 0.3);
  }
  if (rpmRatio < 0.15) return lerp(0.55, 0.78, rpmRatio / 0.15);
  if (rpmRatio < 0.55) return lerp(0.78, 1.0, (rpmRatio - 0.15) / 0.4);
  if (rpmRatio < 0.82) return lerp(1.0, 0.92, (rpmRatio - 0.55) / 0.27);
  return lerp(0.92, 0.68, clamp((rpmRatio - 0.82) / 0.18, 0, 1));
}

export function stepVehiclePhysics(
  state: VehicleDynamicState,
  spec: VehicleSpec,
  upgrades: VehicleUpgrades,
  input: InputState,
  controls: ControlSettings,
  weather: WeatherType,
  dt: number,
  surfaceGripMult = 1.0,
  surfaceDragMult = 1.0
): void {
  const safeDt = clamp(dt, 0, 0.05);
  if (safeDt <= 0) return;

  const derived = deriveVehiclePhysics(spec, upgrades);
  const weatherGrip = getWeatherGripMultiplier(weather) * clamp(surfaceGripMult, 0.45, 1.2);

  // Driving mode tuning multipliers
  const modeGripBonus =
    controls.drivingMode === 'arcade' ? 1.24 : controls.drivingMode === 'sport' ? 1.04 : 0.92;
  const modeSteerScale =
    controls.drivingMode === 'arcade' ? 1.1 : controls.drivingMode === 'sport' ? 1.0 : 0.92;
  const modeDriftAssist =
    controls.drivingMode === 'arcade' ? 0.6 : controls.drivingMode === 'sport' ? 0.35 : 0.1;

  // Vehicle local axes: heading 0 faces -Z (north), +heading turns left (CCW looking from above)
  const fx = -Math.sin(state.heading);
  const fz = -Math.cos(state.heading);
  const rx = Math.cos(state.heading);
  const rz = -Math.sin(state.heading);

  let forwardSpeed = state.vx * fx + state.vz * fz;
  let lateralSpeed = state.vx * rx + state.vz * rz;

  const absForward = Math.abs(forwardSpeed);

  // Steering input smoothing with vehicle-specific response (buses turn slowly; sports cars snap cleanly!)
  const maxSteerRad = degToRad(spec.steerAngleDeg);
  const driftLockBoost = state.isDrifting ? 0.26 : 0;
  const speedSteerFactor = lerp(1.0, Math.min(0.68, 0.28 + driftLockBoost), clamp(absForward / 45, 0, 1));
  const steerRespMult = spec.steeringResponse ?? 1.0;
  const targetSteer = -input.steer * maxSteerRad * speedSteerFactor * controls.steerSensitivity * modeSteerScale;
  const steerResp = (input.steer !== 0 ? 8.2 : 11.2) * steerRespMult;
  state.steerAngle = lerp(state.steerAngle, clamp(targetSteer, -maxSteerRad, maxSteerRad), 1 - Math.exp(-steerResp * safeDt));

  // Throttle, Brake, and Reverse logic
  let throttle = clamp(input.throttle, 0, 1);
  let brake = clamp(input.brake, 0, 1);
  let isReversing = false;

  if (brake > 0.05 && forwardSpeed < 0.8 && throttle < 0.1) {
    // Shift into reverse and accelerate backward
    isReversing = true;
    state.gear = -1;
    throttle = brake;
    brake = 0;
  } else if (throttle > 0.05 && state.gear === -1 && forwardSpeed > -0.5) {
    state.gear = 1;
  } else if (throttle > 0.05 && state.gear === 0) {
    state.gear = 1;
  }

  // Handle manual shifting
  if (controls.transmission === 'manual' && !isReversing) {
    if (input.shiftUpJustPressed && state.gear < spec.gearRatios.length) {
      state.gear = Math.max(1, state.gear + 1);
      state.shiftTimer = derived.shiftDuration;
    } else if (input.shiftDownJustPressed && state.gear > 1) {
      state.gear -= 1;
      state.shiftTimer = derived.shiftDuration * 0.7;
    }
  }

  // Calculate current RPM & automatic gear shifting
  const wheelCircumference = Math.PI * 2 * spec.wheelRadius;
  const gearIdx = state.gear > 0 ? Math.min(state.gear - 1, spec.gearRatios.length - 1) : 0;
  const currentRatio = state.gear === -1 ? 3.2 : spec.gearRatios[gearIdx];
  const wheelRps = Math.abs(forwardSpeed) / Math.max(0.2, wheelCircumference);
  const wheelDrivenRpm = wheelRps * 60 * currentRatio * spec.finalDrive;

  const targetRpm = Math.max(
    spec.idleRpm + throttle * (spec.isElectric ? 600 : 1450) + (state.isDrifting ? throttle * 1150 : 0),
    wheelDrivenRpm
  );
  state.rpm = clamp(lerp(state.rpm, targetRpm, 1 - Math.exp(-14 * safeDt)), spec.idleRpm, spec.redlineRpm * 1.03);

  if (state.shiftTimer > 0) {
    state.shiftTimer = Math.max(0, state.shiftTimer - safeDt);
  }

  if (controls.transmission === 'auto' && state.gear >= 1 && !isReversing && state.shiftTimer <= 0) {
    const upshiftThreshold = spec.isElectric ? 0.88 : 0.9;
    const downshiftThreshold = spec.isElectric ? 0.36 : 0.42;
    if (state.rpm >= spec.redlineRpm * upshiftThreshold && state.gear < spec.gearRatios.length && forwardSpeed > 4) {
      state.gear += 1;
      state.shiftTimer = derived.shiftDuration;
      state.rpm *= 0.72;
    } else if (state.rpm <= spec.redlineRpm * downshiftThreshold && state.gear > 1 && forwardSpeed > 2) {
      state.gear -= 1;
      state.shiftTimer = derived.shiftDuration * 0.6;
      state.rpm = Math.min(spec.redlineRpm * 0.88, state.rpm * 1.32);
    }
  }

  // Longitudinal engine force
  let longForce = 0;
  const rpmRatio = clamp((state.rpm - spec.idleRpm) / Math.max(1000, spec.redlineRpm - spec.idleRpm), 0, 1);
  const torqueFactor = evaluateTorqueCurve(rpmRatio, spec.isElectric);
  const driveMult = state.shiftTimer > 0 ? 0.15 : 1.0;

  if (throttle > 0.01) {
    const rawWheelTorque = derived.maxTorqueNm * torqueFactor * currentRatio * spec.finalDrive * 0.64 * throttle * driveMult;
    let driveForce = rawWheelTorque / spec.wheelRadius;
    const tractionLimit = derived.massKg * 9.81 * derived.grip * weatherGrip * (spec.driveType === 'AWD' ? 1.25 : 0.96);
    if (controls.tcsEnabled && driveForce > tractionLimit && absForward > 2 && !input.handbrake) {
      driveForce = lerp(driveForce, tractionLimit, 0.72);
      state.tcsActive = true;
    } else {
      state.tcsActive = false;
    }

    if (isReversing) {
      if (forwardSpeed > -13.5) {
        longForce -= driveForce * 0.48;
      }
    } else {
      if (forwardSpeed < derived.maxSpeedMs) {
        const limiter = forwardSpeed > derived.maxSpeedMs * 0.94
          ? clamp((derived.maxSpeedMs - forwardSpeed) / (derived.maxSpeedMs * 0.06), 0, 1)
          : 1;
        longForce += driveForce * limiter;
      }
    }
  } else {
    state.tcsActive = false;
  }

  // Braking & ABS
  state.absActive = false;
  if (brake > 0.01 && absForward > 0.1) {
    const sign = forwardSpeed >= 0 ? -1 : 1;
    let brakeMag = derived.brakeForceN * brake;
    const maxBrakeGrip = derived.massKg * 9.81 * derived.grip * weatherGrip * 1.15;
    if (controls.absEnabled && brakeMag > maxBrakeGrip && absForward > 3) {
      brakeMag = maxBrakeGrip;
      state.absActive = true;
    }
    longForce += sign * brakeMag;
  }

  // Handbrake locks rear tires & initiates slide
  if (input.handbrake && absForward > 0.5) {
    const sign = forwardSpeed >= 0 ? -1 : 1;
    longForce += sign * derived.brakeForceN * 0.42;
  }

  // Aerodynamic drag, downforce & surface rolling resistance
  const aeroDrag = spec.dragCoefficient * 1.45 * forwardSpeed * Math.abs(forwardSpeed);
  const rollingRes = (absForward > 0.05 ? Math.sign(forwardSpeed) * (derived.massKg * 0.22 + absForward * 18) * surfaceDragMult : 0);
  const downforceN = derived.downforce * 0.48 * forwardSpeed * forwardSpeed;
  longForce -= aeroDrag + rollingRes;

  // Apply longitudinal acceleration & weight transfer
  let accelLong = longForce / derived.massKg;
  forwardSpeed += accelLong * safeDt;
  // Positive accel shifts load rearward (+); braking shifts forward (-)
  const weightTransfer = clamp(accelLong / 18, -0.35, 0.35);

  if (throttle < 0.02 && Math.abs(forwardSpeed) < 0.25 && (brake > 0.05 || input.handbrake)) {
    forwardSpeed = 0;
  }
  if (throttle < 0.02 && brake < 0.02 && Math.abs(forwardSpeed) < 0.12) {
    forwardSpeed = 0;
  }

  // === Realistic RWD Drift, Progressive Rear Traction Loss & Countersteering ===
  const totalGrip = derived.grip * weatherGrip * modeGripBonus * (1 + downforceN / (derived.massKg * 26));
  // Detect countersteering: steering into the slide (opposite nose turn direction).
  // With heading 0 facing -Z and +rx to the right, lateralSpeed > 0 means tail slid right (nose left);
  // countersteering right gives steer > 0 => steerAngle < 0, so sign(steerAngle) === -sign(lateralSpeed).
  const isCountersteering =
    Math.abs(lateralSpeed) > 1.8 && Math.sign(state.steerAngle) === -Math.sign(lateralSpeed);

  // RWD throttle-on oversteer: aggressive throttle + turn breaks rear lateral grip progressively (scaled by vehicle driftFactor!)
  const driftMult = spec.driftFactor ?? 1.0;
  const powerOversteer =
    spec.driveType === 'RWD' && !controls.escEnabled
      ? clamp(throttle * Math.abs(state.steerAngle) * 1.45 * driftMult, 0, 0.62)
      : spec.driveType === 'RWD'
      ? clamp(throttle * Math.abs(state.steerAngle) * 0.9 * driftMult, 0, 0.44)
      : 0;
  const brakeTurnLoosen = brake > 0.35 && Math.abs(state.steerAngle) > 0.14 ? 0.18 : 0;
  const rearGripFactor = input.handbrake
    ? 0.28
    : clamp(1.0 - powerOversteer - brakeTurnLoosen + weightTransfer * 0.12, 0.36, 1.15);

  const maxLatAccel = 9.81 * totalGrip * rearGripFactor;

  const steerDir = forwardSpeed >= -0.2 ? 1 : -1;
  const effectiveSpeedForTurn = clamp(absForward, 0, 58);
  const rawYawRate =
    effectiveSpeedForTurn > 0.35
      ? (Math.tan(state.steerAngle) * Math.min(absForward, 36) / spec.wheelBase) * steerDir
      : 0;

  // Drift yaw response: handbrake kicks tail out, throttle-on RWD sustains angle, countersteer gracefully tames spin-out!
  const driftYawBoost =
    input.handbrake && absForward > 5
      ? 1.42
      : isCountersteering
      ? 0.8
      : spec.driveType === 'RWD' && (Math.abs(lateralSpeed) > 2.2 || powerOversteer > 0.18)
      ? 1.12 + powerOversteer * 0.2
      : 1.0;

  // Natural self-aligning torque from slip angle so the tail catches gracefully on throttle lift and resists spin-outs
  const slipNorm = clamp(lateralSpeed / Math.max(4, absForward + 2), -1.2, 1.2);
  const selfAlignYaw = isCountersteering
    ? -slipNorm * 0.85
    : throttle < 0.1
    ? -slipNorm * 1.05
    : Math.abs(slipNorm) > 0.45
    ? -slipNorm * 0.55
    : 0;

  const maxYawRate = input.handbrake ? 2.15 : lerp(1.85, 1.32, clamp(absForward / 45, 0, 1));
  const targetYawRate = clamp(rawYawRate * driftYawBoost + selfAlignYaw, -maxYawRate, maxYawRate);
  const yawDamp = controls.escEnabled ? 10.2 : 6.4;
  state.angularVel = lerp(state.angularVel, targetYawRate, 1 - Math.exp(-yawDamp * safeDt));

  // Progressive lateral friction curve: lower stiffness during active slide lets player hold long smooth corner drifts!
  const activeSlideSoft = rearGripFactor < 0.72 || Math.abs(lateralSpeed) > 3.5;
  const latStiffness = input.handbrake
    ? 2.55
    : activeSlideSoft
    ? lerp(4.6, 3.1, clamp(absForward / 55, 0, 1)) * (totalGrip / 1.15)
    : lerp(11.0, 6.2, clamp(absForward / 60, 0, 1)) * (totalGrip / 1.15);
  const desiredLatDrop = lateralSpeed * clamp(latStiffness * safeDt, 0, 1);
  const clampedLatDrop = clamp(desiredLatDrop, -maxLatAccel * safeDt * 1.85, maxLatAccel * safeDt * 1.85);
  lateralSpeed -= clampedLatDrop;

  // Re-stabilize naturally when straight and lifting throttle
  if (!input.handbrake && throttle < 0.25 && Math.abs(state.steerAngle) < 0.1 && Math.abs(lateralSpeed) > 0.08) {
    lateralSpeed *= Math.exp(-(2.4 + modeDriftAssist * 4.2) * safeDt);
  }

  // Reconstruct world velocity along PRE-YAW axes, then advance heading so real physical
  // slip angle develops as the chassis rotates relative to its momentum vector!
  state.vx = fx * forwardSpeed + rx * lateralSpeed;
  state.vz = fz * forwardSpeed + rz * lateralSpeed;

  state.heading += state.angularVel * safeDt;

  const nfx = -Math.sin(state.heading);
  const nfz = -Math.cos(state.heading);
  const nrx = Math.cos(state.heading);
  const nrz = -Math.sin(state.heading);

  forwardSpeed = state.vx * nfx + state.vz * nfz;
  lateralSpeed = state.vx * nrx + state.vz * nrz;

  state.x += state.vx * safeDt;
  state.z += state.vz * safeDt;

  state.speed = forwardSpeed;
  state.lateralSpeed = lateralSpeed;
  state.wheelSpinAngle += (forwardSpeed / Math.max(0.2, spec.wheelRadius)) * safeDt;

  // Drift detection & signed slip angle telemetry
  const totalSpeed = Math.hypot(forwardSpeed, lateralSpeed);
  const signedSlip = totalSpeed > 3.5 ? Math.atan2(lateralSpeed, Math.abs(forwardSpeed) + 0.5) : 0;
  state.signedSlipDeg = radToDeg(signedSlip);
  state.driftAngleDeg = Math.abs(state.signedSlipDeg);
  state.slipRatio = clamp(Math.abs(lateralSpeed) / Math.max(3, totalSpeed) + (input.handbrake && absForward > 4 ? 0.35 : 0), 0, 1);
  state.isDrifting = totalSpeed > 6.5 && (state.driftAngleDeg > 10.5 || (input.handbrake && absForward > 6.5));

  // Second-order spring-damper suspension (pitch squat/dive, body roll, subtle heave)
  const targetPitch = clamp(accelLong * -0.0052, -0.065, 0.065);
  const latAccelApprox = clamp(state.angularVel * forwardSpeed, -22, 22);
  const targetRoll = clamp(latAccelApprox * 0.0046, -0.085, 0.085);
  const targetHeave = totalSpeed > 1 ? Math.sin(state.wheelSpinAngle * 0.9) * Math.min(0.012, totalSpeed * 0.00025) : 0;

  const pitchAcc = (targetPitch - state.suspensionPitch) * derived.suspStiff - state.pitchVel * derived.suspDamp;
  state.pitchVel += pitchAcc * safeDt;
  state.suspensionPitch += state.pitchVel * safeDt;

  const rollAcc = (targetRoll - state.suspensionRoll) * derived.suspStiff - state.rollVel * derived.suspDamp;
  state.rollVel += rollAcc * safeDt;
  state.suspensionRoll += state.rollVel * safeDt;

  const heaveAcc = (targetHeave - state.suspensionHeave) * (derived.suspStiff * 1.4) - state.heaveVel * derived.suspDamp;
  state.heaveVel += heaveAcc * safeDt;
  state.suspensionHeave += state.heaveVel * safeDt;

  // Store outputs for visuals (brake lights, exhaust, skid smoke)
  state.throttleOut = throttle;
  state.brakeOut = brake > 0.05 || (input.handbrake && absForward > 1) ? 1 : 0;
  state.handbrakeOut = input.handbrake;
}
