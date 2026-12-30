import * as THREE from 'three';
import { clamp, lerp } from '../core/math';
import type { WeatherType } from '../core/types';

export interface SkyWeatherSystem {
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  update: (
    dt: number,
    timeOfDay: number,
    weather: WeatherType,
    playerX: number,
    playerZ: number,
    viewDistance: number
  ) => { nightFactor: number; wetness: number; isThunderFlash: boolean };
  dispose: () => void;
}

const _skyColor = new THREE.Color();
const _horizonDay = new THREE.Color('#8bc8fa');
const _horizonGolden = new THREE.Color('#f09d5e');
const _horizonNight = new THREE.Color('#0c1428');
const _zenithDay = new THREE.Color('#569ee8');
const _sunWarm = new THREE.Color('#fff0cf');
const _sunGolden = new THREE.Color('#ffa24c');
const _moonCool = new THREE.Color('#6ea4e8');
const _rainTint = new THREE.Color('#4a596d');
const _fogTint = new THREE.Color('#9ea9b5');
const _dustTint = new THREE.Color('#c99a6b');
const _snowTint = new THREE.Color('#d8e4f0');

export function createSkyWeatherSystem(scene: THREE.Scene, isSoftwareGl: boolean): SkyWeatherSystem {
  const skyColor = new THREE.Color('#7cb4ea');
  scene.background = skyColor;
  const fog = new THREE.FogExp2(skyColor.getHex(), 0.0011);
  scene.fog = fog;

  // Smooth atmospheric gradient sky dome (zenith deep cobalt -> warm crisp horizon)
  const skyDomeGeo = new THREE.SphereGeometry(920, 24, 16);
  const skyDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color('#4c94e0') },
      horizonColor: { value: new THREE.Color('#add6fa') },
      bottomColor: { value: new THREE.Color('#475569') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h >= 0.0
          ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.9))
          : mix(horizonColor, bottomColor, clamp(-h * 4.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  // Subtle high-altitude drifting cloud puffs (instanced for minimal draw calls on Android & desktop)
  const cloudCount = isSoftwareGl ? 10 : 22;
  const cloudGeo = new THREE.BoxGeometry(1, 1, 1);
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    fog: true,
  });
  const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  const cloudMeta: { x: number; y: number; z: number; sx: number; sy: number; sz: number; spd: number }[] = [];
  const cloudDummy = new THREE.Object3D();
  for (let i = 0; i < cloudCount; i++) {
    const cx = (Math.random() - 0.5) * 900;
    const cy = 145 + Math.random() * 55;
    const cz = (Math.random() - 0.5) * 900;
    const sx = 55 + Math.random() * 85;
    const sy = 5 + Math.random() * 6;
    const sz = 28 + Math.random() * 44;
    cloudMeta.push({ x: cx, y: cy, z: cz, sx, sy, sz, spd: 2.0 + Math.random() * 2.5 });
    cloudDummy.position.set(cx, cy, cz);
    cloudDummy.scale.set(sx, sy, sz);
    cloudDummy.updateMatrix();
    cloudInst.setMatrixAt(i, cloudDummy.matrix);
  }
  cloudInst.instanceMatrix.needsUpdate = true;
  cloudInst.frustumCulled = false;
  scene.add(cloudInst);

  const hemiLight = new THREE.HemisphereLight(0x9ecbff, 0x323f35, 0.56);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.35);
  sunLight.position.set(110, 90, 90);
  sunLight.castShadow = !isSoftwareGl;
  const shadowSize = isSoftwareGl ? 512 : 2048;
  sunLight.shadow.mapSize.width = shadowSize;
  sunLight.shadow.mapSize.height = shadowSize;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 360;
  const d = 115;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x7fb4f8, 0.48);
  rimLight.position.set(-80, 45, -100);
  scene.add(rimLight);

  // Subtle glowing sun disc in sky
  const sunDiscGeo = new THREE.CircleGeometry(24, 24);
  const sunDiscMat = new THREE.MeshBasicMaterial({
    color: 0xffe4b5,
    fog: false,
    depthWrite: false,
  });
  const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
  scene.add(sunDisc);

  // Weather precipitation particles (single pre-allocated BufferGeometry)
  const dropCount = isSoftwareGl ? 320 : 900;
  const positions = new Float32Array(dropCount * 3);
  for (let i = 0; i < dropCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 90;
    positions[i * 3 + 1] = Math.random() * 42;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const precipGeo = new THREE.BufferGeometry();
  precipGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const precipMat = new THREE.PointsMaterial({
    color: 0xcbe4ff,
    size: 0.45,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const precipPoints = new THREE.Points(precipGeo, precipMat);
  precipPoints.frustumCulled = false;
  scene.add(precipPoints);

  let thunderTimer = 4;
  let flashTimer = 0;

  return {
    sunLight,
    hemiLight,
    rimLight,
    update: (dt, timeOfDay, weather, playerX, playerZ, viewDistance) => {
      // Solar angle: 6:00 sunrise, 12:00 zenith, 18:00 sunset
      const solarAngle = ((timeOfDay - 6) / 12) * Math.PI;
      const sunElev = Math.sin(solarAngle); // -1 midnight .. +1 noon
      const sunHoriz = Math.cos(solarAngle);

      const dayFactor = clamp((sunElev + 0.12) / 0.55, 0, 1);
      const goldenFactor = clamp(1 - Math.abs(sunElev - 0.12) / 0.28, 0, 1);
      const nightFactor = clamp(1 - dayFactor, 0, 1);

      // Base sky color blend
      _skyColor.copy(_horizonNight).lerp(_horizonDay, dayFactor);
      _skyColor.lerp(_horizonGolden, goldenFactor * 0.48);

      // Weather atmospheric tinting
      let fogDensity = 0.00095 + (1 - viewDistance / 600) * 0.0012;
      let lightDim = 1.0;
      let wetness = 0;
      let precipOpacity = 0;
      let precipSpeed = 0;

      if (weather === 'cloudy') {
        _skyColor.lerp(_fogTint, 0.4);
        lightDim = 0.78;
        fogDensity *= 1.3;
      } else if (weather === 'rain') {
        _skyColor.lerp(_rainTint, 0.55);
        lightDim = 0.58;
        fogDensity *= 1.8;
        wetness = 0.75;
        precipOpacity = 0.52;
        precipSpeed = 40;
        precipMat.size = 0.45;
        precipMat.color.setHex(0xcae6ff);
      } else if (weather === 'heavy_rain') {
        _skyColor.lerp(_rainTint, 0.72);
        lightDim = 0.45;
        fogDensity *= 2.4;
        wetness = 1.0;
        precipOpacity = 0.75;
        precipSpeed = 54;
        precipMat.size = 0.55;
        precipMat.color.setHex(0xb8d8ff);
      } else if (weather === 'thunderstorm') {
        _skyColor.lerp(_rainTint, 0.8);
        lightDim = 0.36;
        fogDensity *= 2.7;
        wetness = 1.0;
        precipOpacity = 0.82;
        precipSpeed = 60;
        precipMat.size = 0.55;
        precipMat.color.setHex(0xc4dcff);
      } else if (weather === 'fog') {
        _skyColor.lerp(_fogTint, 0.72);
        lightDim = 0.7;
        fogDensity = 0.0075;
      } else if (weather === 'dust_storm') {
        _skyColor.lerp(_dustTint, 0.78);
        lightDim = 0.65;
        fogDensity = 0.0068;
        precipOpacity = 0.45;
        precipSpeed = 8;
        precipMat.size = 0.8;
        precipMat.color.setHex(0xdcb48a);
      } else if (weather === 'snow') {
        _skyColor.lerp(_snowTint, 0.68);
        lightDim = 0.82;
        fogDensity = 0.0038;
        wetness = 0.3;
        precipOpacity = 0.72;
        precipSpeed = 8.5;
        precipMat.size = 0.65;
        precipMat.color.setHex(0xf8fafc);
      }

      let isThunderFlash = false;
      if (weather === 'thunderstorm') {
        thunderTimer -= dt;
        if (thunderTimer <= 0) {
          flashTimer = 0.16;
          thunderTimer = 4.5 + Math.random() * 7;
          isThunderFlash = true;
        }
        if (flashTimer > 0) {
          flashTimer -= dt;
          lightDim += 2.2;
          _skyColor.lerp(_zenithDay, 0.55);
        }
      }

      (scene.background as THREE.Color).copy(_skyColor);
      fog.color.copy(_skyColor);
      fog.density = fogDensity;

      // Sync atmospheric gradient sky dome centered on player
      skyDome.position.set(playerX, 0, playerZ);
      skyDomeMat.uniforms.horizonColor.value.copy(_skyColor);
      skyDomeMat.uniforms.topColor.value
        .copy(_horizonNight)
        .lerp(_zenithDay, dayFactor * (weather === 'clear' ? 1.0 : 0.45))
        .lerp(_horizonGolden, goldenFactor * 0.25);

      // Drift instanced clouds gently across the sky
      cloudMat.opacity = nightFactor > 0.7 ? 0.06 : weather === 'fog' ? 0.1 : 0.24;
      for (let i = 0; i < cloudCount; i++) {
        const cm = cloudMeta[i];
        cm.x += cm.spd * dt;
        if (cm.x > 460) cm.x = -460;
        cloudDummy.position.set(playerX * 0.25 + cm.x, cm.y, playerZ * 0.25 + cm.z);
        cloudDummy.scale.set(cm.sx, cm.sy, cm.sz);
        cloudDummy.updateMatrix();
        cloudInst.setMatrixAt(i, cloudDummy.matrix);
      }
      cloudInst.instanceMatrix.needsUpdate = true;

      // Position sun (or moon at night) relative to player so shadow frustum stays tight
      const orbitDist = 140;
      const sx = sunHoriz * orbitDist;
      const sy = Math.max(24, Math.abs(sunElev) * orbitDist + 16);
      const sz = -70;
      sunLight.position.set(playerX + sx, sy, playerZ + sz);
      sunLight.target.position.set(playerX, 0, playerZ);
      sunLight.target.updateMatrixWorld();

      if (nightFactor < 0.7) {
        sunLight.color.copy(_sunWarm).lerp(_sunGolden, goldenFactor * 0.85);
        sunLight.intensity = lerp(0.65, 2.35, dayFactor) * lightDim;
      } else {
        sunLight.color.copy(_moonCool);
        sunLight.intensity = 0.78 * lightDim;
      }

      hemiLight.color.copy(_skyColor).lerp(new THREE.Color('#eef6ff'), 0.25);
      hemiLight.groundColor.setHex(nightFactor > 0.5 ? 0x161d2e : 0x4b564a);
      hemiLight.intensity = lerp(0.32, 0.82, dayFactor) * Math.max(0.55, lightDim);

      rimLight.intensity = lerp(0.3, 0.6, dayFactor);

      // Sun disc follows sky position far away
      sunDisc.visible = sunElev > -0.04 && weather !== 'heavy_rain' && weather !== 'thunderstorm' && weather !== 'fog';
      if (sunDisc.visible) {
        sunDisc.position.set(playerX + sunHoriz * 340, Math.max(12, sunElev * 300), playerZ - 260);
        sunDisc.lookAt(playerX, 10, playerZ);
        sunDiscMat.color.copy(goldenFactor > 0.4 ? _sunGolden : _sunWarm);
      }

      // Animate precipitation around player
      precipMat.opacity = precipOpacity;
      precipPoints.visible = precipOpacity > 0.02;
      if (precipPoints.visible) {
        precipPoints.position.set(playerX, 0, playerZ);
        const attr = precipGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const windDrift = weather === 'dust_storm' ? 22 : weather === 'snow' ? 3 : 4;
        for (let i = 0; i < dropCount; i++) {
          let x = arr[i * 3] + windDrift * dt;
          let y = arr[i * 3 + 1] - precipSpeed * dt;
          if (y < 0) y += 42;
          if (x > 45) x -= 90;
          arr[i * 3] = x;
          arr[i * 3 + 1] = y;
        }
        attr.needsUpdate = true;
      }

      return { nightFactor, wetness, isThunderFlash };
    },
    dispose: () => {
      skyDomeGeo.dispose();
      skyDomeMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      sunDiscGeo.dispose();
      sunDiscMat.dispose();
      precipGeo.dispose();
      precipMat.dispose();
    },
  };
}
