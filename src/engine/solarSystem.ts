import * as THREE from "three";
import { COSMIC_BODIES, AISEC_CERTIFICATES, type CosmicBody, type SectorId } from "../data/profile.ts";
import { createGlowSpriteTexture } from "./proceduralTextures.ts";
import {
  createAtmosphereShaderMaterial,
  createCloudLayerShaderMaterial,
  createPlanetShaderMaterial,
  createPortalRingShaderMaterial,
  createSpacetimeGridShaderMaterial,
  createStarfieldShaderMaterial,
  createSunShaderMaterial,
} from "./shaders.ts";

export type QualityTier = "low" | "medium" | "high";

export interface BodyRuntime {
  config: CosmicBody;
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  currentAngle: number;
  highlightRing: THREE.Mesh;
  updateDiorama: (time: number, dt: number) => void;
}

export interface SolarSystemHandle {
  root: THREE.Group;
  bodies: Map<SectorId, BodyRuntime>;
  hitMeshes: THREE.Object3D[];
  applyTheme: (theme: "dark" | "light") => void;
  setPixelRatio: (dpr: number) => void;
  update: (time: number, dt: number, orbitFrozen: boolean, shipPos?: THREE.Vector3) => void;
  dispose: () => void;
}

const TIER_SETTINGS: Record<QualityTier, { stars: number; segW: number; segH: number }> = {
  low: { stars: 1400, segW: 32, segH: 24 },
  medium: { stars: 2200, segW: 40, segH: 30 },
  high: { stars: 3200, segW: 52, segH: 38 },
};

const PLANET_TEXTURES: Record<
  Exclude<SectorId, "core">,
  { file: string; tint?: string; atmosphere: string }
> = {
  aurora: { file: "./textures/mars.jpg", atmosphere: "#f97316" },
  projects: { file: "./textures/earth_day.jpg", atmosphere: "#38bdf8" },
  security: { file: "./textures/neptune.jpg", atmosphere: "#10b981" },
  opensource: { file: "./textures/venus.jpg", tint: "#d8b4fe", atmosphere: "#a78bfa" },
  armory: { file: "./textures/jupiter.jpg", atmosphere: "#60a5fa" },
  career: { file: "./textures/saturn.jpg", atmosphere: "#f59e0b" },
};

/**
 * Remaps RingGeometry UVs radially so `u = 0` at innerRadius and `u = 1` at outerRadius.
 * Required for authentic Cassini Saturn ring alpha maps (`2k_saturn_ring_alpha.png`).
 */
function remapRingUvRadial(geo: THREE.RingGeometry, innerR: number, outerR: number) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const span = Math.max(0.0001, outerR - innerR);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = v.length();
    const u = (r - innerR) / span;
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;
}

