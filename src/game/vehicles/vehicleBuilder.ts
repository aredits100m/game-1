import * as THREE from 'three';
import type { VehicleCustomization, VehicleSpec } from '../core/types';
import type { ProceduralTextureSet } from '../rendering/textures';

export interface VehicleVisualRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  paintMaterials: THREE.MeshPhysicalMaterial[];
  glassMaterial: THREE.MeshPhysicalMaterial;
  rimMaterials: THREE.MeshStandardMaterial[];
  brakeLightMaterials: THREE.MeshStandardMaterial[];
  headlightMaterials: THREE.MeshStandardMaterial[];
  decalMeshes: THREE.Mesh[];
  spoilerGroup: THREE.Group;
  bumperGroup: THREE.Group;
  wheels: { pivot: THREE.Group; spin: THREE.Group; isFront: boolean }[];
  headlightSpot?: THREE.SpotLight;
  policeLightRed?: THREE.MeshStandardMaterial;
  policeLightBlue?: THREE.MeshStandardMaterial;
  underglowMesh?: THREE.Mesh;
  applyCustomization: (c: VehicleCustomization) => void;
  setLights: (headlightsOn: boolean, braking: boolean, reversing?: boolean) => void;
  setWetness?: (wetness: number) => void;
  dispose: () => void;
}

