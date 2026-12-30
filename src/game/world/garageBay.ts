import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

let rectAreaInitDone = false;

export interface DetailedGarageBay {
  group: THREE.Group;
  setAccent: (hex: string, floorHex?: string) => void;
  dispose: () => void;
}

export function buildDetailedGarageBay(
  originX: number,
  originY: number,
  originZ: number,
  accentHex: string,
  floorHex: string,
  isSoftwareGl: boolean,
  variant: 'garage' | 'showroom' = 'garage'
): DetailedGarageBay {
  if (!isSoftwareGl && !rectAreaInitDone) {
    RectAreaLightUniformsLib.init();
    rectAreaInitDone = true;
  }

  const group = new THREE.Group();
  group.position.set(originX, originY, originZ);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Procedural brushed concrete studio floor texture with subtle joint lines & wear
  const fc = document.createElement('canvas');
  fc.width = 512;
  fc.height = 512;
  const fctx = fc.getContext('2d')!;
  fctx.fillStyle = floorHex;
  fctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const shade = 26 + Math.floor(Math.random() * 24);
    fctx.fillStyle = `rgba(${shade},${shade + 4},${shade + 10},0.16)`;
    fctx.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 6, 3 + Math.random() * 6);
  }
  fctx.strokeStyle = 'rgba(255,255,255,0.06)';
  fctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    fctx.beginPath();
    fctx.moveTo(i, 0);
    fctx.lineTo(i, 512);
    fctx.stroke();
    fctx.beginPath();
    fctx.moveTo(0, i);
    fctx.lineTo(512, i);
    fctx.stroke();
  }
  const floorTex = track(new THREE.CanvasTexture(fc));
  floorTex.colorSpace = THREE.SRGBColorSpace;
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(5, 4);

  const accentMat = track(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );

  // 1. Expansive concrete studio floor with clearcoat automotive sheen
  const floorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map: floorTex,
      roughness: 0.2,
      metalness: 0.28,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    })
  );
  const floor = new THREE.Mesh(track(new THREE.BoxGeometry(46, 0.2, 36)), floorMat);
  floor.position.y = -0.1;
  floor.receiveShadow = true;
  group.add(floor);

  // Painted parking bay lines around the central hydraulic turntable
  const lineMat = track(new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.42 }));
  const lineSideGeo = track(new THREE.PlaneGeometry(0.14, 7.6));
  for (const lx of [-13.5, -7.5, 7.5, 13.5]) {
    const lm = new THREE.Mesh(lineSideGeo, lineMat);
    lm.rotation.x = -Math.PI / 2;
    lm.position.set(lx, 0.015, -10.5);
    group.add(lm);
  }

  // 2. Center Hydraulic Vehicle Display Turntable
  const discMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.14,
      metalness: 0.78,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    })
  );
  const disc = new THREE.Mesh(track(new THREE.CylinderGeometry(4.4, 4.7, 0.14, 48)), discMat);
  disc.position.y = 0.07;
  disc.receiveShadow = true;
  group.add(disc);

  const rimRing = new THREE.Mesh(track(new THREE.RingGeometry(4.36, 4.56, 64)), accentMat);
  rimRing.rotation.x = -Math.PI / 2;
  rimRing.position.y = 0.148;
  group.add(rimRing);

  // 3. Modern Architectural Walls & Structural Columns
  const wallMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.62, metalness: 0.22 }));
  const ribMat = track(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.48, metalness: 0.46 }));
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: variant === 'showroom' ? 0xbae6fd : 0x334155,
      emissive: variant === 'showroom' ? 0x0284c7 : 0x0f172a,
      emissiveIntensity: variant === 'showroom' ? 0.22 : 0.08,
      roughness: 0.08,
      metalness: 0.3,
      transparent: true,
      opacity: 0.52,
    })
  );

  // Back wall
  const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(46, 11.5, 0.8)), wallMat);
  backWall.position.set(0, 5.75, -17.6);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Front glass entrance wall framing giant steel rolling garage door
  const frontTop = new THREE.Mesh(track(new THREE.BoxGeometry(46, 3.8, 0.8)), wallMat);
  frontTop.position.set(0, 9.6, 17.6);
  const doorMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 }));
  const rollingDoor = new THREE.Mesh(track(new THREE.BoxGeometry(10.8, 5.8, 0.45)), doorMat);
  rollingDoor.position.set(0, 2.9, 17.5);
  // Horizontal steel slats on garage door
  const slatGeo = track(new THREE.BoxGeometry(10.9, 0.1, 0.52));
  for (let sy = 0.6; sy <= 5.4; sy += 0.6) {
    const slat = new THREE.Mesh(slatGeo, ribMat);
    slat.position.set(0, sy, 17.5);
    group.add(slat);
  }
  const doorFrameGlow = new THREE.Mesh(track(new THREE.BoxGeometry(11.4, 0.22, 0.6)), accentMat);
  doorFrameGlow.position.set(0, 5.95, 17.3);
  group.add(frontTop, rollingDoor, doorFrameGlow);

  // Large panoramic side glass curtain windows + dark steel mullions
  const sideGlassGeo = track(new THREE.PlaneGeometry(34, 7.6));
  const leftGlass = new THREE.Mesh(sideGlassGeo, glassMat);
  leftGlass.rotation.y = Math.PI / 2;
  leftGlass.position.set(-22.5, 5.1, 0);
  const rightGlass = leftGlass.clone();
  rightGlass.rotation.y = -Math.PI / 2;
  rightGlass.position.x = 22.5;
  group.add(leftGlass, rightGlass);

  // Ribbed architectural columns along walls
  const colGeo = track(new THREE.BoxGeometry(0.95, 11.5, 1.1));
  for (let cx = -21; cx <= 21; cx += 7) {
    const colBack = new THREE.Mesh(colGeo, ribMat);
    colBack.position.set(cx, 5.75, -17.0);
    group.add(colBack);
  }
  for (let cz = -12; cz <= 12; cz += 8) {
    const colL = new THREE.Mesh(colGeo, ribMat);
    colL.position.set(-22.4, 5.75, cz);
    const colR = colL.clone();
    colR.position.x = 22.4;
    group.add(colL, colR);
  }

  // 4. Ceiling Structural Trusses & Glowing Linear LED Light Strips
  const ceiling = new THREE.Mesh(track(new THREE.BoxGeometry(46, 0.5, 36)), wallMat);
  ceiling.position.y = 11.4;
  group.add(ceiling);

  const ledMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xeef6ff, emissiveIntensity: 2.2, roughness: 0.1 })
  );
  const ledStripGeo = track(new THREE.BoxGeometry(20, 0.16, 0.55));
  for (const lz of [-8.5, -2.8, 2.8, 8.5]) {
    const strip = new THREE.Mesh(ledStripGeo, ledMat);
    strip.position.set(0, 10.65, lz);
    group.add(strip);
    const truss = new THREE.Mesh(track(new THREE.BoxGeometry(44, 0.42, 0.4)), ribMat);
    truss.position.set(0, 10.95, lz);
    group.add(truss);
  }
  // Accent LED cove strips flanking back wall
  const backGlow = new THREE.Mesh(track(new THREE.BoxGeometry(28, 0.28, 0.25)), accentMat);
  backGlow.position.set(0, 7.6, -16.95);
  const backGlowLow = new THREE.Mesh(track(new THREE.BoxGeometry(28, 0.18, 0.25)), accentMat);
  backGlowLow.position.set(0, 0.55, -16.95);
  group.add(backGlow, backGlowLow);

  // 5. Workshop & Customization Corner Props (tool chest, tire rack, lift posts, diagnostic screen)
  const toolRedMat = track(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.32, metalness: 0.45 }));
  const tireDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.88 }));
  const steelMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.26 }));

  // Red rolling tool cabinet on back-left wall
  const toolChest = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 1.5, 1.1)), toolRedMat);
  toolChest.position.set(-14.5, 0.75, -15.6);
  const toolTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.7, 0.12, 1.2)), steelMat);
  toolTop.position.set(-14.5, 1.56, -15.6);
  group.add(toolChest, toolTop);

  // Spare tire rack on back-right wall
  const rackFrame = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 2.8, 0.22)), ribMat);
  rackFrame.position.set(14.5, 1.4, -16.2);
  group.add(rackFrame);
  const spareGeo = track(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14));
  spareGeo.rotateX(Math.PI / 2);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const sp = new THREE.Mesh(spareGeo, tireDarkMat);
      sp.position.set(13.0 + col * 1.0, 0.9 + row * 1.05, -15.7);
      group.add(sp);
    }
  }

  // Twin hydraulic lift posts flanking the side work bay
  const liftPostGeo = track(new THREE.BoxGeometry(0.45, 4.4, 0.45));
  const lpL = new THREE.Mesh(liftPostGeo, accentMat);
  lpL.position.set(-10.5, 2.2, -10.5);
  const lpR = lpL.clone();
  lpR.position.x = -14.2;
  group.add(lpL, lpR);

  // Illuminated Diagnostic Screen Board
  const sc = document.createElement('canvas');
  sc.width = 512;
  sc.height = 192;
  const ctx = sc.getContext('2d')!;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 184);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(variant === 'showroom' ? 'VELOCE SHOWROOM' : 'APEX CUSTOM GARAGE', 256, 68);
  ctx.fillStyle = accentHex;
  ctx.font = '600 20px monospace';
  ctx.fillText('TELEMETRY · AERO · PAINT · TUNING', 256, 128);
  const bannerTex = track(new THREE.CanvasTexture(sc));
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  const banner = new THREE.Mesh(
    track(new THREE.PlaneGeometry(11.2, 3.8)),
    track(new THREE.MeshBasicMaterial({ map: bannerTex }))
  );
  banner.position.set(0, 3.35, -16.35);
  group.add(banner);

  // 6. Studio Area Softbox Lights (Desktop GPU only for buttery performance!)
  if (!isSoftwareGl) {
    const softboxTop = new THREE.RectAreaLight(0xffffff, 4.2, 16, 4.5);
    softboxTop.position.set(0, 9.2, 0);
    softboxTop.lookAt(0, 0, 0);
    const softboxSide = new THREE.RectAreaLight(variant === 'showroom' ? 0xbae6fd : 0xffe8c2, 3.0, 14, 3.5);
    softboxSide.position.set(12, 4.6, 5);
    softboxSide.lookAt(0, 1.0, 0);
    group.add(softboxTop, softboxSide);
  }

  return {
    group,
    setAccent: (hex: string, nextFloorHex?: string) => {
      accentMat.color.set(hex);
      accentMat.emissive.set(hex);
      if (nextFloorHex) {
        floorMat.color.set(nextFloorHex).lerp(new THREE.Color('#ffffff'), 0.72);
      }
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
