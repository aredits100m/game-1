import * as THREE from 'three';

export class GpsGuide {
  public readonly group = new THREE.Group();
  private readonly lineGeo: THREE.BufferGeometry;
  private readonly lineMat: THREE.LineBasicMaterial;
  private readonly line: THREE.Line;
  private readonly beacon: THREE.Mesh;
  private readonly beaconMat: THREE.MeshBasicMaterial;
  private readonly ring: THREE.Mesh;
  private readonly ringMat: THREE.MeshBasicMaterial;
  private readonly positions = new Float32Array(128 * 3);

  constructor() {
    this.lineGeo = new THREE.BufferGeometry();
    this.lineGeo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.lineGeo.setDrawRange(0, 0);
    this.lineMat = new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.9,
      depthTest: true,
    });
    this.line = new THREE.Line(this.lineGeo, this.lineMat);
    this.line.frustumCulled = false;

    const beaconGeo = new THREE.CylinderGeometry(0.45, 0.95, 58, 12, 1, true);
    this.beaconMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.beacon = new THREE.Mesh(beaconGeo, this.beaconMat);
    this.beacon.visible = false;

    const ringGeo = new THREE.RingGeometry(4.2, 5.4, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.ring = new THREE.Mesh(ringGeo, this.ringMat);
    this.ring.visible = false;

    this.group.add(this.line, this.beacon, this.ring);
  }

  public update(route: { x: number; z: number }[], time: number): void {
    if (route.length < 2) {
      this.lineGeo.setDrawRange(0, 0);
      this.beacon.visible = false;
      this.ring.visible = false;
      return;
    }

    const count = Math.min(route.length, 128);
    for (let i = 0; i < count; i++) {
      this.positions[i * 3] = route[i].x;
      this.positions[i * 3 + 1] = 0.24;
      this.positions[i * 3 + 2] = route[i].z;
    }
    const attr = this.lineGeo.getAttribute('position') as THREE.BufferAttribute;
    attr.needsUpdate = true;
    this.lineGeo.setDrawRange(0, count);

    const dest = route[route.length - 1];
    this.beacon.visible = true;
    this.beacon.position.set(dest.x, 29, dest.z);
    this.beaconMat.opacity = 0.2 + Math.sin(time * 2.8) * 0.08;

    this.ring.visible = true;
    this.ring.position.set(dest.x, 0.16, dest.z);
    const pulse = 1 + Math.sin(time * 3.5) * 0.08;
    this.ring.scale.set(pulse, 1, pulse);
  }

  public dispose(): void {
    this.lineGeo.dispose();
    this.lineMat.dispose();
    this.beacon.geometry.dispose();
    this.beaconMat.dispose();
    this.ring.geometry.dispose();
    this.ringMat.dispose();
  }
}