export function buildVehicleModel(
  spec: VehicleSpec,
  customization: VehicleCustomization,
  contactShadowMap: THREE.Texture,
  options?: { isPolice?: boolean; includeSpotlights?: boolean; pbrTextures?: ProceduralTextureSet }
): VehicleVisualRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const pbr = options?.pbrTextures;
  const isM4 = spec.bodyStyle === 'm4_coupe';

  // Contact shadow disc grounded just above road
  const shadowGeo = track(new THREE.PlaneGeometry(spec.width * 1.4, spec.length * 1.24));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.03;
  root.add(shadowMesh);

  // Underglow plane (optional customization)
  const ugGeo = track(new THREE.PlaneGeometry(spec.width * 1.1, spec.length * 0.92));
  const ugMat = track(
    new THREE.MeshBasicMaterial({
      color: customization.underglowColor || '#38bdf8',
      transparent: true,
      opacity: customization.underglowColor ? 0.36 : 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const underglowMesh = new THREE.Mesh(ugGeo, ugMat);
  underglowMesh.rotation.x = -Math.PI / 2;
  underglowMesh.position.y = 0.045;
  root.add(underglowMesh);

  // High-quality PBR Automotive Materials
  let basePaintRoughness = 0.22;
  let baseClearcoat = 1.0;
  let baseClearcoatRough = 0.07;

  const paintMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(options?.isPolice ? '#f8fafc' : customization.paintColor),
      metalness: 0.76,
      roughness: basePaintRoughness,
      clearcoat: baseClearcoat,
      clearcoatRoughness: baseClearcoatRough,
    })
  );
  const carbonMat = track(
    new THREE.MeshPhysicalMaterial({
      color: pbr ? 0xffffff : 0x16191f,
      map: pbr?.carbonMap ?? null,
      bumpMap: pbr?.carbonBump ?? null,
      bumpScale: 0.015,
      metalness: 0.42,
      roughness: 0.34,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
    })
  );
  const darkTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x151921,
      roughness: 0.68,
      metalness: 0.22,
    })
  );
  const glossBlackMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b0e14,
      metalness: 0.45,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );
  const policeBlackMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.5,
      roughness: 0.3,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })
  );
  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.95,
      roughness: 0.12,
    })
  );
  const titaniumMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.2,
    })
  );
  const tireMat = track(
    new THREE.MeshStandardMaterial({
      color: pbr ? 0xffffff : 0x17181c,
      map: pbr?.tireTreadMap ?? null,
      bumpMap: pbr?.tireTreadBump ?? null,
      bumpScale: 0.03,
      roughness: 0.88,
      metalness: 0.05,
    })
  );
  const sidewallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x15171b,
      roughness: 0.82,
      metalness: 0.04,
    })
  );
  const rimMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(customization.rimColor),
      metalness: 0.92,
      roughness: 0.18,
    })
  );
  const rotorMat = track(
    new THREE.MeshStandardMaterial({
      color: pbr ? 0xffffff : 0xd1d5db,
      map: pbr?.brakeDiscMap ?? null,
      metalness: 0.88,
      roughness: 0.26,
    })
  );
  const caliperMat = track(
    new THREE.MeshStandardMaterial({
      color: isM4 ? 0x1d4ed8 : spec.category === 'electric' ? 0x0ea5e9 : 0xdc2626,
      roughness: 0.3,
      metalness: 0.42,
    })
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c192c,
      metalness: 0.12,
      roughness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.56,
    })
  );
  const mirrorGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.98,
      roughness: 0.04,
    })
  );
  const interiorMat = track(
    new THREE.MeshStandardMaterial({
      color: pbr ? 0xffffff : 0x15181e,
      map: pbr?.leatherMap ?? null,
      roughness: 0.82,
      metalness: 0.06,
    })
  );
  const gaugeMat = track(
    new THREE.MeshBasicMaterial({
      map: pbr?.gaugeClusterMap ?? null,
      color: pbr ? 0xffffff : 0x38bdf8,
    })
  );
  const headlightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.7,
      roughness: 0.08,
      metalness: 0.15,
    })
  );
  const drlMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf0f9ff,
      emissiveIntensity: 1.4,
      roughness: 0.1,
    })
  );
  const brakeLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xef4444,
      emissiveIntensity: 0.65,
      roughness: 0.16,
      metalness: 0.1,
    })
  );
  const reverseLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: 0xf8fafc,
      emissiveIntensity: 0,
      roughness: 0.15,
      metalness: 0.1,
    })
  );
  const decalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(customization.decalColor),
      roughness: 0.24,
      metalness: 0.42,
      clearcoat: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );

  // Dimensions tuned per body style (car faces -Z!)
  const w = spec.width;
  const len = spec.length;
  const wr = spec.wheelRadius;
  const halfL = len / 2;
  const isMonster = spec.bodyStyle === 'monster_truck';
  const isBus = spec.bodyStyle === 'bus_city' || spec.bodyStyle === 'bus_coach' || spec.bodyStyle === 'bus_double';
  const isDoubleBus = spec.bodyStyle === 'bus_double';
  const isSuv = spec.bodyStyle === 'suv';
  const isClassic = spec.bodyStyle === 'classic';

  const baseClearance = isMonster
    ? wr * 1.15
    : isBus
    ? wr * 0.62
    : isSuv
    ? wr * 0.72
    : isM4
    ? wr * 0.46
    : wr * 0.56;
  const bodyH = isMonster
    ? 0.96
    : isDoubleBus
    ? 3.1
    : isBus
    ? 2.2
    : isSuv
    ? 0.86
    : isM4
    ? 0.59
    : spec.bodyStyle === 'hyper'
    ? 0.52
    : spec.bodyStyle === 'super'
    ? 0.56
    : spec.bodyStyle === 'rally'
    ? 0.66
    : 0.6;
  const cabinH = isMonster
    ? 0.78
    : isBus
    ? 0.2
    : isSuv
    ? 0.66
    : isM4
    ? 0.49
    : spec.bodyStyle === 'hyper'
    ? 0.38
    : spec.bodyStyle === 'rally'
    ? 0.54
    : spec.bodyStyle === 'muscle' || isClassic
    ? 0.46
    : 0.42;

  const decalMeshes: THREE.Mesh[] = [];
  const sideDecalMeshes: THREE.Mesh[] = [];
  const monsterClawMeshes: THREE.Mesh[] = [];
  const busBandMeshes: THREE.Mesh[] = [];
  const twoToneMeshes: THREE.Mesh[] = [];

  // Shared helper for decal stripe placement on standard bodies
  const addClassicSideAccents = (accentY: number, accentH: number, accentLen: number) => {
    const sGeo = track(new THREE.BoxGeometry(w + 0.04, accentH, accentLen));
    const sMesh = new THREE.Mesh(sGeo, decalMat);
    sMesh.position.set(0, accentY, 0);
    bodyGroup.add(sMesh);
    sideDecalMeshes.push(sMesh);
  };

  if (isBus) {
    // 1. Long Transit / Coach / Double-Decker Bus Body
    const busMainH = bodyH * (isDoubleBus ? 0.96 : 0.94);
    const busBodyGeo = track(new THREE.BoxGeometry(w, busMainH, len - 0.16));
    const busBody = new THREE.Mesh(busBodyGeo, paintMat);
    busBody.position.set(0, baseClearance + busMainH * 0.5, 0);
    busBody.castShadow = true;
    busBody.receiveShadow = true;
    bodyGroup.add(busBody);

    // Lower chassis skirt
    const skirtGeo = track(new THREE.BoxGeometry(w * 0.96, 0.28, len - 0.1));
    const skirt = new THREE.Mesh(skirtGeo, darkTrimMat);
    skirt.position.set(0, baseClearance + 0.12, 0);
    bodyGroup.add(skirt);

    // Lower deck panoramic tinted side windows & pillar mullions
    const winH = isDoubleBus ? 0.88 : 0.92;
    const winY = isDoubleBus ? baseClearance + 1.15 : baseClearance + 1.28;
    const sideWinGeo = track(new THREE.BoxGeometry(w + 0.03, winH, len * 0.82));
    const sideWin = new THREE.Mesh(sideWinGeo, glassMat);
    sideWin.position.set(0, winY, 0.15);
    bodyGroup.add(sideWin);

    if (isDoubleBus) {
      // Upper deck panoramic window band + divider trim
      const upperWinGeo = track(new THREE.BoxGeometry(w + 0.03, 0.92, len * 0.88));
      const upperWin = new THREE.Mesh(upperWinGeo, glassMat);
      upperWin.position.set(0, baseClearance + 2.42, 0.05);
      const midBandGeo = track(new THREE.BoxGeometry(w + 0.04, 0.14, len - 0.12));
      const midBand = new THREE.Mesh(midBandGeo, glossBlackMat);
      midBand.position.set(0, baseClearance + 1.78, 0);
      // Upper front windshield
      const upperWs = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.9, 0.86, 0.14)), glassMat);
      upperWs.position.set(0, baseClearance + 2.42, -halfL + 0.08);
      bodyGroup.add(upperWin, midBand, upperWs);
    }

    // Window vertical mullions flush with tinted glass
    const mullionCount = Math.max(4, Math.floor(len / 1.8));
    const mullionGeo = track(new THREE.BoxGeometry(w + 0.032, isDoubleBus ? 2.22 : 0.96, 0.065));
    for (let i = 0; i <= mullionCount; i++) {
      const mz = -len * 0.36 + (i / mullionCount) * (len * 0.78);
      const mul = new THREE.Mesh(mullionGeo, glossBlackMat);
      mul.position.set(0, isDoubleBus ? baseClearance + 1.82 : winY, mz);
      bodyGroup.add(mul);
    }
    const silverTrim = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.042, 0.06, len - 0.1)), chromeMat);
    silverTrim.position.set(0, isDoubleBus ? baseClearance + 1.72 : baseClearance + 1.02, 0);
    bodyGroup.add(silverTrim);

    // Wide flat front windshield + destination LED display bar
    const frontWs = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.9, isDoubleBus ? 1.0 : 1.06, 0.14)), glassMat);
    frontWs.position.set(0, baseClearance + 1.15, -halfL + 0.08);
    const ledMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xf59e0b, emissiveIntensity: 1.8 }));
    const destSign = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.62, 0.2, 0.12)), ledMat);
    destSign.position.set(0, isDoubleBus ? baseClearance + 1.74 : baseClearance + 1.98, -halfL + 0.04);
    bodyGroup.add(frontWs, destSign);

    // Roof AC pods & transit exhaust/louver rear
    const acPodGeo = track(new THREE.BoxGeometry(w * 0.56, 0.22, len * 0.26));
    const acPod = new THREE.Mesh(acPodGeo, darkTrimMat);
    acPod.position.set(0, baseClearance + busMainH + 0.11, -len * 0.14);
    const acPod2 = acPod.clone();
    acPod2.position.z = len * 0.2;
    const rearLouver = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.78, 0.58, 0.12)), glossBlackMat);
    rearLouver.position.set(0, baseClearance + 0.65, halfL - 0.04);
    const frontGrille = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.72, 0.28, 0.12)), darkTrimMat);
    frontGrille.position.set(0, baseClearance + 0.42, -halfL + 0.04);
    const frontBumper = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.06, 0.26, 0.24)), glossBlackMat);
    frontBumper.position.set(0, baseClearance + 0.18, -halfL);
    const rearBumper = frontBumper.clone();
    rearBumper.position.z = halfL;
    bodyGroup.add(acPod, acPod2, rearLouver, frontGrille, frontBumper, rearBumper);

    // Transit livery stripe band (visible with bus_transit / side_accent)
    const bandGeo = track(new THREE.BoxGeometry(w + 0.06, 0.26, len - 0.1));
    const bandMesh = new THREE.Mesh(bandGeo, decalMat);
    bandMesh.position.set(0, baseClearance + 0.58, 0);
    bodyGroup.add(bandMesh);
    busBandMeshes.push(bandMesh);

    // Tall bus mirrors
    const bmArmGeo = track(new THREE.BoxGeometry(0.28, 0.06, 0.06));
    const bmCapGeo = track(new THREE.BoxGeometry(0.14, 0.42, 0.12));
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(bmArmGeo, darkTrimMat);
      arm.position.set(side * (w * 0.5 + 0.1), baseClearance + 1.45, -halfL + 0.15);
      const cap = new THREE.Mesh(bmCapGeo, glossBlackMat);
      cap.position.set(side * (w * 0.5 + 0.24), baseClearance + 1.32, -halfL + 0.15);
      bodyGroup.add(arm, cap);
    }

    // Headlights & Taillights
    const hlGeo = track(new THREE.BoxGeometry(0.32, 0.14, 0.12));
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(hlGeo, headlightMat);
      hl.position.set(sx * (w * 0.34), baseClearance + 0.46, -halfL + 0.02);
      const tl = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.34, 0.12)), brakeLightMat);
      tl.position.set(sx * (w * 0.38), baseClearance + 0.65, halfL - 0.02);
      bodyGroup.add(hl, tl);
    }
    const revL = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.1, 0.1)), reverseLightMat);
    revL.position.set(-w * 0.22, baseClearance + 0.42, halfL - 0.01);
    const revR = revL.clone();
    revR.position.x = w * 0.22;
    bodyGroup.add(revL, revR);
  } else if (isMonster) {
    // 1. Lifted Monster Truck Chassis, Axles, Coilover Suspension Struts & Pickup Body
    const frameGeo = track(new THREE.BoxGeometry(w * 0.42, 0.28, len * 0.84));
    const frame = new THREE.Mesh(frameGeo, darkTrimMat);
    frame.position.set(0, baseClearance - 0.12, 0);
    bodyGroup.add(frame);

    // Solid steel axles & glowing coilover shocks linking chassis to giant tires
    const halfWbM = spec.wheelBase / 2;
    const axleGeo = track(new THREE.CylinderGeometry(0.085, 0.085, spec.trackWidth + 0.12, 10));
    axleGeo.rotateZ(Math.PI / 2);
    const shockGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.86, 8));
    for (const az of [-halfWbM, halfWbM]) {
      const axle = new THREE.Mesh(axleGeo, darkTrimMat);
      axle.position.set(0, wr, az);
      bodyGroup.add(axle);
      for (const sx of [-1, 1]) {
        const shock = new THREE.Mesh(shockGeo, caliperMat);
        shock.position.set(sx * (spec.trackWidth * 0.3), wr + 0.42, az);
        shock.rotation.z = sx * 0.16;
        bodyGroup.add(shock);
      }
    }

    // Main lifted truck bed & hood slab
    const truckBody = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.78, bodyH, len * 0.9)), paintMat);
    truckBody.position.set(0, baseClearance + bodyH * 0.5, 0);
    truckBody.castShadow = true;
    truckBody.receiveShadow = true;
    bodyGroup.add(truckBody);

    // Pickup bed interior recess + tubular rollbar + roof lightbar
    const bedRecess = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.66, 0.16, len * 0.34)), darkTrimMat);
    bedRecess.position.set(0, baseClearance + bodyH + 0.02, halfL * 0.5);
    const cabShell = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.7, cabinH, len * 0.36)), paintMat);
    cabShell.position.set(0, baseClearance + bodyH + cabinH * 0.48, -0.15);
    cabShell.castShadow = true;
    const cabGlass = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.72, cabinH * 0.62, len * 0.32)), glassMat);
    cabGlass.position.set(0, baseClearance + bodyH + cabinH * 0.56, -0.15);
    bodyGroup.add(bedRecess, cabShell, cabGlass);

    // Rollbar & bracketed front roof lightbar with 4 off-road spot lamps
    const rbTop = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.68, 0.08, 0.08)), glossBlackMat);
    rbTop.position.set(0, baseClearance + bodyH + cabinH + 0.12, 0.48);
    for (const sx of [-1, 1]) {
      const rbLeg = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.75, 0.08)), glossBlackMat);
      rbLeg.position.set(sx * (w * 0.3), baseClearance + bodyH + 0.45, 0.58);
      rbLeg.rotation.x = 0.25;
      bodyGroup.add(rbLeg);
      const lbBracket = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.22, 0.06)), glossBlackMat);
      lbBracket.position.set(sx * (w * 0.31), baseClearance + bodyH + cabinH + 0.06, -0.58);
      bodyGroup.add(lbBracket);
    }
    const lbRail = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.68, 0.07, 0.08)), glossBlackMat);
    lbRail.position.set(0, baseClearance + bodyH + cabinH + 0.14, -0.58);
    bodyGroup.add(lbRail);
    const podGeo = track(new THREE.CylinderGeometry(0.09, 0.09, 0.09, 10)).rotateX(Math.PI / 2);
    for (const lx of [-0.52, -0.17, 0.17, 0.52]) {
      const lamp = new THREE.Mesh(podGeo, drlMat);
      lamp.position.set(lx, baseClearance + bodyH + cabinH + 0.21, -0.61);
      bodyGroup.add(lamp);
    }
    bodyGroup.add(rbTop);

    // Heavy tubular bull bar + rear bumper + chrome front grille
    const bullBar = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.76, 0.34, 0.22)), glossBlackMat);
    bullBar.position.set(0, baseClearance + 0.22, -halfL + 0.12);
    const grille = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.58, 0.38, 0.14)), chromeMat);
    grille.position.set(0, baseClearance + bodyH * 0.58, -halfL + 0.2);
    const rearBumper = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.8, 0.22, 0.24)), chromeMat);
    rearBumper.position.set(0, baseClearance + 0.2, halfL - 0.14);
    bodyGroup.add(bullBar, grille, rearBumper);

    // Headlights & Taillights
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.16, 0.14)), headlightMat);
      hl.position.set(sx * (w * 0.31), baseClearance + bodyH * 0.62, -halfL + 0.22);
      const tl = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.36, 0.14)), brakeLightMat);
      tl.position.set(sx * (w * 0.34), baseClearance + bodyH * 0.58, halfL - 0.2);
      bodyGroup.add(hl, tl);
    }
    const revL = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.08, 0.1)), reverseLightMat);
    revL.position.set(-w * 0.22, baseClearance + 0.42, halfL - 0.18);
    const revR = revL.clone();
    revR.position.x = w * 0.22;
    bodyGroup.add(revL, revR);

    // Monster Claw diagonal livery slashes (visible with monster_claw / gt_livery)
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const claw = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.66, 0.12)), decalMat);
        claw.position.set(sx * (w * 0.4), baseClearance + bodyH * 0.52, -0.5 + k * 0.38);
        claw.rotation.x = 0.48;
        bodyGroup.add(claw);
        monsterClawMeshes.push(claw);
      }
    }
    addClassicSideAccents(baseClearance + bodyH * 0.3, 0.16, len * 0.84);
  } else {
    // 1. Standard / SUV / Classic / Sports / Hyper Sculpted Body
    const noseH = isSuv
      ? bodyH * 0.9
      : isM4
      ? bodyH * 0.72
      : spec.bodyStyle === 'muscle' || isClassic
      ? bodyH * 0.84
      : bodyH * 0.56;
    const shape = new THREE.Shape();
    shape.moveTo(-halfL + 0.04, baseClearance + 0.08);
    shape.lineTo(-halfL + 0.14, baseClearance + noseH);
    shape.lineTo(-halfL + 1.05, baseClearance + bodyH * 0.96);
    shape.lineTo(halfL - 0.92, baseClearance + bodyH * 1.02);
    shape.lineTo(halfL - 0.1, baseClearance + bodyH * 0.9);
    shape.lineTo(halfL - 0.04, baseClearance + 0.24);
    shape.lineTo(halfL - 0.22, baseClearance);
    shape.lineTo(-halfL + 0.18, baseClearance);
    shape.closePath();

    const innerBodyDepth = Math.max(1.06, spec.trackWidth - (isSuv ? 0.22 : 0.4));
    const hullGeo = track(
      new THREE.ExtrudeGeometry(shape, {
        depth: innerBodyDepth,
        bevelEnabled: true,
        bevelThickness: isM4 ? 0.1 : 0.08,
        bevelSize: 0.055,
        bevelSegments: isM4 ? 3 : 2,
      })
    );
    hullGeo.center();
    hullGeo.rotateY(-Math.PI / 2);
    const hullMesh = new THREE.Mesh(hullGeo, options?.isPolice ? policeBlackMat : paintMat);
    hullMesh.position.y = baseClearance + bodyH * 0.5;
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    bodyGroup.add(hullMesh);

    const shoulderLen = isM4 ? len * 0.62 : len * 0.91;
    const shoulderZ = isM4 ? 0.62 : 0;
    const shoulderGeo = track(new THREE.BoxGeometry(w - (isM4 ? 0.08 : 0.04), isM4 ? 0.16 : 0.2, shoulderLen));
    const shoulderMesh = new THREE.Mesh(shoulderGeo, options?.isPolice ? policeBlackMat : paintMat);
    shoulderMesh.position.set(0, baseClearance + bodyH + (isM4 ? 0.01 : 0.02), shoulderZ);
    shoulderMesh.castShadow = true;
    bodyGroup.add(shoulderMesh);

    if (isSuv) {
      // Flared black off-road fender arches + roof rack rails + rear-mounted spare tire!
      const suvArchGeo = track(new THREE.TorusGeometry(wr + 0.06, 0.06, 8, 18, Math.PI));
      suvArchGeo.rotateY(Math.PI / 2);
      const halfWbS = spec.wheelBase / 2;
      for (const fz of [-halfWbS, halfWbS]) {
        const aL = new THREE.Mesh(suvArchGeo, darkTrimMat);
        aL.position.set(-w * 0.47, wr, fz);
        const aR = aL.clone();
        aR.position.x = w * 0.47;
        bodyGroup.add(aL, aR);
      }
      const rackRailGeo = track(new THREE.BoxGeometry(0.06, 0.07, len * 0.56));
      for (const sx of [-1, 1]) {
        const rail = new THREE.Mesh(rackRailGeo, darkTrimMat);
        rail.position.set(sx * (w * 0.34), baseClearance + bodyH + cabinH + 0.06, 0.32);
        bodyGroup.add(rail);
      }
      const spareTire = new THREE.Mesh(track(new THREE.CylinderGeometry(wr * 0.85, wr * 0.85, 0.26, 16)).rotateX(Math.PI / 2), tireMat);
      spareTire.position.set(0, baseClearance + bodyH * 0.88, halfL + 0.1);
      bodyGroup.add(spareTire);
    }

    if (isClassic) {
      // Vintage chrome bumpers + dual round headlights + chrome window trim
      const chBumperF = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.04, 0.12, 0.16)), chromeMat);
      chBumperF.position.set(0, baseClearance + 0.16, -halfL - 0.04);
      const chBumperR = chBumperF.clone();
      chBumperR.position.z = halfL + 0.04;
      bodyGroup.add(chBumperF, chBumperR);

      // Two-tone side panel (visible when retro_two_tone decal selected)
      const ttPanel = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.03, bodyH * 0.42, len * 0.9)), decalMat);
      ttPanel.position.set(0, baseClearance + bodyH * 0.32, 0);
      bodyGroup.add(ttPanel);
      twoToneMeshes.push(ttPanel);
    }

    // Sleek sloped hood & contoured fender arch lips on M4C coupe
    if (isM4) {
      const hoodGeo = track(new THREE.BoxGeometry(w - 0.12, 0.11, len * 0.34));
      const hoodMesh = new THREE.Mesh(hoodGeo, paintMat);
      hoodMesh.position.set(0, baseClearance + bodyH * 0.87, -halfL + 0.92);
      hoodMesh.rotation.x = -0.1;
      hoodMesh.castShadow = true;
      bodyGroup.add(hoodMesh);

      const archGeo = track(new THREE.TorusGeometry(wr + 0.055, 0.048, 8, 22, Math.PI));
      archGeo.rotateY(Math.PI / 2);
      const halfWb = spec.wheelBase / 2;
      for (const fz of [-halfWb, halfWb]) {
        const rearBoost = fz > 0 ? 0.028 : 0.008;
        const archL = new THREE.Mesh(archGeo, paintMat);
        archL.position.set(-(w * 0.45 + rearBoost), wr + 0.01, fz);
        archL.scale.set(1.0 + rearBoost * 4, 0.92, 1.06);
        const archR = archL.clone();
        archR.position.x = w * 0.45 + rearBoost;
        bodyGroup.add(archL, archR);
      }

      const haunchGeo = track(new THREE.BoxGeometry(0.14, 0.28, len * 0.32));
      for (const sx of [-1, 1]) {
        const h = new THREE.Mesh(haunchGeo, paintMat);
        h.position.set(sx * (w * 0.46), baseClearance + bodyH * 0.72, halfWb - 0.1);
        bodyGroup.add(h);
      }

      const domeGeo = track(new THREE.BoxGeometry(w * 0.4, 0.048, len * 0.26));
      const dome = new THREE.Mesh(domeGeo, paintMat);
      dome.position.set(0, baseClearance + bodyH * 0.95, -halfL + 0.95);
      dome.rotation.x = -0.1;
      dome.castShadow = true;
      const creaseGeo = track(new THREE.BoxGeometry(0.045, 0.032, len * 0.25));
      const crL = new THREE.Mesh(creaseGeo, paintMat);
      crL.position.set(-0.34, baseClearance + bodyH * 0.95, -halfL + 0.96);
      crL.rotation.set(-0.1, -0.06, 0);
      const crR = crL.clone();
      crR.position.x = 0.34;
      crR.rotation.y = 0.06;
      const ventGeo = track(new THREE.BoxGeometry(0.18, 0.022, 0.22));
      const vL = new THREE.Mesh(ventGeo, glossBlackMat);
      vL.position.set(-0.46, baseClearance + bodyH * 0.94, -halfL + 1.12);
      vL.rotation.x = -0.1;
      const vR = vL.clone();
      vR.position.x = 0.46;
      bodyGroup.add(dome, crL, crR, vL, vR);

      const sillBladeGeo = track(new THREE.BoxGeometry(0.08, 0.06, spec.wheelBase - wr * 1.95));
      const sbL = new THREE.Mesh(sillBladeGeo, carbonMat);
      sbL.position.set(-w * 0.5, baseClearance + 0.06, 0);
      const sbR = sbL.clone();
      sbR.position.x = w * 0.5;
      const gillGeo = track(new THREE.BoxGeometry(0.04, 0.18, 0.16));
      const gL = new THREE.Mesh(gillGeo, glossBlackMat);
      gL.position.set(-w * 0.47, baseClearance + bodyH * 0.68, -halfL + 1.56);
      const gR = gL.clone();
      gR.position.x = w * 0.47;
      const handleGeo = track(new THREE.BoxGeometry(0.04, 0.032, 0.18));
      const hL = new THREE.Mesh(handleGeo, paintMat);
      hL.position.set(-w * 0.475, baseClearance + bodyH * 0.96, 0.36);
      const hR = hL.clone();
      hR.position.x = w * 0.475;
      bodyGroup.add(sbL, sbR, gL, gR, hL, hR);
    }

    const rearFasciaGeo = track(new THREE.BoxGeometry(w - 0.06, bodyH * 0.72, 0.24));
    const rearFascia = new THREE.Mesh(rearFasciaGeo, options?.isPolice ? policeBlackMat : paintMat);
    rearFascia.position.set(0, baseClearance + bodyH * 0.46, halfL - 0.14);
    bodyGroup.add(rearFascia);

    const sillSpan = Math.max(1.1, spec.wheelBase - wr * 2.15);
    const sillGeo = track(new THREE.BoxGeometry(w - 0.06, 0.28, sillSpan));
    const sillMesh = new THREE.Mesh(sillGeo, options?.isPolice ? policeBlackMat : paintMat);
    sillMesh.position.set(0, baseClearance + 0.22, 0);
    bodyGroup.add(sillMesh);

    if (options?.isPolice) {
      const doorGeo = track(new THREE.BoxGeometry(w + 0.02, bodyH * 0.88, len * 0.42));
      const doorMesh = new THREE.Mesh(doorGeo, paintMat);
      doorMesh.position.set(0, baseClearance + bodyH * 0.5, 0.05);
      bodyGroup.add(doorMesh);
    }

    // 2. Sculpted Cabin / Greenhouse & Detailed Visible Interior
    const cabLen = isSuv
      ? len * 0.64
      : isM4
      ? len * 0.49
      : spec.bodyStyle === 'rally'
      ? len * 0.52
      : spec.bodyStyle === 'muscle' || isClassic
      ? len * 0.44
      : len * 0.46;
    const cabZOffset = isSuv ? 0.34 : isM4 ? 0.22 : spec.bodyStyle === 'muscle' || isClassic ? 0.35 : spec.bodyStyle === 'hyper' ? 0.05 : 0.16;

    const floorPan = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.68, 0.08, cabLen * 0.72)), interiorMat);
    floorPan.position.set(0, baseClearance + bodyH + 0.02, cabZOffset);
    bodyGroup.add(floorPan);

    const dash = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.66, 0.24, 0.42)), interiorMat);
    dash.position.set(0, baseClearance + bodyH + 0.18, cabZOffset - cabLen * 0.28);
    bodyGroup.add(dash);

    const cluster = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.13)), gaugeMat);
    cluster.position.set(-0.18, baseClearance + bodyH + 0.28, cabZOffset - cabLen * 0.28 + 0.215);
    bodyGroup.add(cluster);

    const consoleBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.16, cabLen * 0.52)), carbonMat);
    consoleBox.position.set(0, baseClearance + bodyH + 0.1, cabZOffset);
    bodyGroup.add(consoleBox);

    const wheelRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.145, 0.022, 8, 18)), interiorMat);
    wheelRing.position.set(-0.34, baseClearance + bodyH + 0.25, cabZOffset - cabLen * 0.15);
    wheelRing.rotation.x = -0.32;
    const wheelHub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10)), glossBlackMat);
    wheelHub.rotation.x = Math.PI / 2 - 0.32;
    wheelHub.position.copy(wheelRing.position);
    const topMarker = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.032, 0.032)), caliperMat);
    topMarker.position.set(-0.34, baseClearance + bodyH + 0.39, cabZOffset - cabLen * 0.19);
    bodyGroup.add(wheelRing, wheelHub, topMarker);

    const seatGeo = track(new THREE.BoxGeometry(0.4, 0.32, 0.11));
    const cushionGeo = track(new THREE.BoxGeometry(0.4, 0.08, 0.4));
    const headrestGeo = track(new THREE.BoxGeometry(0.2, 0.1, 0.08));
    const hrAccentGeo = track(new THREE.BoxGeometry(0.12, 0.024, 0.086));
    for (const sx of [-0.34, 0.34]) {
      const back = new THREE.Mesh(seatGeo, interiorMat);
      back.position.set(sx, baseClearance + bodyH + 0.19, cabZOffset + 0.34);
      back.rotation.x = -0.22;
      const cushion = new THREE.Mesh(cushionGeo, interiorMat);
      cushion.position.set(sx, baseClearance + bodyH + 0.07, cabZOffset + 0.14);
      const headrest = new THREE.Mesh(headrestGeo, interiorMat);
      headrest.position.set(sx, baseClearance + bodyH + 0.36, cabZOffset + 0.4);
      const accent = new THREE.Mesh(hrAccentGeo, caliperMat);
      accent.position.set(sx, baseClearance + bodyH + 0.37, cabZOffset + 0.4);
      bodyGroup.add(back, cushion, headrest, accent);
    }

    const intMirror = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.045, 0.035)), glossBlackMat);
    intMirror.position.set(0, baseClearance + bodyH + cabinH * 0.85, cabZOffset - cabLen * 0.18);
    bodyGroup.add(intMirror);

    const cabShape = new THREE.Shape();
    cabShape.moveTo(-cabLen * 0.54, 0);
    cabShape.lineTo(-cabLen * (isSuv ? 0.34 : 0.18), cabinH);
    cabShape.lineTo(cabLen * (isSuv ? 0.44 : 0.3), cabinH * 0.96);
    cabShape.lineTo(cabLen * 0.58, 0);
    cabShape.closePath();

    const cabGeo = track(
      new THREE.ExtrudeGeometry(cabShape, {
        depth: w * (isSuv ? 0.8 : 0.72),
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.06,
        bevelSegments: 2,
      })
    );
    cabGeo.center();
    cabGeo.rotateY(-Math.PI / 2);
    const cabMesh = new THREE.Mesh(cabGeo, glassMat);
    cabMesh.position.set(0, baseClearance + bodyH + cabinH * 0.42, cabZOffset);
    cabMesh.castShadow = true;
    bodyGroup.add(cabMesh);

    const roofGeo = track(new THREE.BoxGeometry(w * (isSuv ? 0.76 : 0.68), 0.068, cabLen * (isSuv ? 0.72 : 0.48)));
    const roofMesh = new THREE.Mesh(roofGeo, isM4 ? carbonMat : paintMat);
    roofMesh.position.set(0, baseClearance + bodyH + cabinH * 0.89, cabZOffset + (isSuv ? 0.06 : 0.1));
    roofMesh.castShadow = true;
    bodyGroup.add(roofMesh);

    const railGeo = track(new THREE.BoxGeometry(0.055, 0.042, cabLen * (isSuv ? 0.74 : 0.52)));
    const railL = new THREE.Mesh(railGeo, isM4 ? glossBlackMat : isClassic ? chromeMat : paintMat);
    railL.position.set(-w * (isSuv ? 0.39 : 0.35), baseClearance + bodyH + cabinH * 0.89, cabZOffset + 0.1);
    const railR = railL.clone();
    railR.position.x = w * (isSuv ? 0.39 : 0.35);
    bodyGroup.add(railL, railR);

    if (isM4) {
      const aDz = cabLen * 0.36;
      const aDy = cabinH * 0.88;
      const aLen = Math.hypot(aDz, aDy);
      const aAng = Math.atan2(aDz, aDy);
      const cDz = cabLen * 0.28;
      const cDy = cabinH * 0.88;
      const cLen = Math.hypot(cDz, cDy);
      const cAng = Math.atan2(cDz, cDy);

      const aPillarGeo = track(new THREE.BoxGeometry(0.055, aLen, 0.055));
      const cPillarGeo = track(new THREE.BoxGeometry(0.075, cLen, 0.11));
      for (const sx of [-1, 1]) {
        const aP = new THREE.Mesh(aPillarGeo, glossBlackMat);
        aP.position.set(sx * w * 0.36, baseClearance + bodyH + cabinH * 0.44, cabZOffset - cabLen * 0.35);
        aP.rotation.x = aAng;
        const cP = new THREE.Mesh(cPillarGeo, paintMat);
        cP.position.set(sx * w * 0.36, baseClearance + bodyH + cabinH * 0.44, cabZOffset + cabLen * 0.44);
        cP.rotation.x = -cAng;
        bodyGroup.add(aP, cP);
      }
    }

    // 3. Front Grille, Side Intakes, Lower Splitter & Carbon Rear Diffuser
    const skirtGeo = track(new THREE.BoxGeometry(w * 0.94, 0.14, len * 0.92));
    const skirtMesh = new THREE.Mesh(skirtGeo, darkTrimMat);
    skirtMesh.position.set(0, baseClearance + 0.04, 0);
    bodyGroup.add(skirtMesh);

    if (isM4) {
      const gFrameGeo = track(new THREE.BoxGeometry(0.32, 0.42, 0.14));
      const gCoreGeo = track(new THREE.BoxGeometry(0.26, 0.36, 0.16));
      const slatGeo = track(new THREE.BoxGeometry(0.26, 0.022, 0.17));
      for (const gx of [-0.19, 0.19]) {
        const frame = new THREE.Mesh(gFrameGeo, glossBlackMat);
        frame.position.set(gx, baseClearance + 0.31, -halfL + 0.02);
        const core = new THREE.Mesh(gCoreGeo, darkTrimMat);
        core.position.set(gx, baseClearance + 0.31, -halfL + 0.025);
        bodyGroup.add(frame, core);
        for (let sy = -0.13; sy <= 0.13; sy += 0.065) {
          const slat = new THREE.Mesh(slatGeo, glossBlackMat);
          slat.position.set(gx, baseClearance + 0.31 + sy, -halfL + 0.02);
          bodyGroup.add(slat);
        }
      }
      const ductGeo = track(new THREE.BoxGeometry(0.36, 0.24, 0.14));
      for (const dx of [-0.66, 0.66]) {
        const duct = new THREE.Mesh(ductGeo, glossBlackMat);
        duct.position.set(dx, baseClearance + 0.22, -halfL + 0.04);
        bodyGroup.add(duct);
      }
      const lipChin = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.96, 0.045, 0.22)), carbonMat);
      lipChin.position.set(0, baseClearance + 0.04, -halfL - 0.02);
      bodyGroup.add(lipChin);
    } else {
      const grilleGeo = track(new THREE.BoxGeometry(w * 0.68, isSuv ? 0.32 : 0.22, 0.14));
      const grilleMesh = new THREE.Mesh(grilleGeo, isClassic ? chromeMat : darkTrimMat);
      grilleMesh.position.set(0, baseClearance + (isSuv ? 0.42 : 0.2), -halfL + 0.02);
      bodyGroup.add(grilleMesh);
    }

    const diffGeo = track(new THREE.BoxGeometry(w * 0.82, 0.22, 0.26));
    const diffMesh = new THREE.Mesh(diffGeo, isM4 ? carbonMat : darkTrimMat);
    diffMesh.position.set(0, baseClearance + 0.16, halfL - 0.04);
    bodyGroup.add(diffMesh);

    if (isM4) {
      const dFinGeo = track(new THREE.BoxGeometry(0.032, 0.17, 0.2));
      for (const fx of [-0.26, -0.09, 0.09, 0.26]) {
        const f = new THREE.Mesh(dFinGeo, glossBlackMat);
        f.position.set(fx, baseClearance + 0.14, halfL + 0.04);
        bodyGroup.add(f);
      }
    }

    // 4. Exhaust Tips
    const exGeo = track(new THREE.CylinderGeometry(isM4 ? 0.068 : 0.065, isM4 ? 0.072 : 0.075, 0.24, 14));
    exGeo.rotateX(Math.PI / 2);
    const exOffsets = spec.isElectric
      ? []
      : isM4
      ? [-0.58, -0.41, 0.41, 0.58]
      : spec.bodyStyle === 'hyper'
      ? [-0.34, -0.18, 0.18, 0.34]
      : [-0.46, 0.46];
    for (const ex of exOffsets) {
      const tip = new THREE.Mesh(exGeo, isM4 ? titaniumMat : chromeMat);
      tip.position.set(ex, baseClearance + 0.18, halfL + 0.06);
      bodyGroup.add(tip);
      if (isM4) {
        const bore = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 12)).rotateX(Math.PI / 2), glossBlackMat);
        bore.position.set(ex, baseClearance + 0.18, halfL + 0.17);
        bodyGroup.add(bore);
      }
    }

    // 5. Headlights & Taillights
    if (isM4) {
      const hHousingGeo = track(new THREE.BoxGeometry(0.46, 0.12, 0.16));
      const bladeGeo = track(new THREE.BoxGeometry(0.18, 0.032, 0.18));
      for (const side of [-1, 1]) {
        const hh = new THREE.Mesh(hHousingGeo, glossBlackMat);
        hh.position.set(side * (w * 0.33), baseClearance + bodyH * 0.62, -halfL + 0.05);
        const lens = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.06, 0.17)), headlightMat);
        lens.position.set(side * (w * 0.3), baseClearance + bodyH * 0.62, -halfL + 0.055);
        const drl1 = new THREE.Mesh(bladeGeo, drlMat);
        drl1.position.set(side * (w * 0.37), baseClearance + bodyH * 0.57, -halfL + 0.055);
        const drl2 = new THREE.Mesh(bladeGeo, drlMat);
        drl2.position.set(side * (w * 0.28), baseClearance + bodyH * 0.57, -halfL + 0.055);
        bodyGroup.add(hh, lens, drl1, drl2);
      }

      const tlBaseGeo = track(new THREE.BoxGeometry(0.56, 0.1, 0.14));
      const tlStripGeo = track(new THREE.BoxGeometry(0.48, 0.04, 0.16));
      for (const side of [-1, 1]) {
        const housing = new THREE.Mesh(tlBaseGeo, glossBlackMat);
        housing.position.set(side * (w * 0.29), baseClearance + bodyH * 0.72, halfL - 0.01);
        const strip = new THREE.Mesh(tlStripGeo, brakeLightMat);
        strip.position.set(side * (w * 0.29), baseClearance + bodyH * 0.72, halfL + 0.01);
        const tailWing = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.09, 0.16)), brakeLightMat);
        tailWing.position.set(side * (w * 0.41), baseClearance + bodyH * 0.75, halfL + 0.01);
        bodyGroup.add(housing, strip, tailWing);
      }
    } else if (isClassic) {
      const roundGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16)).rotateX(Math.PI / 2);
      for (const side of [-1, 1]) {
        const hl = new THREE.Mesh(roundGeo, headlightMat);
        hl.position.set(side * (w * 0.35), baseClearance + bodyH * 0.58, -halfL + 0.04);
        const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.115, 0.018, 6, 16)), chromeMat);
        ring.position.set(side * (w * 0.35), baseClearance + bodyH * 0.58, -halfL - 0.02);
        const tl = new THREE.Mesh(roundGeo, brakeLightMat);
        tl.position.set(side * (w * 0.35), baseClearance + bodyH * 0.62, halfL - 0.02);
        bodyGroup.add(hl, ring, tl);
      }
    } else {
      const hlGeo = track(new THREE.BoxGeometry(w * 0.25, isSuv ? 0.14 : 0.09, 0.14));
      const hlL = new THREE.Mesh(hlGeo, headlightMat);
      hlL.position.set(-w * 0.33, baseClearance + bodyH * 0.56, -halfL + 0.04);
      const hlR = hlL.clone();
      hlR.position.x = w * 0.33;
      bodyGroup.add(hlL, hlR);

      const tlBarGeo = track(new THREE.BoxGeometry(w * 0.84, 0.085, 0.12));
      const tlBar = new THREE.Mesh(tlBarGeo, brakeLightMat);
      tlBar.position.set(0, baseClearance + bodyH * 0.72, halfL - 0.02);
      bodyGroup.add(tlBar);
    }

    const revGeo = track(new THREE.BoxGeometry(0.18, 0.055, 0.1));
    const revL = new THREE.Mesh(revGeo, reverseLightMat);
    revL.position.set(-w * 0.24, baseClearance + bodyH * 0.54, halfL - 0.01);
    const revR = revL.clone();
    revR.position.x = w * 0.24;
    bodyGroup.add(revL, revR);

    const mirrorCapGeo = track(new THREE.BoxGeometry(0.22, 0.085, 0.13));
    const mirrorFaceGeo = track(new THREE.PlaneGeometry(0.18, 0.06));
    const stalkGeo = track(new THREE.BoxGeometry(0.11, 0.032, 0.05));
    for (const side of [-1, 1]) {
      const stalk = new THREE.Mesh(stalkGeo, glossBlackMat);
      stalk.position.set(side * w * 0.45, baseClearance + bodyH + 0.05, cabZOffset - cabLen * 0.31);
      const mCap = new THREE.Mesh(mirrorCapGeo, isM4 ? carbonMat : isClassic ? chromeMat : paintMat);
      mCap.position.set(side * w * 0.52, baseClearance + bodyH + 0.08, cabZOffset - cabLen * 0.31);
      const mFace = new THREE.Mesh(mirrorFaceGeo, mirrorGlassMat);
      mFace.position.set(side * w * 0.52, baseClearance + bodyH + 0.08, cabZOffset - cabLen * 0.31 + 0.068);
      bodyGroup.add(stalk, mCap, mFace);
    }

    // 6. Optional Decal Stripes & Side Accents
    const stripeGeo = track(new THREE.BoxGeometry(0.24, 0.04, len * 0.94));
    const stripeL = new THREE.Mesh(stripeGeo, decalMat);
    stripeL.position.set(-0.16, baseClearance + bodyH + 0.145, 0);
    const stripeR = stripeL.clone();
    stripeR.position.x = 0.16;
    bodyGroup.add(stripeL, stripeR);
    decalMeshes.push(stripeL, stripeR);

    const roofStripeGeo = track(new THREE.BoxGeometry(0.24, 0.04, cabLen * 0.48));
    const roofStripeL = new THREE.Mesh(roofStripeGeo, decalMat);
    roofStripeL.position.set(-0.16, baseClearance + bodyH + cabinH * 0.94, cabZOffset + 0.1);
    const roofStripeR = roofStripeL.clone();
    roofStripeR.position.x = 0.16;
    bodyGroup.add(roofStripeL, roofStripeR);
    decalMeshes.push(roofStripeL, roofStripeR);

    addClassicSideAccents(baseClearance + bodyH * 0.42, 0.1, len * 0.72);
  }

  // 7. Dynamic Spoiler, Bumper & Wheel Spoke Groups
  const spoilerGroup = new THREE.Group();
  bodyGroup.add(spoilerGroup);
  const bumperGroup = new THREE.Group();
  bodyGroup.add(bumperGroup);

  // 8. Police Lightbar
  let policeLightRed: THREE.MeshStandardMaterial | undefined;
  let policeLightBlue: THREE.MeshStandardMaterial | undefined;
  if (options?.isPolice) {
    const policeZ = isBus
      ? -halfL + 1.0
      : isMonster
        ? -0.15
        : isSuv
          ? 0.34
          : isM4
            ? 0.22
            : spec.bodyStyle === 'muscle' || isClassic
              ? 0.35
              : spec.bodyStyle === 'hyper'
                ? 0.05
                : 0.16;
    policeLightRed = track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 }));
    policeLightBlue = track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.4 }));
    const barBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.08, 0.24)), darkTrimMat);
    barBase.position.set(0, baseClearance + bodyH + cabinH * 0.95, policeZ + 0.05);
    const barL = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 0.11, 0.22)), policeLightRed);
    barL.position.set(-0.26, baseClearance + bodyH + cabinH * 1.03, policeZ + 0.05);
    const barR = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 0.11, 0.22)), policeLightBlue);
    barR.position.set(0.26, baseClearance + bodyH + cabinH * 1.03, policeZ + 0.05);
    bodyGroup.add(barBase, barL, barR);
  }

  // 9. Four Articulated Wheels (steer pivot + spin group + treaded tire + multi-style alloy spokes + cross-drilled rotor + colored caliper)
  const wheels: VehicleVisualRig['wheels'] = [];
  const spokeGroups: THREE.Group[] = [];
  const halfTrack = spec.trackWidth / 2 + 0.04;
  const halfWb = spec.wheelBase / 2;
  const wheelPositions: { x: number; z: number; isFront: boolean }[] = [
    { x: -halfTrack, z: -halfWb, isFront: true },
    { x: halfTrack, z: -halfWb, isFront: true },
    { x: -halfTrack, z: halfWb, isFront: false },
    { x: halfTrack, z: halfWb, isFront: false },
  ];

  const tireWidth = isMonster ? 0.62 : isBus ? 0.34 : isSuv ? 0.32 : isM4 ? 0.3 : 0.28;
  const tireGeo = track(new THREE.CylinderGeometry(wr, wr, tireWidth, isMonster ? 20 : 24));
  tireGeo.rotateZ(Math.PI / 2);
  // Inset rim barrel slightly so spokes, lip, and rotor always stay visible outside the barrel cap
  const rimBarrelGeo = track(new THREE.CylinderGeometry(wr * 0.7, wr * 0.7, tireWidth * 0.94, 20));
  rimBarrelGeo.rotateZ(Math.PI / 2);
  const rimLipGeo = track(new THREE.TorusGeometry(wr * 0.71, isMonster ? 0.032 : 0.018, 8, 22));
  rimLipGeo.rotateY(Math.PI / 2);
  const discGeo = track(new THREE.CylinderGeometry(wr * 0.52, wr * 0.52, 0.045, 20));
  discGeo.rotateZ(Math.PI / 2);
  const caliperGeo = track(new THREE.BoxGeometry(0.11, 0.16, 0.11));

  for (const wp of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wp.x, wr, wp.z);
    const spin = new THREE.Group();
    pivot.add(spin);

    const tire = new THREE.Mesh(tireGeo, [tireMat, sidewallMat, sidewallMat]);
    tire.castShadow = true;
    spin.add(tire);

    const rim = new THREE.Mesh(rimBarrelGeo, glossBlackMat);
    spin.add(rim);

    const sideSign = wp.x < 0 ? -1 : 1;
    const lip = new THREE.Mesh(rimLipGeo, rimMat);
    lip.position.x = sideSign * (tireWidth * 0.505);
    spin.add(lip);

    const spokes = new THREE.Group();
    spokes.position.x = sideSign * (tireWidth * 0.515);
    spin.add(spokes);
    spokeGroups.push(spokes);

    const disc = new THREE.Mesh(discGeo, rotorMat);
    disc.position.x = sideSign * (tireWidth * 0.44);
    spin.add(disc);

    // Non-spinning performance brake caliper mounted to pivot
    const cal = new THREE.Mesh(caliperGeo, caliperMat);
    cal.position.set(sideSign * (tireWidth * 0.36), 0.09, wp.isFront ? 0.17 : -0.17);
    pivot.add(cal);

    root.add(pivot);
    wheels.push({ pivot, spin, isFront: wp.isFront });
  }

  function rebuildWheelSpokes(style: VehicleCustomization['rimStyle']) {
    const count = style === 'mesh_10' ? 10 : style === 'aero_blade' ? 6 : style === 'deep_dish' ? 8 : 5;
    const thickness = isMonster ? wr * 0.16 : isBus ? wr * 0.13 : style === 'mesh_10' ? 0.038 : style === 'aero_blade' ? 0.095 : 0.058;
    const spokeMat = isMonster || isBus ? chromeMat : rimMat;
    for (const sg of spokeGroups) {
      while (sg.children.length > 0) {
        const ch = sg.children[0] as THREE.Mesh;
        sg.remove(ch);
        ch.geometry?.dispose();
      }
      const sGeo = new THREE.BoxGeometry(0.055, wr * 1.32, thickness);
      for (let s = 0; s < count; s++) {
        const spoke = new THREE.Mesh(sGeo, spokeMat);
        spoke.rotation.x = (s / count) * Math.PI * 2;
        sg.add(spoke);
      }
      const hubR = Math.max(0.068, wr * 0.19);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(hubR, hubR, 0.085, 12).rotateZ(Math.PI / 2), isMonster ? caliperMat : glossBlackMat);
      sg.add(hub);
    }
  }

  // Optional Headlight SpotLight for player car at night
  let headlightSpot: THREE.SpotLight | undefined;
  if (options?.includeSpotlights) {
    headlightSpot = new THREE.SpotLight(0xf0f8ff, 0, 72, Math.PI / 4.2, 0.55, 1.25);
    headlightSpot.position.set(0, baseClearance + bodyH * 0.72, -halfL);
    headlightSpot.target.position.set(0, 0, -halfL - 28);
    bodyGroup.add(headlightSpot);
    bodyGroup.add(headlightSpot.target);
  }

  function rebuildAeroParts(c: VehicleCustomization) {
    while (spoilerGroup.children.length > 0) {
      const child = spoilerGroup.children[0] as THREE.Mesh;
      spoilerGroup.remove(child);
      child.geometry?.dispose();
    }
    while (bumperGroup.children.length > 0) {
      const child = bumperGroup.children[0] as THREE.Mesh;
      bumperGroup.remove(child);
      child.geometry?.dispose();
    }

    if (isBus || isMonster) return;
    const deckY = baseClearance + bodyH + 0.02;
    if (c.spoiler === 'lip') {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.07, 0.2), isM4 ? carbonMat : darkTrimMat);
      lip.position.set(0, deckY + 0.06, halfL - 0.16);
      lip.rotation.x = -0.24;
      spoilerGroup.add(lip);
    } else if (c.spoiler === 'gt_wing' || c.spoiler === 'swan_neck') {
      const wingH = c.spoiler === 'swan_neck' ? 0.36 : 0.27;
      const pylonGeo = new THREE.BoxGeometry(0.055, wingH, 0.18);
      const pL = new THREE.Mesh(pylonGeo, carbonMat);
      pL.position.set(-0.46, deckY + wingH / 2, halfL - 0.22);
      const pR = pL.clone();
      pR.position.x = 0.46;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.05, 0.28), carbonMat);
      blade.position.set(0, deckY + wingH, halfL - 0.2);
      blade.rotation.x = 0.14;
      const endGeo = new THREE.BoxGeometry(0.036, 0.18, 0.32);
      const eL = new THREE.Mesh(endGeo, paintMat);
      eL.position.set(-w * 0.48, deckY + wingH, halfL - 0.2);
      const eR = eL.clone();
      eR.position.x = w * 0.48;
      spoilerGroup.add(pL, pR, blade, eL, eR);
    }

    if (c.bumper === 'sport' || c.bumper === 'track_aero') {
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 0.05, 0.34), carbonMat);
      splitter.position.set(0, baseClearance + 0.02, -halfL - 0.07);
      const sideSkirtGeo = new THREE.BoxGeometry(0.14, 0.06, Math.max(1.2, spec.wheelBase - wr * 2.1));
      const ssL = new THREE.Mesh(sideSkirtGeo, carbonMat);
      ssL.position.set(-w * 0.5, baseClearance + 0.03, 0);
      const ssR = ssL.clone();
      ssR.position.x = w * 0.5;
      bumperGroup.add(splitter, ssL, ssR);
    }
    if (c.bumper === 'track_aero') {
      const canardGeo = new THREE.BoxGeometry(0.18, 0.036, 0.24);
      const cL = new THREE.Mesh(canardGeo, carbonMat);
      cL.position.set(-w * 0.48, baseClearance + 0.22, -halfL + 0.22);
      cL.rotation.z = -0.3;
      const cR = cL.clone();
      cR.position.x = w * 0.48;
      cR.rotation.z = 0.3;
      const finGeo = new THREE.BoxGeometry(0.036, 0.16, 0.22);
      for (const fx of [-0.42, -0.14, 0.14, 0.42]) {
        const fin = new THREE.Mesh(finGeo, carbonMat);
        fin.position.set(fx, baseClearance + 0.14, halfL + 0.04);
        bumperGroup.add(fin);
      }
      bumperGroup.add(cL, cR);
    }
  }

  function applyCustomization(c: VehicleCustomization) {
    if (!options?.isPolice) {
      paintMat.color.set(c.paintColor);
    }
    if (c.paintFinish === 'matte') {
      paintMat.metalness = 0.15;
      basePaintRoughness = 0.72;
      baseClearcoat = 0.05;
      baseClearcoatRough = 0.45;
    } else if (c.paintFinish === 'satin') {
      paintMat.metalness = 0.48;
      basePaintRoughness = 0.4;
      baseClearcoat = 0.38;
      baseClearcoatRough = 0.24;
    } else if (c.paintFinish === 'gloss') {
      paintMat.metalness = 0.14;
      basePaintRoughness = 0.12;
      baseClearcoat = 1.0;
      baseClearcoatRough = 0.05;
    } else if (c.paintFinish === 'pearl') {
      paintMat.metalness = 0.65;
      basePaintRoughness = 0.18;
      baseClearcoat = 1.0;
      baseClearcoatRough = 0.04;
    } else {
      paintMat.metalness = 0.8;
      basePaintRoughness = 0.2;
      baseClearcoat = 1.0;
      baseClearcoatRough = 0.06;
    }
    paintMat.roughness = basePaintRoughness;
    paintMat.clearcoat = baseClearcoat;
    paintMat.clearcoatRoughness = baseClearcoatRough;

    rimMat.color.set(c.rimColor);
    if (c.rimStyle === 'aero_blade') {
      rimMat.roughness = 0.14;
      rimMat.metalness = 0.96;
    } else {
      rimMat.roughness = 0.22;
      rimMat.metalness = 0.9;
    }
    rebuildWheelSpokes(c.rimStyle);

    glassMat.opacity = 0.36 + c.windowTint * 0.56;
    decalMat.color.set(c.decalColor);

    const showStripe = c.decal === 'center_stripe' || c.decal === 'gt_livery';
    for (const dm of decalMeshes) {
      dm.visible = showStripe && !options?.isPolice;
    }
    const showSide = c.decal === 'side_accent' || c.decal === 'gt_livery';
    for (const sm of sideDecalMeshes) {
      sm.visible = showSide && !options?.isPolice;
    }
    const showClaw = c.decal === 'monster_claw' || c.decal === 'gt_livery';
    for (const cm of monsterClawMeshes) {
      cm.visible = showClaw && !options?.isPolice;
    }
    const showBusBand = c.decal === 'bus_transit' || c.decal === 'side_accent' || c.decal === 'gt_livery';
    for (const bm of busBandMeshes) {
      bm.visible = showBusBand && !options?.isPolice;
    }
    const showTwoTone = c.decal === 'retro_two_tone' || c.decal === 'side_accent';
    for (const tm of twoToneMeshes) {
      tm.visible = showTwoTone && !options?.isPolice;
    }

    if (c.underglowColor) {
      ugMat.color.set(c.underglowColor);
      ugMat.opacity = 0.38;
    } else {
      ugMat.opacity = 0;
    }

    rebuildAeroParts(c);
  }

  applyCustomization(customization);

  return {
    root,
    bodyGroup,
    paintMaterials: [paintMat],
    glassMaterial: glassMat,
    rimMaterials: [rimMat],
    brakeLightMaterials: [brakeLightMat],
    headlightMaterials: [headlightMat],
    decalMeshes,
    spoilerGroup,
    bumperGroup,
    wheels,
    headlightSpot,
    policeLightRed,
    policeLightBlue,
    underglowMesh,
    applyCustomization,
    setLights: (headlightsOn, braking, reversing = false) => {
      headlightMat.emissiveIntensity = headlightsOn ? 3.0 : 0.7;
      drlMat.emissiveIntensity = headlightsOn ? 3.4 : 1.4;
      if (headlightSpot) {
        headlightSpot.intensity = headlightsOn ? 95 : 0;
      }
      brakeLightMat.emissiveIntensity = braking ? 3.4 : headlightsOn ? 1.25 : 0.55;
      reverseLightMat.emissiveIntensity = reversing ? 3.2 : 0;
    },
    setWetness: (wetness: number) => {
      const wClamp = Math.max(0, Math.min(1, wetness));
      paintMat.roughness = THREE.MathUtils.lerp(basePaintRoughness, 0.08, wClamp * 0.65);
      paintMat.clearcoat = THREE.MathUtils.lerp(baseClearcoat, 1.0, wClamp);
      paintMat.clearcoatRoughness = THREE.MathUtils.lerp(baseClearcoatRough, 0.025, wClamp);
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
