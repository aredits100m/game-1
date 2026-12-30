import * as THREE from 'three';
import {
  BUILDINGS,
  COLLECTIBLE_COINS,
  GARAGE_LOCATIONS,
  ROAD_SEGMENTS,
  SHOWROOM_HUB,
  WORLD_HALF_SIZE,
} from '../../data/worldData';
import { mulberry32 } from '../core/math';
import type { ProceduralTextureSet } from '../rendering/textures';
import { ChunkStreamer } from './chunkStreamer';
import { buildDetailedGarageBay, type DetailedGarageBay } from './garageBay';

export interface WorldVisualBundle {
  group: THREE.Group;
  chunkStreamer: ChunkStreamer;
  roadMaterials: THREE.MeshStandardMaterial[];
  buildingEmissiveMat: THREE.MeshStandardMaterial;
  streetLampMat: THREE.MeshStandardMaterial;
  coinMeshes: Map<string, THREE.Mesh>;
  waterMesh: THREE.Mesh;
  garageBay: DetailedGarageBay;
  showroomBay: DetailedGarageBay;
  update: (
    time: number,
    nightFactor: number,
    wetness: number,
    collectedIds: Set<string>,
    playerX: number,
    playerZ: number,
    viewDistance: number
  ) => { activeChunks: number; totalChunks: number };
  dispose: () => void;
}

