import * as THREE from "three";
import { COSMIC_BODIES, type SectorId } from "../data/profile.ts";
import {
  createSurfaceTerrainShaderMaterial,
  createWormholeTunnelShaderMaterial,
} from "./shaders.ts";

export const SECTOR_ARENA_INFO: Record<SectorId, { biome: string; weather: string }> = {
  core: { biome: "Solar Photosphere", weather: "Solar Flare Embers" },
  aurora: { biome: "Crimson Canyon", weather: "Red Dust Storm" },
  projects: { biome: "Stratospheric Horizon", weather: "Seismic Pulse Zone" },
  security: { biome: "Cryo-Ice Abyss", weather: "Diamond Rain" },
  opensource: { biome: "Volcanic Caldera", weather: "Acid Lightning" },
  armory: { biome: "Great Storm Deck", weather: "Cyclonic Vortex" },
  career: { biome: "Ring-Shadowed Ice Shelf", weather: "Golden Stardust" },
};

const SURFACE_STYLE_INDEX: Record<SectorId, number> = {
  core: 0,
  aurora: 1,
  projects: 2,
  security: 3,
  opensource: 4,
  armory: 5,
  career: 6,
};

const SURFACE_TEXTURE_MAP: Record<SectorId, string> = {
  core: "./textures/sun.jpg",
  aurora: "./textures/mars.jpg",
  projects: "./textures/earth_day.jpg",
  security: "./textures/neptune.jpg",
  opensource: "./textures/venus.jpg",
  armory: "./textures/jupiter.jpg",
  career: "./textures/saturn.jpg",
};

const SKY_PALETTES: Record<
  SectorId,
  { zenith: string; horizon: string; hemiSky: string; key: string; rim: string; particle: string }
> = {
  core: { zenith: "#2c0b02", horizon: "#ff7a18", hemiSky: "#fde68a", key: "#fff7ed", rim: "#fb923c", particle: "#fde047" },
  aurora: { zenith: "#1c0a09", horizon: "#d94f2a", hemiSky: "#fed7aa", key: "#ffedd5", rim: "#f15a29", particle: "#fb923c" },
  projects: { zenith: "#030b1a", horizon: "#0ea5e9", hemiSky: "#bae6fd", key: "#f0f9ff", rim: "#22d3ee", particle: "#67e8f9" },
  security: { zenith: "#020e14", horizon: "#10b981", hemiSky: "#a7f3d0", key: "#ecfdf5", rim: "#34d399", particle: "#6ee7b7" },
  opensource: { zenith: "#150724", horizon: "#a855f7", hemiSky: "#f5d0fe", key: "#fae8ff", rim: "#c084fc", particle: "#fb923c" },
  armory: { zenith: "#0b1124", horizon: "#3b82f6", hemiSky: "#bfdbfe", key: "#eff6ff", rim: "#60a5fa", particle: "#93c5fd" },
  career: { zenith: "#170a1f", horizon: "#d946ef", hemiSky: "#f5d0fe", key: "#fef3c7", rim: "#e879f9", particle: "#fde68a" },
};

const TERRAIN_SIZE = 420;
const TERRAIN_SEGMENTS = 112;
const TERRAIN_CELL = TERRAIN_SIZE / TERRAIN_SEGMENTS; // 3.75 units per vertex cell
const TERRAIN_BASE_Y = -6;
const WEATHER_BOX = 170;
const LANDMARK_WRAP = 240;

/**
 * Exact CPU twin of the GPU vertex shader `terrainHeight(wp, style, t)`
 * so collision clearance, landmarks, enemies, and weather match the visible surface!
 */
