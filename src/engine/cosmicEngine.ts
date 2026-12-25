import * as THREE from "three";
import { COSMIC_BODIES, type SectorId } from "../data/profile.ts";
import { createSolarSystem, type QualityTier, type SolarSystemHandle } from "./solarSystem.ts";
import { createStarfury, type StarfuryHandle } from "./starfury.ts";

export type CameraMode = "story" | "orbit" | "pilot";

export interface ProjectedLabel {
  id: SectorId;
  label: string;
  subtitle: string;
  accentHex: string;
  x: number;
  y: number;
  visible: boolean;
  distance: number;
}

export interface PilotTelemetry {
  speed: number;
  x: number;
  y: number;
  z: number;
  fps: number;
  nearestId: SectorId;
  nearestLabel: string;
  nearestDist: number;
}

export interface VirtualFlightInput {
  forward: number;
  turn: number;
  vertical: number;
}

export interface CosmicEngineCallbacks {
  onSelectSector: (sectorId: SectorId) => void;
  onHoverBody: (sectorId: SectorId | null) => void;
  onProjectedLabels: (labels: ProjectedLabel[]) => void;
  onTelemetry?: (telemetry: PilotTelemetry) => void;
}

declare global {
  interface Window {
    __COSMIC_DEBUG__?: {
      mode: CameraMode;
      fps: number;
      qualityTier: QualityTier;
      pixelRatio: number;
      shipPos: { x: number; y: number; z: number };
      shipYaw: number;
      shipForward: { x: number; y: number; z: number };
    };
  }
}

function detectQualityTier(): QualityTier {
  const w = window.innerWidth;
  const cores = navigator.hardwareConcurrency || 4;
  if (w < 640 || cores <= 4) return "low";
  if (w < 1024) return "medium";
  return "high";
}

