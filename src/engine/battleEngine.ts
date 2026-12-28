import * as THREE from "three";
import { COSMIC_BODIES, type CosmicBody, type SectorId } from "../data/profile.ts";
import { cosmicAudio } from "./cosmicAudio.ts";
import {
  instantiateEnemyModel,
  isModelLoaded,
  preloadModelsForSector,
  SECTOR_ROSTER,
  type EnemyArchetype,
  type ModelKey,
} from "./monsterModels.ts";
import { SECTOR_ARENA_INFO } from "./surfaceArena.ts";

export type Difficulty = "easy" | "medium" | "hard";
export type BattlePhase = "idle" | "cutscene" | "fighting" | "victory" | "gameover";
export type { EnemyArchetype };

export const CAMPAIGN_ORDER: SectorId[] = [
  "core",
  "aurora",
  "projects",
  "security",
  "opensource",
  "armory",
  "career",
];

export interface BattleCarryOver {
  score: number;
  kills: number;
  bossesDefeated: number;
  clearedSectors: SectorId[];
  playerHp?: number;
  weaponLevel?: number;
  barrierCooldown?: number;
}

export interface BattleState {
  phase: BattlePhase;
  planetId: SectorId;
  planetName: string;
  arenaType: "star" | "planet";
  arenaBiome: string;
  arenaWeather: string;
  enemySquadLabel: string;
  bossName: string;
  bossTitle: string;
  bossAccent: string;
  bossPhase: 1 | 2;
  difficulty: Difficulty;
  score: number;
  combo: number;
  wave: number;
  kills: number;
  bossesDefeated: number;
  clearedSectors: SectorId[];
  nextSectorId: SectorId | null;
  nextSectorName: string | null;
  allBossesCleared: boolean;
  playerHp: number;
  playerMaxHp: number;
  weaponLevel: number;
  barrierActive: boolean;
  barrierTimeLeft: number;
  barrierCooldown: number;
  barrierMaxCooldown: number;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  enemiesRemaining: number;
  elapsedSec: number;
  cutsceneProgress: number;
}

interface DifficultyConfig {
  label: string;
  playerMaxHp: number;
  enemyHp: number;
  enemySpeed: number;
  enemyFireInterval: number;
  leadFactor: number;
  dodgeFactor: number;
  bossMaxHp: number;
  bossFireInterval: number;
  scoreMultiplier: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    label: "EASY · SCOUT AI",
    playerMaxHp: 150,
    enemyHp: 22,
    enemySpeed: 6.2,
    enemyFireInterval: 1.85,
    leadFactor: 0.1,
    dodgeFactor: 0.08,
    bossMaxHp: 240,
    bossFireInterval: 1.6,
    scoreMultiplier: 1.0,
  },
  medium: {
    label: "MEDIUM · TACTICAL AI",
    playerMaxHp: 120,
    enemyHp: 34,
    enemySpeed: 9.0,
    enemyFireInterval: 1.15,
    leadFactor: 0.55,
    dodgeFactor: 0.35,
    bossMaxHp: 390,
    bossFireInterval: 1.05,
    scoreMultiplier: 1.5,
  },
  hard: {
    label: "HARD · ACE AI",
    playerMaxHp: 100,
    enemyHp: 46,
    enemySpeed: 12.6,
    enemyFireInterval: 0.72,
    leadFactor: 0.92,
    dodgeFactor: 0.72,
    bossMaxHp: 560,
    bossFireInterval: 0.72,
    scoreMultiplier: 2.2,
  },
};

const ARCHETYPE_SPECS: Record<
  EnemyArchetype,
  { hpMult: number; speedMult: number; height: number; spread: number[]; hitRadius: number; points: number }
> = {
  wasp: { hpMult: 0.75, speedMult: 1.35, height: 6.2, spread: [0], hitRadius: 3.4, points: 160 },
  drone: { hpMult: 1.0, speedMult: 1.0, height: 6.5, spread: [0], hitRadius: 3.6, points: 180 },
  spider: { hpMult: 1.45, speedMult: 0.8, height: 7.0, spread: [-0.09, 0.09], hitRadius: 3.8, points: 240 },
  striker: { hpMult: 1.6, speedMult: 0.72, height: 7.4, spread: [-0.12, 0, 0.12], hitRadius: 3.9, points: 280 },
  snake: { hpMult: 0.9, speedMult: 1.2, height: 6.0, spread: [-0.06, 0.06], hitRadius: 3.3, points: 190 },
  raptor: { hpMult: 1.25, speedMult: 1.28, height: 6.8, spread: [0], hitRadius: 3.6, points: 220 },
  seeker: { hpMult: 1.05, speedMult: 1.18, height: 5.8, spread: [-0.08, 0.08], hitRadius: 3.2, points: 210 },
};

interface LaserBolt {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  fromPlayer: boolean;
  damage: number;
  life: number;
}

