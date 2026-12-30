import { clamp } from '../core/math';
import type { WorldBoxCollider } from '../core/types';

export interface CollisionResult {
  collided: boolean;
  impactForce: number;
  normalX: number;
  normalZ: number;
  kind?: WorldBoxCollider['kind'] | 'boundary' | 'vehicle';
}

export function resolveCircleVsWorld(
  entity: { x: number; z: number; vx: number; vz: number },
  radius: number,
  colliders: WorldBoxCollider[],
  worldHalfSize: number
): CollisionResult {
  let collided = false;
  let maxImpact = 0;
  let outNx = 0;
  let outNz = 0;
  let hitKind: CollisionResult['kind'];

  // World perimeter boundary
  const limit = worldHalfSize - radius;
  if (entity.x < -limit) {
    entity.x = -limit;
    if (entity.vx < 0) {
      maxImpact = Math.max(maxImpact, -entity.vx);
      entity.vx = -entity.vx * 0.35;
      entity.vz *= 0.88;
    }
    collided = true;
    outNx = 1;
    outNz = 0;
    hitKind = 'boundary';
  } else if (entity.x > limit) {
    entity.x = limit;
    if (entity.vx > 0) {
      maxImpact = Math.max(maxImpact, entity.vx);
      entity.vx = -entity.vx * 0.35;
      entity.vz *= 0.88;
    }
    collided = true;
    outNx = -1;
    outNz = 0;
    hitKind = 'boundary';
  }

  if (entity.z < -limit) {
    entity.z = -limit;
    if (entity.vz < 0) {
      maxImpact = Math.max(maxImpact, -entity.vz);
      entity.vz = -entity.vz * 0.35;
      entity.vx *= 0.88;
    }
    collided = true;
    outNx = 0;
    outNz = 1;
    hitKind = 'boundary';
  } else if (entity.z > limit) {
    entity.z = limit;
    if (entity.vz > 0) {
      maxImpact = Math.max(maxImpact, entity.vz);
      entity.vz = -entity.vz * 0.35;
      entity.vx *= 0.88;
    }
    collided = true;
    outNx = 0;
    outNz = -1;
    hitKind = 'boundary';
  }

  // Axis-aligned building & barrier boxes
  for (let i = 0; i < colliders.length; i++) {
    const box = colliders[i];
    const closestX = clamp(entity.x, box.minX, box.maxX);
    const closestZ = clamp(entity.z, box.minZ, box.maxZ);
    const dx = entity.x - closestX;
    const dz = entity.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      let nx = 0;
      let nz = 0;
      let overlap = 0;

      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        nx = dx / dist;
        nz = dz / dist;
        overlap = radius - dist;
      } else {
        // Inside box center fallback: push out along nearest face
        const dLeft = Math.abs(entity.x - box.minX);
        const dRight = Math.abs(box.maxX - entity.x);
        const dTop = Math.abs(entity.z - box.minZ);
        const dBot = Math.abs(box.maxZ - entity.z);
        const minD = Math.min(dLeft, dRight, dTop, dBot);
        if (minD === dLeft) {
          nx = -1;
          overlap = dLeft + radius;
        } else if (minD === dRight) {
          nx = 1;
          overlap = dRight + radius;
        } else if (minD === dTop) {
          nz = -1;
          overlap = dTop + radius;
        } else {
          nz = 1;
          overlap = dBot + radius;
        }
      }

      entity.x += nx * overlap;
      entity.z += nz * overlap;

      const vn = entity.vx * nx + entity.vz * nz;
      if (vn < 0) {
        const impact = -vn;
        maxImpact = Math.max(maxImpact, impact);
        const restitution = 0.28;
        entity.vx -= (1 + restitution) * vn * nx;
        entity.vz -= (1 + restitution) * vn * nz;
        // Slight wall scrape friction
        const tx = -nz;
        const tz = nx;
        const vt = entity.vx * tx + entity.vz * tz;
        entity.vx -= vt * 0.14 * tx;
        entity.vz -= vt * 0.14 * tz;
      }

      collided = true;
      outNx = nx;
      outNz = nz;
      hitKind = box.kind;
    }
  }

  return {
    collided,
    impactForce: maxImpact,
    normalX: outNx,
    normalZ: outNz,
    kind: hitKind,
  };
}

export function resolveVehiclePairCollision(
  a: { x: number; z: number; vx: number; vz: number },
  radA: number,
  massA: number,
  b: { x: number; z: number; vx: number; vz: number },
  radB: number,
  massB: number
): CollisionResult {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  const minDist = radA + radB;
  const distSq = dx * dx + dz * dz;
  if (distSq >= minDist * minDist || distSq < 0.00001) {
    return { collided: false, impactForce: 0, normalX: 0, normalZ: 0 };
  }

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const nz = dz / dist;
  const overlap = minDist - dist;
  const totalMass = massA + massB;
  const shareA = massB / totalMass;
  const shareB = massA / totalMass;

  a.x += nx * overlap * shareA;
  a.z += nz * overlap * shareA;
  b.x -= nx * overlap * shareB;
  b.z -= nz * overlap * shareB;

  const rvx = a.vx - b.vx;
  const rvz = a.vz - b.vz;
  const velAlongNormal = rvx * nx + rvz * nz;
  if (velAlongNormal > 0) {
    return { collided: true, impactForce: 0, normalX: nx, normalZ: nz, kind: 'vehicle' };
  }

  const restitution = 0.35;
  const impulse = (-(1 + restitution) * velAlongNormal) / (1 / massA + 1 / massB);
  a.vx += (impulse / massA) * nx;
  a.vz += (impulse / massA) * nz;
  b.vx -= (impulse / massB) * nx;
  b.vz -= (impulse / massB) * nz;

  return {
    collided: true,
    impactForce: Math.abs(velAlongNormal),
    normalX: nx,
    normalZ: nz,
    kind: 'vehicle',
  };
}
