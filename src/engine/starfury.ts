import * as THREE from "three";
import { createGlowSpriteTexture } from "./proceduralTextures.ts";
import { createThrusterPlumeShaderMaterial } from "./shaders.ts";

export interface StarfuryHandle {
  group: THREE.Group;
  model: THREE.Group;
  update: (time: number, thrust: number, bankAngle: number, pitchAngle: number) => void;
  dispose: () => void;
}

/**
 * Procedural Babylon-5 inspired Super Starfury 3rd-person craft.
 *
 * Coordinate convention:
 *   THREE.Object3D.lookAt(target) aligns the local +Z axis toward `target`.
 *   Therefore we wrap the raw fuselage geometry (originally built with nose at -Z)
 *   inside `hullGroup` rotated PI radians around Y so **+Z is definitively NOSE-FORWARD**
 *   and **-Z is definitively THRUSTERS-REAR** in every camera mode.
 */
export function createStarfury(): StarfuryHandle {
  const group = new THREE.Group();
  const model = new THREE.Group();
  const hullGroup = new THREE.Group();
  hullGroup.rotation.y = Math.PI; // Flip so nose points along +Z and thrusters trail along -Z!
  hullGroup.scale.setScalar(0.25); // Scaled down 4x for epic celestial scale
  model.add(hullGroup);
  group.add(model);

  const disposables: Array<{ dispose: () => void }> = [];

  const loader = new THREE.TextureLoader();
  const carbonMap = loader.load("./textures/hull_carbon.png");
  carbonMap.wrapS = THREE.RepeatWrapping;
  carbonMap.wrapT = THREE.RepeatWrapping;
  carbonMap.repeat.set(3, 3);
  carbonMap.colorSpace = THREE.SRGBColorSpace;

  const carbonNormal = loader.load("./textures/hull_carbon_normal.png");
  carbonNormal.wrapS = THREE.RepeatWrapping;
  carbonNormal.wrapT = THREE.RepeatWrapping;
  carbonNormal.repeat.set(3, 3);

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: carbonMap,
    normalMap: carbonNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    metalness: 0.85,
    roughness: 0.3,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    map: carbonMap,
    normalMap: carbonNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    metalness: 0.78,
    roughness: 0.36,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
    metalness: 0.3,
    roughness: 0.2,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x082f49,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.72,
    metalness: 0.9,
    roughness: 0.12,
  });
  const plumeShader = createThrusterPlumeShaderMaterial();
  const glowTex = createGlowSpriteTexture("#e0f2fe", "#22d3ee");
  disposables.push(carbonMap, carbonNormal, hullMat, trimMat, accentMat, canopyMat, plumeShader, glowTex);

  // Core fuselage (inside hullGroup: -Z is nose before Y=PI flip -> +Z in model/group space)
  const coreGeo = new THREE.BoxGeometry(0.9, 0.68, 2.35);
  const core = new THREE.Mesh(coreGeo, hullMat);
  hullGroup.add(core);
  disposables.push(coreGeo);

  // Nose bevel & forward sensor beacon
  const noseGeo = new THREE.ConeGeometry(0.42, 0.95, 4);
  noseGeo.rotateX(-Math.PI / 2);
  noseGeo.rotateZ(Math.PI / 4);
  const nose = new THREE.Mesh(noseGeo, trimMat);
  nose.position.set(0, -0.04, -1.62);
  hullGroup.add(nose);
  disposables.push(noseGeo);

  const noseTipGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const noseTipMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const noseTip = new THREE.Mesh(noseTipGeo, noseTipMat);
  noseTip.position.set(0, -0.04, -2.06);
  hullGroup.add(noseTip);
  disposables.push(noseTipGeo, noseTipMat);

  // Cockpit canopy
  const canopyGeo = new THREE.BoxGeometry(0.56, 0.32, 0.92);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.36, -0.45);
  hullGroup.add(canopy);
  disposables.push(canopyGeo);

  // Dorsal spine & glowing cyan conduit
  const spineGeo = new THREE.BoxGeometry(0.24, 0.16, 1.45);
  const spine = new THREE.Mesh(spineGeo, trimMat);
  spine.position.set(0, 0.36, 0.55);
  hullGroup.add(spine);
  disposables.push(spineGeo);

  const stripGeo = new THREE.BoxGeometry(0.08, 0.05, 1.35);
  const strip = new THREE.Mesh(stripGeo, accentMat);
  strip.position.set(0, 0.45, 0.55);
  hullGroup.add(strip);
  disposables.push(stripGeo);

  // 4 angled X-wing pylons + engine pods + GLSL volumetric ion plumes
  const pylons: Array<{ x: number; y: number; rotZ: number }> = [
    { x: 1, y: 1, rotZ: -0.62 },
    { x: -1, y: 1, rotZ: 0.62 },
    { x: 1, y: -1, rotZ: 0.62 },
    { x: -1, y: -1, rotZ: -0.62 },
  ];

  const thrusterPlumes: THREE.Group[] = [];
  const pylonGeo = new THREE.BoxGeometry(1.55, 0.12, 0.62);
  const podGeo = new THREE.CylinderGeometry(0.2, 0.25, 1.25, 10);
  podGeo.rotateX(Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(0.22, 0.035, 8, 18);
  const plumeOuterGeo = new THREE.ConeGeometry(0.22, 1.65, 12, 1, true);
  plumeOuterGeo.rotateX(Math.PI / 2);
  plumeOuterGeo.translate(0, 0, 0.82);
  const canonGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.85, 6);
  canonGeo.rotateX(Math.PI / 2);
  disposables.push(pylonGeo, podGeo, ringGeo, plumeOuterGeo, canonGeo);

  for (const p of pylons) {
    const pylon = new THREE.Mesh(pylonGeo, trimMat);
    pylon.position.set(p.x * 0.92, p.y * 0.56, 0.25);
    pylon.rotation.z = p.rotZ;
    hullGroup.add(pylon);

    const pod = new THREE.Mesh(podGeo, hullMat);
    pod.position.set(p.x * 1.56, p.y * 0.96, 0.32);
    hullGroup.add(pod);

    const ring = new THREE.Mesh(ringGeo, accentMat);
    ring.position.set(p.x * 1.56, p.y * 0.96, 0.92);
    hullGroup.add(ring);

    const canon = new THREE.Mesh(canonGeo, trimMat);
    canon.position.set(p.x * 1.56, p.y * 0.96, -0.52);
    hullGroup.add(canon);

    const plumeGroup = new THREE.Group();
    plumeGroup.position.set(p.x * 1.56, p.y * 0.96, 0.92);

    const outerPlume = new THREE.Mesh(plumeOuterGeo, plumeShader);
    const spriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(1.0, 1.0, 1);
    sprite.position.set(0, 0, 0.08);
    disposables.push(spriteMat);

    plumeGroup.add(outerPlume, sprite);
    hullGroup.add(plumeGroup);
    thrusterPlumes.push(plumeGroup);
  }

  // Forward wingtip navigation strobes
  const strobeMatL = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const strobeMatR = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const strobeGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const strobeL = new THREE.Mesh(strobeGeo, strobeMatL);
  strobeL.position.set(-1.56, 1.18, 0.0);
  const strobeR = new THREE.Mesh(strobeGeo, strobeMatR);
  strobeR.position.set(1.56, 1.18, 0.0);
  hullGroup.add(strobeL, strobeR);
  disposables.push(strobeMatL, strobeMatR, strobeGeo);

  // Dynamic rear ion glow light (scaled to match 0.25x craft)
  const engineLight = new THREE.PointLight(0x22d3ee, 3.2, 4.5, 2);
  engineLight.position.set(0, 0, 1.9);
  hullGroup.add(engineLight);

  let currentBank = 0;
  let currentPitch = 0;

  return {
    group,
    model,
    update(time, thrust, bankAngle, pitchAngle) {
      currentBank += (bankAngle - currentBank) * 0.1;
      currentPitch += (pitchAngle - currentPitch) * 0.1;

      model.rotation.z = currentBank;
      model.rotation.x = currentPitch;
      model.position.y = Math.sin(time * 2.2) * 0.08;

      plumeShader.uniforms.uTime.value = time;
      plumeShader.uniforms.uThrust.value = thrust;

      const flicker = 0.94 + Math.sin(time * 28) * 0.06;
      const scaleZ = Math.max(0.45, (0.78 + Math.abs(thrust) * 1.35) * flicker);
      const scaleXY = 0.9 + Math.abs(thrust) * 0.22;
      for (const plume of thrusterPlumes) {
        plume.scale.set(scaleXY, scaleXY, scaleZ);
      }

      const blink = Math.sin(time * 5.2) > 0.65;
      strobeL.visible = blink;
      strobeR.visible = !blink;
    },
    dispose() {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
