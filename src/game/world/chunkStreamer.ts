import * as THREE from 'three';
import { CHUNK_SIZE } from '../../data/worldData';

export interface WorldChunk {
  key: string;
  cx: number;
  cz: number;
  centerX: number;
  centerZ: number;
  group: THREE.Group;
  detailGroup: THREE.Group; // Extra props hidden beyond mid-distance LOD
  alwaysVisible?: boolean;
}

export class ChunkStreamer {
  private readonly chunks = new Map<string, WorldChunk>();
  private readonly root: THREE.Group;
  private activeCount = 0;

  constructor(root: THREE.Group) {
    this.root = root;
  }

  public static keyFor(x: number, z: number): string {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    return `${cx},${cz}`;
  }

  public getOrCreateChunk(x: number, z: number): WorldChunk {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const key = `${cx},${cz}`;
    const existing = this.chunks.get(key);
    if (existing) return existing;

    const group = new THREE.Group();
    group.name = `chunk_${key}`;
    const detailGroup = new THREE.Group();
    detailGroup.name = `chunk_detail_${key}`;
    group.add(detailGroup);
    this.root.add(group);

    const chunk: WorldChunk = {
      key,
      cx,
      cz,
      centerX: (cx + 0.5) * CHUNK_SIZE,
      centerZ: (cz + 0.5) * CHUNK_SIZE,
      group,
      detailGroup,
    };
    this.chunks.set(key, chunk);
    return chunk;
  }

  public markAlwaysVisible(key: string): void {
    const c = this.chunks.get(key);
    if (c) c.alwaysVisible = true;
  }

  // Distance-based streaming & LOD update (zero stutter, zero loading screens!)
  public update(playerX: number, playerZ: number, viewDistance: number): { active: number; total: number } {
    const fullRadius = viewDistance + CHUNK_SIZE * 0.72;
    const detailRadius = Math.max(240, viewDistance * 0.65) + CHUNK_SIZE * 0.45;
    let active = 0;

    for (const chunk of this.chunks.values()) {
      const dist = Math.hypot(chunk.centerX - playerX, chunk.centerZ - playerZ);
      const visible = chunk.alwaysVisible || dist <= fullRadius;
      chunk.group.visible = visible;
      if (visible) {
        active += 1;
        chunk.detailGroup.visible = chunk.alwaysVisible || dist <= detailRadius;
      }
    }

    this.activeCount = active;
    return { active, total: this.chunks.size };
  }

  public getStats(): { active: number; total: number } {
    return { active: this.activeCount, total: this.chunks.size };
  }

  public getAllChunks(): WorldChunk[] {
    return Array.from(this.chunks.values());
  }
}
