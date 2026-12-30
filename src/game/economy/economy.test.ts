import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSaveData, validateAndMigrateSave } from '../saves/saveManager';
import { applyCustomization, awardCoinsAndXp, purchaseUpgrade, purchaseVehicle, sellVehicle } from './economy';
import { getUpgradeCost } from '../../data/economyData';

test('economy allows purchasing affordable vehicle and rejects duplicate or unaffordable purchase', () => {
  const save = createDefaultSaveData(); // starts with 6500 coins
  const okBuy = purchaseVehicle(save, 'apex_v8_muscle'); // 3800
  assert.equal(okBuy.ok, true);
  assert.equal(okBuy.save.profile.coins, 2700);
  assert.ok(okBuy.save.ownedVehicles['apex_v8_muscle']);
  assert.equal(okBuy.save.selectedVehicleId, 'apex_v8_muscle');

  const dupBuy = purchaseVehicle(okBuy.save, 'apex_v8_muscle');
  assert.equal(dupBuy.ok, false);

  const tooExpensive = purchaseVehicle(okBuy.save, 'valkyrie_zero_h'); // 18500
  assert.equal(tooExpensive.ok, false);
  assert.equal(tooExpensive.save.profile.coins, 2700);
});

test('economy prevents selling last vehicle or starter vehicle', () => {
  const save = createDefaultSaveData();
  assert.equal(sellVehicle(save, 'solaris_gt').ok, false);

  const bought = purchaseVehicle(save, 'apex_v8_muscle');
  assert.equal(sellVehicle(bought.save, 'solaris_gt').ok, false);
  const sold = sellVehicle(bought.save, 'apex_v8_muscle');
  assert.equal(sold.ok, true);
  assert.equal(sold.save.ownedVehicles['apex_v8_muscle'], undefined);
  assert.ok(sold.save.profile.coins > bought.save.profile.coins);
});

test('economy handles upgrade progression and customization cleanly', () => {
  const save = createDefaultSaveData();
  const cost = getUpgradeCost('engine', 0);
  const up = purchaseUpgrade(save, 'solaris_gt', 'engine');
  assert.equal(up.ok, true);
  assert.equal(up.save.ownedVehicles['solaris_gt'].upgrades.engine, 1);
  assert.equal(up.save.profile.coins, save.profile.coins - cost);

  const custom = applyCustomization(up.save, 'solaris_gt', { paintColor: '#0284c7', spoiler: 'gt_wing' });
  assert.equal(custom.ok, true);
  assert.equal(custom.save.ownedVehicles['solaris_gt'].customization.paintColor, '#0284c7');
  assert.equal(custom.save.ownedVehicles['solaris_gt'].customization.spoiler, 'gt_wing');
});

test('awardCoinsAndXp levels up player and validateAndMigrateSave recovers corrupted data', () => {
  const save = createDefaultSaveData();
  const leveled = awardCoinsAndXp(save, 1200, 1100);
  assert.equal(leveled.profile.coins, save.profile.coins + 1200);
  assert.equal(leveled.profile.level, 3);

  const recovered = validateAndMigrateSave({ profile: { coins: -999 } });
  assert.ok(recovered.profile.coins >= 0);
  assert.ok(recovered.ownedVehicles[recovered.selectedVehicleId]);
});
