import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import type { CosmicBody, SectorId } from "../data/profile.ts";

export type EnemyArchetype =
  | "wasp"
  | "drone"
  | "spider"
  | "striker"
  | "snake"
  | "raptor"
  | "seeker";

export type ModelKey =
  | EnemyArchetype
  | "bossHelios"
  | "bossMonolith"
  | "bossLeviathan"
  | "bossTitan"
  | "bossChronos";

const MODEL_PATHS: Record<ModelKey, string> = {
  drone: "./models/enemy-drone.glb",
  wasp: "./models/enemy-wasp.glb",
  spider: "./models/enemy-spider.glb",
  striker: "./models/enemy-striker.glb",
  snake: "./models/enemy-snake.glb",
  raptor: "./models/enemy-raptor.glb",
  seeker: "./models/enemy-seeker.glb",
  bossHelios: "./models/boss-helios.glb",
  bossMonolith: "./models/boss-monolith.glb",
  bossLeviathan: "./models/boss-leviathan.glb",
  bossTitan: "./models/boss-titan.glb",
  bossChronos: "./models/boss-chronos.glb",
};

/**
 * Calibrated fallback extents for Quaternius CC0 GLB models (used when Box3 is NaN/empty, e.g. enemy-wasp.glb).
 */
const KNOWN_MODEL_EXTENT: Record<ModelKey, number> = {
  wasp: 3.8,
  drone: 1.3,
  spider: 5.9,
  striker: 1.3,
  snake: 3.1,
  raptor: 13.0,
  seeker: 1.3,
  bossHelios: 1.45,
  bossMonolith: 21.9,
  bossLeviathan: 30.9,
  bossTitan: 1.45,
  bossChronos: 22.9,
};

/**
 * 100% unique per-world monster squad & boss roster across all 7 celestial bodies.
 */
export const SECTOR_ROSTER: Record<
  SectorId,
  {
    enemies: [EnemyArchetype, EnemyArchetype];
    bossModel: ModelKey;
    monsterLabels: [string, string];
  }
> = {
  core: {
    enemies: ["snake", "drone"],
    bossModel: "bossHelios",
    monsterLabels: ["Solar Serpents", "Corona Drones"],
  },
  aurora: {
    enemies: ["raptor", "striker"],
    bossModel: "bossMonolith",
    monsterLabels: ["Dune Raptors", "Mars Strikers"],
  },
  projects: {
    enemies: ["drone", "seeker"],
    bossModel: "bossLeviathan",
    monsterLabels: ["Telemetry Drones", "Sky Seekers"],
  },
  security: {
    enemies: ["spider", "seeker"],
    bossModel: "spider",
    monsterLabels: ["Null-Spiders", "Aegis Seekers"],
  },
  opensource: {
    enemies: ["wasp", "snake"],
    bossModel: "wasp",
    monsterLabels: ["Acid Wasps", "Venom Serpents"],
  },
  armory: {
    enemies: ["striker", "raptor"],
    bossModel: "bossTitan",
    monsterLabels: ["Forge Strikers", "Storm Raptors"],
  },
  career: {
    enemies: ["raptor", "wasp"],
    bossModel: "bossChronos",
    monsterLabels: ["Chronos Raptors", "Ring Wasps"],
  },
};

export interface InstantiatedEnemyModel {
  root: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  playAttack: () => void;
  spinParts: THREE.Object3D[];
  isFallback: boolean;
}

const loader = new GLTFLoader();
const gltfCache = new Map<ModelKey, GLTF>();
const pendingLoads = new Map<ModelKey, Promise<void>>();

export function isModelLoaded(key: ModelKey): boolean {
  return gltfCache.has(key);
}

async function ensureModelLoaded(key: ModelKey): Promise<void> {
  if (gltfCache.has(key)) return;
  const existing = pendingLoads.get(key);
  if (existing) return existing;
  const url = MODEL_PATHS[key];
  const p = loader
    .loadAsync(url)
    .then((gltf) => {
      gltfCache.set(key, gltf);
    })
    .catch((err) => {
      console.warn(`[monsterModels] Failed to load ${url}, using fallback mesh:`, err);
    })
    .finally(() => {
      pendingLoads.delete(key);
    });
  pendingLoads.set(key, p);
  return p;
}

/**
 * Loads ONLY the 3 GLB models needed for the active planet/star arena (~1 MB per world).
 */
export function preloadModelsForSector(sectorId: SectorId): Promise<void> {
  const roster = SECTOR_ROSTER[sectorId];
  const uniqueKeys = Array.from(
    new Set<ModelKey>([roster.enemies[0], roster.enemies[1], roster.bossModel])
  );
  return Promise.all(uniqueKeys.map((k) => ensureModelLoaded(k))).then(() => undefined);
}

