import * as THREE from 'three';

interface SkidEntry {
  active: boolean;
  life: number;
}

/**
 * Zero-GC pooled persistent tire skid / rubber / gravel / sand mark renderer.
 * Draws angled planar tread marks directly beneath rear tires (and front tires under heavy braking).
 */
export class SkidMarkSystem {
  public readonly mesh: THREE.InstancedMesh;
  private readonly maxMarks: number;
  private readonly entries: SkidEntry[] = [];
  private cursor = 0;
  private readonly dummy = new THREE.Object3D();
  private readonly color = new THREE.Color();

  constructor(scene: THREE.Scene, maxMarks = 520) {
    this.maxMarks = maxMarks;
    const geo = new THREE.PlaneGeometry(0.32, 0.85);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, maxMarks);
    this.mesh.frustumCulled = false;
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(maxMarks * 3), 3);

    for (let i = 0; i < maxMarks; i++) {
      this.entries.push({ active: false, life: 0 });
      this.dummy.position.set(0, -100, 0);
      this.dummy.scale.setScalar(0.01);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.color.setHex(0x111317);
      this.mesh.setColorAt(i, this.color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
  }

  public stamp(x: number, z: number, heading: number, surface: string, intensity: number): void {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxMarks;
    this.entries[idx] = { active: true, life: 1.0 };

    const s = Math.max(0.75, Math.min(1.45, 0.8 + intensity * 0.6));
    this.dummy.position.set(x, 0.085, z);
    this.dummy.rotation.set(0, heading, 0);
    this.dummy.scale.set(s, 1, 1.0 + intensity * 0.45);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(idx, this.dummy.matrix);

    if (surface === 'sand') {
      this.color.setHex(0x7d5d33);
    } else if (surface === 'dirt' || surface === 'gravel' || surface === 'mud') {
      this.color.setHex(0x3f2f21);
    } else if (surface === 'wet_asphalt') {
      this.color.setHex(0x0a0c10);
    } else {
      this.color.setHex(0x111216);
    }
    this.mesh.setColorAt(idx, this.color);
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public clear(): void {
    for (let i = 0; i < this.maxMarks; i++) {
      this.entries[i].active = false;
      this.dummy.position.set(0, -100, 0);
      this.dummy.scale.setScalar(0.01);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.removeFromParent();
  }
}
