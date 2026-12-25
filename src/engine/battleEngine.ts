import * as THREE from "three";
import { COSMIC_BODIES, type CosmicBody, type SectorId } from "../data/profile.ts";

export type Difficulty = "easy" | "medium" | "hard";
export type BattlePhase = "idle" | "cutscene" | "fighting" | "victory" | "gameover";

export interface BattleState {
  phase: BattlePhase;
  planetId: Exclude<SectorId, "core">;
  planetName: string;
  bossName: string;
  bossTitle: string;
  bossAccent: string;
  difficulty: Difficulty;
  score: number;
  combo: number;
  wave: number;
  kills: number;
  bossesDefeated: number;
  playerHp: number;
  playerMaxHp: number;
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
    enemySpeed: 5.8,
    enemyFireInterval: 1.85,
    leadFactor: 0.1,
    dodgeFactor: 0.08,
    bossMaxHp: 220,
    bossFireInterval: 1.6,
    scoreMultiplier: 1.0,
  },
  medium: {
    label: "MEDIUM · TACTICAL AI",
    playerMaxHp: 120,
    enemyHp: 34,
    enemySpeed: 8.6,
    enemyFireInterval: 1.15,
    leadFactor: 0.55,
    dodgeFactor: 0.35,
    bossMaxHp: 360,
    bossFireInterval: 1.05,
    scoreMultiplier: 1.5,
  },
  hard: {
    label: "HARD · ACE AI",
    playerMaxHp: 100,
    enemyHp: 46,
    enemySpeed: 12.2,
    enemyFireInterval: 0.72,
    leadFactor: 0.92,
    dodgeFactor: 0.72,
    bossMaxHp: 520,
    bossFireInterval: 0.72,
    scoreMultiplier: 2.2,
  },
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
  hp: number;
  fireCooldown: number;
  phaseOffset: number;
  orbitAngle: number;
  orbitHeight: number;
  isBoss: boolean;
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
  private particleGeo: THREE.BoxGeometry;

  private enemies: EnemyShip[] = [];
  private bolts: LaserBolt[] = [];
  private particles: BurstParticle[] = [];

  private bossRef: EnemyShip | null = null;
  private fireCooldown = 0;
  private firingHeld = false;
  private comboTimer = 0;
  private waveSpawnTimer = 0;
  private audioCtx: AudioContext | null = null;
  private muted = false;

  private state: BattleState = {
    phase: "idle",
    planetId: "aurora",
    planetName: "Aurora PCL",
    bossName: "SOLARIS MONOLITH PRIME",
    bossTitle: "Guardian of Mars Command",
    bossAccent: "#f15a29",
    difficulty: "medium",
    score: 0,
    combo: 1,
    wave: 1,
    kills: 0,
    bossesDefeated: 0,
    playerHp: 120,
    playerMaxHp: 120,
    bossActive: false,
    bossHp: 0,
    bossMaxHp: 360,
    enemiesRemaining: 0,
    elapsedSec: 0,
    cutsceneProgress: 0,
  };

  private planetCenter = new THREE.Vector3();
  private planetConfig: CosmicBody = COSMIC_BODIES[1];
  private onStateChange: (s: BattleState) => void;
  private lastEmit = 0;

  constructor(scene: THREE.Scene, onStateChange: (s: BattleState) => void) {
    this.scene = scene;
    this.onStateChange = onStateChange;
    this.scene.add(this.group);

    this.playerBoltGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.35, 6);
    this.playerBoltGeo.rotateX(Math.PI / 2);
    this.playerBoltMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      blending: THREE.AdditiveBlending,
    });
    this.enemyBoltGeo = new THREE.SphereGeometry(0.18, 8, 8);
    this.enemyBoltMat = new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      blending: THREE.AdditiveBlending,
    });
    this.particleGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    this.disposables.push(
      this.playerBoltGeo,
      this.playerBoltMat,
      this.enemyBoltGeo,
      this.enemyBoltMat,
      this.particleGeo
    );
  }

  private playTone(freqStart: number, freqEnd: number, duration: number, type: OscillatorType, vol = 0.06) {
    if (this.muted) return;
    try {
      if (!this.audioCtx) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AC) this.audioCtx = new AC();
      }
      if (!this.audioCtx) return;
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Audio blocked or unsupported
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public setFiring(active: boolean) {
    this.firingHeld = active;
  }

  public getState(): BattleState {
    return { ...this.state };
  }

  private clearEntities() {
    for (const e of this.enemies) this.group.remove(e.mesh);
    for (const b of this.bolts) this.group.remove(b.mesh);
    for (const p of this.particles) this.group.remove(p.mesh);
    this.enemies = [];
    this.bolts = [];
    this.particles = [];
    this.bossRef = null;
  }

  public start(
    planetId: Exclude<SectorId, "core">,
    difficulty: Difficulty,
    planetWorldPos: THREE.Vector3
  ) {
    this.clearEntities();
    const body = COSMIC_BODIES.find((b) => b.id === planetId) ?? COSMIC_BODIES[1];
    const cfg = DIFFICULTY_CONFIGS[difficulty];
    this.planetConfig = body;
    this.planetCenter.copy(planetWorldPos);

    this.state = {
      phase: "cutscene",
      planetId,
      planetName: body.shortLabel,
      bossName: body.bossName ?? "CELESTIAL GUARDIAN",
      bossTitle: body.bossTitle ?? "Orbital Boss",
      bossAccent: body.bossAccent ?? body.accentHex,
      difficulty,
      score: 0,
      combo: 1,
      wave: 1,
      kills: 0,
      bossesDefeated: 0,
      playerHp: cfg.playerMaxHp,
      playerMaxHp: cfg.playerMaxHp,
      bossActive: false,
      bossHp: 0,
      bossMaxHp: cfg.bossMaxHp,
      enemiesRemaining: 0,
      elapsedSec: 0,
      cutsceneProgress: 0,
    };
    this.fireCooldown = 0;
    this.firingHeld = false;
    this.comboTimer = 0;
    this.waveSpawnTimer = 0;
    this.playTone(180, 720, 0.35, "sawtooth", 0.05);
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

  public exit() {
    this.clearEntities();
    this.firingHeld = false;
    this.state.phase = "idle";
    this.onStateChange(this.getState());
  }

  private buildEnemyMesh(isBoss: boolean): THREE.Group {
    const g = new THREE.Group();
    const primary = new THREE.Color(this.planetConfig.bossColor ?? this.planetConfig.accentHex);
    const accent = new THREE.Color(this.planetConfig.bossAccent ?? "#ffffff");

    if (!isBoss) {
      const coreGeo = new THREE.OctahedronGeometry(0.58, 0);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        emissive: primary,
        emissiveIntensity: 0.75,
        metalness: 0.7,
        roughness: 0.25,
      });
      const wingGeo = new THREE.BoxGeometry(1.75, 0.12, 0.45);
      const wingMat = new THREE.MeshStandardMaterial({
        color: accent,
        emissive: primary,
        emissiveIntensity: 0.45,
        metalness: 0.8,
        roughness: 0.2,
      });
      g.add(new THREE.Mesh(coreGeo, coreMat), new THREE.Mesh(wingGeo, wingMat));
      return g;
    }

    // Unique multi-part 3D Planet Boss
    const coreGeo = new THREE.IcosahedronGeometry(1.65, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: primary,
      emissiveIntensity: 0.95,
      metalness: 0.85,
      roughness: 0.2,
    });
    const ringGeo = new THREE.TorusGeometry(2.55, 0.16, 10, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.88,
    });
    const pylonGeo = new THREE.BoxGeometry(0.45, 2.9, 0.45);
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: accent,
      emissiveIntensity: 0.55,
      metalness: 0.82,
      roughness: 0.25,
    });

    const core = new THREE.Mesh(coreGeo, coreMat);
    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = Math.PI / 2;
    const ring2 = new THREE.Mesh(ringGeo, ringMat);
    ring2.rotation.y = Math.PI / 3;
    ring2.scale.setScalar(0.84);

    const pL = new THREE.Mesh(pylonGeo, pylonMat);
    pL.position.set(-2.35, 0, 0);
    const pR = new THREE.Mesh(pylonGeo, pylonMat);
    pR.position.set(2.35, 0, 0);

    g.add(core, ring1, ring2, pL, pR);
    return g;
  }

  private spawnWave(waveNum: number) {
    const cfg = DIFFICULTY_CONFIGS[this.state.difficulty];
    const safeR = this.planetConfig.size * 2.55 + 4.5;

    // Every 2nd wave summons the unique Planet Boss!
    if (waveNum % 2 === 0 && !this.bossRef) {
      const mesh = this.buildEnemyMesh(true);
      const a = Math.random() * Math.PI * 2;
      mesh.position.set(
        this.planetCenter.x + Math.cos(a) * safeR,
        this.planetCenter.y + 1.5,
        this.planetCenter.z + Math.sin(a) * safeR
      );
      this.group.add(mesh);
      const bossHp = Math.round(cfg.bossMaxHp * (1 + (waveNum - 2) * 0.22));
      const boss: EnemyShip = {
        mesh,
        hp: bossHp,
        fireCooldown: cfg.bossFireInterval,
        phaseOffset: Math.random() * Math.PI * 2,
        orbitAngle: a,
        orbitHeight: 1.5,
        isBoss: true,
      };
      this.enemies.push(boss);
      this.bossRef = boss;
      this.state.bossActive = true;
      this.state.bossHp = bossHp;
      this.state.bossMaxHp = bossHp;
      this.playTone(120, 65, 0.55, "sawtooth", 0.08);
      return;
    }

    const count = Math.min(8, 3 + waveNum);
    for (let i = 0; i < count; i++) {
      const mesh = this.buildEnemyMesh(false);
      const a = (i / count) * Math.PI * 2;
      const h = (i % 3 - 1) * 1.6;
      mesh.position.set(
        this.planetCenter.x + Math.cos(a) * safeR,
        this.planetCenter.y + h,
        this.planetCenter.z + Math.sin(a) * safeR
      );
      this.group.add(mesh);
      this.enemies.push({
        mesh,
        hp: cfg.enemyHp,
        fireCooldown: 0.7 + Math.random() * cfg.enemyFireInterval,
        phaseOffset: Math.random() * Math.PI * 2,
        orbitAngle: a,
        orbitHeight: h,
        isBoss: false,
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
        (Math.random() - 0.5) * 18,
        (Math.random() - 0.5) * 18,
        (Math.random() - 0.5) * 18
      );
      this.group.add(m);
      this.particles.push({ mesh: m, vel, life: 0.55, maxLife: 0.55 });
    }
  }

  public firePlayerLaser(shipPos: THREE.Vector3, shipForward: THREE.Vector3) {
    if (this.state.phase !== "fighting" || this.fireCooldown > 0) return;
    this.fireCooldown = 0.16;

    // Slight magnetic target assist toward nearest enemy inside forward cone
    const aimDir = shipForward.clone().normalize();
    let bestEnemy: EnemyShip | null = null;
    let bestDot = 0.82;
    for (const e of this.enemies) {
      const toE = e.mesh.position.clone().sub(shipPos).normalize();
      const d = toE.dot(aimDir);
      if (d > bestDot) {
        bestDot = d;
        bestEnemy = e;
      }
    }
    const finalDir = bestEnemy
      ? bestEnemy.mesh.position.clone().sub(shipPos).normalize()
      : aimDir;

    const bolt = new THREE.Mesh(this.playerBoltGeo, this.playerBoltMat);
    bolt.position.copy(shipPos).addScaledVector(finalDir, 1.2);
    bolt.lookAt(bolt.position.clone().add(finalDir));
    this.group.add(bolt);
    this.bolts.push({
      mesh: bolt,
      vel: finalDir.multiplyScalar(58),
      fromPlayer: true,
      damage: 18,
      life: 1.8,
    });
    this.playTone(980, 260, 0.08, "triangle", 0.045);
  }

  public update(
    dt: number,
    elapsed: number,
    planetWorldPos: THREE.Vector3,
    shipPos: THREE.Vector3,
    shipVel: THREE.Vector3,
    shipForward: THREE.Vector3
  ) {
    if (this.state.phase === "idle") return;
    this.planetCenter.copy(planetWorldPos);

    if (this.state.phase === "cutscene") {
      this.state.cutsceneProgress = Math.min(1, this.state.cutsceneProgress + dt / 2.5);
      if (this.state.cutsceneProgress >= 1) {
        this.state.phase = "fighting";
        this.spawnWave(1);
        this.onStateChange(this.getState());
      } else if (elapsed - this.lastEmit > 0.06) {
        this.lastEmit = elapsed;
        this.onStateChange(this.getState());
      }
      return;
    }

    if (this.state.phase !== "fighting") {
      this.updateParticles(dt);
      return;
    }

    const cfg = DIFFICULTY_CONFIGS[this.state.difficulty];
    this.state.elapsedSec += dt;
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.firingHeld && this.fireCooldown <= 0) {
      this.firePlayerLaser(shipPos, shipForward);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.state.combo = 1;
    }

    // Update enemy bots (Easy / Medium / Hard AI algorithms) & Boss
    const orbitR = this.planetConfig.size * 2.55 + 4.5;
    for (const enemy of this.enemies) {
      enemy.orbitAngle += dt * (enemy.isBoss ? 0.25 : cfg.enemySpeed * 0.045);
      const weave = Math.sin(elapsed * (enemy.isBoss ? 1.1 : 2.1) + enemy.phaseOffset);
      const targetPos = new THREE.Vector3(
        this.planetCenter.x + Math.cos(enemy.orbitAngle) * (orbitR + weave * (enemy.isBoss ? 1.2 : 2.4)),
        this.planetCenter.y + enemy.orbitHeight + Math.cos(elapsed * 1.4 + enemy.phaseOffset) * 1.8,
        this.planetCenter.z + Math.sin(enemy.orbitAngle) * (orbitR + weave * (enemy.isBoss ? 1.2 : 2.4))
      );

      // Hard AI evades sideways when player aims straight at it
      if (!enemy.isBoss && cfg.dodgeFactor > 0.2) {
        const toEnemy = enemy.mesh.position.clone().sub(shipPos).normalize();
        if (toEnemy.dot(shipForward) > 0.92) {
          targetPos.y += Math.sin(elapsed * 6.5 + enemy.phaseOffset) * 3.5 * cfg.dodgeFactor;
        }
      }

      enemy.mesh.position.lerp(targetPos, Math.min(1, dt * (enemy.isBoss ? 2.2 : 3.2)));
      enemy.mesh.lookAt(shipPos);
      if (enemy.isBoss) {
        enemy.mesh.children[1].rotation.z += dt * 1.1;
        enemy.mesh.children[2].rotation.x += dt * 0.9;
      }

      // Predictive aiming & enemy firing
      enemy.fireCooldown -= dt;
      if (enemy.fireCooldown <= 0) {
        enemy.fireCooldown = enemy.isBoss
          ? cfg.bossFireInterval
          : cfg.enemyFireInterval * (0.85 + Math.random() * 0.35);

        const dist = enemy.mesh.position.distanceTo(shipPos);
        const leadTime = (dist / 28) * cfg.leadFactor;
        const predicted = shipPos.clone().addScaledVector(shipVel, leadTime);
        const dir = predicted.sub(enemy.mesh.position).normalize();

        const volleys = enemy.isBoss ? [-0.14, 0, 0.14] : [0];
        for (const spread of volleys) {
          const boltDir = dir.clone();
          boltDir.x += spread;
          boltDir.normalize();
          const bolt = new THREE.Mesh(this.enemyBoltGeo, this.enemyBoltMat);
          bolt.position.copy(enemy.mesh.position).addScaledVector(boltDir, enemy.isBoss ? 2.1 : 0.9);
          this.group.add(bolt);
          this.bolts.push({
            mesh: bolt,
            vel: boltDir.multiplyScalar(enemy.isBoss ? 26 : 22),
            fromPlayer: false,
            damage: enemy.isBoss ? 14 : 9,
            life: 2.6,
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
          const hitRadius = enemy.isBoss ? 2.9 : 1.35;
          if (bolt.mesh.position.distanceTo(enemy.mesh.position) < hitRadius) {
            hit = true;
            enemy.hp -= bolt.damage;
            this.spawnBurst(bolt.mesh.position, enemy.isBoss ? "#fde68a" : "#67e8f9", 5);
            if (enemy.isBoss) {
              this.state.bossHp = Math.max(0, enemy.hp);
            }
            if (enemy.hp <= 0) {
              this.spawnBurst(
                enemy.mesh.position,
                enemy.isBoss ? "#f97316" : this.state.bossAccent,
                enemy.isBoss ? 28 : 14
              );
              this.group.remove(enemy.mesh);
              this.enemies.splice(j, 1);
              this.playTone(enemy.isBoss ? 140 : 280, 48, enemy.isBoss ? 0.45 : 0.18, "sawtooth", 0.08);

              this.state.kills += 1;
              this.state.combo = Math.min(8, this.state.combo + 1);
              this.comboTimer = 4.2;
              const basePts = enemy.isBoss ? 1000 : 150;
              this.state.score += Math.round(basePts * this.state.combo * cfg.scoreMultiplier);

              if (enemy.isBoss) {
                this.bossRef = null;
                this.state.bossActive = false;
                this.state.bossesDefeated += 1;
                this.state.playerHp = Math.min(this.state.playerMaxHp, this.state.playerHp + 35);
                this.state.phase = "victory";
                this.onStateChange(this.getState());
                return;
              }
            }
            break;
          }
        }
      } else if (bolt.mesh.position.distanceTo(shipPos) < 1.1) {
        hit = true;
        this.state.playerHp = Math.max(0, this.state.playerHp - bolt.damage);
        this.state.combo = 1;
        this.spawnBurst(shipPos, "#fb7185", 8);
        this.playTone(160, 70, 0.16, "square", 0.06);
        if (this.state.playerHp <= 0) {
          this.state.phase = "gameover";
          this.onStateChange(this.getState());
          return;
        }
      }

      if (hit || bolt.life <= 0) {
        this.group.remove(bolt.mesh);
        this.bolts.splice(i, 1);
      }
    }

    this.updateParticles(dt);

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
