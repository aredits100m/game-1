import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultUpgrades, getVehicleSpec } from '../../data/vehicles';
import { createInitialVehicleState, getWeatherGripMultiplier, stepVehiclePhysics } from './vehiclePhysics';
import { resolveCircleVsWorld, resolveVehiclePairCollision } from './collisionWorld';
import type { ControlSettings, InputState } from '../core/types';

const defaultControls: ControlSettings = {
  drivingMode: 'sport',
  transmission: 'auto',
  absEnabled: true,
  tcsEnabled: true,
  escEnabled: true,
  steerSensitivity: 1,
  touchLayout: 'right',
  touchSteeringType: 'buttons',
  touchButtonScale: 1,
  touchOpacity: 0.8,
  cameraDistance: 1,
  showTouchControls: 'auto',
};

const emptyInput: InputState = {
  throttle: 0,
  brake: 0,
  steer: 0,
  handbrake: false,
  horn: false,
  cameraJustPressed: false,
  pauseJustPressed: false,
  shiftUpJustPressed: false,
  shiftDownJustPressed: false,
  interactJustPressed: false,
  resetJustPressed: false,
  mapJustPressed: false,
  phoneJustPressed: false,
  muteJustPressed: false,
};

test('vehicle accelerates forward and moves north (-Z) when throttle is held', () => {
  const spec = getVehicleSpec('solaris_gt');
  const upgrades = createDefaultUpgrades();
  const state = createInitialVehicleState(0, 30, 0);
  const input: InputState = { ...emptyInput, throttle: 1 };

  for (let i = 0; i < 120; i++) {
    stepVehiclePhysics(state, spec, upgrades, input, defaultControls, 'clear', 1 / 60);
  }

  assert.ok(state.speed > 15, `expected speed > 15 m/s, got ${state.speed}`);
  assert.ok(state.z < 20, `expected car to move north (-Z), got z=${state.z}`);
  assert.ok(state.wheelSpinAngle > 5, 'expected wheels to spin');
  assert.ok(state.rpm > spec.idleRpm, 'expected RPM above idle');
});

test('steering left turns heading positive and shifts trajectory west (-X)', () => {
  const spec = getVehicleSpec('solaris_gt');
  const upgrades = createDefaultUpgrades();
  const state = createInitialVehicleState(0, 0, 0);

  for (let i = 0; i < 60; i++) {
    stepVehiclePhysics(state, spec, upgrades, { ...emptyInput, throttle: 1 }, defaultControls, 'clear', 1 / 60);
  }
  const headingBefore = state.heading;
  for (let i = 0; i < 45; i++) {
    stepVehiclePhysics(state, spec, upgrades, { ...emptyInput, throttle: 0.8, steer: -1 }, defaultControls, 'clear', 1 / 60);
  }
  assert.ok(state.heading > headingBefore + 0.15, `expected left turn heading increase, got ${state.heading}`);
  assert.ok(state.x < -1, `expected car to steer left (-X), got x=${state.x}`);
});

test('braking reduces speed and holding brake from rest reverses', () => {
  const spec = getVehicleSpec('solaris_gt');
  const upgrades = createDefaultUpgrades();
  const state = createInitialVehicleState(0, 0, 0);

  for (let i = 0; i < 60; i++) {
    stepVehiclePhysics(state, spec, upgrades, { ...emptyInput, throttle: 1 }, defaultControls, 'clear', 1 / 60);
  }
  const fastSpeed = state.speed;
  for (let i = 0; i < 40; i++) {
    stepVehiclePhysics(state, spec, upgrades, { ...emptyInput, brake: 1 }, defaultControls, 'clear', 1 / 60);
  }
  assert.ok(state.speed < fastSpeed * 0.5, 'expected braking to slow vehicle significantly');

  const stopped = createInitialVehicleState(0, 0, 0);
  for (let i = 0; i < 60; i++) {
    stepVehiclePhysics(stopped, spec, upgrades, { ...emptyInput, brake: 1 }, defaultControls, 'clear', 1 / 60);
  }
  assert.equal(stopped.gear, -1);
  assert.ok(stopped.speed < -2, 'expected vehicle to reverse');
});

test('weather reduces tire grip monotonically from clear to rain to snow', () => {
  assert.ok(getWeatherGripMultiplier('clear') > getWeatherGripMultiplier('rain'));
  assert.ok(getWeatherGripMultiplier('rain') > getWeatherGripMultiplier('heavy_rain'));
  assert.ok(getWeatherGripMultiplier('heavy_rain') > getWeatherGripMultiplier('snow'));
});

test('circle-vs-AABB world collision pushes car out and applies impulse', () => {
  const entity = { x: -1.2, z: 0, vx: 20, vz: 0 };
  const result = resolveCircleVsWorld(
    entity,
    1.8,
    [{ id: 'wall', minX: 0, maxX: 10, minZ: -10, maxZ: 10, height: 10, kind: 'building' }],
    300
  );
  assert.equal(result.collided, true);
  assert.ok(entity.x <= -1.79, `expected entity pushed outside wall, got x=${entity.x}`);
  assert.ok(entity.vx < 0, 'expected velocity reflection away from wall');
  assert.ok(result.impactForce > 15);
});

test('vehicle pair collision separates overlapping cars', () => {
  const a = { x: 0, z: 0, vx: 15, vz: 0 };
  const b = { x: 2.0, z: 0, vx: 0, vz: 0 };
  const res = resolveVehiclePairCollision(a, 1.5, 1400, b, 1.5, 1400);
  assert.equal(res.collided, true);
  assert.ok(Math.abs(b.x - a.x) >= 2.99, 'expected vehicles separated to sum of radii');
  assert.ok(b.vx > 0, 'expected struck vehicle to receive impulse');
});