function buildFallbackMesh(
  isBoss: boolean,
  targetSize: number,
  primary: THREE.Color,
  accent: THREE.Color
): THREE.Group {
  const g = new THREE.Group();
  const s = targetSize * 0.36;
  const coreMat = new THREE.MeshStandardMaterial({
    color: primary.clone().multiplyScalar(0.55),
    emissive: primary,
    emissiveIntensity: 0.78,
    metalness: 0.7,
    roughness: 0.25,
    side: THREE.DoubleSide,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.55,
    metalness: 0.78,
    roughness: 0.22,
    side: THREE.DoubleSide,
  });

  if (!isBoss) {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(s * 0.9, 0), coreMat);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(s * 2.8, s * 0.28, s * 0.9), wingMat);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(s * 0.45, s * 1.4, 4), wingMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -s * 1.1;
    g.add(core, wing, tail);
    return g;
  }

  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(s * 1.25, 1), coreMat);
  const wL = new THREE.Mesh(new THREE.BoxGeometry(s * 2.4, s * 0.35, s * 1.1), wingMat);
  wL.position.x = -s * 1.3;
  const wR = wL.clone();
  wR.position.x = s * 1.3;
  g.add(core, wL, wR);
  return g;
}

function attachTacticalTargetRing(
  container: THREE.Group,
  targetSize: number,
  accent: THREE.Color,
  isBoss: boolean
): THREE.Object3D {
  const ringR = Math.max(2.2, targetSize * (isBoss ? 0.6 : 0.52));
  const ringGeo = new THREE.TorusGeometry(ringR, isBoss ? 0.2 : 0.1, 8, 40);
  const ringMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: isBoss ? 0.85 : 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.frustumCulled = false;
  container.add(ring);
  return ring;
}

function attachBossAppendages(
  container: THREE.Group,
  pattern: CosmicBody["bossPattern"],
  primary: THREE.Color,
  accent: THREE.Color
): THREE.Object3D[] {
  const spinParts: THREE.Object3D[] = [];
  const ringMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
  });
  const podMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: primary,
    emissiveIntensity: 0.88,
    metalness: 0.82,
    roughness: 0.22,
  });

  if (pattern === "helios") {
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(7.2 + i * 1.3, 0.22, 10, 56), ringMat);
      r.rotation.set(i * 0.65, i * 0.9, 0);
      r.frustumCulled = false;
      container.add(r);
      spinParts.push(r);
    }
  } else if (pattern === "monolith") {
    const pylonGeo = new THREE.BoxGeometry(1.4, 9.5, 1.4);
    const pL = new THREE.Mesh(pylonGeo, podMat);
    pL.position.set(-7.6, 0, 0);
    const pR = new THREE.Mesh(pylonGeo, podMat);
    pR.position.set(7.6, 0, 0);
    container.add(pL, pR);
    spinParts.push(pL, pR);
  } else if (pattern === "leviathan") {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.26, 10, 56), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.frustumCulled = false;
    container.add(ring);
    spinParts.push(ring);
  } else if (pattern === "sentinel") {
    const dome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(8.0, 1),
      new THREE.MeshBasicMaterial({
        color: accent,
        wireframe: true,
        transparent: true,
        opacity: 0.42,
      })
    );
    dome.frustumCulled = false;
    container.add(dome);
    spinParts.push(dome);
  } else if (pattern === "vortex") {
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.28, 10, 48), ringMat);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.22, 10, 48), ringMat);
    r2.rotation.y = Math.PI / 2;
    r1.frustumCulled = false;
    r2.frustumCulled = false;
    container.add(r1, r2);
    spinParts.push(r1, r2);
  } else if (pattern === "titan") {
    const podGeo = new THREE.CylinderGeometry(1.4, 1.75, 5.4, 10);
    const pL = new THREE.Mesh(podGeo, podMat);
    pL.position.set(-7.8, 0, 0);
    const pR = new THREE.Mesh(podGeo, podMat);
    pR.position.set(7.8, 0, 0);
    container.add(pL, pR);
    spinParts.push(pL, pR);
  } else if (pattern === "chronos") {
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.3, 10, 64), ringMat);
    r1.rotation.set(Math.PI / 2 - 0.35, 0.2, 0);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.22, 10, 48), ringMat);
    r2.rotation.set(Math.PI / 2 + 0.45, -0.3, 0);
    r1.frustumCulled = false;
    r2.frustumCulled = false;
    container.add(r1, r2);
    spinParts.push(r1, r2);
  }

  return spinParts;
}