export function buildOpenWorld(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): WorldVisualBundle {
  const group = new THREE.Group();
  const chunkStreamer = new ChunkStreamer(group);
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const rng = mulberry32(4042);

  // 1. Expansive horizon ground extending far beyond the 2.1km x 2.1km playable area
  const terrainGeo = track(new THREE.PlaneGeometry(5200, 5200, 1, 1));
  const terrainMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.groundMap,
      bumpMap: textures.groundBump,
      bumpScale: 0.2,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.rotation.x = -Math.PI / 2;
  terrainMesh.position.y = -0.18;
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 1b. Distinct Biome Ground Zones (Desert sand, Tropical lush emerald, Countryside fields, Industrial concrete, Alpine stone)
  const addBiomePatch = (x: number, z: number, w: number, d: number, color: number, y = -0.15) => {
    const ch = chunkStreamer.getOrCreateChunk(x, z);
    const mat = track(new THREE.MeshStandardMaterial({ color, roughness: 0.94, metalness: 0.0 }));
    const mesh = new THREE.Mesh(track(new THREE.PlaneGeometry(w, d)), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    ch.group.add(mesh);
  };
  addBiomePatch(-580, -560, 760, 680, 0xc89b62, -0.14); // Desert Region amber sand
  addBiomePatch(-540, 360, 680, 520, 0x4d7c3f, -0.14);  // Countryside lush pasture
  addBiomePatch(-380, 290, 180, 130, 0xa38b47, -0.13); // Golden wheat patch
  addBiomePatch(-620, 460, 210, 140, 0x9c823e, -0.13); // Harvest field
  addBiomePatch(540, 360, 680, 520, 0x1e4d32, -0.14);  // Tropical Forest deep emerald
  addBiomePatch(-480, -60, 580, 340, 0x3b424d, -0.14); // Industrial Zone asphalt yard
  addBiomePatch(480, -60, 560, 340, 0x2c4230, -0.14);  // Racing Valley infield turf
  addBiomePatch(560, -520, 640, 560, 0x52645a, -0.14); // Luxury District manicured grounds
  addBiomePatch(0, -520, 480, 520, 0x4e5954, -0.14);   // Mountain Region rocky alpine base
  addBiomePatch(0, -910, 420, 240, 0x3e4857, -0.14);   // Secret Alpine Plateau

  // 2. Coastal Paradise Ocean, Golden Beach, Seawall & Boardwalk Pier
  const waterGeo = track(new THREE.PlaneGeometry(5200, 1600, 1, 1));
  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0a6ca1,
      bumpMap: textures.waterWaveBump,
      bumpScale: 0.25,
      roughness: 0.14,
      metalness: 0.34,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    })
  );
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -0.85, 1020);
  group.add(waterMesh);

  const beachGeo = track(new THREE.PlaneGeometry(2400, 82));
  const beachMat = track(new THREE.MeshStandardMaterial({ color: 0xddc69f, roughness: 0.95 }));
  const beach = new THREE.Mesh(beachGeo, beachMat);
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, -0.16, 224);
  group.add(beach);

  const wallGeo = track(new THREE.BoxGeometry(440, 1.3, 2.2));
  const wallMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 }));
  const seawall = new THREE.Mesh(wallGeo, wallMat);
  seawall.position.set(0, 0.55, 191);
  seawall.receiveShadow = true;
  group.add(seawall);

  // Wooden boardwalk pier extending south over the ocean
  const pierMat = track(new THREE.MeshStandardMaterial({ color: 0x6b533e, roughness: 0.88 }));
  const pierDeck = new THREE.Mesh(track(new THREE.BoxGeometry(16, 0.45, 92)), pierMat);
  pierDeck.position.set(0, 0.3, 238);
  const pierRailGeo = track(new THREE.BoxGeometry(0.35, 1.0, 92));
  const pierRailMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }));
  const pRL = new THREE.Mesh(pierRailGeo, pierRailMat);
  pRL.position.set(-7.6, 1.0, 238);
  const pRR = pRL.clone();
  pRR.position.x = 7.6;
  group.add(pierDeck, pRL, pRR);

  // Tropical Forest Blue River & Cascading Waterfall Cliff
  const riverMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.14, metalness: 0.25, clearcoat: 0.9 })
  );
  const river = new THREE.Mesh(track(new THREE.PlaneGeometry(24, 480)), riverMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(420, -0.05, 340);
  group.add(river);

  const wfCliff = new THREE.Mesh(
    track(new THREE.BoxGeometry(44, 42, 22)),
    track(new THREE.MeshStandardMaterial({ color: 0x3b4842, roughness: 0.92 }))
  );
  wfCliff.position.set(420, 20, 588);
  const waterfallMat = track(
    new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 })
  );
  const waterfallSheet = new THREE.Mesh(track(new THREE.PlaneGeometry(14, 38)), waterfallMat);
  waterfallSheet.position.set(420, 18, 576.5);
  waterfallSheet.rotation.y = Math.PI;
  const splashPool = new THREE.Mesh(
    track(new THREE.CircleGeometry(18, 20)),
    track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.48 }))
  );
  splashPool.rotation.x = -Math.PI / 2;
  splashPool.position.set(420, 0.02, 566);
  group.add(wfCliff, waterfallSheet, splashPool);

  // === 2b. Emerald Alpine Lake (Scenic Mountain-Side Natural Lake + Pebble Shoreline + Wooden Dock) ===
  const lakeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0d9488,
      bumpMap: textures.waterWaveBump,
      bumpScale: 0.2,
      roughness: 0.12,
      metalness: 0.32,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
    })
  );
  const lakeShore = new THREE.Mesh(
    track(new THREE.CircleGeometry(96, 36)),
    track(new THREE.MeshStandardMaterial({ color: 0xc2b293, roughness: 0.94 }))
  );
  lakeShore.rotation.x = -Math.PI / 2;
  lakeShore.scale.set(1.15, 0.85, 1);
  lakeShore.position.set(-280, -0.09, -430);
  const alpineLake = new THREE.Mesh(track(new THREE.CircleGeometry(84, 36)), lakeMat);
  alpineLake.rotation.x = -Math.PI / 2;
  alpineLake.scale.set(1.15, 0.85, 1);
  alpineLake.position.set(-280, -0.04, -430);
  // Wooden lakeside pier dock + mooring bollards
  const lakeDock = new THREE.Mesh(track(new THREE.BoxGeometry(10, 0.4, 34)), pierMat);
  lakeDock.position.set(-245, 0.28, -365);
  const dockPostGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 1.3, 8));
  for (const pz of [-378, -366, -354]) {
    const pL = new THREE.Mesh(dockPostGeo, pierMat);
    pL.position.set(-249.5, 0.8, pz);
    const pR = pL.clone();
    pR.position.x = -240.5;
    group.add(pL, pR);
  }
  const lakeCh = chunkStreamer.getOrCreateChunk(-280, -430);
  lakeCh.group.add(lakeShore, alpineLake, lakeDock);

  // === 2c. Snow-Capped Alpine Peaks around Mountain Region & Lake ===
  const rockPeakMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 }));
  const snowCapMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 }));
  const alpinePeaks: [number, number, number, number][] = [
    [-210, -560, 56, 128],
    [-110, -680, 62, 145],
    [165, -520, 52, 122],
    [195, -690, 58, 138],
    [25, -810, 48, 118],
    [-390, -540, 44, 96],
  ];
  for (const [px, pz, r, h] of alpinePeaks) {
    const pkCh = chunkStreamer.getOrCreateChunk(px, pz);
    const base = new THREE.Mesh(track(new THREE.ConeGeometry(r, h, 7)), rockPeakMat);
    base.position.set(px, h * 0.45, pz);
    const snow = new THREE.Mesh(track(new THREE.ConeGeometry(r * 0.42, h * 0.36, 7)), snowCapMat);
    snow.position.set(px, h * 0.78, pz);
    pkCh.group.add(base, snow);
  }

  // === 2d. Four Distinct Bridge Landmarks across Rivers, Coast & Expressways ===
  const steelBridgeMat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.36 }));
  const concreteMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 }));

  // (i) Steel Truss Arch Bridge over Tropical Forest River (x=420, z=140)
  const trussCh = chunkStreamer.getOrCreateChunk(420, 140);
  const trussGroup = new THREE.Group();
  trussGroup.position.set(420, 0, 140);
  for (const side of [-11.5, 11.5]) {
    const archCurve = new THREE.Mesh(
      track(new THREE.TorusGeometry(24, 0.7, 8, 22, Math.PI)),
      track(new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.55, roughness: 0.34 }))
    );
    archCurve.position.set(0, 0.4, side);
    trussGroup.add(archCurve);
    for (let sx = -18; sx <= 18; sx += 6) {
      const h = Math.sqrt(Math.max(0, 24 * 24 - sx * sx)) + 0.2;
      const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, h, 6)), steelBridgeMat);
      rod.position.set(sx, h / 2, side);
      trussGroup.add(rod);
    }
  }
  trussCh.group.add(trussGroup);

  // (ii) Timber Forest Bridge beside Cascading Waterfall (x=420, z=510)
  const wfBridgeCh = chunkStreamer.getOrCreateChunk(420, 510);
  const timberDeck = new THREE.Mesh(track(new THREE.BoxGeometry(36, 0.55, 12)), pierMat);
  timberDeck.position.set(420, 0.45, 510);
  const railGeo = track(new THREE.BoxGeometry(36, 1.1, 0.35));
  const tRL = new THREE.Mesh(railGeo, pierMat);
  tRL.position.set(420, 1.2, 504.2);
  const tRR = tRL.clone();
  tRR.position.z = 515.8;
  wfBridgeCh.group.add(timberDeck, tRL, tRR);

  // (iii) Grand Suspension Bridge H-Towers & Parabolic Cables framing Coastal Paradise Bay (x=0, z=140)
  const suspCh = chunkStreamer.getOrCreateChunk(0, 140);
  const suspGroup = new THREE.Group();
  suspGroup.position.set(0, 0, 140);
  const suspTowerMat = track(new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.42, roughness: 0.38 }));
  for (const tx of [-52, 52]) {
    for (const tz of [-12, 12]) {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 48, 2.6)), suspTowerMat);
      leg.position.set(tx, 24, tz);
      suspGroup.add(leg);
    }
    const crossHi = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 2.2, 26)), suspTowerMat);
    crossHi.position.set(tx, 43, 0);
    const crossMid = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 1.8, 26)), suspTowerMat);
    crossMid.position.set(tx, 24, 0);
    suspGroup.add(crossHi, crossMid);
  }
  // Sweeping suspension main cables
  for (const cz of [-12, 12]) {
    const cablePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = -52 + t * 104;
      const y = 13 + Math.pow((t - 0.5) * 2, 2) * 33;
      cablePts.push(new THREE.Vector3(x, y, cz));
    }
    const curve = new THREE.CatmullRomCurve3(cablePts);
    const cable = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 24, 0.36, 6, false)), steelBridgeMat);
    suspGroup.add(cable);
  }
  suspCh.group.add(suspGroup);

  // (iv) Concrete Highway Viaduct Overpass Arch spanning Industrial West Expressway (x=-340, z=-195)
  const viaCh = chunkStreamer.getOrCreateChunk(-340, -195);
  const viaBeam = new THREE.Mesh(track(new THREE.BoxGeometry(14, 1.8, 62)), concreteMat);
  viaBeam.position.set(-340, 12.5, -195);
  for (const vz of [-216, -174]) {
    const pier = new THREE.Mesh(track(new THREE.BoxGeometry(10, 12.5, 2.4)), concreteMat);
    pier.position.set(-340, 6.25, vz);
    viaCh.group.add(pier);
  }
  viaCh.group.add(viaBeam);

  // 3. Urban Concrete Plaza Pads beneath Mega City downtown blocks
  const plazaTex = textures.sidewalkMap.clone();
  plazaTex.needsUpdate = true;
  plazaTex.repeat.set(8, 6);
  track(plazaTex);
  const plazaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd1d7e0,
      map: plazaTex,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const cityBlocks: { x: number; z: number; w: number; d: number }[] = [
    { x: -64, z: -88, w: 86, d: 52 },
    { x: 64, z: -88, w: 86, d: 52 },
    { x: -64, z: -160, w: 86, d: 48 },
    { x: 64, z: -160, w: 86, d: 48 },
    { x: -64, z: -6, w: 86, d: 68 },
    { x: 64, z: -6, w: 86, d: 68 },
    { x: -64, z: 90, w: 86, d: 72 },
    { x: 64, z: 90, w: 86, d: 72 },
  ];
  for (const blk of cityBlocks) {
    const pm = new THREE.Mesh(track(new THREE.BoxGeometry(blk.w, 0.14, blk.d)), plazaMat);
    pm.position.set(blk.x, -0.09, blk.z);
    pm.receiveShadow = true;
    group.add(pm);
  }

  // 4. Connected Road Network (all 10 regions)
  const roadMaterials: THREE.MeshStandardMaterial[] = [];
  const lineMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 }));
  const yellowLineMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 }));
  const curbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sidewalkMap,
      roughness: 0.85,
    })
  );

  for (const seg of ROAD_SEGMENTS) {
    const dx = seg.x2 - seg.x1;
    const dz = seg.z2 - seg.z1;
    const length = Math.hypot(dx, dz) + seg.width * 0.6;
    const cx = (seg.x1 + seg.x2) / 2;
    const cz = (seg.z1 + seg.z2) / 2;
    const angle = Math.atan2(dx, dz);

    const isDirt = seg.type === 'dirt';
    const roadTex = textures.asphaltMap.clone();
    roadTex.needsUpdate = true;
    roadTex.repeat.set(1, Math.max(1, Math.round(length / 24)));
    track(roadTex);

    const roadMat = track(
      new THREE.MeshStandardMaterial({
        color: isDirt ? 0x9c7b52 : seg.type === 'drag' ? 0xd9d9e0 : 0xffffff,
        map: isDirt ? textures.groundMap : roadTex,
        bumpMap: isDirt ? textures.groundBump : textures.asphaltBump,
        bumpScale: isDirt ? 0.16 : 0.08,
        roughness: isDirt ? 0.96 : 0.82,
        metalness: isDirt ? 0.0 : 0.06,
      })
    );
    roadMaterials.push(roadMat);

    const yOff =
      seg.type === 'boulevard'
        ? 0.06
        : seg.type === 'coastal'
        ? 0.045
        : seg.type === 'highway'
        ? 0.036
        : seg.type === 'mountain'
        ? 0.03
        : isDirt
        ? 0.008
        : 0.018;
    const roadGeo = track(new THREE.PlaneGeometry(seg.width, length));
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(cx, yOff, cz);
    roadMesh.rotation.z = angle;
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    if (seg.hasLines && !isDirt) {
      const roadGroup = new THREE.Group();
      roadGroup.position.set(cx, yOff + 0.012, cz);
      roadGroup.rotation.y = angle;

      if (seg.type === 'boulevard' || seg.type === 'highway') {
        const medGeo = track(new THREE.PlaneGeometry(0.18, length - 6));
        const mL = new THREE.Mesh(medGeo, yellowLineMat);
        mL.rotation.x = -Math.PI / 2;
        mL.position.set(-0.24, 0, 0);
        const mR = mL.clone();
        mR.position.x = 0.24;
        roadGroup.add(mL, mR);

        const laneCount = Math.min(22, Math.max(4, Math.floor(length / 24)));
        const laneDashGeo = track(new THREE.PlaneGeometry(0.2, 4.4));
        for (let i = 0; i < laneCount; i++) {
          const z = -length / 2 + 10 + i * ((length - 20) / Math.max(1, laneCount - 1));
          const dL = new THREE.Mesh(laneDashGeo, lineMat);
          dL.rotation.x = -Math.PI / 2;
          dL.position.set(-seg.width * 0.23, 0, z);
          const dR = dL.clone();
          dR.position.x = seg.width * 0.23;
          roadGroup.add(dL, dR);
        }
      } else {
        const dashCount = Math.min(20, Math.max(3, Math.floor(length / 22)));
        const dashGeo = track(new THREE.PlaneGeometry(0.24, 4.5));
        for (let i = 0; i < dashCount; i++) {
          const z = -length / 2 + 8 + i * ((length - 16) / Math.max(1, dashCount - 1));
          const dash = new THREE.Mesh(dashGeo, seg.type === 'coastal' || seg.type === 'mountain' ? yellowLineMat : lineMat);
          dash.rotation.x = -Math.PI / 2;
          dash.position.set(0, 0, z);
          roadGroup.add(dash);
        }
      }

      const edgeGeo = track(new THREE.PlaneGeometry(0.2, length - 4));
      const eL = new THREE.Mesh(edgeGeo, lineMat);
      eL.rotation.x = -Math.PI / 2;
      eL.position.set(-seg.width * 0.44, 0, 0);
      const eR = eL.clone();
      eR.position.x = seg.width * 0.44;
      roadGroup.add(eL, eR);

      if (seg.hasCurb && seg.id === 'grand_blvd') {
        const cGeo = track(new THREE.BoxGeometry(2.4, 0.14, length - seg.width * 0.5));
        const cL = new THREE.Mesh(cGeo, curbMat);
        cL.position.set(-seg.width / 2 - 1.2, 0.02, 0);
        cL.receiveShadow = true;
        const cR = cL.clone();
        cR.position.x = seg.width / 2 + 1.2;
        roadGroup.add(cL, cR);
      }

      group.add(roadGroup);
    }
  }

  // Zebra Crosswalks cleanly raised above yellow medians
  const cwMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.crosswalkMap,
      transparent: true,
      alphaTest: 0.3,
      roughness: 0.72,
      depthWrite: true,
    })
  );
  const cwGeo = track(new THREE.PlaneGeometry(20, 3.4));
  const cwCoords: { x: number; z: number; rot: number }[] = [
    { x: 0, z: 29, rot: 0 },
    { x: 0, z: 51, rot: 0 },
    { x: 0, z: -38, rot: 0 },
    { x: 0, z: -62, rot: 0 },
    { x: 0, z: -114, rot: 0 },
    { x: 0, z: -136, rot: 0 },
    { x: -13, z: -50, rot: Math.PI / 2 },
    { x: 13, z: -50, rot: Math.PI / 2 },
    { x: -13, z: 40, rot: Math.PI / 2 },
    { x: 13, z: 40, rot: Math.PI / 2 },
  ];
  for (const cw of cwCoords) {
    const mesh = new THREE.Mesh(cwGeo, cwMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = cw.rot;
    mesh.position.set(cw.x, 0.088, cw.z);
    group.add(mesh);
  }

  // Red & White Racing Valley Apex Rumble Strips along Drag Strip (x = 195 & x = 760)
  const rumbleRed = track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 }));
  const rumbleWhite = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 }));
  const rumbleGeo = track(new THREE.BoxGeometry(0.85, 0.08, 4.5));
  for (let z = -185; z <= 80; z += 9) {
    const rL = new THREE.Mesh(rumbleGeo, Math.floor((z + 200) / 9) % 2 === 0 ? rumbleRed : rumbleWhite);
    rL.position.set(185.6, 0.04, z);
    const rR = rL.clone();
    rR.position.x = 204.4;
    group.add(rL, rR);
  }
  // Racing Valley checkered finish gantry over x=760 straight
  const raceArch = new THREE.Group();
  raceArch.position.set(760, 0, -40);
  const raMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4, metalness: 0.4 }));
  const raL = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 12, 1.4)), raMat);
  raL.position.set(-12, 6, 0);
  const raR = raL.clone();
  raR.position.x = 12;
  const raBar = new THREE.Mesh(track(new THREE.BoxGeometry(26, 2.2, 1.6)), raMat);
  raBar.position.set(0, 11.2, 0);
  raceArch.add(raL, raR, raBar);
  chunkStreamer.getOrCreateChunk(760, -40).group.add(raceArch);

  // Overhead Highway Traffic Signal Gantries with readable procedural signs
  const gantryMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 }));
  const sigGreenMat = track(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  const sigAmberMat = track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  const gantrySideMat = track(new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.45 }));
  const gantryConfigs: { z: number; left: string; right: string; center: string }[] = [
    { z: 40, left: '← GARAGE', center: '▲ DOWNTOWN', right: 'SHOWROOM →' },
    { z: -50, left: '← INDUSTRIAL', center: '▲ MOUNTAIN TUNNEL', right: 'RACING VALLEY →' },
    { z: -125, left: '← DESERT HWY', center: '▲ SECRET RIDGE', right: 'LUXURY →' },
  ];
  for (const cfg of gantryConfigs) {
    const gg = new THREE.Group();
    gg.position.set(0, 0, cfg.z);
    const pL = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 8.8, 0.65)), gantryMat);
    pL.position.set(-12.2, 4.4, 0);
    const pR = pL.clone();
    pR.position.x = 12.2;
    const crossBar = new THREE.Mesh(track(new THREE.BoxGeometry(25.2, 0.7, 0.7)), gantryMat);
    crossBar.position.set(0, 8.5, 0);

    const sc = document.createElement('canvas');
    sc.width = 512;
    sc.height = 112;
    const sctx = sc.getContext('2d')!;
    sctx.fillStyle = '#065f46';
    sctx.fillRect(0, 0, 512, 112);
    sctx.strokeStyle = '#f8fafc';
    sctx.lineWidth = 5;
    sctx.strokeRect(6, 6, 500, 100);
    sctx.fillStyle = '#f8fafc';
    sctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText(cfg.center, 256, 36);
    sctx.font = '600 17px system-ui, -apple-system, sans-serif';
    sctx.fillStyle = '#d1fae5';
    sctx.textAlign = 'left';
    sctx.fillText(cfg.left, 20, 78);
    sctx.textAlign = 'right';
    sctx.fillText(cfg.right, 492, 78);
    const signTex = track(new THREE.CanvasTexture(sc));
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signFaceMat = track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42, metalness: 0.08 }));
    const signBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(7.8, 1.65, 0.22)),
      [gantrySideMat, gantrySideMat, gantrySideMat, gantrySideMat, signFaceMat, signFaceMat]
    );
    signBoard.position.set(0, 9.0, 0.45);
    const sigL = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.55, 0.45)), sigGreenMat);
    sigL.position.set(-5.8, 8.2, 0.45);
    const sigR = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.55, 0.45)), cfg.z === -50 ? sigAmberMat : sigGreenMat);
    sigR.position.set(5.8, 8.2, 0.45);
    gg.add(pL, pR, crossBar, signBoard, sigL, sigR);
    group.add(gg);
  }

  // 5. Iconic Cable-Stayed Landmark Bridge Arch spanning Grand Boulevard north skyline
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, -90);
  const archMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.55, roughness: 0.32 }));
  const archAccent = track(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.38, roughness: 0.3 })
  );
  const cableMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 }));
  const legGeo = track(new THREE.BoxGeometry(2.6, 38, 4.2));
  const legL = new THREE.Mesh(legGeo, archMat);
  legL.position.set(-16, 19, 0);
  legL.rotation.z = -0.14;
  legL.castShadow = !isSoftwareGl;
  const legR = legL.clone();
  legR.position.x = 16;
  legR.rotation.z = 0.14;
  const beam = new THREE.Mesh(track(new THREE.BoxGeometry(30, 3.2, 4.8)), archMat);
  beam.position.set(0, 35.8, 0);
  const neonStrip = new THREE.Mesh(track(new THREE.BoxGeometry(27, 0.65, 5.1)), archAccent);
  neonStrip.position.set(0, 35.2, 0);
  archGroup.add(legL, legR, beam, neonStrip);

  const cableGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 1, 6));
  const upVec = new THREE.Vector3(0, 1, 0);
  for (const sideX of [-1, 1]) {
    for (const dirZ of [-1, 1]) {
      for (let c = 0; c < 4; c++) {
        const start = new THREE.Vector3(sideX * 13.6, 21 + c * 3.4, 0);
        const end = new THREE.Vector3(sideX * 12.2, 0.2, dirZ * (10 + c * 6.5));
        const delta = new THREE.Vector3().subVectors(end, start);
        const cable = new THREE.Mesh(cableGeo, cableMat);
        cable.position.copy(start).addScaledVector(delta, 0.5);
        cable.scale.set(1, delta.length(), 1);
        cable.quaternion.setFromUnitVectors(upVec, delta.clone().normalize());
        archGroup.add(cable);
      }
    }
  }
  group.add(archGroup);

  // Mountain Region Tunnel Archway (z = -695)
  const tunnelChunk = chunkStreamer.getOrCreateChunk(0, -695);
  const tunnelMat = track(new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.9 }));
  const tunnelLeft = new THREE.Mesh(track(new THREE.BoxGeometry(10, 16, 48)), tunnelMat);
  tunnelLeft.position.set(-14, 8, -695);
  const tunnelRight = tunnelLeft.clone();
  tunnelRight.position.x = 14;
  const tunnelRoof = new THREE.Mesh(track(new THREE.BoxGeometry(38, 8, 48)), tunnelMat);
  tunnelRoof.position.set(0, 18, -695);
  const tunnelLightMat = track(new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  const tlL = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 0.3, 44)), tunnelLightMat);
  tlL.position.set(-8.6, 12.5, -695);
  const tlR = tlL.clone();
  tlR.position.x = 8.6;
  tunnelChunk.group.add(tunnelLeft, tunnelRight, tunnelRoof, tlL, tlR);

  // Countryside Animated Spinning Wind Turbines!
  const turbineBlades: THREE.Group[] = [];
  const turbMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.18 }));
  const turbineCoords = [
    { x: -390, z: 220 },
    { x: -580, z: 260 },
    { x: -670, z: 360 },
    { x: -450, z: 470 },
  ];
  for (const tc of turbineCoords) {
    const ch = chunkStreamer.getOrCreateChunk(tc.x, tc.z);
    const tg = new THREE.Group();
    tg.position.set(tc.x, 0, tc.z);
    const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 1.15, 36, 8)), turbMat);
    mast.position.y = 18;
    const hub = new THREE.Group();
    hub.position.set(0, 36, 1.2);
    const nose = new THREE.Mesh(track(new THREE.ConeGeometry(1.1, 2.8, 8)), turbMat);
    nose.rotation.x = Math.PI / 2;
    hub.add(nose);
    for (let b = 0; b < 3; b++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.z = (b / 3) * Math.PI * 2;
      const blade = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 16, 0.3)), turbMat);
      blade.position.y = 8;
      bladeWrap.add(blade);
      hub.add(bladeWrap);
    }
    tg.add(mast, hub);
    ch.group.add(tg);
    turbineBlades.push(hub);
  }

  // Desert Region Red-Rock Canyon Mesas
  const mesaMat = track(new THREE.MeshStandardMaterial({ color: 0x9a4829, roughness: 0.94, metalness: 0.0 }));
  const mesaSpots = [
    { x: -430, z: -480, sx: 65, sy: 38, sz: 48 },
    { x: -690, z: -440, sx: 84, sy: 54, sz: 62 },
    { x: -490, z: -640, sx: 70, sy: 44, sz: 52 },
    { x: -850, z: -580, sx: 90, sy: 62, sz: 74 },
  ];
  for (const ms of mesaSpots) {
    const ch = chunkStreamer.getOrCreateChunk(ms.x, ms.z);
    const mesa = new THREE.Mesh(track(new THREE.CylinderGeometry(0.68, 1.0, 1, 7)), mesaMat);
    mesa.scale.set(ms.sx, ms.sy, ms.sz);
    mesa.position.set(ms.x, ms.sy / 2 - 2, ms.z);
    ch.group.add(mesa);
  }

  // Industrial Freight Gantry Crane Landmark
  const indChunk = chunkStreamer.getOrCreateChunk(-480, -10);
  const craneMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.45 }));
  const craneLegGeo = track(new THREE.BoxGeometry(1.8, 28, 1.8));
  const cr1 = new THREE.Mesh(craneLegGeo, craneMat);
  cr1.position.set(-405, 14, -20);
  const cr2 = cr1.clone();
  cr2.position.x = -385;
  const crArm = new THREE.Mesh(track(new THREE.BoxGeometry(44, 2.2, 2.6)), craneMat);
  crArm.position.set(-395, 28, -20);
  indChunk.group.add(cr1, cr2, crArm);

  // 6. All Region Buildings placed into Modular Streaming Chunks
  const buildingEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.buildingMap,
      emissiveMap: textures.buildingEmissive,
      emissive: 0xffe4b5,
      emissiveIntensity: 0.15,
      roughness: 0.4,
      metalness: 0.42,
    })
  );
  const beaconMat = track(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const hvacMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68, metalness: 0.4 }));
  const beaconMeshes: THREE.Mesh[] = [];

  for (const b of BUILDINGS) {
    const ch = chunkStreamer.getOrCreateChunk(b.x, b.z);
    if (Math.hypot(b.x, b.z) < 220) {
      ch.alwaysVisible = true;
    }

    const bGroup = new THREE.Group();
    bGroup.position.set(b.x, 0, b.z);

    if (b.style === 'garage_hub' || b.style === 'showroom_hub') {
      const baseMat = track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.52, metalness: 0.35 }));
      const accentMat = track(
        new THREE.MeshStandardMaterial({
          color: b.accentColor,
          emissive: b.accentColor,
          emissiveIntensity: 0.85,
          roughness: 0.25,
        })
      );
      const main = new THREE.Mesh(track(new THREE.BoxGeometry(b.w, b.h, b.d)), baseMat);
      main.position.y = b.h / 2;
      main.castShadow = !isSoftwareGl;
      main.receiveShadow = true;
      const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(b.w + 3.4, 0.85, b.d + 4.4)), baseMat);
      canopy.position.y = b.h + 0.4;
      const signBand = new THREE.Mesh(track(new THREE.BoxGeometry(b.w + 3.6, 0.75, 0.42)), accentMat);
      signBand.position.set(0, b.h - 0.5, -b.d / 2 - 2.1);
      const signBandFront = signBand.clone();
      signBandFront.position.z = b.d / 2 + 2.1;
      // Recessed glowing enterable garage roll-up bay door facade!
      const rollDoor = new THREE.Mesh(
        track(new THREE.BoxGeometry(10.5, 5.8, 0.5)),
        track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 }))
      );
      rollDoor.position.set(0, 2.9, -b.d / 2 - 0.12);
      const portalGlow = new THREE.Mesh(
        track(new THREE.BoxGeometry(11.1, 0.35, 0.6)),
        accentMat
      );
      portalGlow.position.set(0, 6.0, -b.d / 2 - 0.18);
      bGroup.add(main, canopy, signBand, signBandFront, rollDoor, portalGlow);

      const glassFront = new THREE.Mesh(
        track(new THREE.PlaneGeometry(b.w * 0.78, b.h * 0.58)),
        track(
          new THREE.MeshPhysicalMaterial({
            color: b.style === 'showroom_hub' ? 0xbae6fd : 0xfde68a,
            emissive: b.style === 'showroom_hub' ? 0x0284c7 : 0xd97706,
            emissiveIntensity: 0.38,
            roughness: 0.1,
            metalness: 0.55,
          })
        )
      );
      glassFront.position.set(0, b.h * 0.36, b.d / 2 + 0.08);
      bGroup.add(glassFront);
    } else if (b.style === 'observatory') {
      const base = new THREE.Mesh(
        track(new THREE.CylinderGeometry(b.w * 0.45, b.w * 0.52, b.h * 0.55, 16)),
        track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.65 }))
      );
      base.position.y = b.h * 0.275;
      const dome = new THREE.Mesh(
        track(new THREE.SphereGeometry(b.w * 0.44, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
        track(new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.2, clearcoat: 0.8 }))
      );
      dome.position.y = b.h * 0.55;
      const ring = new THREE.Mesh(
        track(new THREE.TorusGeometry(b.w * 0.46, 0.45, 8, 24)),
        track(new THREE.MeshBasicMaterial({ color: b.accentColor }))
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = b.h * 0.55;
      bGroup.add(base, dome, ring);
    } else if (b.style === 'factory') {
      const mat = track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.78, metalness: 0.28 }));
      const main = new THREE.Mesh(track(new THREE.BoxGeometry(b.w, b.h * 0.65, b.d)), mat);
      main.position.y = b.h * 0.325;
      const stackGeo = track(new THREE.CylinderGeometry(1.6, 2.2, b.h * 1.45, 10));
      const st1 = new THREE.Mesh(stackGeo, hvacMat);
      st1.position.set(-b.w * 0.32, b.h * 0.9, -b.d * 0.28);
      const st2 = st1.clone();
      st2.position.x = -b.w * 0.14;
      bGroup.add(main, st1, st2);
    } else if (b.style === 'tower' || b.style === 'midrise' || b.style === 'hotel') {
      const mat = buildingEmissiveMat.clone();
      mat.color.set(b.color).lerp(new THREE.Color('#ffffff'), b.style === 'hotel' ? 0.68 : 0.46);
      track(mat);

      if (b.style === 'tower' || b.style === 'hotel') {
        const podH = 7.5;
        const podium = new THREE.Mesh(
          track(new THREE.BoxGeometry(b.w + 2.2, podH, b.d + 2.2)),
          track(new THREE.MeshStandardMaterial({ color: 0x16202e, roughness: 0.5, metalness: 0.45 }))
        );
        podium.position.y = podH / 2;
        podium.receiveShadow = true;
        bGroup.add(podium);
      }

      const main = new THREE.Mesh(track(new THREE.BoxGeometry(b.w, b.h, b.d)), mat);
      main.position.y = b.h / 2;
      main.castShadow = !isSoftwareGl;
      main.receiveShadow = true;
      bGroup.add(main);

      let roofY = b.h;
      if (b.h >= 60) {
        const tierH = b.h * 0.16;
        const tier = new THREE.Mesh(track(new THREE.BoxGeometry(b.w * 0.72, tierH, b.d * 0.72)), mat);
        tier.position.y = b.h + tierH / 2;
        bGroup.add(tier);
        roofY = b.h + tierH;

        const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.38, 12, 6)), hvacMat);
        mast.position.y = roofY + 6;
        const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.55, 8, 8)), beaconMat);
        beacon.position.y = roofY + 12.2;
        bGroup.add(mast, beacon);
        beaconMeshes.push(beacon);
      }

      const crown = new THREE.Mesh(track(new THREE.BoxGeometry(b.w * 0.52, 2.2, b.d * 0.52)), hvacMat);
      crown.position.y = roofY + 1.1;
      const trim = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w + 0.6, 0.7, b.d + 0.6)),
        track(new THREE.MeshStandardMaterial({ color: b.accentColor, emissive: b.accentColor, emissiveIntensity: 0.45 }))
      );
      trim.position.y = b.h - 1.2;
      bGroup.add(crown, trim);
    } else if (b.style === 'farmhouse') {
      const wall = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w, b.h * 0.65, b.d)),
        track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.85 }))
      );
      wall.position.y = b.h * 0.325;
      const roof = new THREE.Mesh(
        track(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.78, b.h * 0.5, 4)),
        track(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }))
      );
      roof.position.y = b.h * 0.88;
      roof.rotation.y = Math.PI / 4;
      bGroup.add(wall, roof);
    } else if (b.style === 'grandstand') {
      const stand = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w, b.h, b.d)),
        track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.62 }))
      );
      stand.position.y = b.h / 2;
      const canopy = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w + 2, 1.2, b.d * 0.7)),
        track(new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.4 }))
      );
      canopy.position.set(0, b.h + 1.4, b.d * 0.2);
      bGroup.add(stand, canopy);
    } else if (b.style === 'stadium') {
      const bowl = new THREE.Mesh(
        track(new THREE.CylinderGeometry(b.w * 0.5, b.w * 0.44, b.h, 24, 1, true)),
        track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.52, side: THREE.DoubleSide }))
      );
      bowl.scale.set(1, 1, b.d / b.w);
      bowl.position.y = b.h / 2;
      const rim = new THREE.Mesh(
        track(new THREE.TorusGeometry(b.w * 0.48, 1.8, 8, 28)),
        track(new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.35, metalness: 0.5 }))
      );
      rim.rotation.x = Math.PI / 2;
      rim.scale.set(1, b.d / b.w, 1);
      rim.position.y = b.h;
      const mastGeo = track(new THREE.BoxGeometry(1.1, 16, 1.1));
      const bulbMat = track(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      for (const [mx, mz] of [[-b.w * 0.42, -b.d * 0.36], [b.w * 0.42, -b.d * 0.36], [-b.w * 0.42, b.d * 0.36], [b.w * 0.42, b.d * 0.36]]) {
        const mast = new THREE.Mesh(mastGeo, steelBridgeMat);
        mast.position.set(mx, b.h + 7, mz);
        const bulb = new THREE.Mesh(track(new THREE.BoxGeometry(3.5, 2, 1)), bulbMat);
        bulb.position.set(mx, b.h + 15.5, mz);
        bGroup.add(mast, bulb);
      }
      bGroup.add(bowl, rim);
    } else if (b.style === 'museum') {
      const base = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w, b.h * 0.72, b.d)),
        track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.65 }))
      );
      base.position.y = b.h * 0.36;
      const colGeo = track(new THREE.CylinderGeometry(0.9, 1.0, b.h * 0.68, 10));
      for (let cx = -b.w * 0.4; cx <= b.w * 0.4; cx += b.w * 0.16) {
        const c = new THREE.Mesh(colGeo, concreteMat);
        c.position.set(cx, b.h * 0.34, b.d * 0.52);
        bGroup.add(c);
      }
      const pyramid = new THREE.Mesh(
        track(new THREE.ConeGeometry(Math.min(b.w, b.d) * 0.38, b.h * 0.55, 4)),
        track(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.08, metalness: 0.35, clearcoat: 1.0 }))
      );
      pyramid.position.y = b.h * 0.96;
      pyramid.rotation.y = Math.PI / 4;
      bGroup.add(base, pyramid);
    } else if (b.style === 'airport_hangar') {
      const arch = new THREE.Mesh(
        track(new THREE.CylinderGeometry(b.d * 0.52, b.d * 0.52, b.w, 16, 1, false, 0, Math.PI)),
        track(new THREE.MeshStandardMaterial({ color: b.color, metalness: 0.6, roughness: 0.38 }))
      );
      arch.rotation.z = Math.PI / 2;
      arch.position.y = 0;
      const tower = new THREE.Mesh(
        track(new THREE.BoxGeometry(7, b.h * 1.45, 7)),
        track(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 }))
      );
      tower.position.set(b.w * 0.56, b.h * 0.72, 0);
      const cab = new THREE.Mesh(
        track(new THREE.BoxGeometry(10, 4.5, 10)),
        track(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.12, metalness: 0.85 }))
      );
      cab.position.set(b.w * 0.56, b.h * 1.5, 0);
      bGroup.add(arch, tower, cab);
    } else if (b.style === 'service_station') {
      const canopy = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w, 1.4, b.d)),
        track(new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.35 }))
      );
      canopy.position.y = b.h;
      const pillarGeo = track(new THREE.BoxGeometry(0.9, b.h, 0.9));
      for (const [px, pz] of [[-b.w * 0.38, -b.d * 0.32], [b.w * 0.38, -b.d * 0.32], [-b.w * 0.38, b.d * 0.32], [b.w * 0.38, b.d * 0.32]]) {
        const p = new THREE.Mesh(pillarGeo, concreteMat);
        p.position.set(px, b.h / 2, pz);
        bGroup.add(p);
      }
      const shop = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w * 0.55, b.h * 0.65, b.d * 0.52)),
        track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.58 }))
      );
      shop.position.set(0, b.h * 0.325, -b.d * 0.38);
      bGroup.add(canopy, shop);
    } else if (b.style === 'restaurant') {
      const body = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w, b.h * 0.72, b.d)),
        track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.55 }))
      );
      body.position.y = b.h * 0.36;
      const deck = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w + 6, 0.6, b.d + 8)),
        pierMat
      );
      deck.position.y = 0.3;
      const awning = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w + 3, 0.8, 5)),
        track(new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.4 }))
      );
      awning.position.set(0, b.h * 0.58, b.d * 0.52 + 1.5);
      bGroup.add(body, deck, awning);
    } else if (b.style === 'barn') {
      const hall = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w, b.h * 0.68, b.d)),
        track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.82 }))
      );
      hall.position.y = b.h * 0.34;
      const roof = new THREE.Mesh(
        track(new THREE.CylinderGeometry(b.d * 0.55, b.d * 0.55, b.w + 1, 6, 1, false, 0, Math.PI)),
        track(new THREE.MeshStandardMaterial({ color: 0x3f2e22, roughness: 0.88 }))
      );
      roof.rotation.z = Math.PI / 2;
      roof.position.y = b.h * 0.68;
      const silo = new THREE.Mesh(
        track(new THREE.CylinderGeometry(3.8, 3.8, b.h * 1.45, 14)),
        track(new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.6, roughness: 0.38 }))
      );
      silo.position.set(b.w * 0.58, b.h * 0.72, 0);
      const siloCap = new THREE.Mesh(
        track(new THREE.SphereGeometry(3.8, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)),
        steelBridgeMat
      );
      siloCap.position.set(b.w * 0.58, b.h * 1.44, 0);
      bGroup.add(hall, roof, silo, siloCap);
    } else if (b.style === 'suburban_house') {
      const house = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w, b.h * 0.65, b.d)),
        track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.74 }))
      );
      house.position.y = b.h * 0.325;
      const roof = new THREE.Mesh(
        track(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.76, b.h * 0.48, 4)),
        track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86 }))
      );
      roof.position.y = b.h * 0.88;
      roof.rotation.y = Math.PI / 4;
      bGroup.add(house, roof);
    } else if (b.style === 'townhouse') {
      const palettes = ['#cbd5e1', '#d6c7b2', '#94a3b8', '#e2d9c8'];
      const segW = b.w / 4;
      for (let t = 0; t < 4; t++) {
        const th = b.h * (0.86 + (t % 2) * 0.16);
        const unit = new THREE.Mesh(
          track(new THREE.BoxGeometry(segW - 0.5, th, b.d)),
          track(new THREE.MeshStandardMaterial({ color: palettes[t % palettes.length], roughness: 0.68 }))
        );
        unit.position.set(-b.w * 0.375 + t * segW, th / 2, 0);
        const cornice = new THREE.Mesh(
          track(new THREE.BoxGeometry(segW - 0.2, 0.9, b.d + 0.6)),
          track(new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.45 }))
        );
        cornice.position.set(-b.w * 0.375 + t * segW, th + 0.45, 0);
        bGroup.add(unit, cornice);
      }
    } else {
      const mat = track(new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.72, metalness: 0.18 }));
      const main = new THREE.Mesh(track(new THREE.BoxGeometry(b.w, b.h, b.d)), mat);
      main.position.y = b.h / 2;
      main.castShadow = !isSoftwareGl;
      main.receiveShadow = true;
      const roof = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w + 1, 0.85, b.d + 1)),
        track(new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.48 }))
      );
      roof.position.y = b.h + 0.4;
      const winBand = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.w + 0.2, Math.min(2.2, b.h * 0.28), b.d + 0.2)),
        track(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.75 }))
      );
      winBand.position.y = b.h * 0.62;
      bGroup.add(main, roof, winBand);
    }

    ch.group.add(bGroup);
  }

  // Interactive ground beacon pads for ALL 3 enterable garages + Showroom!
  const padGeo = track(new THREE.RingGeometry(4.2, 5.4, 32));
  for (const gLoc of GARAGE_LOCATIONS) {
    const ch = chunkStreamer.getOrCreateChunk(gLoc.doorX, gLoc.doorZ);
    const pad = new THREE.Mesh(
      padGeo,
      track(
        new THREE.MeshBasicMaterial({
          color: gLoc.accentHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      )
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(gLoc.doorX, 0.1, gLoc.doorZ);
    ch.group.add(pad);
  }
  const showroomPad = new THREE.Mesh(
    padGeo,
    track(
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false })
    )
  );
  showroomPad.rotation.x = -Math.PI / 2;
  showroomPad.position.set(SHOWROOM_HUB.x, 0.1, SHOWROOM_HUB.z - 12);
  group.add(showroomPad);

  // 7. Distant Mountain Ridge Ring Backdrop (open ocean south!)
  const mountainMat = track(new THREE.MeshStandardMaterial({ color: 0x4b5c58, roughness: 0.94, metalness: 0.0 }));
  const mtnGeo = track(new THREE.ConeGeometry(130, 175, 7));
  const mtnCount = 34;
  const mtnInst = new THREE.InstancedMesh(mtnGeo, mountainMat, mtnCount);
  for (let i = 0; i < mtnCount; i++) {
    const angle = Math.PI * 0.08 + (i / (mtnCount - 1)) * Math.PI * 1.84;
    const mx = Math.cos(angle) * (1080 + rng() * 240);
    const mz = Math.sin(angle) * (960 + rng() * 240) - 240;
    if (mz > 280) {
      dummy.position.set(mx, -260, mz);
      dummy.scale.setScalar(0.01);
    } else {
      const s = 0.85 + rng() * 1.5;
      dummy.position.set(mx, 68 * s - 16, mz);
      dummy.rotation.set(0, rng() * Math.PI, 0);
      dummy.scale.set(s * 1.4, s, s * 1.2);
    }
    dummy.updateMatrix();
    mtnInst.setMatrixAt(i, dummy.matrix);
    cTmp.setHSL(0.45 + rng() * 0.08, 0.14, 0.28 + rng() * 0.1);
    mtnInst.setColorAt(i, cTmp);
  }
  mtnInst.instanceMatrix.needsUpdate = true;
  if (mtnInst.instanceColor) mtnInst.instanceColor.needsUpdate = true;
  mtnInst.computeBoundingSphere();
  group.add(mtnInst);

  // 8. Layered Instanced Vegetation (Cypress Pines + Tropical Forest Canopy + Beach Palms + Plaza Hedges)
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x463325, roughness: 0.92 }));
  const leafMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }));

  const cypressSpots: { x: number; z: number; scale: number }[] = [];
  // Grand Blvd tree-lined promenade
  for (let z = 155; z >= -180; z -= 30) {
    if (Math.abs(z - 40) < 16 || Math.abs(z + 50) < 18 || Math.abs(z + 125) < 16) continue;
    cypressSpots.push({ x: -16.5, z, scale: 0.9 + rng() * 0.35 });
    cypressSpots.push({ x: 16.5, z, scale: 0.9 + rng() * 0.35 });
  }
  // Mountain Region dense alpine forest
  const mtnTreeCount = isSoftwareGl ? 70 : 140;
  for (let i = 0; i < mtnTreeCount; i++) {
    const x = (rng() - 0.5) * 620;
    const z = -230 - rng() * 580;
    if (Math.abs(x) < 34 || Math.abs(x - 140) < 32 || Math.abs(x + 140) < 32) continue;
    cypressSpots.push({ x, z, scale: 1.05 + rng() * 0.75 });
  }
  // Tropical Forest dense emerald canopy
  const tropCount = isSoftwareGl ? 60 : 120;
  for (let i = 0; i < tropCount; i++) {
    const x = 300 + rng() * 440;
    const z = 175 + rng() * 340;
    if (Math.abs(x - 420) < 28 || Math.abs(x - 520) < 18) continue;
    cypressSpots.push({ x, z, scale: 1.15 + rng() * 0.85 });
  }

  const trunkGeo = track(new THREE.CylinderGeometry(0.24, 0.38, 4.6, 7));
  const crownGeo = track(new THREE.ConeGeometry(2.35, 5.4, 8));
  const crownUpperGeo = track(new THREE.ConeGeometry(1.7, 4.0, 8));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, cypressSpots.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, leafMat, cypressSpots.length);
  const crownTopInst = new THREE.InstancedMesh(crownUpperGeo, leafMat, cypressSpots.length);
  for (let i = 0; i < cypressSpots.length; i++) {
    const ts = cypressSpots[i];
    dummy.position.set(ts.x, 2.3 * ts.scale, ts.z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.setScalar(ts.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(ts.x, 5.4 * ts.scale, ts.z);
    dummy.scale.setScalar(ts.scale);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
    cTmp.setHSL(0.31 + rng() * 0.06, 0.48 + rng() * 0.14, 0.15 + rng() * 0.08);
    crownInst.setColorAt(i, cTmp);

    dummy.position.set(ts.x, 7.6 * ts.scale, ts.z);
    dummy.scale.setScalar(ts.scale * 0.95);
    dummy.updateMatrix();
    crownTopInst.setMatrixAt(i, dummy.matrix);
    cTmp.setHSL(0.3 + rng() * 0.06, 0.46 + rng() * 0.14, 0.19 + rng() * 0.08);
    crownTopInst.setColorAt(i, cTmp);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  crownTopInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  if (crownTopInst.instanceColor) crownTopInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  crownTopInst.computeBoundingSphere();
  group.add(trunkInst, crownInst, crownTopInst);

  // Beach Palm Trees along Coastal Paradise promenade
  const palmSpots: { x: number; z: number; scale: number }[] = [];
  for (let x = -720; x <= 720; x += 34) {
    if (Math.abs(x) < 18) continue;
    palmSpots.push({ x, z: 162, scale: 0.9 + rng() * 0.4 });
    palmSpots.push({ x: x + 12, z: 176, scale: 0.85 + rng() * 0.35 });
  }
  const palmTrunkGeo = track(new THREE.CylinderGeometry(0.18, 0.3, 8.2, 6));
  const palmFrondGeo = track(new THREE.ConeGeometry(2.6, 1.1, 6));
  const palmTrunkInst = new THREE.InstancedMesh(palmTrunkGeo, trunkMat, palmSpots.length);
  const palmCrownInst = new THREE.InstancedMesh(palmFrondGeo, leafMat, palmSpots.length);
  for (let i = 0; i < palmSpots.length; i++) {
    const ps = palmSpots[i];
    dummy.position.set(ps.x, 4.1 * ps.scale, ps.z);
    dummy.rotation.set((rng() - 0.5) * 0.14, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
    dummy.scale.setScalar(ps.scale);
    dummy.updateMatrix();
    palmTrunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(ps.x, 8.2 * ps.scale, ps.z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(ps.scale * 1.15, ps.scale * 0.9, ps.scale * 1.15);
    dummy.updateMatrix();
    palmCrownInst.setMatrixAt(i, dummy.matrix);
    cTmp.setHSL(0.28 + rng() * 0.05, 0.54, 0.24 + rng() * 0.08);
    palmCrownInst.setColorAt(i, cTmp);
  }
  palmTrunkInst.instanceMatrix.needsUpdate = true;
  palmCrownInst.instanceMatrix.needsUpdate = true;
  if (palmCrownInst.instanceColor) palmCrownInst.instanceColor.needsUpdate = true;
  palmTrunkInst.computeBoundingSphere();
  palmCrownInst.computeBoundingSphere();
  group.add(palmTrunkInst, palmCrownInst);

  // Trimmed Plaza Shrubs/Hedges flanking Grand Blvd
  const hedgeGeo = track(new THREE.BoxGeometry(1.4, 0.85, 5.2));
  const hedgeSpots: { x: number; z: number }[] = [];
  for (let z = 110; z >= -165; z -= 24) {
    if (Math.abs(z - 40) < 16 || Math.abs(z + 50) < 18 || Math.abs(z + 125) < 16) continue;
    hedgeSpots.push({ x: -19.5, z });
    hedgeSpots.push({ x: 19.5, z });
  }
  const hedgeInst = new THREE.InstancedMesh(hedgeGeo, leafMat, hedgeSpots.length);
  for (let i = 0; i < hedgeSpots.length; i++) {
    dummy.position.set(hedgeSpots[i].x, 0.42, hedgeSpots[i].z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    hedgeInst.setMatrixAt(i, dummy.matrix);
    cTmp.setHSL(0.32 + rng() * 0.04, 0.45, 0.17 + rng() * 0.05);
    hedgeInst.setColorAt(i, cTmp);
  }
  hedgeInst.instanceMatrix.needsUpdate = true;
  if (hedgeInst.instanceColor) hedgeInst.instanceColor.needsUpdate = true;
  hedgeInst.computeBoundingSphere();
  group.add(hedgeInst);

  // 9. Instanced Streetlamps + Zero-Cost Additive Ground Light Pools
  const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x2c3440, metalness: 0.7, roughness: 0.35 }));
  const streetLampMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd27d, emissiveIntensity: 0.35, roughness: 0.2 })
  );
  const lampPoolMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.lampGlowMap,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const lampSpots: { x: number; z: number }[] = [];
  for (let z = 140; z >= -180; z -= 36) {
    lampSpots.push({ x: -13.2, z });
    lampSpots.push({ x: 13.2, z });
  }
  for (let x = -720; x <= 720; x += 64) {
    if (Math.abs(x) < 20) continue;
    lampSpots.push({ x, z: 128 });
    lampSpots.push({ x, z: -61 });
  }
  const poleGeo = track(new THREE.CylinderGeometry(0.12, 0.18, 7.6, 6));
  const bulbGeo = track(new THREE.BoxGeometry(1.1, 0.22, 0.45));
  const poolGeo = track(new THREE.PlaneGeometry(14, 14));
  poolGeo.rotateX(-Math.PI / 2);

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampSpots.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, streetLampMat, lampSpots.length);
  const poolInst = new THREE.InstancedMesh(poolGeo, lampPoolMat, lampSpots.length);
  for (let i = 0; i < lampSpots.length; i++) {
    const ls = lampSpots[i];
    dummy.position.set(ls.x, 3.8, ls.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    const isCross = Math.abs(ls.z - 128) < 1 || Math.abs(ls.z + 61) < 1;
    const inward = isCross ? 0 : ls.x < 0 ? 0.55 : -0.55;
    dummy.position.set(ls.x + inward, 7.6, ls.z);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(ls.x + inward * 3.5, 0.09, ls.z);
    dummy.updateMatrix();
    poolInst.setMatrixAt(i, dummy.matrix);
  }
  poleInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  poolInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  poolInst.computeBoundingSphere();
  group.add(poleInst, bulbInst, poolInst);

  // 10. Spinning Collectible Velocity Coins across all 10 regions
  const coinGeo = track(new THREE.CylinderGeometry(1.2, 1.2, 0.28, 18));
  coinGeo.rotateZ(Math.PI / 2);
  const coinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      metalness: 0.9,
      roughness: 0.18,
      clearcoat: 1.0,
    })
  );
  const coinMeshes = new Map<string, THREE.Mesh>();
  for (const c of COLLECTIBLE_COINS) {
    const cm = new THREE.Mesh(coinGeo, coinMat);
    cm.position.set(c.x, 1.75, c.z);
    coinMeshes.set(c.id, cm);
    group.add(cm);
  }

  // 11. Ultra-Realistic Physical 3D Garage & Showroom Studio Interiors
  const garageBay = buildDetailedGarageBay(2400, 0, 0, '#f59e0b', '#1b222e', isSoftwareGl, 'garage');
  const showroomBay = buildDetailedGarageBay(2600, 0, 0, '#38bdf8', '#1c2636', isSoftwareGl, 'showroom');
  group.add(garageBay.group, showroomBay.group);

  // Perimeter guideposts marking outer boundary cleanly
  const postGeo = track(new THREE.BoxGeometry(0.5, 1.4, 0.5));
  const postMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 }));
  const postSpots: { x: number; z: number }[] = [];
  for (let i = -WORLD_HALF_SIZE + 40; i <= WORLD_HALF_SIZE - 40; i += 100) {
    postSpots.push({ x: i, z: -WORLD_HALF_SIZE + 8 });
    postSpots.push({ x: -WORLD_HALF_SIZE + 8, z: i });
    postSpots.push({ x: WORLD_HALF_SIZE - 8, z: i });
  }
  const postInst = new THREE.InstancedMesh(postGeo, postMat, postSpots.length);
  for (let i = 0; i < postSpots.length; i++) {
    dummy.position.set(postSpots[i].x, 0.7, postSpots[i].z);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    postInst.setMatrixAt(i, dummy.matrix);
  }
  postInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  group.add(postInst);

  return {
    group,
    chunkStreamer,
    roadMaterials,
    buildingEmissiveMat,
    streetLampMat,
    coinMeshes,
    waterMesh,
    garageBay,
    showroomBay,
    update: (time, nightFactor, wetness, collectedIds, playerX, playerZ, viewDistance) => {
      // Wet road specular reflections during rain
      const targetRough = 0.82 - wetness * 0.54;
      const targetMetal = 0.05 + wetness * 0.32;
      for (let i = 0; i < roadMaterials.length; i++) {
        roadMaterials[i].roughness = targetRough;
        roadMaterials[i].metalness = targetMetal;
      }

      buildingEmissiveMat.emissiveIntensity = 0.1 + nightFactor * 1.45;
      streetLampMat.emissiveIntensity = 0.25 + nightFactor * 2.8;
      lampPoolMat.opacity = nightFactor > 0.15 ? (nightFactor - 0.15) * 0.72 : 0;

      const blink = Math.sin(time * 3.8) > 0.25;
      for (let i = 0; i < beaconMeshes.length; i++) {
        beaconMeshes[i].visible = blink;
      }

      // Animate spinning Countryside wind turbines
      for (let i = 0; i < turbineBlades.length; i++) {
        turbineBlades[i].rotation.z = time * (0.9 + i * 0.12);
      }

      // Animate waterfall shimmer & live scrolling water waves across ocean, lake & river
      waterfallMat.opacity = 0.68 + Math.sin(time * 7.5) * 0.12;
      waterMat.roughness = 0.13 + Math.sin(time * 0.9) * 0.025;
      textures.waterWaveBump.offset.set(time * 0.025, time * 0.018);

      for (const [id, mesh] of coinMeshes) {
        const isCollected = collectedIds.has(id);
        mesh.visible = !isCollected;
        if (!isCollected) {
          mesh.rotation.y = time * 2.2;
          mesh.position.y = 1.7 + Math.sin(time * 3 + mesh.position.x * 0.2) * 0.28;
        }
      }

      const chunkStats = chunkStreamer.update(playerX, playerZ, viewDistance);
      return { activeChunks: chunkStats.active, totalChunks: chunkStats.total };
    },
    dispose: () => {
      garageBay.dispose();
      showroomBay.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