export function sampleInfiniteTerrainHeight(
  sector: SectorId,
  x: number,
  z: number,
  time = 0
): number {
  let h = 0;
  switch (sector) {
    case "core":
      h =
        Math.sin(x * 0.055 + time * 0.65) * Math.cos(z * 0.055 - time * 0.45) * 4.2 +
        Math.sin((x + z) * 0.03 + time * 0.3) * 2.1;
      break;
    case "aurora": {
      const raw =
        Math.sin(x * 0.045) * Math.cos(z * 0.04) * 7.2 +
        Math.sin(x * 0.018 + z * 0.02) * 3.8;
      h = Math.floor(raw * 0.65 + 0.5) / 0.65;
      break;
    }
    case "projects":
      h =
        Math.sin(x * 0.038) * Math.sin(z * 0.038) * 5.2 +
        Math.cos(x * 0.085 - z * 0.06) * 2.0;
      break;
    case "security":
      h = Math.abs(Math.sin(x * 0.072 + z * 0.038)) * 8.4 - 2.8 + Math.sin(z * 0.03) * 2.0;
      break;
    case "opensource":
      h =
        Math.sin(x * 0.055) * Math.sin(z * 0.048) * 5.8 +
        Math.cos(x * 0.11 + z * 0.07) * 2.4;
      break;
    case "armory":
      h = Math.sin(z * 0.068 + time * 0.25) * 4.8 + Math.cos(x * 0.042) * 3.0;
      break;
    case "career":
      h =
        Math.sin((x + z * 0.6) * 0.06) * 5.4 +
        Math.cos(x * 0.025 - z * 0.04) * 2.6;
      break;
  }
  return TERRAIN_BASE_Y + h;
}

function wrapAround(value: number, center: number, span: number): number {
  const half = span * 0.5;
  let d = value - center;
  while (d > half) d -= span;
  while (d < -half) d += span;
  return center + d;
}

interface WrappedLandmark {
  mesh: THREE.Object3D;
  yOffset: number;
}

export class SurfaceArena {
  private scene: THREE.Scene;
  private texLoader = new THREE.TextureLoader();
  private textureCache = new Map<string, THREE.Texture>();

  // Wormhole hyper-warp FX group
  private warpGroup = new THREE.Group();
  private warpTunnel: THREE.Mesh;
  private warpMat: THREE.ShaderMaterial;
  private warpPortalRing: THREE.Mesh;
  private warpLines: THREE.Points;
  private warpLineSpeeds: Float32Array;

  // Infinite Planet / Star Surface Arena group
  private surfaceGroup = new THREE.Group();
  private terrainMesh: THREE.Mesh | null = null;
  private terrainMat: THREE.ShaderMaterial | null = null;
  private skyDome: THREE.Mesh | null = null;
  private skyMat: THREE.ShaderMaterial | null = null;
  private spectacleGroup = new THREE.Group();
  private wrappedLandmarks: WrappedLandmark[] = [];
  private saturnArc: THREE.Mesh | null = null;
  private seismicRings: THREE.Mesh[] = [];
  private arenaLights = new THREE.Group();
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private surfaceDisposables: Array<{ dispose: () => void }> = [];

  // Per-world animated 320-particle weather system wrapping infinitely around player
  private weatherPoints: THREE.Points | null = null;
  private weatherSpeeds: Float32Array = new Float32Array(320);
  private weatherAngles: Float32Array = new Float32Array(320);
  private weatherRelY: Float32Array = new Float32Array(320);

  private activeSector: SectorId = "aurora";
  private surfaceVisible = false;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // --- 1. Wormhole Hyper-Warp Tunnel ---
    const tunnelGeo = new THREE.CylinderGeometry(14, 14, 150, 32, 1, true);
    tunnelGeo.rotateX(Math.PI / 2);
    this.warpMat = createWormholeTunnelShaderMaterial("#22d3ee");
    this.warpTunnel = new THREE.Mesh(tunnelGeo, this.warpMat);
    this.warpGroup.add(this.warpTunnel);