export function createSolarSystem(
  scene: THREE.Scene,
  qualityTier: QualityTier = "high",
  maxAnisotropy = 4
): SolarSystemHandle {
  const settings = TIER_SETTINGS[qualityTier];
  const root = new THREE.Group();
  scene.add(root);

  const bodies = new Map<SectorId, BodyRuntime>();
  const hitMeshes: THREE.Object3D[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const shaderMaterials: THREE.ShaderMaterial[] = [];

  const loader = new THREE.TextureLoader();
  const loadTex = (url: string, isColor = true): THREE.Texture => {
    const tex = loader.load(url);
    tex.anisotropy = Math.min(4, maxAnisotropy);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    disposables.push(tex);
    return tex;
  };

  // Lighting (for Starfury carbon-titanium PBR hull & 3D dioramas)
  const ambient = new THREE.AmbientLight(0x8899cc, 0.65);
  const hemi = new THREE.HemisphereLight(0xc4b5fd, 0x0f172a, 0.78);
  const sunLight = new THREE.PointLight(0xffedd5, 115, 260, 1.3);
  sunLight.position.set(0, 0, 0);
  const dirLight = new THREE.DirectionalLight(0xa5f3fc, 0.78);
  dirLight.position.set(30, 40, 25);
  scene.add(ambient, hemi, sunLight, dirLight);

  // 360° Realistic Milky Way Skybox Sphere (CC BY 4.0 Solar System Scope)
  const skyGeo = new THREE.SphereGeometry(360, 32, 24);
  const milkyWayTex = loadTex("./textures/milky_way.jpg", true);
  const skyMat = new THREE.MeshBasicMaterial({
    map: milkyWayTex,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // GLSL Scintillating Starfield with soft Airy-disk stars
  const starCount = settings.stars;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);
  const palette = [
    new THREE.Color("#ffffff"),
    new THREE.Color("#bae6fd"),
    new THREE.Color("#ddd6fe"),
    new THREE.Color("#fde68a"),
    new THREE.Color("#a7f3d0"),
  ];
  for (let i = 0; i < starCount; i++) {
    const r = 95 + Math.random() * 235;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const col = palette[Math.floor(Math.random() * palette.length)];
    starColors[i * 3] = col.r;
    starColors[i * 3 + 1] = col.g;
    starColors[i * 3 + 2] = col.b;
    starSizes[i] = 0.8 + Math.random() * 1.9;
    starPhases[i] = Math.random() * Math.PI * 2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
  starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute("aPhase", new THREE.BufferAttribute(starPhases, 1));
  const starMat = createStarfieldShaderMaterial();
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);
  disposables.push(starGeo, starMat);
  shaderMaterials.push(starMat);

  // Subtle orbital paths & studio grid (shown more clearly in light mode)
  const orbitMats: THREE.LineBasicMaterial[] = [];
  const orbitGroup = new THREE.Group();
  for (const body of COSMIC_BODIES) {
    if (body.orbitRadius <= 0) continue;
    const segments = qualityTier === "low" ? 72 : 112;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * body.orbitRadius,
          body.yOffset * 0.45,
          Math.sin(a) * body.orbitRadius
        )
      );
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: body.accentHex,
      transparent: true,
      opacity: 0.22,
    });
    const line = new THREE.Line(geo, mat);
    orbitGroup.add(line);
    orbitMats.push(mat);
    disposables.push(geo, mat);
  }
  root.add(orbitGroup);

  // Simulated Space-Time Gravitational Well Grid (replaces flat GridHelper)
  const gridSegs = qualityTier === "low" ? 56 : qualityTier === "medium" ? 76 : 96;
  const gridGeo = new THREE.PlaneGeometry(180, 180, gridSegs, gridSegs);
  gridGeo.rotateX(-Math.PI / 2);
  const spacetimeMat = createSpacetimeGridShaderMaterial();
  const spacetimeGrid = new THREE.Mesh(gridGeo, spacetimeMat);
  spacetimeGrid.position.y = -11;
  root.add(spacetimeGrid);
  disposables.push(gridGeo, spacetimeMat);
  shaderMaterials.push(spacetimeMat);

  // Central portal rings with animated GLSL plasma shader
  const portalGroup = new THREE.Group();
  const portalRings: THREE.Mesh[] = [];
  const portalSpecs = [
    { r: 5.9, tube: 0.09, colorA: "#22d3ee", colorB: "#0284c7" },
    { r: 7.4, tube: 0.12, colorA: "#a78bfa", colorB: "#6366f1" },
    { r: 8.8, tube: 0.065, colorA: "#e879f9", colorB: "#22d3ee" },
  ];
  for (const ps of portalSpecs) {
    const geo = new THREE.TorusGeometry(ps.r, ps.tube, 10, qualityTier === "low" ? 64 : 96);
    const mat = createPortalRingShaderMaterial(ps.colorA, ps.colorB);
    const ring = new THREE.Mesh(geo, mat);
    portalGroup.add(ring);
    portalRings.push(ring);
    disposables.push(geo, mat);
    shaderMaterials.push(mat);
  }
  root.add(portalGroup);

  // Build each real celestial body + GLSL shaders + custom 3D storytelling diorama
  const sunGlowTex = createGlowSpriteTexture("#fef08a", "#f59e0b");
  disposables.push(sunGlowTex);

  for (const config of COSMIC_BODIES) {
    const pivot = new THREE.Group();
    const initialX = Math.cos(config.orbitAngle) * config.orbitRadius;
    const initialZ = Math.sin(config.orbitAngle) * config.orbitRadius;
    pivot.position.set(initialX, config.yOffset, initialZ);
    root.add(pivot);

    const sphereGeo = new THREE.SphereGeometry(config.size, settings.segW, settings.segH);
    disposables.push(sphereGeo);

    let mesh: THREE.Mesh;
    let earthCloudsMesh: THREE.Mesh | null = null;

    if (config.id === "core") {
      const sunTex = loadTex("./textures/sun.jpg", true);
      const sunMat = createSunShaderMaterial(sunTex);
      mesh = new THREE.Mesh(sphereGeo, sunMat);
      disposables.push(sunMat);
      shaderMaterials.push(sunMat);

      const coronaMat = new THREE.SpriteMaterial({
        map: sunGlowTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const corona = new THREE.Sprite(coronaMat);
      corona.scale.set(config.size * 4.4, config.size * 4.4, 1);
      pivot.add(corona);
      disposables.push(coronaMat);
    } else {
      const spec = PLANET_TEXTURES[config.id];
      const dayTex = loadTex(spec.file, true);
      const isEarth = config.id === "projects";

      const nightTex = isEarth ? loadTex("./textures/earth_night.jpg", true) : undefined;
      const specTex = isEarth ? loadTex("./textures/earth_specular.jpg", false) : undefined;

      const planetMat = createPlanetShaderMaterial({
        dayMap: dayTex,
        nightMap: nightTex,
        specularMap: specTex,
        accentHex: spec.atmosphere,
        emissiveHex: config.emissive,
        hasNightMap: isEarth,
        hasSpecularMap: isEarth,
        tintHex: spec.tint,
      });
      mesh = new THREE.Mesh(sphereGeo, planetMat);
      mesh.rotation.z = config.tilt;
      disposables.push(planetMat);
      shaderMaterials.push(planetMat);

      // Rotating translucent Earth cloud sphere (Three.js MIT texture)
      if (isEarth) {
        const cloudTex = loadTex("./textures/earth_clouds.png", true);
        const cloudGeo = new THREE.SphereGeometry(
          config.size * 1.022,
          Math.max(24, Math.floor(settings.segW * 0.75)),
          Math.max(18, Math.floor(settings.segH * 0.75))
        );
        const cloudMat = createCloudLayerShaderMaterial(cloudTex);
        earthCloudsMesh = new THREE.Mesh(cloudGeo, cloudMat);
        earthCloudsMesh.rotation.z = config.tilt;
        pivot.add(earthCloudsMesh);
        disposables.push(cloudGeo, cloudMat);
        shaderMaterials.push(cloudMat);
      }

      // GLSL Rayleigh atmospheric limb halo
      const haloGeo = new THREE.SphereGeometry(
        config.size * 1.18,
        Math.max(18, Math.floor(settings.segW * 0.6)),
        Math.max(14, Math.floor(settings.segH * 0.6))
      );
      const haloMat = createAtmosphereShaderMaterial(spec.atmosphere);
      const halo = new THREE.Mesh(haloGeo, haloMat);
      pivot.add(halo);
      disposables.push(haloGeo, haloMat);
      shaderMaterials.push(haloMat);
    }
    pivot.add(mesh);

    // Invisible expanded raycast target for effortless clicking/tapping
    const hitGeo = new THREE.SphereGeometry(config.size * 1.62, 14, 10);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.userData.sectorId = config.id;
    pivot.add(hitMesh);
    hitMeshes.push(hitMesh);
    disposables.push(hitGeo, hitMat);

    // Hover/focus reticle ring
    const hiGeo = new THREE.TorusGeometry(config.size * 1.55, 0.06, 8, 56);
    const hiMat = new THREE.MeshBasicMaterial({
      color: config.accentHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const highlightRing = new THREE.Mesh(hiGeo, hiMat);
    pivot.add(highlightRing);
    disposables.push(hiGeo, hiMat);

    // Authentic Saturn radial-UV ring (Career)
    if (config.id === "career") {
      const innerR = config.size * 1.32;
      const outerR = config.size * 2.45;
      const ringGeo = new THREE.RingGeometry(innerR, outerR, 72);
      remapRingUvRadial(ringGeo, innerR, outerR);
      const ringTex = loadTex("./textures/saturn_ring.png", true);
      const ringMat = new THREE.MeshBasicMaterial({
        map: ringTex,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2 - 0.36;
      ring.rotation.y = config.tilt;
      pivot.add(ring);
      disposables.push(ringGeo, ringMat);
    }

    // Custom 3D storytelling diorama per sector
    let updateDiorama: (time: number, dt: number) => void = () => {};

    if (config.id === "aurora") {
      const auroraGroup = new THREE.Group();
      pivot.add(auroraGroup);

      const emblemTex = loadTex("./assets/aurora-logo-circle.png", true);
      const emblemGeo = new THREE.CircleGeometry(1.05, 32);
      const emblemMat = new THREE.MeshBasicMaterial({
        map: emblemTex,
        transparent: true,
        side: THREE.DoubleSide,
      });
      const emblem = new THREE.Mesh(emblemGeo, emblemMat);
      emblem.position.set(0, config.size + 1.55, 0);
      auroraGroup.add(emblem);
      disposables.push(emblemGeo, emblemMat);

      const nodeGeo = new THREE.OctahedronGeometry(0.26, 0);
      const nodeMat = new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf15a29,
        emissiveIntensity: 0.85,
        metalness: 0.6,
        roughness: 0.25,
      });
      disposables.push(nodeGeo, nodeMat);

      const nodes: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const node = new THREE.Mesh(nodeGeo, nodeMat);
        auroraGroup.add(node);
        nodes.push(node);
      }

      updateDiorama = (time) => {
        emblem.rotation.y = Math.sin(time * 0.7) * 0.25;
        emblem.position.y = config.size + 1.45 + Math.sin(time * 1.8) * 0.16;
        nodes.forEach((n, idx) => {
          const a = time * 0.85 + (idx / nodes.length) * Math.PI * 2;
          const r = config.size + 1.35 + Math.sin(time * 1.3 + idx) * 0.25;
          n.position.set(Math.cos(a) * r, Math.sin(a * 2) * 0.65, Math.sin(a) * r);
          n.rotation.x = time * 1.2 + idx;
          n.rotation.y = time * 0.9;
        });
      };
    } else if (config.id === "projects") {
      // Real Earth (pALERT seismic console) + orbiting telemetry panels + seismic pulse ring
      const panelGeo = new THREE.BoxGeometry(1.15, 0.72, 0.06);
      const panelMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.82,
        metalness: 0.4,
        roughness: 0.2,
      });
      const panels: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        const pm = new THREE.Mesh(panelGeo, panelMat);
        pivot.add(pm);
        panels.push(pm);
      }
      const pulseGeo = new THREE.RingGeometry(config.size + 0.5, config.size + 0.62, 48);
      const pulseMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
      pulseRing.rotation.x = Math.PI / 2;
      pivot.add(pulseRing);
      disposables.push(panelGeo, panelMat, pulseGeo, pulseMat);

      updateDiorama = (time, dt) => {
        if (earthCloudsMesh) {
          earthCloudsMesh.rotation.y += dt * 0.19;
        }
        panels.forEach((p, idx) => {
          const a = time * 0.55 + (idx / panels.length) * Math.PI * 2;
          const r = config.size + 1.85;
          p.position.set(Math.cos(a) * r, Math.sin(time * 1.4 + idx) * 0.55, Math.sin(a) * r);
          p.lookAt(pivot.position);
        });
        const phase = (time * 0.55) % 1;
        const s = 1 + phase * 0.85;
        pulseRing.scale.set(s, s, 1);
        pulseMat.opacity = (1 - phase) * 0.55;
      };
    } else if (config.id === "security") {
      const shieldGeo = new THREE.IcosahedronGeometry(config.size * 1.28, 1);
      const shieldMat = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        wireframe: true,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
      });
      const shield = new THREE.Mesh(shieldGeo, shieldMat);
      pivot.add(shield);

      // 6 glowing 3D holographic AISEC University certificate plaques orbiting Neptune
      const plaques: THREE.Mesh[] = [];
      const plaqueGeo = new THREE.BoxGeometry(1.45, 0.98, 0.045);
      disposables.push(plaqueGeo);

      AISEC_CERTIFICATES.forEach((cert) => {
        const cCanvas = document.createElement("canvas");
        cCanvas.width = 256;
        cCanvas.height = 172;
        const ctx = cCanvas.getContext("2d")!;
        ctx.fillStyle = "#062c22";
        ctx.fillRect(0, 0, 256, 172);
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, 240, 156);
        ctx.fillStyle = "#6ee7b7";
        ctx.font = "bold 16px monospace";
        ctx.fillText("AISEC UNIVERSITY", 24, 40);
        ctx.fillStyle = "#fde68a";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText(cert.badgeLabel + " · " + cert.trainingHours + " HRS", 24, 68);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 17px sans-serif";
        const words = cert.title.split(" ");
        let line = "";
        let y = 104;
        for (const w of words) {
          if ((line + w).length > 18) {
            ctx.fillText(line.trim(), 24, y);
            line = w + " ";
            y += 22;
          } else {
            line += w + " ";
          }
        }
        if (line.trim()) ctx.fillText(line.trim(), 24, y);

        const plaqueTex = new THREE.CanvasTexture(cCanvas);
        plaqueTex.colorSpace = THREE.SRGBColorSpace;
        const plaqueMat = new THREE.MeshBasicMaterial({
          map: plaqueTex,
          transparent: true,
          opacity: 0.94,
        });
        const pm = new THREE.Mesh(plaqueGeo, plaqueMat);
        pivot.add(pm);
        plaques.push(pm);
        disposables.push(plaqueTex, plaqueMat);
      });
      disposables.push(shieldGeo, shieldMat);

      updateDiorama = (time) => {
        shield.rotation.y = time * 0.25;
        shield.rotation.x = Math.sin(time * 0.4) * 0.15;
        plaques.forEach((pm, idx) => {
          const a = time * 0.42 + (idx / plaques.length) * Math.PI * 2;
          const r = config.size + 2.05;
          pm.position.set(Math.cos(a) * r, Math.sin(a * 1.3 + idx) * 0.72, Math.sin(a) * r);
          pm.lookAt(pivot.position.x + Math.cos(a) * (r + 5), pm.position.y, pivot.position.z + Math.sin(a) * (r + 5));
        });
      };
    } else if (config.id === "opensource") {
      const cubeGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
      const cubeMat = new THREE.MeshStandardMaterial({
        color: 0xc4b5fd,
        emissive: 0x8b5cf6,
        emissiveIntensity: 0.8,
        metalness: 0.5,
        roughness: 0.25,
      });
      const cubes: THREE.Mesh[] = [];
      for (let i = 0; i < 12; i++) {
        const c = new THREE.Mesh(cubeGeo, cubeMat);
        pivot.add(c);
        cubes.push(c);
      }
      disposables.push(cubeGeo, cubeMat);

      updateDiorama = (time) => {
        cubes.forEach((c, idx) => {
          const a = time * 0.48 + (idx / cubes.length) * Math.PI * 2;
          const r = config.size + 1.3 + (idx % 3) * 0.42;
          c.position.set(Math.cos(a) * r, Math.sin(time * 1.2 + idx * 0.8) * 0.7, Math.sin(a) * r);
          c.rotation.x = time + idx;
          c.rotation.y = time * 0.7 + idx;
        });
      };
    } else if (config.id === "armory") {
      const tileGeo = new THREE.BoxGeometry(0.46, 0.14, 0.46);
      const tileColors = [0x22d3ee, 0xa78bfa, 0x10b981, 0xf59e0b, 0x60a5fa, 0xe879f9];
      const tileGroup = new THREE.Group();
      tileGroup.rotation.x = 0.28;
      pivot.add(tileGroup);
      disposables.push(tileGeo);

      const tileCount = 18;
      for (let i = 0; i < tileCount; i++) {
        const col = tileColors[i % tileColors.length];
        const mat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.45,
          metalness: 0.45,
          roughness: 0.3,
        });
        const tile = new THREE.Mesh(tileGeo, mat);
        const a = (i / tileCount) * Math.PI * 2;
        const r = config.size + 2.05;
        tile.position.set(Math.cos(a) * r, Math.sin(i * 1.1) * 0.22, Math.sin(a) * r);
        tile.rotation.y = -a;
        tileGroup.add(tile);
        disposables.push(mat);
      }

      updateDiorama = (time) => {
        tileGroup.rotation.y = time * 0.32;
      };
    } else if (config.id === "career") {
      const arcGeo = new THREE.TorusGeometry(config.size + 1.2, 0.035, 8, 64);
      const arcMat = new THREE.MeshBasicMaterial({
        color: 0xe879f9,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
      });
      const arc1 = new THREE.Mesh(arcGeo, arcMat);
      arc1.rotation.x = Math.PI / 3;
      pivot.add(arc1);
      disposables.push(arcGeo, arcMat);

      updateDiorama = (time) => {
        arc1.rotation.z = time * 0.35;
      };
    }

    bodies.set(config.id, {
      config,
      pivot,
      mesh,
      hitMesh,
      currentAngle: config.orbitAngle,
      highlightRing,
      updateDiorama,
    });
  }

  return {
    root,
    bodies,
    hitMeshes,
    applyTheme(theme) {
      const isLight = theme === "light";
      const lightVal = isLight ? 1.0 : 0.0;
      for (const sm of shaderMaterials) {
        if (sm.uniforms.uLightMode) {
          sm.uniforms.uLightMode.value = lightVal;
        }
      }
      if (!isLight) {
        scene.background = new THREE.Color(0x05060c);
        scene.fog = new THREE.FogExp2(0x05060c, 0.0022);
        ambient.intensity = 0.65;
        ambient.color.setHex(0x8899cc);
        hemi.intensity = 0.78;
        skyDome.visible = true;
        skyMat.opacity = 0.44;
        starMat.uniforms.uOpacity.value = 0.92;
        starMat.uniforms.uColorTint.value.setHex(0xffffff);
        for (const m of orbitMats) m.opacity = 0.22;
      } else {
        scene.background = new THREE.Color(0xeef2f9);
        scene.fog = new THREE.FogExp2(0xeef2f9, 0.003);
        ambient.intensity = 1.15;
        ambient.color.setHex(0xffffff);
        hemi.intensity = 1.08;
        skyDome.visible = false;
        starMat.uniforms.uOpacity.value = 0.28;
        starMat.uniforms.uColorTint.value.setHex(0x334155);
        for (const m of orbitMats) m.opacity = 0.38;
      }
    },
    setPixelRatio(dpr) {
      starMat.uniforms.uPixelRatio.value = dpr;
    },
    update(time, dt, orbitFrozen, shipPos) {
      for (const sm of shaderMaterials) {
        if (sm.uniforms.uTime) {
          sm.uniforms.uTime.value = time;
        }
      }

      // Feed real-time gravity wells from all 7 celestial bodies + live Starfury position
      const wells = spacetimeMat.uniforms.uWells.value as THREE.Vector4[];
      let wIdx = 0;
      for (const b of bodies.values()) {
        if (wIdx < wells.length) {
          const mass = b.config.id === "core" ? 560 : b.config.size * b.config.size * 42;
          wells[wIdx].set(b.pivot.position.x, b.pivot.position.y, b.pivot.position.z, mass);
          wIdx++;
        }
      }
      if (shipPos) {
        spacetimeMat.uniforms.uShipPos.value.copy(shipPos);
      }

      portalRings[0].rotation.x = time * 0.16;
      portalRings[0].rotation.y = time * 0.22;
      portalRings[1].rotation.y = -time * 0.14;
      portalRings[1].rotation.z = time * 0.11;
      portalRings[2].rotation.x = -time * 0.09;
      portalRings[2].rotation.z = -time * 0.18;

      stars.rotation.y = time * 0.004;
      skyDome.rotation.y = time * 0.0015;

      for (const body of bodies.values()) {
        body.mesh.rotation.y += dt * (body.config.id === "core" ? 0.05 : 0.14);
        if (!orbitFrozen && body.config.orbitRadius > 0) {
          body.currentAngle += dt * body.config.orbitSpeed;
          body.pivot.position.set(
            Math.cos(body.currentAngle) * body.config.orbitRadius,
            body.config.yOffset + Math.sin(time * 0.55 + body.config.orbitAngle) * 0.45,
            Math.sin(body.currentAngle) * body.config.orbitRadius
          );
        }
        body.updateDiorama(time, dt);
      }
    },
    dispose() {
      for (const d of disposables) {
        d.dispose();
      }
      scene.remove(root);
      scene.remove(ambient, hemi, sunLight, dirLight);
    },
  };
}
