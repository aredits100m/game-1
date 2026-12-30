import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  groundMap: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  buildingMap: THREE.CanvasTexture;
  buildingEmissive: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  crosswalkMap: THREE.CanvasTexture;
  lampGlowMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  carbonMap: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  tireTreadMap: THREE.CanvasTexture;
  tireTreadBump: THREE.CanvasTexture;
  brakeDiscMap: THREE.CanvasTexture;
  waterWaveBump: THREE.CanvasTexture;
  leatherMap: THREE.CanvasTexture;
  gaugeClusterMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  // 1. Asphalt Road Albedo & Bump
  const [ac, actx] = makeCanvas(512, 512);
  actx.fillStyle = '#1b1f26';
  actx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 22 + Math.floor(Math.random() * 20);
    actx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    actx.fillRect(x, y, 2, 2);
  }
  // Subtle tire wear streaks
  actx.fillStyle = 'rgba(8,10,14,0.28)';
  actx.fillRect(105, 0, 52, 512);
  actx.fillRect(355, 0, 52, 512);
  const asphaltMap = new THREE.CanvasTexture(ac);
  asphaltMap.colorSpace = THREE.SRGBColorSpace;
  asphaltMap.wrapS = asphaltMap.wrapT = THREE.RepeatWrapping;
  asphaltMap.anisotropy = maxAniso;

  const [abc, abctx] = makeCanvas(256, 256);
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 90 + Math.floor(Math.random() * 80);
    abctx.fillStyle = `rgb(${v},${v},${v})`;
    abctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltBump = new THREE.CanvasTexture(abc);
  asphaltBump.wrapS = asphaltBump.wrapT = THREE.RepeatWrapping;

  // 2. Ground Coastal Terrain Albedo & Bump
  const [gc, gctx] = makeCanvas(512, 512);
  gctx.fillStyle = '#2d452f';
  gctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 34 + Math.floor(Math.random() * 24);
    const g = 56 + Math.floor(Math.random() * 28);
    const b = 32 + Math.floor(Math.random() * 18);
    gctx.fillStyle = `rgba(${r},${g},${b},0.4)`;
    gctx.fillRect(x, y, 6 + Math.random() * 10, 6 + Math.random() * 10);
  }
  const groundMap = new THREE.CanvasTexture(gc);
  groundMap.colorSpace = THREE.SRGBColorSpace;
  groundMap.wrapS = groundMap.wrapT = THREE.RepeatWrapping;
  groundMap.repeat.set(36, 36);
  groundMap.anisotropy = maxAniso;

  const groundBump = new THREE.CanvasTexture(abc);
  groundBump.wrapS = groundBump.wrapT = THREE.RepeatWrapping;
  groundBump.repeat.set(42, 42);

  // 3. Modern Glass Curtain Wall Facade + Night Emissive Windows
  const [bc, bctx] = makeCanvas(256, 512);
  const [ec, ectx] = makeCanvas(256, 512);
  bctx.fillStyle = '#243245';
  bctx.fillRect(0, 0, 256, 512);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 256, 512);

  const cols = 10;
  const rows = 20;
  const cellW = 256 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    // Sleek dark metallic spandrel slab band
    bctx.fillStyle = '#182230';
    bctx.fillRect(0, r * cellH, 256, 5);
    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + 2;
      const wy = r * cellH + 6;
      const ww = cellW - 4;
      const wh = cellH - 8;
      const shade = 20 + Math.floor(Math.random() * 24);
      const warmGlass = Math.random() < 0.25;
      bctx.fillStyle = warmGlass
        ? `rgb(${shade + 22},${shade + 24},${shade + 28})`
        : `rgb(${shade},${shade + 18},${shade + 38})`;
      bctx.fillRect(wx, wy, ww, wh);
      // Crisp sky reflection band across top of glass pane
      bctx.fillStyle = 'rgba(180,218,255,0.22)';
      bctx.fillRect(wx, wy, ww, Math.max(2, Math.floor(wh * 0.25)));

      if (Math.random() < 0.34) {
        const warm = Math.random() < 0.65;
        ectx.fillStyle = warm ? '#fbbf24' : '#7dd3fc';
        ectx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
      }
    }
  }
  const buildingMap = new THREE.CanvasTexture(bc);
  buildingMap.colorSpace = THREE.SRGBColorSpace;
  buildingMap.wrapS = buildingMap.wrapT = THREE.RepeatWrapping;
  buildingMap.anisotropy = maxAniso;

  const buildingEmissive = new THREE.CanvasTexture(ec);
  buildingEmissive.colorSpace = THREE.SRGBColorSpace;
  buildingEmissive.wrapS = buildingEmissive.wrapT = THREE.RepeatWrapping;

  // 4. Sidewalk / Plaza concrete tiles
  const [sc, sctx] = makeCanvas(256, 256);
  sctx.fillStyle = '#aeb6c2';
  sctx.fillRect(0, 0, 256, 256);
  sctx.strokeStyle = 'rgba(48,58,72,0.34)';
  sctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    sctx.beginPath();
    sctx.moveTo(i, 0);
    sctx.lineTo(i, 256);
    sctx.stroke();
    sctx.beginPath();
    sctx.moveTo(0, i);
    sctx.lineTo(256, i);
    sctx.stroke();
  }
  const sidewalkMap = new THREE.CanvasTexture(sc);
  sidewalkMap.colorSpace = THREE.SRGBColorSpace;
  sidewalkMap.wrapS = sidewalkMap.wrapT = THREE.RepeatWrapping;
  sidewalkMap.anisotropy = maxAniso;

  // 5. Crisp zebra crosswalk texture
  const [xwc, xwctx] = makeCanvas(256, 64);
  xwctx.clearRect(0, 0, 256, 64);
  xwctx.fillStyle = 'rgba(241, 245, 249, 0.96)';
  const stripeCount = 10;
  const step = 256 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    xwctx.fillRect(i * step + 6, 8, step - 12, 48);
  }
  const crosswalkMap = new THREE.CanvasTexture(xwc);
  crosswalkMap.colorSpace = THREE.SRGBColorSpace;
  crosswalkMap.anisotropy = maxAniso;

  // 6. Warm streetlamp ground light pool (zero per-lamp GPU PointLight cost!)
  const [lc, lctx] = makeCanvas(128, 128);
  const lgrad = lctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  lgrad.addColorStop(0, 'rgba(255, 224, 150, 0.72)');
  lgrad.addColorStop(0.5, 'rgba(255, 200, 110, 0.24)');
  lgrad.addColorStop(1, 'rgba(255, 190, 90, 0)');
  lctx.fillStyle = lgrad;
  lctx.fillRect(0, 0, 128, 128);
  const lampGlowMap = new THREE.CanvasTexture(lc);
  lampGlowMap.colorSpace = THREE.SRGBColorSpace;

  // 7. Radial Contact Shadow disc
  const [cc, cctx] = makeCanvas(128, 128);
  const grad = cctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.82)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.42)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(cc);

  // 8. 2x2 Twill Carbon Fiber Weave (albedo + bump)
  const [cfc, cfctx] = makeCanvas(128, 128);
  const [cfbc, cfbctx] = makeCanvas(128, 128);
  cfctx.fillStyle = '#0d1015';
  cfctx.fillRect(0, 0, 128, 128);
  cfbctx.fillStyle = '#404040';
  cfbctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const diag = ((x + y) / 8) % 2 === 0;
      cfctx.fillStyle = diag ? '#222831' : '#13171e';
      cfctx.fillRect(x, y, 7, 7);
      cfctx.fillStyle = diag ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.22)';
      cfctx.fillRect(x, y, 7, 3);
      cfbctx.fillStyle = diag ? '#cfcfcf' : '#585858';
      cfbctx.fillRect(x, y, 7, 7);
    }
  }
  const carbonMap = new THREE.CanvasTexture(cfc);
  carbonMap.colorSpace = THREE.SRGBColorSpace;
  carbonMap.wrapS = carbonMap.wrapT = THREE.RepeatWrapping;
  carbonMap.repeat.set(8, 8);
  carbonMap.anisotropy = maxAniso;
  const carbonBump = new THREE.CanvasTexture(cfbc);
  carbonBump.wrapS = carbonBump.wrapT = THREE.RepeatWrapping;
  carbonBump.repeat.set(8, 8);

  // 9. Performance Tire Tread (directional V-grooves + sidewall tone)
  const [trc, trctx] = makeCanvas(256, 256);
  const [trbc, trbctx] = makeCanvas(256, 256);
  trctx.fillStyle = '#181a1f';
  trctx.fillRect(0, 0, 256, 256);
  trbctx.fillStyle = '#d0d0d0';
  trbctx.fillRect(0, 0, 256, 256);
  // Circumferential rain grooves
  for (const gx of [52, 104, 152, 204]) {
    trctx.fillStyle = '#090a0c';
    trctx.fillRect(gx - 4, 0, 8, 256);
    trbctx.fillStyle = '#181818';
    trbctx.fillRect(gx - 4, 0, 8, 256);
  }
  // Angled shoulder tread blocks
  trctx.strokeStyle = '#090a0c';
  trctx.lineWidth = 4;
  trbctx.strokeStyle = '#202020';
  trbctx.lineWidth = 4;
  for (let y = -32; y < 288; y += 22) {
    trctx.beginPath();
    trctx.moveTo(0, y);
    trctx.lineTo(128, y + 20);
    trctx.lineTo(256, y);
    trctx.stroke();
    trbctx.beginPath();
    trbctx.moveTo(0, y);
    trbctx.lineTo(128, y + 20);
    trbctx.lineTo(256, y);
    trbctx.stroke();
  }
  const tireTreadMap = new THREE.CanvasTexture(trc);
  tireTreadMap.colorSpace = THREE.SRGBColorSpace;
  tireTreadMap.wrapS = tireTreadMap.wrapT = THREE.RepeatWrapping;
  tireTreadMap.repeat.set(1, 3);
  const tireTreadBump = new THREE.CanvasTexture(trbc);
  tireTreadBump.wrapS = tireTreadBump.wrapT = THREE.RepeatWrapping;
  tireTreadBump.repeat.set(1, 3);

  // 10. Cross-Drilled Ventilated Brake Rotor Disc
  const [bdc, bdctx] = makeCanvas(256, 256);
  const bdGrad = bdctx.createRadialGradient(128, 128, 30, 128, 128, 126);
  bdGrad.addColorStop(0, '#334155');
  bdGrad.addColorStop(0.32, '#cbd5e1');
  bdGrad.addColorStop(0.65, '#94a3b8');
  bdGrad.addColorStop(1, '#e2e8f0');
  bdctx.fillStyle = bdGrad;
  bdctx.fillRect(0, 0, 256, 256);
  bdctx.fillStyle = '#0f172a';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    for (const r of [64, 84, 104]) {
      bdctx.beginPath();
      bdctx.arc(128 + Math.cos(a + r * 0.008) * r, 128 + Math.sin(a + r * 0.008) * r, 4, 0, Math.PI * 2);
      bdctx.fill();
    }
  }
  const brakeDiscMap = new THREE.CanvasTexture(bdc);
  brakeDiscMap.colorSpace = THREE.SRGBColorSpace;

  // 11. Animated Water Wave Bump Map (for lakes, rivers, ocean)
  const [wwc, wwctx] = makeCanvas(256, 256);
  wwctx.fillStyle = '#808080';
  wwctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const v =
        128 +
        Math.sin(x * 0.098 + y * 0.049) * 32 +
        Math.cos(x * 0.049 - y * 0.123) * 28 +
        Math.sin((x + y) * 0.196) * 16;
      const c = Math.max(0, Math.min(255, Math.round(v)));
      wwctx.fillStyle = `rgb(${c},${c},${c})`;
      wwctx.fillRect(x, y, 2, 2);
    }
  }
  const waterWaveBump = new THREE.CanvasTexture(wwc);
  waterWaveBump.wrapS = waterWaveBump.wrapT = THREE.RepeatWrapping;
  waterWaveBump.repeat.set(16, 16);

  // 12. Perforated Interior Leather Texture
  const [ltc, ltctx] = makeCanvas(128, 128);
  ltctx.fillStyle = '#15181e';
  ltctx.fillRect(0, 0, 128, 128);
  ltctx.fillStyle = '#090b0f';
  for (let y = 4; y < 128; y += 8) {
    for (let x = 4; x < 128; x += 8) {
      ltctx.fillRect(x, y, 2, 2);
    }
  }
  const leatherMap = new THREE.CanvasTexture(ltc);
  leatherMap.colorSpace = THREE.SRGBColorSpace;
  leatherMap.wrapS = leatherMap.wrapT = THREE.RepeatWrapping;
  leatherMap.repeat.set(4, 4);

  // 13. Curved Digital Sport Instrument Cluster Texture
  const [gcc, gcctx] = makeCanvas(512, 128);
  gcctx.fillStyle = '#05080f';
  gcctx.fillRect(0, 0, 512, 128);
  gcctx.strokeStyle = '#38bdf8';
  gcctx.lineWidth = 5;
  gcctx.beginPath();
  gcctx.arc(140, 86, 52, Math.PI, Math.PI * 1.9);
  gcctx.stroke();
  gcctx.strokeStyle = '#ef4444';
  gcctx.beginPath();
  gcctx.arc(372, 86, 52, Math.PI * 1.1, Math.PI * 2);
  gcctx.stroke();
  gcctx.fillStyle = '#f8fafc';
  gcctx.font = 'bold 34px monospace';
  gcctx.textAlign = 'center';
  gcctx.fillText('M-SPORT', 256, 62);
  gcctx.fillStyle = '#38bdf8';
  gcctx.font = 'bold 18px monospace';
  gcctx.fillText('000 KM/H   DRIFT READY', 256, 98);
  const gaugeClusterMap = new THREE.CanvasTexture(gcc);
  gaugeClusterMap.colorSpace = THREE.SRGBColorSpace;

  return {
    asphaltMap,
    asphaltBump,
    groundMap,
    groundBump,
    buildingMap,
    buildingEmissive,
    sidewalkMap,
    crosswalkMap,
    lampGlowMap,
    contactShadowMap,
    carbonMap,
    carbonBump,
    tireTreadMap,
    tireTreadBump,
    brakeDiscMap,
    waterWaveBump,
    leatherMap,
    gaugeClusterMap,
    dispose: () => {
      asphaltMap.dispose();
      asphaltBump.dispose();
      groundMap.dispose();
      groundBump.dispose();
      buildingMap.dispose();
      buildingEmissive.dispose();
      sidewalkMap.dispose();
      crosswalkMap.dispose();
      lampGlowMap.dispose();
      contactShadowMap.dispose();
      carbonMap.dispose();
      carbonBump.dispose();
      tireTreadMap.dispose();
      tireTreadBump.dispose();
      brakeDiscMap.dispose();
      waterWaveBump.dispose();
      leatherMap.dispose();
      gaugeClusterMap.dispose();
    },
  };
}
