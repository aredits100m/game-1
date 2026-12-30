import { getUpgradeCost, UPGRADE_CATEGORIES } from '../../data/economyData';
import { createDefaultCustomization, createDefaultUpgrades, getVehicleSpec } from '../../data/vehicles';
import type { PlayerSaveData, UpgradeKey, VehicleCustomization } from '../core/types';

export interface EconomyResult {
  ok: boolean;
  reason?: string;
  save: PlayerSaveData;
}

export function purchaseVehicle(save: PlayerSaveData, vehicleId: string): EconomyResult {
  const spec = getVehicleSpec(vehicleId);
  if (!spec || spec.id !== vehicleId) {
    return { ok: false, reason: 'Vehicle not found in catalog.', save };
  }
  if (save.ownedVehicles[vehicleId]) {
    return { ok: false, reason: 'You already own this vehicle.', save };
  }
  if (!Number.isFinite(spec.price) || spec.price < 0) {
    return { ok: false, reason: 'Invalid vehicle price.', save };
  }
  if (save.profile.coins < spec.price) {
    return {
      ok: false,
      reason: `Need ${(spec.price - save.profile.coins).toLocaleString()} more Velocity Coins.`,
      save,
    };
  }

  const nextSave: PlayerSaveData = {
    ...save,
    profile: {
      ...save.profile,
      coins: save.profile.coins - spec.price,
    },
    selectedVehicleId: vehicleId,
    ownedVehicles: {
      ...save.ownedVehicles,
      [vehicleId]: {
        vehicleId,
        customization: createDefaultCustomization(spec.defaultColor),
        upgrades: createDefaultUpgrades(),
        purchasedAt: Date.now(),
        distanceKm: 0,
      },
    },
    lastSavedAt: Date.now(),
  };

  return { ok: true, save: nextSave };
}

export function sellVehicle(save: PlayerSaveData, vehicleId: string): EconomyResult {
  const owned = save.ownedVehicles[vehicleId];
  if (!owned) {
    return { ok: false, reason: 'You do not own this vehicle.', save };
  }
  const ownedCount = Object.keys(save.ownedVehicles).length;
  if (ownedCount <= 1) {
    return { ok: false, reason: 'Cannot sell your last remaining vehicle.', save };
  }
  const spec = getVehicleSpec(vehicleId);
  if (spec.price === 0) {
    return { ok: false, reason: 'Starter vehicle cannot be sold.', save };
  }
  const refund = Math.round(spec.price * 0.65);
  const nextOwned = { ...save.ownedVehicles };
  delete nextOwned[vehicleId];
  const nextSelected = save.selectedVehicleId === vehicleId ? Object.keys(nextOwned)[0] : save.selectedVehicleId;

  return {
    ok: true,
    save: {
      ...save,
      profile: {
        ...save.profile,
        coins: save.profile.coins + refund,
      },
      selectedVehicleId: nextSelected,
      ownedVehicles: nextOwned,
      lastSavedAt: Date.now(),
    },
  };
}

export function purchaseUpgrade(save: PlayerSaveData, vehicleId: string, key: UpgradeKey): EconomyResult {
  const owned = save.ownedVehicles[vehicleId];
  if (!owned) {
    return { ok: false, reason: 'Vehicle is not owned.', save };
  }
  const def = UPGRADE_CATEGORIES.find((c) => c.key === key);
  if (!def) {
    return { ok: false, reason: 'Unknown upgrade category.', save };
  }
  const currentLvl = owned.upgrades[key] ?? 0;
  if (currentLvl >= def.maxLevel) {
    return { ok: false, reason: `${def.label} is already maxed out.`, save };
  }
  const cost = getUpgradeCost(key, currentLvl);
  if (save.profile.coins < cost) {
    return { ok: false, reason: `Need ${(cost - save.profile.coins).toLocaleString()} more Velocity Coins.`, save };
  }

  return {
    ok: true,
    save: {
      ...save,
      profile: {
        ...save.profile,
        coins: save.profile.coins - cost,
      },
      ownedVehicles: {
        ...save.ownedVehicles,
        [vehicleId]: {
          ...owned,
          upgrades: {
            ...owned.upgrades,
            [key]: currentLvl + 1,
          },
        },
      },
      lastSavedAt: Date.now(),
    },
  };
}

export function applyCustomization(
  save: PlayerSaveData,
  vehicleId: string,
  partial: Partial<VehicleCustomization>
): EconomyResult {
  const owned = save.ownedVehicles[vehicleId];
  if (!owned) {
    return { ok: false, reason: 'Vehicle is not owned.', save };
  }
  return {
    ok: true,
    save: {
      ...save,
      ownedVehicles: {
        ...save.ownedVehicles,
        [vehicleId]: {
          ...owned,
          customization: {
            ...owned.customization,
            ...partial,
          },
        },
      },
      lastSavedAt: Date.now(),
    },
  };
}

export function awardCoinsAndXp(save: PlayerSaveData, coins: number, xp: number): PlayerSaveData {
  const safeCoins = Math.max(0, Math.round(coins));
  const safeXp = Math.max(0, Math.round(xp));
  const totalXp = save.profile.xp + safeXp;
  const level = Math.floor(totalXp / 500) + 1;
  return {
    ...save,
    profile: {
      ...save.profile,
      coins: save.profile.coins + safeCoins,
      xp: totalXp,
      level,
    },
    lastSavedAt: Date.now(),
  };
}

export function calculateRaceReward(baseCoins: number, position: number, mode: 'street' | 'circuit' | 'drag' | 'drift' | 'time_trial', driftScore = 0): number {
  if (mode === 'drift') {
    const mult = clampNum(driftScore / 2500, 0.35, 1.5);
    return Math.round(baseCoins * mult);
  }
  const posMult = position === 1 ? 1.0 : position === 2 ? 0.65 : position === 3 ? 0.45 : 0.25;
  return Math.round(baseCoins * posMult);
}

function clampNum(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