    const ringGeo = new THREE.TorusGeometry(6.5, 0.35, 12, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.warpPortalRing = new THREE.Mesh(ringGeo, ringMat);
    this.warpPortalRing.position.z = -18;
    this.warpGroup.add(this.warpPortalRing);

    const count = 450;
    const warpLinePositions = new Float32Array(count * 3);
    this.warpLineSpeeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 3.2 + Math.random() * 10.5;
      warpLinePositions[i * 3] = Math.cos(a) * r;
      warpLinePositions[i * 3 + 1] = Math.sin(a) * r;
      warpLinePositions[i * 3 + 2] = (Math.random() - 0.5) * 140;
      this.warpLineSpeeds[i] = 75 + Math.random() * 95;
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(warpLinePositions, 3));
    const lineMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.55,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.warpLines = new THREE.Points(lineGeo, lineMat);
    this.warpGroup.add(this.warpLines);

    this.warpGroup.visible = false;
    this.scene.add(this.warpGroup);

    // --- 2. Surface Arena Container & Combat Lighting ---
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e1b4b, 1.35);
    this.keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    this.keyLight.position.set(42, 68, -48);
    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    this.rimLight.position.set(-48, 28, 52);
    this.arenaLights.add(this.hemiLight, this.keyLight, this.rimLight);
    this.surfaceGroup.add(this.arenaLights);
    this.surfaceGroup.add(this.spectacleGroup);
    this.surfaceGroup.visible = false;
    this.scene.add(this.surfaceGroup);
  }

  public getGroundHeight(x: number, z: number, elapsed: number): number {
    return sampleInfiniteTerrainHeight(this.activeSector, x, z, elapsed);
  }

  private loadTexture(url: string): THREE.Texture {
    const cached = this.textureCache.get(url);
    if (cached) return cached;
    const tex = this.texLoader.load(url);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.textureCache.set(url, tex);
    return tex;
  }

  private clearSurface() {
    if (this.terrainMesh) {
      this.surfaceGroup.remove(this.terrainMesh);
      this.terrainMesh = null;
    }
    this.terrainMat = null;
    if (this.skyDome) {
      this.surfaceGroup.remove(this.skyDome);
      this.skyDome = null;
    }
    this.skyMat = null;
    if (this.weatherPoints) {
      this.surfaceGroup.remove(this.weatherPoints);
      this.weatherPoints = null;
    }
    this.wrappedLandmarks = [];
    this.saturnArc = null;
    this.seismicRings = [];
    while (this.spectacleGroup.children.length > 0) {
      this.spectacleGroup.remove(this.spectacleGroup.children[0]);
    }
    for (const d of this.surfaceDisposables) d.dispose();
    this.surfaceDisposables = [];
  }

  public prepare(sectorId: SectorId) {
    this.activeSector = sectorId;
    const body = COSMIC_BODIES.find((b) => b.id === sectorId) ?? COSMIC_BODIES[1];
    this.warpMat.uniforms.uAccent.value.set(body.accentHex);
    (this.warpPortalRing.material as THREE.MeshBasicMaterial).color.set(body.accentHex);
  }

  public updateWarp(
    progress: number,
    elapsed: number,
    shipPos: THREE.Vector3,
    shipForward: THREE.Vector3
  ) {
    this.warpGroup.visible = true;
    const clamped = THREE.MathUtils.clamp(progress, 0, 1);

    let intensity = 0;
    if (clamped < 0.22) intensity = clamped / 0.22;
    else if (clamped < 0.78) intensity = 1.0;
    else intensity = Math.max(0, (1 - clamped) / 0.22);

    this.warpMat.uniforms.uTime.value = elapsed;
    this.warpMat.uniforms.uIntensity.value = intensity;

    this.warpGroup.position.copy(shipPos).addScaledVector(shipForward, 26);
    this.warpGroup.lookAt(shipPos.clone().addScaledVector(shipForward, 120));

    const portalScale = THREE.MathUtils.lerp(0.35, 3.6, Math.min(1, clamped * 2.4));
    this.warpPortalRing.scale.setScalar(portalScale);
    this.warpPortalRing.rotation.z = elapsed * 2.5;
    (this.warpPortalRing.material as THREE.MeshBasicMaterial).opacity =
      clamped < 0.72 ? (1 - clamped * 0.45) * 0.9 : Math.max(0, (1 - clamped) * 2.5);

    const attr = this.warpLines.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const speedMult = 0.6 + intensity * 1.4;
    for (let i = 0; i < this.warpLineSpeeds.length; i++) {
      let z = arr[i * 3 + 2] + this.warpLineSpeeds[i] * 0.016 * speedMult;
      if (z > 70) z -= 140;
      arr[i * 3 + 2] = z;
    }
    attr.needsUpdate = true;
    (this.warpLines.material as THREE.PointsMaterial).opacity = intensity * 0.92;
  }

  public hideWarp() {
    this.warpGroup.visible = false;
  }

  public showSurface(sectorId: SectorId) {
    this.hideWarp();
    if (this.surfaceVisible && this.activeSector === sectorId && this.terrainMesh) {
      this.surfaceGroup.visible = true;
      return;
    }

    this.clearSurface();
    this.activeSector = sectorId;
    const body = COSMIC_BODIES.find((b) => b.id === sectorId) ?? COSMIC_BODIES[1];
    const pal = SKY_PALETTES[sectorId];
    const styleIdx = SURFACE_STYLE_INDEX[sectorId];

    this.hemiLight.color.set(pal.hemiSky);
    this.keyLight.color.set(pal.key);
    this.rimLight.color.set(pal.rim);
    this.rimLight.intensity = 1.35;

    // 1. Flat Reusable Grid-Snapped Infinite GPU-Procedural Terrain Mesh
    const terrainGeo = new THREE.PlaneGeometry(
      TERRAIN_SIZE,
      TERRAIN_SIZE,
      TERRAIN_SEGMENTS,
      TERRAIN_SEGMENTS
    );
    terrainGeo.rotateX(-Math.PI / 2);

    const surfaceTex = this.loadTexture(SURFACE_TEXTURE_MAP[sectorId]);
    this.terrainMat = createSurfaceTerrainShaderMaterial(
      surfaceTex,
      body.accentHex,
      body.emissive,
      styleIdx
    );
    this.terrainMesh = new THREE.Mesh(terrainGeo, this.terrainMat);
    this.terrainMesh.position.y = TERRAIN_BASE_Y;
    this.terrainMesh.frustumCulled = false;
    this.surfaceGroup.add(this.terrainMesh);
    this.surfaceDisposables.push(terrainGeo, this.terrainMat);

    // 2. Player-Centered Atmospheric / Coronal Sky Dome
    const skyGeo = new THREE.SphereGeometry(240, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uZenith: { value: new THREE.Color(pal.zenith) },
        uHorizon: { value: new THREE.Color(pal.horizon) },
        uTime: { value: 0 },
        uStyle: { value: styleIdx },
      },
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform float uTime;
        uniform float uStyle;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          float band = pow(1.0 - h, 2.2);
          float shimmer = uStyle < 0.5
            ? 0.1 * sin(vDir.x * 12.0 + uTime * 1.5) * band
            : abs(uStyle - 3.0) < 0.5
              ? 0.12 * sin(vDir.x * 9.0 + uTime * 0.9) * smoothstep(0.15, 0.55, h)
              : 0.05 * sin(vDir.x * 7.0 + uTime * 0.55) * cos(vDir.z * 6.0) * band;
          vec3 col = mix(uZenith, uHorizon, clamp(band * 0.85 + shimmer, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.surfaceGroup.add(this.skyDome);
    this.surfaceDisposables.push(skyGeo, this.skyMat);

    // 3. Toroidally-Wrapped Infinite Horizon Landmarks per World
    if (sectorId === "core") {
      const archGeo = new THREE.TorusGeometry(28, 1.45, 10, 48, Math.PI);
      const archMat = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.surfaceDisposables.push(archGeo, archMat);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        const arch = new THREE.Mesh(archGeo, archMat);
        arch.position.set(Math.cos(a) * 92, TERRAIN_BASE_Y, Math.sin(a) * 92);
        arch.rotation.y = a + Math.PI / 2;
        arch.scale.set(1.1 + (i % 2) * 0.35, 1.35, 1);
        this.spectacleGroup.add(arch);
        this.wrappedLandmarks.push({ mesh: arch, yOffset: -1.5 });
      }
    } else if (sectorId === "aurora") {
      const geo = new THREE.BoxGeometry(5.5, 38, 5.5);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x1c0f0e,
        emissive: 0xf15a29,
        emissiveIntensity: 0.72,
        metalness: 0.78,
        roughness: 0.25,
      });
      this.surfaceDisposables.push(geo, mat);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = 74 + (i % 2) * 34;
        const ob = new THREE.Mesh(geo, mat);
        ob.position.set(Math.cos(a) * r, 14, Math.sin(a) * r);
        ob.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
        this.spectacleGroup.add(ob);
        this.wrappedLandmarks.push({ mesh: ob, yOffset: 16 });
      }
    } else if (sectorId === "projects") {
      const towerGeo = new THREE.CylinderGeometry(1.1, 2.8, 36, 8);
      const towerMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.65,
        metalness: 0.85,
        roughness: 0.2,
      });
      const srGeo = new THREE.RingGeometry(12, 13.8, 64);
      const srMat1 = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const srMat2 = srMat1.clone();
      this.surfaceDisposables.push(towerGeo, towerMat, srGeo, srMat1, srMat2);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        const tw = new THREE.Mesh(towerGeo, towerMat);
        tw.position.set(Math.cos(a) * 86, 12, Math.sin(a) * 86);
        this.spectacleGroup.add(tw);
        this.wrappedLandmarks.push({ mesh: tw, yOffset: 14 });
      }
      const r1 = new THREE.Mesh(srGeo, srMat1);
      r1.rotation.x = -Math.PI / 2;
      const r2 = new THREE.Mesh(srGeo, srMat2);
      r2.rotation.x = -Math.PI / 2;
      this.spectacleGroup.add(r1, r2);
      this.seismicRings.push(r1, r2);
    } else if (sectorId === "security") {
      const domeGeo = new THREE.IcosahedronGeometry(14, 1);
      const domeMat = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        wireframe: true,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
      });
      this.surfaceDisposables.push(domeGeo, domeMat);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.25;
        const d = new THREE.Mesh(domeGeo, domeMat);
        d.position.set(Math.cos(a) * 92, 6, Math.sin(a) * 92);
        this.spectacleGroup.add(d);
        this.wrappedLandmarks.push({ mesh: d, yOffset: 8 });
      }
    } else if (sectorId === "opensource") {
      const coneGeo = new THREE.ConeGeometry(9.5, 32, 7);
      const coneMat = new THREE.MeshStandardMaterial({
        color: 0x261036,
        emissive: 0xf97316,
        emissiveIntensity: 0.6,
        metalness: 0.4,
        roughness: 0.7,
      });
      this.surfaceDisposables.push(coneGeo, coneMat);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const c = new THREE.Mesh(coneGeo, coneMat);
        c.position.set(Math.cos(a) * 88, 9, Math.sin(a) * 88);
        this.spectacleGroup.add(c);
        this.wrappedLandmarks.push({ mesh: c, yOffset: 10 });
      }
    } else if (sectorId === "armory") {
      const rGeo = new THREE.TorusGeometry(11, 0.9, 10, 40);
      const rMat = new THREE.MeshBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
      });
      this.surfaceDisposables.push(rGeo, rMat);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = new THREE.Mesh(rGeo, rMat);
        r.position.set(Math.cos(a) * 88, 20, Math.sin(a) * 88);
        r.lookAt(0, 14, 0);
        this.spectacleGroup.add(r);
        this.wrappedLandmarks.push({ mesh: r, yOffset: 22 + (i % 2) * 8 });
      }
    } else if (sectorId === "career") {
      const ringGeo = new THREE.RingGeometry(118, 178, 84, 1, 0, Math.PI);
      const ringTex = this.loadTexture("./textures/saturn_ring.png");
      const ringMat = new THREE.MeshBasicMaterial({
        map: ringTex,
        transparent: true,
        opacity: 0.76,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.saturnArc = new THREE.Mesh(ringGeo, ringMat);
      this.saturnArc.rotation.x = 0.48;
      this.saturnArc.rotation.z = 0.25;
      this.spectacleGroup.add(this.saturnArc);

      const cryGeo = new THREE.OctahedronGeometry(4.2, 0);
      const cryMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xd946ef,
        emissiveIntensity: 0.48,
        metalness: 0.82,
        roughness: 0.18,
      });
      this.surfaceDisposables.push(ringGeo, ringMat, cryGeo, cryMat);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        const c = new THREE.Mesh(cryGeo, cryMat);
        c.position.set(Math.cos(a) * 84, 14, Math.sin(a) * 84);
        this.spectacleGroup.add(c);
        this.wrappedLandmarks.push({ mesh: c, yOffset: 16 + (i % 3) * 5 });
      }
    }

    // 4. Dedicated 320-Particle Infinite Wrapping Surface Weather VFX
    const wCount = 320;
    const wPos = new Float32Array(wCount * 3);
    this.weatherSpeeds = new Float32Array(wCount);
    this.weatherAngles = new Float32Array(wCount);
    this.weatherRelY = new Float32Array(wCount);
    for (let i = 0; i < wCount; i++) {
      wPos[i * 3] = (Math.random() - 0.5) * WEATHER_BOX;
      this.weatherRelY[i] = Math.random() * 46;
      wPos[i * 3 + 1] = this.weatherRelY[i];
      wPos[i * 3 + 2] = (Math.random() - 0.5) * WEATHER_BOX;
      this.weatherSpeeds[i] = 6 + Math.random() * 14;
      this.weatherAngles[i] = Math.random() * Math.PI * 2;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute("position", new THREE.BufferAttribute(wPos, 3));
    const wMat = new THREE.PointsMaterial({
      color: new THREE.Color(pal.particle),
      size: sectorId === "security" ? 0.65 : sectorId === "aurora" ? 0.85 : 0.72,
      transparent: true,
      opacity: sectorId === "projects" ? 0.52 : 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(wGeo, wMat);
    this.weatherPoints.frustumCulled = false;
    this.surfaceGroup.add(this.weatherPoints);
    this.surfaceDisposables.push(wGeo, wMat);

    this.surfaceGroup.visible = true;
    this.surfaceVisible = true;
  }

  public isSurfaceActive(): boolean {
    return this.surfaceVisible;
  }

  public updateSurface(elapsed: number, dt: number, playerPos: THREE.Vector3) {
    if (!this.surfaceVisible) return;

    // 1. Grid-Snap infinite terrain mesh under player (ZERO vertex swimming!)
    if (this.terrainMesh) {
      const snapX = Math.round(playerPos.x / TERRAIN_CELL) * TERRAIN_CELL;
      const snapZ = Math.round(playerPos.z / TERRAIN_CELL) * TERRAIN_CELL;
      this.terrainMesh.position.set(snapX, TERRAIN_BASE_Y, snapZ);
    }
    if (this.terrainMat) {
      this.terrainMat.uniforms.uTime.value = elapsed;
      this.terrainMat.uniforms.uPlayerPos.value.copy(playerPos);
    }

    // 2. Keep sky dome & combat lights centered smoothly around player
    if (this.skyDome) {
      this.skyDome.position.set(playerPos.x, 0, playerPos.z);
    }
    if (this.skyMat) {
      this.skyMat.uniforms.uTime.value = elapsed;
    }
    this.keyLight.position.set(playerPos.x + 42, playerPos.y + 68, playerPos.z - 48);
    this.rimLight.position.set(playerPos.x - 48, playerPos.y + 28, playerPos.z + 52);

    // Periodic Venus acid lightning flash
    if (this.activeSector === "opensource") {
      const flash = Math.sin(elapsed * 7.3) * Math.sin(elapsed * 19.1) > 0.94 ? 3.2 : 1.35;
      this.rimLight.intensity = flash;
    }

    // 3. Wrap all horizon landmarks toroidally around player forever
    for (const lm of this.wrappedLandmarks) {
      const wx = wrapAround(lm.mesh.position.x, playerPos.x, LANDMARK_WRAP);
      const wz = wrapAround(lm.mesh.position.z, playerPos.z, LANDMARK_WRAP);
      const gy = this.getGroundHeight(wx, wz, elapsed);
      lm.mesh.position.set(wx, gy + lm.yOffset, wz);
    }

    if (this.saturnArc) {
      this.saturnArc.position.set(playerPos.x, 12, playerPos.z - 40);
    }

    if (this.seismicRings.length > 0) {
      const gy = this.getGroundHeight(playerPos.x, playerPos.z, elapsed);
      this.seismicRings.forEach((ring, idx) => {
        const phase = (elapsed * 0.42 + idx * 0.5) % 1;
        const s = 0.8 + phase * 5.6;
        ring.position.set(playerPos.x, gy + 1.8 + idx * 0.2, playerPos.z);
        ring.scale.set(s, s, 1);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.55;
      });
    }

    // 4. Wrap 320-particle weather endlessly around player
    if (this.weatherPoints) {
      const attr = this.weatherPoints.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < this.weatherSpeeds.length; i++) {
        const idx = i * 3;
        const spd = this.weatherSpeeds[i];
        let x = arr[idx];
        let z = arr[idx + 2];
        let relY = this.weatherRelY[i];

        if (this.activeSector === "core" || this.activeSector === "opensource") {
          relY += spd * dt * 1.1;
          x += Math.sin(elapsed * 1.5 + i) * dt * 1.5;
          if (relY > 46) relY = 0;
        } else if (this.activeSector === "aurora") {
          x += spd * dt * 2.4;
          relY += Math.sin(elapsed * 2 + i) * dt * 0.6;
          if (relY > 46) relY = 0;
          if (relY < 0) relY = 46;
        } else if (this.activeSector === "security" || this.activeSector === "projects") {
          relY -= spd * dt * 1.35;
          if (relY < 0) relY = 46;
        } else if (this.activeSector === "armory") {
          this.weatherAngles[i] += dt * (0.35 + spd / 30);
          const dx = x - playerPos.x;
          const dz = z - playerPos.z;
          const r = Math.min(72, Math.max(12, Math.hypot(dx, dz)));
          x = playerPos.x + Math.cos(this.weatherAngles[i]) * r;
          z = playerPos.z + Math.sin(this.weatherAngles[i]) * r;
        } else {
          relY += Math.sin(elapsed * 0.9 + i) * dt * 1.1;
          x += Math.cos(elapsed * 0.5 + i) * dt * 0.9;
          if (relY > 46) relY = 0;
          if (relY < 0) relY = 46;
        }

        x = wrapAround(x, playerPos.x, WEATHER_BOX);
        z = wrapAround(z, playerPos.z, WEATHER_BOX);
        const gy = this.getGroundHeight(x, z, elapsed);
        this.weatherRelY[i] = relY;
        arr[idx] = x;
        arr[idx + 1] = gy + Math.max(1.0, relY);
        arr[idx + 2] = z;
      }
      attr.needsUpdate = true;
    }
  }

  public hideAll() {
    this.warpGroup.visible = false;
    this.surfaceGroup.visible = false;
    this.surfaceVisible = false;
  }

  public dispose() {
    this.hideAll();
    this.clearSurface();
    this.warpTunnel.geometry.dispose();
    this.warpMat.dispose();
    this.warpPortalRing.geometry.dispose();
    (this.warpPortalRing.material as THREE.Material).dispose();
    this.warpLines.geometry.dispose();
    (this.warpLines.material as THREE.Material).dispose();
    for (const tex of this.textureCache.values()) tex.dispose();
    this.textureCache.clear();
    this.scene.remove(this.warpGroup);
    this.scene.remove(this.surfaceGroup);
  }
}