interface EnemyShip {
  mesh: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  playAttack: () => void;
  spinParts: THREE.Object3D[];
  modelKey: ModelKey;
  targetSize: number;
  usingFallback: boolean;
  archetype: EnemyArchetype | "boss";
  hp: number;
  maxHp: number;
  hitRadius: number;
  speedMult: number;
  points: number;
  fireCooldown: number;
  phaseOffset: number;
  vel: THREE.Vector3;
  wanderOffset: THREE.Vector3;
  wanderTimer: number;
  isBoss: boolean;
  phase2Triggered: boolean;
}

interface ItemDrop {
  mesh: THREE.Group;
  kind: "weapon" | "barrier";
  life: number;
  bobPhase: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class BattleEngine {
  private scene: THREE.Scene;
  private group = new THREE.Group();
  private disposables: Array<{ dispose: () => void }> = [];

  private playerBoltGeo: THREE.CylinderGeometry;
  private playerBoltMat: THREE.MeshBasicMaterial;
  private enemyBoltGeo: THREE.SphereGeometry;
  private enemyBoltMat: THREE.MeshBasicMaterial;
  private bossBoltMat: THREE.MeshBasicMaterial;
  private particleGeo: THREE.BoxGeometry;

  private enemies: EnemyShip[] = [];
  private bolts: LaserBolt[] = [];
  private particles: BurstParticle[] = [];
  private items: ItemDrop[] = [];
  private stayHereActive = false;

  private bossRef: EnemyShip | null = null;
  private fireCooldown = 0;
  private firingHeld = false;
  private comboTimer = 0;
  private waveSpawnTimer = 0;

  private state: BattleState = {
    phase: "idle",
    planetId: "aurora",
    planetName: "Aurora PCL",
    arenaType: "planet",
    arenaBiome: "Crimson Canyon",
    arenaWeather: "Red Dust Storm",
    enemySquadLabel: "Dune Raptors & Mars Strikers",
    bossName: "SOLARIS MONOLITH PRIME",
    bossTitle: "Guardian of Mars Command",
    bossAccent: "#f15a29",
    bossPhase: 1,
    difficulty: "medium",
    score: 0,
    combo: 1,
    wave: 1,
    kills: 0,
    bossesDefeated: 0,
    clearedSectors: [],
    nextSectorId: "projects",
    nextSectorName: "Projects",
    allBossesCleared: false,
    playerHp: 120,
    playerMaxHp: 120,
    weaponLevel: 1,
    barrierActive: false,
    barrierTimeLeft: 0,
    barrierCooldown: 0,
    barrierMaxCooldown: 12,
    bossActive: false,
    bossHp: 0,
    bossMaxHp: 390,
    enemiesRemaining: 0,
    elapsedSec: 0,
    cutsceneProgress: 0,
  };

  private planetConfig: CosmicBody = COSMIC_BODIES[1];
  private onStateChange: (s: BattleState) => void;
  private lastEmit = 0;
  private combatHub = new THREE.Vector3(0, 12, -8);
  private lastShipPos = new THREE.Vector3(0, 12, 26);
  private lastShipForward = new THREE.Vector3(0, 0, -1);
  private lastGetGroundHeight?: (x: number, z: number) => number;

  constructor(scene: THREE.Scene, onStateChange: (s: BattleState) => void) {
    this.scene = scene;
    this.onStateChange = onStateChange;
    this.scene.add(this.group);

    this.playerBoltGeo = new THREE.CylinderGeometry(0.065, 0.065, 1.55, 6);
    this.playerBoltGeo.rotateX(Math.PI / 2);
    this.playerBoltMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      blending: THREE.AdditiveBlending,
    });
    this.enemyBoltGeo = new THREE.SphereGeometry(0.24, 8, 8);
    this.enemyBoltMat = new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      blending: THREE.AdditiveBlending,
    });
    this.bossBoltMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      blending: THREE.AdditiveBlending,
    });
    this.particleGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    this.disposables.push(
      this.playerBoltGeo,
      this.playerBoltMat,
      this.enemyBoltGeo,
      this.enemyBoltMat,
      this.bossBoltMat,
      this.particleGeo
    );
  }

  public setMuted(muted: boolean) {
    cosmicAudio.setMuted(muted);
  }

  public setFiring(active: boolean) {
    this.firingHeld = active;
  }

  public isFiring(): boolean {
    return this.firingHeld;
  }

  public getEnemyCount(): number {
    return this.enemies.length;
  }

  public getState(): BattleState {
    return { ...this.state };
  }

  private clearEntities() {
    for (const e of this.enemies) {
      e.mixer?.stopAllAction();
      this.group.remove(e.mesh);
    }
    for (const b of this.bolts) this.group.remove(b.mesh);
    for (const p of this.particles) this.group.remove(p.mesh);
    for (const it of this.items) this.group.remove(it.mesh);
    this.enemies = [];
    this.bolts = [];
    this.particles = [];
    this.items = [];
    this.bossRef = null;
  }

  private computeNextSector(currentId: SectorId, cleared: SectorId[]): {
    nextSectorId: SectorId | null;
    nextSectorName: string | null;
    allBossesCleared: boolean;
  } {
    const startIdx = Math.max(0, CAMPAIGN_ORDER.indexOf(currentId));
    for (let step = 1; step <= CAMPAIGN_ORDER.length; step++) {
      const candidate = CAMPAIGN_ORDER[(startIdx + step) % CAMPAIGN_ORDER.length];
      if (!cleared.includes(candidate)) {
        const meta = COSMIC_BODIES.find((b) => b.id === candidate);
        return {
          nextSectorId: candidate,
          nextSectorName: meta?.shortLabel ?? candidate,
          allBossesCleared: false,
        };
      }
    }
    return { nextSectorId: null, nextSectorName: null, allBossesCleared: true };
  }

  public start(planetId: SectorId, difficulty: Difficulty, carryOver?: BattleCarryOver) {
    this.clearEntities();
    preloadModelsForSector(planetId);
    const body = COSMIC_BODIES.find((b) => b.id === planetId) ?? COSMIC_BODIES[0];
    const cfg = DIFFICULTY_CONFIGS[difficulty];
    const arenaInfo = SECTOR_ARENA_INFO[planetId];
    const roster = SECTOR_ROSTER[planetId];
    this.planetConfig = body;

    const clearedSectors = carryOver ? [...carryOver.clearedSectors] : [];
    const nextInfo = this.computeNextSector(planetId, clearedSectors);
    const startingHp =
      carryOver?.playerHp !== undefined
        ? Math.min(cfg.playerMaxHp, Math.max(Math.round(cfg.playerMaxHp * 0.4), carryOver.playerHp))
        : cfg.playerMaxHp;

    this.state = {
      phase: "cutscene",
      planetId,
      planetName: body.shortLabel,
      arenaType: planetId === "core" ? "star" : "planet",
      arenaBiome: arenaInfo.biome,
      arenaWeather: arenaInfo.weather,
      enemySquadLabel: `${roster.monsterLabels[0]} & ${roster.monsterLabels[1]}`,
      bossName: body.bossName ?? "CELESTIAL GUARDIAN",
      bossTitle: body.bossTitle ?? "Surface Apex Boss",
      bossAccent: body.bossAccent ?? body.accentHex,
      bossPhase: 1,
      difficulty,
      score: carryOver?.score ?? 0,
      combo: 1,
      wave: 1,
      kills: carryOver?.kills ?? 0,
      bossesDefeated: carryOver?.bossesDefeated ?? 0,
      clearedSectors,
      nextSectorId: nextInfo.nextSectorId,
      nextSectorName: nextInfo.nextSectorName,
      allBossesCleared: nextInfo.allBossesCleared,
      playerHp: startingHp,
      playerMaxHp: cfg.playerMaxHp,
      weaponLevel: Math.max(1, Math.min(4, carryOver?.weaponLevel ?? 1)),
      barrierActive: false,
      barrierTimeLeft: 0,
      barrierCooldown: Math.max(0, carryOver?.barrierCooldown ?? 0),
      barrierMaxCooldown: 12,
      bossActive: false,
      bossHp: 0,
      bossMaxHp: cfg.bossMaxHp,
      enemiesRemaining: 0,
      elapsedSec: 0,
      cutsceneProgress: 0,
    };
    this.stayHereActive = false;
    this.fireCooldown = 0;
    this.firingHeld = false;
    this.comboTimer = 0;
    this.waveSpawnTimer = 0;
    this.combatHub.set(0, 12, -8);
    this.lastShipPos.set(0, 12, 26);
    this.lastShipForward.set(0, 0, -1);
    cosmicAudio.setMusicMode("battle");
    cosmicAudio.playWarpCutscene();
    this.onStateChange(this.getState());
  }

  public skipCutscene() {
    if (this.state.phase === "cutscene") {
      this.state.cutsceneProgress = 1;
      this.state.phase = "fighting";
      this.spawnWave(1);
      this.onStateChange(this.getState());
    }
  }

  public stayHere() {
    this.stayHereActive = true;
    this.firingHeld = false;
    this.onStateChange(this.getState());
  }

  public isStayingHere(): boolean {
    return this.stayHereActive;
  }

  public exit() {
    this.clearEntities();
    this.firingHeld = false;
    this.stayHereActive = false;
    this.state.phase = "idle";
    cosmicAudio.setMusicMode("ambient");
    this.onStateChange(this.getState());
  }

  private getBossModelKey(): ModelKey {
    return SECTOR_ROSTER[this.state.planetId].bossModel;
  }

  private getBossVolleySpreads(phase: 1 | 2): number[] {
    const pat = this.planetConfig.bossPattern ?? "monolith";
    if (pat === "helios" || pat === "titan") {
      return phase === 2 ? [-0.28, -0.14, 0, 0.14, 0.28] : [-0.2, -0.07, 0.07, 0.2];
    }
    if (pat === "vortex" || pat === "chronos") {
      return phase === 2 ? [-0.26, -0.13, 0, 0.13, 0.26] : [-0.18, 0, 0.18];
    }
    if (pat === "sentinel") {
      return phase === 2 ? [-0.24, -0.08, 0.08, 0.24] : [-0.14, 0.14];
    }
    return phase === 2 ? [-0.22, -0.11, 0, 0.11, 0.22] : [-0.15, 0, 0.15];
  }

  private spawnWave(waveNum: number) {
    const cfg = DIFFICULTY_CONFIGS[this.state.difficulty];
    const primaryHex = this.planetConfig.bossColor ?? this.planetConfig.accentHex;
    const accentHex = this.planetConfig.bossAccent ?? "#ffffff";

    // Anchor spawns directly ahead of the player's current position & heading
    const fwd = this.lastShipForward.clone();
    fwd.y = 0;
    if (fwd.lengthSq() < 0.001) fwd.set(0, 0, -1);
    fwd.normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const hubCenter = this.lastShipPos.clone().addScaledVector(fwd, 32);
    this.combatHub.copy(hubCenter);

    // Wave 2 (and every 2nd wave) summons the colossal 3D Celestial Boss directly ahead!
    if (waveNum % 2 === 0 && !this.bossRef) {
      const modelKey = this.getBossModelKey();
      const bossSize = 15.5;
      const model = instantiateEnemyModel(
        modelKey,
        bossSize,
        primaryHex,
        accentHex,
        true,
        this.planetConfig.bossPattern
      );
      const bx = hubCenter.x;
      const bz = hubCenter.z;
      const bGround = this.lastGetGroundHeight ? this.lastGetGroundHeight(bx, bz) : -4;
      const by = Math.max(bGround + 14, this.lastShipPos.y + 1.5);
      model.root.position.set(bx, by, bz);
      this.group.add(model.root);

      const bossHp = Math.round(cfg.bossMaxHp * (1 + (waveNum - 2) * 0.25));
      const boss: EnemyShip = {
        mesh: model.root,
        mixer: model.mixer,
        playAttack: model.playAttack,
        spinParts: model.spinParts,
        modelKey,
        targetSize: bossSize,
        usingFallback: model.isFallback,
        archetype: "boss",
        hp: bossHp,
        maxHp: bossHp,
        hitRadius: 7.2,
        speedMult: 0.55,
        points: 1500,
        fireCooldown: cfg.bossFireInterval,
        phaseOffset: Math.random() * Math.PI * 2,
        vel: new THREE.Vector3(),
        wanderOffset: new THREE.Vector3(0, 4, -26),
        wanderTimer: 2.0,
        isBoss: true,
        phase2Triggered: false,
      };
      this.enemies.push(boss);
      this.bossRef = boss;
      this.state.bossActive = true;
      this.state.bossPhase = 1;
      this.state.bossHp = bossHp;
      this.state.bossMaxHp = bossHp;
      cosmicAudio.setMusicMode("boss");
      cosmicAudio.playBossAlert();
      return;
    }

    // Spawn this planet/star's unique monster squad in a bold visible front arc ahead of player!
    const pool = SECTOR_ROSTER[this.state.planetId].enemies;
    const count = Math.min(8, 4 + Math.floor(waveNum * 0.8));
    for (let i = 0; i < count; i++) {
      const archetype = pool[i % pool.length];
      const spec = ARCHETYPE_SPECS[archetype];
      const model = instantiateEnemyModel(
        archetype,
        spec.height,
        primaryHex,
        accentHex,
        false
      );
      const frac = count > 1 ? i / (count - 1) : 0.5;
      const lat = THREE.MathUtils.lerp(-20, 20, frac);
      const depth = (i % 3) * 7.5;
      const pos = hubCenter.clone().addScaledVector(right, lat).addScaledVector(fwd, depth);
      const gY = this.lastGetGroundHeight ? this.lastGetGroundHeight(pos.x, pos.z) : -4;
      const h = Math.max(gY + 8.5, this.lastShipPos.y - 2.0 + (i % 3) * 3.5);
      model.root.position.set(pos.x, h, pos.z);
      this.group.add(model.root);

      const hp = Math.round(cfg.enemyHp * spec.hpMult);
      this.enemies.push({
        mesh: model.root,
        mixer: model.mixer,
        playAttack: model.playAttack,
        spinParts: model.spinParts,
        modelKey: archetype,
        targetSize: spec.height,
        usingFallback: model.isFallback,
        archetype,
        hp,
        maxHp: hp,
        hitRadius: spec.hitRadius,
        speedMult: spec.speedMult,
        points: spec.points,
        fireCooldown: 0.75 + Math.random() * cfg.enemyFireInterval,
        phaseOffset: Math.random() * Math.PI * 2,
        vel: new THREE.Vector3(),
        wanderOffset: new THREE.Vector3(
          (Math.random() - 0.5) * 44,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 44
        ),
        wanderTimer: 1.5 + Math.random() * 2.5,
        isBoss: false,
        phase2Triggered: false,
      });
    }
  }

  private spawnBurst(pos: THREE.Vector3, colorHex: string, count = 12) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.copy(pos);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 24,
        (Math.random() - 0.5) * 24,
        (Math.random() - 0.5) * 24
      );
      this.group.add(m);
      this.particles.push({ mesh: m, vel, life: 0.6, maxLife: 0.6 });
    }
  }

  private spawnMysticalBox(pos: THREE.Vector3, forceKind?: "weapon" | "barrier") {
    const kind: "weapon" | "barrier" = forceKind ?? (Math.random() < 0.55 ? "weapon" : "barrier");
    const g = new THREE.Group();
    const color = kind === "weapon" ? 0x38bdf8 : 0xa78bfa;
    const coreGeo =
      kind === "weapon"
        ? new THREE.BoxGeometry(1.5, 1.5, 1.5)
        : new THREE.OctahedronGeometry(1.15, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.9,
      metalness: 0.7,
      roughness: 0.18,
    });
    const ringGeo = new THREE.TorusGeometry(1.75, 0.08, 8, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: kind === "weapon" ? 0xfde68a : 0x6ee7b7,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    g.add(core, ring);
    g.position.copy(pos);
    this.group.add(g);
    this.items.push({ mesh: g, kind, life: 16, bobPhase: Math.random() * Math.PI * 2 });
  }

  public firePlayerLaser(shipPos: THREE.Vector3, shipForward: THREE.Vector3) {
    if (this.state.phase !== "fighting" || this.fireCooldown > 0) return;
    const lvl = this.state.weaponLevel;
    this.fireCooldown = lvl >= 4 ? 0.11 : lvl >= 3 ? 0.12 : 0.14;

    // Pure manual aiming — NO auto-lock / magnetic aim assist!
    const aimDir = shipForward.clone().normalize();
    const right = new THREE.Vector3(-aimDir.z, 0, aimDir.x).normalize();

    const offsets: Array<{ lat: number; spread: number }> =
      lvl === 1
        ? [{ lat: 0, spread: 0 }]
        : lvl === 2
          ? [
              { lat: -0.55, spread: 0 },
              { lat: 0.55, spread: 0 },
            ]
          : lvl === 3
            ? [
                { lat: -0.65, spread: -0.04 },
                { lat: 0, spread: 0 },
                { lat: 0.65, spread: 0.04 },
              ]
            : [
                { lat: -0.9, spread: -0.06 },
                { lat: -0.32, spread: -0.02 },
                { lat: 0.32, spread: 0.02 },
                { lat: 0.9, spread: 0.06 },
              ];

    const dmg = lvl >= 4 ? 22 : lvl >= 3 ? 21 : 20;
    for (const o of offsets) {
      const boltDir = aimDir.clone().addScaledVector(right, o.spread).normalize();
      const bolt = new THREE.Mesh(this.playerBoltGeo, this.playerBoltMat);
      bolt.position
        .copy(shipPos)
        .addScaledVector(boltDir, 1.3)
        .addScaledVector(right, o.lat);
      bolt.lookAt(bolt.position.clone().add(boltDir));
      this.group.add(bolt);
      this.bolts.push({
        mesh: bolt,
        vel: boltDir.multiplyScalar(76),
        fromPlayer: true,
        damage: dmg,
        life: 1.9,
      });
    }
    cosmicAudio.playPlayerLaser();
  }

  public update(
    dt: number,
    elapsed: number,
    shipPos: THREE.Vector3,
    shipVel: THREE.Vector3,
    shipForward: THREE.Vector3,
    getGroundHeight?: (x: number, z: number) => number
  ) {
    if (this.state.phase === "idle") return;
    this.lastShipPos.copy(shipPos);
    this.lastShipForward.copy(shipForward);
    this.lastGetGroundHeight = getGroundHeight;

    if (this.state.phase === "cutscene") {
      // 3.2s Wormhole Hyper-Warp transition
      this.state.cutsceneProgress = Math.min(1, this.state.cutsceneProgress + dt / 3.2);
      if (this.state.cutsceneProgress >= 1) {
        this.state.phase = "fighting";
        this.spawnWave(1);
        this.onStateChange(this.getState());
      } else if (elapsed - this.lastEmit > 0.05) {
        this.lastEmit = elapsed;
        this.onStateChange(this.getState());
      }
      return;
    }

    if (this.state.phase !== "fighting") {
      for (const e of this.enemies) e.mixer?.update(dt);
      this.updateParticles(dt);
      return;
    }

    const cfg = DIFFICULTY_CONFIGS[this.state.difficulty];
    this.state.elapsedSec += dt;
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.state.barrierActive) {
      this.state.barrierTimeLeft = Math.max(0, this.state.barrierTimeLeft - dt);
      if (this.state.barrierTimeLeft <= 0) {
        this.state.barrierActive = false;
      }
    }
    if (this.state.barrierCooldown > 0) {
      this.state.barrierCooldown = Math.max(0, this.state.barrierCooldown - dt);
    }
    if (this.firingHeld && this.fireCooldown <= 0) {
      this.firePlayerLaser(shipPos, shipForward);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.state.combo = 1;
    }

    // Smoothly advance combat hub ahead of the player so monsters & boss pursue across infinite terrain!
    const desiredHub = shipPos.clone().addScaledVector(shipForward, 26);
    this.combatHub.lerp(desiredHub, Math.min(1, dt * 1.15));

    // Update animated 3D monsters & boss orbiting the rolling combat hub
    const primaryHex = this.planetConfig.bossColor ?? this.planetConfig.accentHex;
    const accentHex = this.planetConfig.bossAccent ?? "#ffffff";
    for (const enemy of this.enemies) {
      // Async GLB hot-swap if fallback mesh was spawned before download finished
      if (enemy.usingFallback && isModelLoaded(enemy.modelKey)) {
        const fresh = instantiateEnemyModel(
          enemy.modelKey,
          enemy.targetSize,
          primaryHex,
          accentHex,
          enemy.isBoss,
          enemy.isBoss ? this.planetConfig.bossPattern : undefined
        );
        fresh.root.position.copy(enemy.mesh.position);
        fresh.root.quaternion.copy(enemy.mesh.quaternion);
        if (enemy.phase2Triggered) {
          fresh.root.traverse((o) => {
            if ((o as THREE.Mesh).isMesh) {
              const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
              if (m?.isMeshStandardMaterial && m.emissive) {
                m.emissive.set("#f43f5e");
                m.emissiveIntensity = 0.85;
              }
            }
          });
        }
        this.group.remove(enemy.mesh);
        this.group.add(fresh.root);
        enemy.mesh = fresh.root;
        enemy.mixer = fresh.mixer;
        enemy.playAttack = fresh.playAttack;
        enemy.spinParts = fresh.spinParts;
        enemy.usingFallback = false;
      }

      enemy.mixer?.update(dt);
      // Independent 360° 3D steering & roaming around the player
      enemy.wanderTimer -= dt;
      if (enemy.wanderTimer <= 0) {
        enemy.wanderTimer = enemy.isBoss ? 1.8 + Math.random() * 1.6 : 1.4 + Math.random() * 2.4;
        const angle = Math.random() * Math.PI * 2;
        const radius = enemy.isBoss ? 20 + Math.random() * 18 : 16 + Math.random() * 26;
        enemy.wanderOffset.set(
          Math.cos(angle) * radius,
          (Math.random() - 0.35) * (enemy.isBoss ? 12 : 14),
          Math.sin(angle) * radius
        );
      }

      const desiredPos = shipPos.clone().add(enemy.wanderOffset);
      const gY = this.lastGetGroundHeight ? this.lastGetGroundHeight(desiredPos.x, desiredPos.z) : -4;
      desiredPos.y = Math.max(gY + (enemy.isBoss ? 11.0 : 5.5), desiredPos.y);

      const steer = desiredPos.sub(enemy.mesh.position);
      const steerDist = steer.length();
      if (steerDist > 0.1) steer.divideScalar(steerDist);

      // Enemy-to-enemy separation so monsters never clump in lockstep
      for (const other of this.enemies) {
        if (other === enemy) continue;
        const sep = enemy.mesh.position.clone().sub(other.mesh.position);
        const d = sep.length();
        const minSep = enemy.isBoss || other.isBoss ? 14 : 7.5;
        if (d > 0.01 && d < minSep) {
          steer.addScaledVector(sep.divideScalar(d), (minSep - d) * 0.35);
        }
      }

      // Evasive dodge on Medium/Hard AI
      if (!enemy.isBoss && cfg.dodgeFactor > 0.2) {
        const toEnemy = enemy.mesh.position.clone().sub(shipPos).normalize();
        if (toEnemy.dot(shipForward) > 0.92) {
          steer.y += Math.sin(elapsed * 6.5 + enemy.phaseOffset) * 2.2 * cfg.dodgeFactor;
        }
      }

      const maxSpeed = enemy.isBoss
        ? (enemy.phase2Triggered ? 18 : 12.5)
        : cfg.enemySpeed * 1.45 * enemy.speedMult;
      enemy.vel.addScaledVector(steer, dt * (enemy.isBoss ? 22 : 26));
      enemy.vel.multiplyScalar(Math.pow(0.28, dt));
      if (enemy.vel.length() > maxSpeed) enemy.vel.setLength(maxSpeed);
      enemy.mesh.position.addScaledVector(enemy.vel, dt);

      const groundHere = this.lastGetGroundHeight
        ? this.lastGetGroundHeight(enemy.mesh.position.x, enemy.mesh.position.z)
        : -4;
      enemy.mesh.position.y = Math.max(groundHere + (enemy.isBoss ? 10.5 : 5.2), enemy.mesh.position.y);
      enemy.mesh.lookAt(shipPos.x, enemy.mesh.position.y, shipPos.z);

      // Rotate tactical target ring & bespoke Boss celestial appendages
      if (enemy.spinParts.length > 0) {
        enemy.spinParts.forEach((p, idx) => {
          p.rotation.z += dt * (0.9 + idx * 0.35) * (enemy.isBoss && enemy.phase2Triggered ? 1.8 : 1);
          p.rotation.y += dt * (0.5 + idx * 0.25) * (enemy.isBoss && enemy.phase2Triggered ? 1.6 : 1);
        });
      }

      // Predictive aiming & volleys
      enemy.fireCooldown -= dt;
      if (enemy.fireCooldown <= 0) {
        enemy.playAttack();
        const phase2Mult = enemy.isBoss && enemy.phase2Triggered ? 0.68 : 1.0;
        enemy.fireCooldown =
          (enemy.isBoss ? cfg.bossFireInterval : cfg.enemyFireInterval * (0.85 + Math.random() * 0.35)) *
          phase2Mult;

        const dist = enemy.mesh.position.distanceTo(shipPos);
        const leadTime = (dist / 30) * cfg.leadFactor;
        const predicted = shipPos.clone().addScaledVector(shipVel, leadTime);
        const fireOrigin = enemy.mesh.position.clone();
        fireOrigin.y += enemy.isBoss ? 3.2 : 1.1;
        const dir = predicted.sub(fireOrigin).normalize();

        const volleys = enemy.isBoss
          ? this.getBossVolleySpreads(enemy.phase2Triggered ? 2 : 1)
          : ARCHETYPE_SPECS[enemy.archetype as EnemyArchetype].spread;

        cosmicAudio.playEnemyLaser(enemy.isBoss);
        for (const spread of volleys) {
          const boltDir = dir.clone();
          boltDir.x += spread;
          boltDir.normalize();
          const bolt = new THREE.Mesh(
            this.enemyBoltGeo,
            enemy.isBoss ? this.bossBoltMat : this.enemyBoltMat
          );
          bolt.position.copy(fireOrigin).addScaledVector(boltDir, enemy.isBoss ? 3.2 : 1.2);
          this.group.add(bolt);
          this.bolts.push({
            mesh: bolt,
            vel: boltDir.multiplyScalar(enemy.isBoss ? (enemy.phase2Triggered ? 34 : 28) : 24),
            fromPlayer: false,
            damage: enemy.isBoss ? (enemy.phase2Triggered ? 16 : 13) : 9,
            life: 2.9,
          });
        }
      }
    }

    // Update bolts & collision checks
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const bolt = this.bolts[i];
      bolt.mesh.position.addScaledVector(bolt.vel, dt);
      bolt.life -= dt;
      let hit = false;

      if (bolt.fromPlayer) {
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const enemy = this.enemies[j];
          const centerCheck = enemy.mesh.position.clone();
          centerCheck.y += enemy.isBoss ? 2.6 : 0.8;
          if (bolt.mesh.position.distanceTo(centerCheck) < enemy.hitRadius) {
            hit = true;
            enemy.hp -= bolt.damage;
            this.spawnBurst(bolt.mesh.position, enemy.isBoss ? "#fde68a" : "#67e8f9", 6);
            if (enemy.isBoss) {
              this.state.bossHp = Math.max(0, enemy.hp);
              if (!enemy.phase2Triggered && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
                enemy.phase2Triggered = true;
                this.state.bossPhase = 2;
                cosmicAudio.playBossAlert();
                this.spawnBurst(centerCheck, "#fb7185", 22);
                // Crimson overdrive glow on Phase 2
                enemy.mesh.traverse((o) => {
                  if ((o as THREE.Mesh).isMesh) {
                    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
                    if (m?.isMeshStandardMaterial && m.emissive) {
                      m.emissive.set("#f43f5e");
                      m.emissiveIntensity = 0.85;
                    }
                  }
                });
              }
            }
            if (enemy.hp <= 0) {
              this.spawnBurst(
                centerCheck,
                enemy.isBoss ? "#f97316" : this.state.bossAccent,
                enemy.isBoss ? 36 : 16
              );
              enemy.mixer?.stopAllAction();
              this.group.remove(enemy.mesh);
              this.enemies.splice(j, 1);
              cosmicAudio.playExplosion(enemy.isBoss);

              if (!enemy.isBoss) {
                this.state.kills += 1;
                if (Math.random() < 0.38) {
                  this.spawnMysticalBox(centerCheck);
                }
              }
              this.state.combo = Math.min(4, this.state.combo + 1);
              this.comboTimer = 4.2;
              this.state.score += Math.round(enemy.points * this.state.combo * cfg.scoreMultiplier);

              if (enemy.isBoss) {
                this.spawnMysticalBox(centerCheck, "weapon");
                this.bossRef = null;
                this.state.bossActive = false;
                this.state.bossPhase = 1;
                this.state.bossesDefeated += 1;
                if (!this.state.clearedSectors.includes(this.state.planetId)) {
                  this.state.clearedSectors = [...this.state.clearedSectors, this.state.planetId];
                }
                const nextInfo = this.computeNextSector(this.state.planetId, this.state.clearedSectors);
                this.state.nextSectorId = nextInfo.nextSectorId;
                this.state.nextSectorName = nextInfo.nextSectorName;
                this.state.allBossesCleared = nextInfo.allBossesCleared;
                this.state.playerHp = Math.min(this.state.playerMaxHp, this.state.playerHp + 35);
                this.state.phase = "victory";
                cosmicAudio.setMusicMode("ambient");
                cosmicAudio.playVictoryFanfare();
                this.onStateChange(this.getState());
                return;
              }
            } else {
              cosmicAudio.playHit(enemy.isBoss);
            }
            break;
          }
        }
      } else if (bolt.mesh.position.distanceTo(shipPos) < 1.35) {
        hit = true;
        if (this.state.barrierActive) {
          this.spawnBurst(shipPos, "#a78bfa", 6);
          cosmicAudio.playHit(false);
        } else {
          this.state.playerHp = Math.max(0, this.state.playerHp - bolt.damage);
          this.state.combo = 1;
          this.spawnBurst(shipPos, "#fb7185", 8);
          cosmicAudio.playPlayerDamage();
          if (this.state.playerHp <= 0) {
            this.state.phase = "gameover";
            cosmicAudio.setMusicMode("ambient");
            cosmicAudio.playGameOverSting();
            this.onStateChange(this.getState());
            return;
          }
        }
      }

      if (hit || bolt.life <= 0) {
        this.group.remove(bolt.mesh);
        this.bolts.splice(i, 1);
      }
    }

    this.updateParticles(dt);

    // Update Mystical Box item drops (pickup weapon upgrade or barrier shield)
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      it.bobPhase += dt * 3.0;
      it.mesh.rotation.y += dt * 2.2;
      it.mesh.rotation.x += dt * 0.9;
      it.mesh.position.y += Math.sin(it.bobPhase) * dt * 0.9;
      if (it.mesh.position.distanceTo(shipPos) < 4.8) {
        if (it.kind === "weapon") {
          this.state.weaponLevel = Math.min(4, this.state.weaponLevel + 1);
          this.spawnBurst(it.mesh.position, "#38bdf8", 14);
          cosmicAudio.playUiSuccess();
        } else if (this.state.barrierCooldown <= 0) {
          this.state.barrierActive = true;
          this.state.barrierTimeLeft = 8;
          this.state.barrierCooldown = this.state.barrierMaxCooldown;
          this.spawnBurst(it.mesh.position, "#a78bfa", 14);
          cosmicAudio.playUiSuccess();
        } else {
          // Small hull repair if barrier is on cooldown
          this.state.playerHp = Math.min(this.state.playerMaxHp, this.state.playerHp + 15);
          this.spawnBurst(it.mesh.position, "#34d399", 10);
          cosmicAudio.playUiSuccess();
        }
        this.group.remove(it.mesh);
        this.items.splice(i, 1);
        continue;
      }
      if (it.life <= 0) {
        this.group.remove(it.mesh);
        this.items.splice(i, 1);
      }
    }

    // Wave progression
    this.state.enemiesRemaining = this.enemies.length;
    if (this.enemies.length === 0) {
      this.waveSpawnTimer += dt;
      if (this.waveSpawnTimer > 1.1) {
        this.waveSpawnTimer = 0;
        this.state.wave += 1;
        this.spawnWave(this.state.wave);
      }
    }

    if (elapsed - this.lastEmit > 0.08) {
      this.lastEmit = elapsed;
      this.onStateChange(this.getState());
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.mesh.position.addScaledVector(p.vel, dt);
      p.life -= dt;
      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  public dispose() {
    this.clearEntities();
    for (const d of this.disposables) d.dispose();
    this.scene.remove(this.group);
  }
}