export class CosmicEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private solarSystem: SolarSystemHandle;
  private starfury: StarfuryHandle;
  private callbacks: CosmicEngineCallbacks;

  private qualityTier: QualityTier;
  private currentPixelRatio: number;
  private mode: CameraMode = "story";
  private autoPlay = false;
  private autoChapterId: SectorId = "core";
  private scrollProgress = 0;
  private targetScrollProgress = 0;
  private focusedBodyId: SectorId | null = null;
  private hoveredBodyId: SectorId | null = null;

  // 360-degree center/focus orbit state
  private orbitAzimuth = 0.25;
  private orbitPolar = 1.24;
  private orbitDistance = 42;
  private targetAzimuth = 0.25;
  private targetPolar = 1.24;
  private targetDistance = 42;
  private orbitPivot = new THREE.Vector3(0, 0, 0);

  // Pointer, multi-touch pinch & drag state
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private isLeftDragging = false;
  private isRightDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private mouseNdc = new THREE.Vector2(99, 99);
  private parallax = new THREE.Vector2(0, 0);

  // Pilot 3rd-person flight state (+Z is nose-forward on Starfury!)
  private keys = new Set<string>();
  private virtualInput: VirtualFlightInput = { forward: 0, turn: 0, vertical: 0 };
  private shipPos = new THREE.Vector3(0, 2.5, 22);
  private shipYaw = Math.PI; // Faces -Z (toward the central Sun at origin!)
  private shipVel = new THREE.Vector3();
  private shipInspectYaw = 0;
  private shipInspectPitch = 0.24;
  private targetInspectYaw = 0;
  private targetInspectPitch = 0.24;

  // Performance & adaptive DPR monitoring
  private fpsFrames = 0;
  private fpsTimer = 0;
  private currentFps = 60;
  private lowFpsStreak = 0;

  private raycaster = new THREE.Raycaster();
  private tmpVec = new THREE.Vector3();
  private tmpTarget = new THREE.Vector3();
  private tmpDesiredCam = new THREE.Vector3();
  private tmpLook = new THREE.Vector3();
  private tmpForward = new THREE.Vector3();

  private rafId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private lastTelemetryTime = 0;
  private lastLabelTime = 0;
  private resizeObserver: ResizeObserver;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: CosmicEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.qualityTier = detectQualityTier();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05060c);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(50, width / Math.max(1, height), 0.1, 600);
    this.camera.position.set(0, 4, 24);

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.qualityTier !== "low",
      alpha: false,
      powerPreference: "high-performance",
    });

    const maxDpr = this.qualityTier === "high" ? 2 : 1.5;
    this.currentPixelRatio = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.renderer.setPixelRatio(this.currentPixelRatio);
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.solarSystem = createSolarSystem(this.scene, this.qualityTier, maxAniso);
    this.solarSystem.setPixelRatio(this.currentPixelRatio);
    this.solarSystem.applyTheme("dark");

    this.starfury = createStarfury();
    this.starfury.group.position.copy(this.shipPos);
    this.starfury.group.rotation.y = this.shipYaw;
    this.scene.add(this.starfury.group);

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.clock.start();
    this.loop();
  }

  private handleResize() {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private getPinchDistance(): number {
    const pts = Array.from(this.activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  private onPointerDown = (e: PointerEvent) => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2) {
      this.lastPinchDist = this.getPinchDistance();
    }
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    if (e.button === 2) {
      this.isRightDragging = true;
    } else if (e.button === 0) {
      this.isLeftDragging = true;
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.mouseNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    this.parallax.x = this.mouseNdc.x;
    this.parallax.y = this.mouseNdc.y;

    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch zoom in Orbit mode
    if (this.mode === "orbit" && this.activePointers.size === 2) {
      const pinchDist = this.getPinchDistance();
      if (this.lastPinchDist > 0 && pinchDist > 0) {
        const delta = this.lastPinchDist - pinchDist;
        this.targetDistance = THREE.MathUtils.clamp(this.targetDistance + delta * 0.12, 8, 115);
      }
      this.lastPinchDist = pinchDist;
      return;
    }

    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.mode === "orbit" && this.isLeftDragging) {
      this.targetAzimuth -= dx * 0.0068;
      this.targetPolar = THREE.MathUtils.clamp(this.targetPolar - dy * 0.0058, 0.18, Math.PI - 0.18);
    }

    if (
      this.mode === "pilot" &&
      (this.isRightDragging || (this.isLeftDragging && (e.shiftKey || e.pointerType === "touch")))
    ) {
      this.targetInspectYaw -= dx * 0.008;
      this.targetInspectPitch = THREE.MathUtils.clamp(
        this.targetInspectPitch - dy * 0.006,
        -0.75,
        1.1
      );
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = 0;
    }
    const moved = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
    if (e.button === 0 && moved < 7) {
      const hit = this.pickBody();
      if (hit) {
        this.focusBody(hit);
        this.callbacks.onSelectSector(hit);
      }
    }
    this.isLeftDragging = false;
    this.isRightDragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode === "orbit") {
      e.preventDefault();
      this.targetDistance = THREE.MathUtils.clamp(
        this.targetDistance + e.deltaY * 0.045,
        8,
        115
      );
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.mode === "pilot" || this.mode === "orbit") {
      e.preventDefault();
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const code = e.code;
    this.keys.add(code);
    if (this.mode === "pilot" && code === "Space") {
      e.preventDefault();
    }
    if (this.mode === "pilot" && code === "KeyR") {
      this.shipPos.set(0, 2.5, 22);
      this.shipYaw = Math.PI;
      this.shipVel.set(0, 0, 0);
      this.focusedBodyId = null;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onVisibilityChange = () => {
    if (!document.hidden) {
      this.clock.getDelta();
    }
  };

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerUp);
    dom.addEventListener("wheel", this.onWheel, { passive: false });
    dom.addEventListener("contextmenu", this.onContextMenu);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
  }

  private pickBody(): SectorId | null {
    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.solarSystem.hitMeshes, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.sectorId as SectorId) ?? null;
    }
    return null;
  }

  public setMode(mode: CameraMode) {
    if (this.mode === mode) return;
    this.mode = mode;
    if (mode === "orbit") {
      this.focusedBodyId = null;
      this.targetDistance = window.innerWidth < 640 ? 52 : 42;
      this.targetPolar = 1.2;
    } else if (mode === "pilot") {
      this.shipPos.copy(this.starfury.group.position);
      this.shipYaw = Math.PI;
      this.shipVel.set(0, 0, 0);
      this.targetInspectYaw = 0;
      this.targetInspectPitch = 0.24;
    }
  }

  public setScrollProgress(progress: number) {
    this.targetScrollProgress = THREE.MathUtils.clamp(progress, 0, 1);
  }

  public setAutoPlay(enabled: boolean, chapterId: SectorId) {
    this.autoPlay = enabled;
    this.autoChapterId = chapterId;
  }

  public setTheme(theme: "dark" | "light") {
    this.solarSystem.applyTheme(theme);
  }

  public setVirtualInput(input: Partial<VirtualFlightInput>) {
    if (input.forward !== undefined) this.virtualInput.forward = input.forward;
    if (input.turn !== undefined) this.virtualInput.turn = input.turn;
    if (input.vertical !== undefined) this.virtualInput.vertical = input.vertical;
  }

  public focusBody(id: SectorId | "center") {
    if (id === "center") {
      this.focusedBodyId = null;
      this.targetDistance = window.innerWidth < 640 ? 52 : 42;
      this.targetPolar = 1.2;
      return;
    }
    this.focusedBodyId = id;
    const body = this.solarSystem.bodies.get(id);
    if (body) {
      this.targetDistance = Math.max(9.5, body.config.size * (window.innerWidth < 640 ? 5.2 : 4.4));
      this.targetPolar = 1.26;
      if (this.mode === "pilot") {
        const bp = body.pivot.position;
        this.shipPos.set(bp.x, bp.y + 1.8, bp.z + body.config.size * 4.4);
        this.shipYaw = Math.PI; // Nose points straight toward the planet (-Z)
        this.shipVel.set(0, 0, 0);
      }
    }
  }

  private updateStoryCamera() {
    this.scrollProgress += (this.targetScrollProgress - this.scrollProgress) * 0.08;

    const total = COSMIC_BODIES.length;
    const scaled = this.scrollProgress * (total - 1);
    const idxA = Math.min(total - 1, Math.floor(scaled));
    const idxB = Math.min(total - 1, idxA + 1);
    const localT = scaled - idxA;
    const smoothT = localT * localT * (3 - 2 * localT);

    const bodyA = this.solarSystem.bodies.get(COSMIC_BODIES[idxA].id)!;
    const bodyB = this.solarSystem.bodies.get(COSMIC_BODIES[idxB].id)!;

    const posA = bodyA.pivot.position;
    const posB = bodyB.pivot.position;

    const offA = bodyA.config.cameraOffset;
    const offB = bodyB.config.cameraOffset;

    // Slight pullback on narrow mobile viewports so planets stay framed cleanly
    const aspectPull = window.innerWidth < 640 ? 1.28 : 1.0;

    const camX = THREE.MathUtils.lerp(posA.x + offA[0], posB.x + offB[0], smoothT) + this.parallax.x * 1.1;
    const camY = THREE.MathUtils.lerp(posA.y + offA[1], posB.y + offB[1], smoothT) + this.parallax.y * 0.7;
    const camZ = THREE.MathUtils.lerp(posA.z + offA[2] * aspectPull, posB.z + offB[2] * aspectPull, smoothT);

    this.tmpDesiredCam.set(camX, camY, camZ);
    this.camera.position.lerp(this.tmpDesiredCam, 0.09);

    this.tmpLook.lerpVectors(posA, posB, smoothT);
    this.camera.lookAt(this.tmpLook);

    // Position Super Starfury gracefully ahead of camera, nose (+Z) aimed straight at the destination planet
    const shipGoal = new THREE.Vector3(
      this.tmpLook.x * 0.35 + this.camera.position.x * 0.65 - (window.innerWidth < 640 ? 0.5 : 1.4),
      this.camera.position.y - 1.35 + Math.sin(this.elapsed * 1.8) * 0.18,
      this.camera.position.z - 5.5
    );
    this.starfury.group.position.lerp(shipGoal, 0.075);
    this.starfury.group.lookAt(this.tmpLook);
    this.starfury.update(this.elapsed, 0.42, -this.parallax.x * 0.2, this.parallax.y * 0.1);
  }

  private updateOrbitCamera() {
    if (this.focusedBodyId) {
      const targetBody = this.solarSystem.bodies.get(this.focusedBodyId);
      if (targetBody) {
        this.orbitPivot.lerp(targetBody.pivot.position, 0.08);
      }
    } else if (this.autoPlay) {
      const autoBody = this.solarSystem.bodies.get(this.autoChapterId);
      if (autoBody) {
        this.orbitPivot.lerp(autoBody.pivot.position, 0.045);
        this.targetDistance = Math.max(12, autoBody.config.size * (window.innerWidth < 640 ? 6.2 : 5.2));
      }
    } else {
      this.tmpTarget.set(0, 0, 0);
      this.orbitPivot.lerp(this.tmpTarget, 0.08);
    }

    if (!this.isLeftDragging && !this.focusedBodyId) {
      this.targetAzimuth += this.autoPlay ? 0.0045 : 0.0009;
    }

    this.orbitAzimuth += (this.targetAzimuth - this.orbitAzimuth) * 0.1;
    this.orbitPolar += (this.targetPolar - this.orbitPolar) * 0.1;
    this.orbitDistance += (this.targetDistance - this.orbitDistance) * 0.1;

    const sinP = Math.sin(this.orbitPolar);
    this.tmpDesiredCam.set(
      this.orbitPivot.x + this.orbitDistance * sinP * Math.sin(this.orbitAzimuth),
      this.orbitPivot.y + this.orbitDistance * Math.cos(this.orbitPolar),
      this.orbitPivot.z + this.orbitDistance * sinP * Math.cos(this.orbitAzimuth)
    );

    this.camera.position.lerp(this.tmpDesiredCam, 0.12);
    this.camera.lookAt(this.orbitPivot);

    // Escort orbit: nose (+Z) points directly toward lookAhead along the circular flight path
    const escortAngle = this.elapsed * 0.35;
    const escortR = this.focusedBodyId ? 5.2 : 10.5;
    const escortGoal = new THREE.Vector3(
      this.orbitPivot.x + Math.cos(escortAngle) * escortR,
      this.orbitPivot.y + Math.sin(this.elapsed * 0.9) * 1.1 + 1.6,
      this.orbitPivot.z + Math.sin(escortAngle) * escortR
    );
    this.starfury.group.position.lerp(escortGoal, 0.06);
    const lookAhead = new THREE.Vector3(
      this.orbitPivot.x + Math.cos(escortAngle + 0.35) * escortR,
      this.orbitPivot.y + Math.sin((this.elapsed + 0.35) * 0.9) * 1.1 + 1.6,
      this.orbitPivot.z + Math.sin(escortAngle + 0.35) * escortR
    );
    this.starfury.group.lookAt(lookAhead);
    this.starfury.update(this.elapsed, 0.55, -0.25, 0);
  }

  private updatePilotCamera(dt: number) {
    const keyForward =
      (this.keys.has("KeyW") || this.keys.has("ArrowUp") ? 1 : 0) -
      (this.keys.has("KeyS") || this.keys.has("ArrowDown") ? 1 : 0);
    const keyTurn =
      (this.keys.has("KeyA") || this.keys.has("ArrowLeft") ? 1 : 0) -
      (this.keys.has("KeyD") || this.keys.has("ArrowRight") ? 1 : 0);
    const keyVert =
      (this.keys.has("Space") ? 1 : 0) -
      (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") ? 1 : 0);

    const forwardInput = THREE.MathUtils.clamp(keyForward + this.virtualInput.forward, -1, 1);
    const turnInput = THREE.MathUtils.clamp(keyTurn + this.virtualInput.turn, -1, 1);
    const vertInput = THREE.MathUtils.clamp(keyVert + this.virtualInput.vertical, -1, 1);

    const hasManualInput =
      Math.abs(forwardInput) > 0.01 ||
      Math.abs(turnInput) > 0.01 ||
      Math.abs(vertInput) > 0.01;

    let effForward = forwardInput;
    let effTurn = turnInput;
    let effVert = vertInput;

    // When Auto Play Storytelling is running and user isn't steering manually,
    // smoothly autopilot the Starfury nose-first toward an orbit around the current chapter planet
    if (this.autoPlay && !hasManualInput) {
      const autoBody = this.solarSystem.bodies.get(this.autoChapterId);
      if (autoBody) {
        const bp = autoBody.pivot.position;
        const orbitR = Math.max(7.5, autoBody.config.size * 3.8);
        const waypointAngle = this.elapsed * 0.42;
        const wx = bp.x + Math.cos(waypointAngle) * orbitR;
        const wy = bp.y + Math.sin(this.elapsed * 0.65) * 1.4 + 0.8;
        const wz = bp.z + Math.sin(waypointAngle) * orbitR;

        const dx = wx - this.shipPos.x;
        const dy = wy - this.shipPos.y;
        const dz = wz - this.shipPos.z;
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - this.shipYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        effTurn = THREE.MathUtils.clamp(diff * 1.35, -0.75, 0.75);
        effForward = Math.hypot(dx, dz) > 1.8 ? 0.52 : 0.25;
        effVert = THREE.MathUtils.clamp(dy * 0.35, -0.45, 0.45);
      }
    }

    this.shipYaw += effTurn * dt * 1.85;

    // +Z is nose-forward on Starfury: rotating +Z by shipYaw around Y yields (sin(yaw), 0, cos(yaw))
    this.tmpForward.set(Math.sin(this.shipYaw), 0, Math.cos(this.shipYaw));

    const speedMax = 24;
    const accel = 44;
    this.shipVel.addScaledVector(this.tmpForward, effForward * accel * dt);
    this.shipVel.y += effVert * accel * 0.72 * dt;
    this.shipVel.multiplyScalar(Math.pow(0.08, dt));
    if (this.shipVel.length() > speedMax) {
      this.shipVel.setLength(speedMax);
    }
    this.shipPos.addScaledVector(this.shipVel, dt);

    if (this.shipPos.length() > 115) {
      this.shipPos.setLength(115);
    }

    this.starfury.group.position.copy(this.shipPos);
    this.starfury.group.rotation.set(0, this.shipYaw, 0);
    this.starfury.update(
      this.elapsed,
      effForward,
      -effTurn * 0.5, // Left turn dips left wing
      -effVert * 0.22 // Ascend pitches nose up
    );

    // Smooth spring-back on right-click release
    if (!this.isRightDragging) {
      this.targetInspectYaw *= Math.pow(0.02, dt);
      this.targetInspectPitch += (0.24 - this.targetInspectPitch) * Math.min(1, dt * 4.5);
    }
    this.shipInspectYaw += (this.targetInspectYaw - this.shipInspectYaw) * Math.min(1, dt * 10);
    this.shipInspectPitch += (this.targetInspectPitch - this.shipInspectPitch) * Math.min(1, dt * 10);

    // Trail directly behind the thrusters (-forwardDir rotated by inspect angles)
    const camDist = window.innerWidth < 640 ? 6.8 : 5.8;
    const totalYaw = this.shipYaw + this.shipInspectYaw;
    const offset = new THREE.Vector3(
      -Math.sin(totalYaw) * Math.cos(this.shipInspectPitch) * camDist,
      Math.sin(this.shipInspectPitch) * camDist + 1.05,
      -Math.cos(totalYaw) * Math.cos(this.shipInspectPitch) * camDist
    );
    this.tmpDesiredCam.copy(this.shipPos).add(offset);
    this.camera.position.lerp(this.tmpDesiredCam, 0.14);
    this.tmpLook.copy(this.shipPos).addScaledVector(this.tmpForward, 2.2);
    this.tmpLook.y += 0.3;
    this.camera.lookAt(this.tmpLook);

    if (this.callbacks.onTelemetry && this.elapsed - this.lastTelemetryTime > 0.08) {
      this.lastTelemetryTime = this.elapsed;
      let nearestId: SectorId = "core";
      let nearestLabel = "Identity";
      let nearestDist = Infinity;
      for (const b of this.solarSystem.bodies.values()) {
        const d = b.pivot.position.distanceTo(this.shipPos);
        if (d < nearestDist) {
          nearestDist = d;
          nearestId = b.config.id;
          nearestLabel = b.config.shortLabel;
        }
      }
      this.callbacks.onTelemetry({
        speed: Number(this.shipVel.length().toFixed(1)),
        x: Math.round(this.shipPos.x),
        y: Math.round(this.shipPos.y),
        z: Math.round(this.shipPos.z),
        fps: this.currentFps,
        nearestId,
        nearestLabel,
        nearestDist: Math.round(nearestDist),
      });
    }
  }

  private updateHoverAndLabels() {
    const hovered = this.pickBody();
    if (hovered !== this.hoveredBodyId) {
      this.hoveredBodyId = hovered;
      this.callbacks.onHoverBody(hovered);
      this.renderer.domElement.style.cursor =
        hovered ? "pointer" : this.mode === "orbit" ? "grab" : "default";
    }

    for (const [id, b] of this.solarSystem.bodies) {
      const mat = b.highlightRing.material as THREE.MeshBasicMaterial;
      const targetOp = id === this.hoveredBodyId || id === this.focusedBodyId ? 0.78 : 0;
      mat.opacity += (targetOp - mat.opacity) * 0.14;
      b.highlightRing.quaternion.copy(this.camera.quaternion);
    }

    if (this.elapsed - this.lastLabelTime < 0.05) return;
    this.lastLabelTime = this.elapsed;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const labels: ProjectedLabel[] = [];

    for (const b of this.solarSystem.bodies.values()) {
      this.tmpVec.copy(b.pivot.position);
      this.tmpVec.y += b.config.size + 1.1;
      const dist = this.camera.position.distanceTo(b.pivot.position);
      this.tmpVec.project(this.camera);

      const inFront = this.tmpVec.z < 1;
      const x = (this.tmpVec.x * 0.5 + 0.5) * w;
      const y = (-this.tmpVec.y * 0.5 + 0.5) * h;
      const visible = inFront && x > 44 && x < w - 44 && y > 68 && y < h - 78;

      labels.push({
        id: b.config.id,
        label: b.config.shortLabel,
        subtitle: b.config.subtitle,
        accentHex: b.config.accentHex,
        x,
        y,
        visible,
        distance: dist,
      });
    }
    this.callbacks.onProjectedLabels(labels);
  }

  private updatePerformanceWatchdog(dt: number) {
    this.fpsFrames += 1;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 0.6) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;

      // Adaptive DPR scaler to keep 60 FPS+ smooth on mobile/laptops
      if (this.currentFps < 46 && this.currentPixelRatio > 1.0) {
        this.lowFpsStreak += 1;
        if (this.lowFpsStreak >= 2) {
          this.currentPixelRatio = Math.max(1.0, this.currentPixelRatio - 0.25);
          this.renderer.setPixelRatio(this.currentPixelRatio);
          this.solarSystem.setPixelRatio(this.currentPixelRatio);
          this.lowFpsStreak = 0;
        }
      } else {
        this.lowFpsStreak = 0;
      }

      this.tmpForward.set(Math.sin(this.shipYaw), 0, Math.cos(this.shipYaw));
      window.__COSMIC_DEBUG__ = {
        mode: this.mode,
        fps: this.currentFps,
        qualityTier: this.qualityTier,
        pixelRatio: this.currentPixelRatio,
        shipPos: {
          x: Number(this.shipPos.x.toFixed(2)),
          y: Number(this.shipPos.y.toFixed(2)),
          z: Number(this.shipPos.z.toFixed(2)),
        },
        shipYaw: Number(this.shipYaw.toFixed(3)),
        shipForward: {
          x: Number(this.tmpForward.x.toFixed(3)),
          y: 0,
          z: Number(this.tmpForward.z.toFixed(3)),
        },
      };
    }
  }

  private loop = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    if (document.hidden) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    const orbitFrozen = this.mode === "orbit" && this.focusedBodyId !== null;
    this.solarSystem.update(this.elapsed, dt, orbitFrozen);

    if (this.mode === "story") {
      this.updateStoryCamera();
    } else if (this.mode === "orbit") {
      this.updateOrbitCamera();
    } else {
      this.updatePilotCamera(dt);
    }

    this.updateHoverAndLabels();
    this.renderer.render(this.scene, this.camera);
    this.updatePerformanceWatchdog(dt);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerUp);
    dom.removeEventListener("wheel", this.onWheel);
    dom.removeEventListener("contextmenu", this.onContextMenu);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.solarSystem.dispose();
    this.starfury.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