function enhanceMaterial(
  rawMat: THREE.Material,
  primary: THREE.Color,
  isBoss: boolean
): THREE.Material {
  const mat = rawMat.clone() as THREE.MeshStandardMaterial;
  mat.side = THREE.DoubleSide;
  mat.transparent = false;
  mat.opacity = 1.0;
  if (mat.isMeshStandardMaterial) {
    mat.emissive = primary.clone();
    mat.emissiveIntensity = isBoss ? 0.55 : 0.42;
    mat.metalness = Math.min(0.75, (mat.metalness ?? 0.2) + 0.18);
    mat.roughness = Math.max(0.26, (mat.roughness ?? 0.6) - 0.12);
  }
  return mat;
}

export function instantiateEnemyModel(
  key: ModelKey,
  targetSize: number,
  primaryHex: string,
  accentHex: string,
  isBoss: boolean,
  bossPattern?: CosmicBody["bossPattern"]
): InstantiatedEnemyModel {
  const root = new THREE.Group();
  const primary = new THREE.Color(primaryHex);
  const accent = new THREE.Color(accentHex);
  const gltf = gltfCache.get(key);

  let mixer: THREE.AnimationMixer | null = null;
  let idleAction: THREE.AnimationAction | null = null;
  let attackAction: THREE.AnimationAction | null = null;
  let isFallback = false;

  if (gltf) {
    const cloned = SkeletonUtils.clone(gltf.scene);

    // Strip embedded lights & cameras from Quaternius GLBs (e.g. Sun/Sun.001 in enemy-drone.glb)
    const toRemove: THREE.Object3D[] = [];
    cloned.traverse((obj) => {
      if ((obj as THREE.Light).isLight || (obj as THREE.Camera).isCamera) {
        toRemove.push(obj);
      }
    });
    for (const r of toRemove) {
      r.parent?.remove(r);
    }

    // Set up animations BEFORE bounds calculation so pose matrices are valid
    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(cloned);
      const idleClip =
        gltf.animations.find((a) => /fly|run|walk|idle/i.test(a.name)) ?? gltf.animations[0];
      const attackClip = gltf.animations.find((a) => /shoot|attack/i.test(a.name));

      idleAction = mixer.clipAction(idleClip);
      idleAction.play();
      mixer.update(0.02);

      if (attackClip && attackClip !== idleClip) {
        attackAction = mixer.clipAction(attackClip);
        attackAction.setLoop(THREE.LoopOnce, 1);
        attackAction.clampWhenFinished = false;
        mixer.addEventListener("finished", (e) => {
          if (e.action === attackAction && idleAction) {
            idleAction.reset().fadeIn(0.18).play();
          }
        });
      }
    }

    cloned.updateMatrixWorld(true);

    // Disable frustum culling on EVERY SkinnedMesh/Mesh so Armature-scaled GLBs NEVER vanish!
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.SkinnedMesh).isSkinnedMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.frustumCulled = false;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => enhanceMaterial(m, primary, isBoss));
        } else if (mesh.material) {
          mesh.material = enhanceMaterial(mesh.material, primary, isBoss);
        }
      }
    });

    // Safe Box3 normalization — immune to NaN bounds (e.g. enemy-wasp.glb)!
    const box = new THREE.Box3();
    cloned.traverse((obj) => {
      const m = obj as THREE.Mesh & THREE.SkinnedMesh;
      if (m.isSkinnedMesh) {
        m.computeBoundingBox();
        if (m.boundingBox) box.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld));
      } else if (m.isMesh && m.geometry) {
        m.geometry.computeBoundingBox();
        if (m.geometry.boundingBox) {
          box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
        }
      }
    });

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z);
    const boundsValid =
      !box.isEmpty() &&
      Number.isFinite(size.x) &&
      Number.isFinite(size.y) &&
      Number.isFinite(size.z) &&
      Number.isFinite(center.x) &&
      Number.isFinite(center.y) &&
      Number.isFinite(center.z) &&
      maxDim > 0.05;

    if (boundsValid) {
      const scale = targetSize / maxDim;
      cloned.scale.setScalar(scale);
      cloned.position.set(
        -center.x * scale,
        -center.y * scale,
        -center.z * scale
      );
    } else {
      const fallbackScale = targetSize / KNOWN_MODEL_EXTENT[key];
      cloned.scale.setScalar(fallbackScale);
      cloned.position.set(0, 0, 0);
    }

    root.add(cloned);
  } else {
    isFallback = true;
    root.add(buildFallbackMesh(isBoss, targetSize, primary, accent));
  }

  const spinParts: THREE.Object3D[] = [
    attachTacticalTargetRing(root, targetSize, accent, isBoss),
  ];
  if (isBoss) {
    spinParts.push(...attachBossAppendages(root, bossPattern, primary, accent));
  }

  return {
    root,
    mixer,
    spinParts,
    isFallback,
    playAttack: () => {
      if (attackAction && idleAction) {
        attackAction.reset().fadeIn(0.08).play();
      }
    },
  };
}
