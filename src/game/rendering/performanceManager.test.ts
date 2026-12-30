import assert from 'node:assert/strict';
import test from 'node:test';
import { VEHICLE_SPECS, getVehicleSpec } from '../../data/vehicles';
import { PerformanceManager } from './performanceManager';

test('shouldRenderFrame enforces FPS limit spacing and bypasses on unlimited/software GL', () => {
  const pm = new PerformanceManager(3);

  // Unlimited or software GL always renders
  assert.equal(pm.shouldRenderFrame(100, 0, false), true);
  assert.equal(pm.shouldRenderFrame(102, 30, true), true);

  // 30 FPS => ~33.33ms minimum interval
  assert.equal(pm.shouldRenderFrame(200, 30, false), true);
  assert.equal(pm.shouldRenderFrame(216, 30, false), false);
  assert.equal(pm.shouldRenderFrame(233, 30, false), true);

  // 60 FPS => ~16.66ms minimum interval (with 1.2ms VSync tolerance)
  assert.equal(pm.shouldRenderFrame(240, 60, false), false);
  assert.equal(pm.shouldRenderFrame(249, 60, false), true);
});

test('evaluateAutoTier downgrades after sustained low FPS and respects cooldown', () => {
  const pm = new PerformanceManager(3); // starts at 'high'
  assert.equal(pm.getActiveTier().tier, 'high');

  // Seed 20 slow frames (~20 FPS = 50ms)
  for (let i = 0; i < 20; i++) pm.recordFrame(0.05);
  assert.equal(pm.getAvgFps(), 20);

  // Short dip (< 2.2s) must not downgrade yet
  let changed = false;
  for (let i = 0; i < 3; i++) {
    if (pm.evaluateAutoTier(0.5, true, false, 60)) changed = true;
  }
  assert.equal(changed, false);
  assert.equal(pm.getActiveTier().tier, 'high');

  // Continuing low FPS crosses 2.2s threshold -> downgrades to 'medium'
  for (let i = 0; i < 3; i++) {
    if (pm.evaluateAutoTier(0.5, true, false, 60)) changed = true;
  }
  assert.equal(changed, true);
  assert.equal(pm.getActiveTier().tier, 'medium');

  // Immediate subsequent slow evaluations during 5.5s cooldown must NOT downgrade again
  let cooldownChanged = false;
  for (let i = 0; i < 6; i++) {
    if (pm.evaluateAutoTier(0.5, true, false, 60)) cooldownChanged = true;
  }
  assert.equal(cooldownChanged, false);
  assert.equal(pm.getActiveTier().tier, 'medium');

  // After cooldown expires, sustained slow FPS steps down again to 'low'
  let afterCooldownChanged = false;
  for (let i = 0; i < 12; i++) {
    if (pm.evaluateAutoTier(0.5, true, false, 60)) afterCooldownChanged = true;
  }
  assert.equal(afterCooldownChanged, true);
  assert.equal(pm.getActiveTier().tier, 'low');
});

test('evaluateAutoTier upgrades only after sustained high FPS', () => {
  const pm = new PerformanceManager(1); // starts at 'low'
  for (let i = 0; i < 25; i++) pm.recordFrame(1 / 90);
  assert.ok(pm.getAvgFps() > 60);

  let changed = false;
  // ~4.5s needed to upgrade
  for (let i = 0; i < 8; i++) {
    if (pm.evaluateAutoTier(0.5, true, false, 60)) changed = true;
  }
  assert.equal(changed, false);

  for (let i = 0; i < 3; i++) {
    if (pm.evaluateAutoTier(0.5, true, false, 60)) changed = true;
  }
  assert.equal(changed, true);
  assert.equal(pm.getActiveTier().tier, 'medium');
});

test('evaluateAutoTier does nothing on software GL or when disabled', () => {
  const pm = new PerformanceManager(3);
  for (let i = 0; i < 25; i++) pm.recordFrame(0.1);
  for (let i = 0; i < 20; i++) {
    assert.equal(pm.evaluateAutoTier(0.5, true, true, 60), false);
    assert.equal(pm.evaluateAutoTier(0.5, false, false, 60), false);
  }
  assert.equal(pm.getActiveTier().tier, 'high');
});

test('setTierFromPreset maps all 7 presets properly', () => {
  const pm = new PerformanceManager(3);
  pm.setTierFromPreset('potato');
  assert.equal(pm.getActiveTier().tier, 'potato');
  pm.setTierFromPreset('low');
  assert.equal(pm.getActiveTier().tier, 'low');
  pm.setTierFromPreset('medium');
  assert.equal(pm.getActiveTier().tier, 'medium');
  pm.setTierFromPreset('high');
  assert.equal(pm.getActiveTier().tier, 'high');
  pm.setTierFromPreset('ultra');
  assert.equal(pm.getActiveTier().tier, 'ultra');
  pm.setTierFromPreset('extreme');
  assert.equal(pm.getActiveTier().tier, 'ultra');
  pm.setTierFromPreset('auto');
  assert.equal(pm.getActiveTier().tier, 'high');
});

test('20-vehicle roster maintains unique IDs, distinct classes, and economy prices', () => {
  assert.equal(VEHICLE_SPECS.length, 20);
  const ids = new Set(VEHICLE_SPECS.map((v) => v.id));
  assert.equal(ids.size, 20);

  const monster = getVehicleSpec('titan_crusher_mt');
  const bus = getVehicleSpec('metroline_city_bus');
  const muscle = getVehicleSpec('apex_v8_muscle');
  const hyper = getVehicleSpec('valkyrie_zero_h');

  assert.equal(muscle.price, 3800);
  assert.equal(hyper.price, 18500);

  assert.ok(bus.massKg > monster.massKg && monster.massKg > muscle.massKg && muscle.massKg > hyper.massKg);
  assert.ok(monster.wheelRadius > bus.wheelRadius && bus.wheelRadius > muscle.wheelRadius);
  assert.ok(hyper.maxSpeedKmh > muscle.maxSpeedKmh && muscle.maxSpeedKmh > bus.maxSpeedKmh);
  assert.ok(hyper.gearRatios.length >= 6);
  assert.ok(bus.gearRatios.length >= 4);
  assert.equal(monster.category, 'monster_truck');
  assert.equal(bus.category, 'bus');
});
