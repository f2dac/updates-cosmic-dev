import * as THREE from "three";

/**
 * Photorealistic single-pass GLSL shaders tuned for 60 FPS+
 * across mobile, tablet, and desktop GPUs, powered by real NASA /
 * Solar System Scope (CC BY 4.0) 2K planetary maps and Three.js assets.
 */

export function createSunShaderMaterial(sunMap: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: sunMap },
      uTime: { value: 0 },
      uLightMode: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uLightMode;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;

      void main() {
        // Subtle dual-UV photosphere convection drift on real NASA/SSS sun map
        vec2 uvA = vec2(fract(vUv.x + uTime * 0.008), vUv.y);
        vec2 uvB = vec2(fract(vUv.x - uTime * 0.005 + 0.37), clamp(vUv.y + sin(uTime * 0.25 + vUv.x * 12.566) * 0.008, 0.001, 0.999));

        vec3 texA = texture2D(uMap, uvA).rgb;
        vec3 texB = texture2D(uMap, uvB).rgb;
        vec3 photosphere = mix(texA, texB, 0.35);

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float ndotv = max(dot(normalize(vNormal), viewDir), 0.0);
        // Physical solar limb darkening + warm incandescent corona rim
        float limb = pow(ndotv, 0.45);
        float rim = pow(1.0 - ndotv, 2.6);

        vec3 core = photosphere * (0.95 + limb * 0.48);
        vec3 corona = vec3(1.0, 0.48, 0.12) * rim * (1.25 - uLightMode * 0.4);
        vec3 hotspot = smoothstep(0.65, 1.0, dot(photosphere, vec3(0.35, 0.5, 0.15))) * vec3(1.0, 0.95, 0.72) * 0.28;

        gl_FragColor = vec4(core + corona + hotspot, 1.0);
      }
    `,
  });
}

export function createPortalRingShaderMaterial(
  colorAHex: string,
  colorBHex: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorAHex) },
      uColorB: { value: new THREE.Color(colorBHex) },
      uLightMode: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uLightMode;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;

      void main() {
        float wave = 0.5 + 0.5 * sin(vUv.x * 18.84955 - uTime * 2.2);
        float pulse = 0.5 + 0.5 * sin(vUv.x * 6.28318 + uTime * 0.9);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDir)), 1.6);
        vec3 color = mix(uColorA, uColorB, wave * 0.65 + pulse * 0.35);
        float alpha = (0.28 + 0.38 * wave + 0.25 * fresnel) * (1.0 - uLightMode * 0.38);
        gl_FragColor = vec4(color * 1.15, clamp(alpha, 0.0, 0.85));
      }
    `,
  });
}

export interface PlanetShaderOptions {
  dayMap: THREE.Texture;
  nightMap?: THREE.Texture;
  specularMap?: THREE.Texture;
  accentHex: string;
  emissiveHex: string;
  hasNightMap?: boolean;
  hasSpecularMap?: boolean;
  tintHex?: string;
}

export function createPlanetShaderMaterial(
  opts: PlanetShaderOptions
): THREE.ShaderMaterial {
  const fallbackTex = opts.dayMap;
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: opts.dayMap },
      uNightMap: { value: opts.nightMap ?? fallbackTex },
      uSpecMap: { value: opts.specularMap ?? fallbackTex },
      uAccent: { value: new THREE.Color(opts.accentHex) },
      uEmissive: { value: new THREE.Color(opts.emissiveHex) },
      uTint: { value: new THREE.Color(opts.tintHex ?? "#ffffff") },
      uSunPos: { value: new THREE.Vector3(0, 0, 0) },
      uTime: { value: 0 },
      uLightMode: { value: 0 },
      uHasNight: { value: opts.hasNightMap ? 1.0 : 0.0 },
      uHasSpec: { value: opts.hasSpecularMap ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform sampler2D uNightMap;
      uniform sampler2D uSpecMap;
      uniform vec3 uAccent;
      uniform vec3 uEmissive;
      uniform vec3 uTint;
      uniform vec3 uSunPos;
      uniform float uTime;
      uniform float uLightMode;
      uniform float uHasNight;
      uniform float uHasSpec;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 albedo = texture2D(uMap, vUv).rgb * uTint;
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunPos - vWorldPos);

        float ndotl = dot(N, L);
        float day = smoothstep(-0.20, 0.55, ndotl);
        float ambientFloor = mix(0.14, 0.55, uLightMode);
        float diff = mix(ambientFloor, 1.24, day);

        // Twilight sunset band along the day/night terminator
        float terminator = exp(-pow(ndotl * 4.5, 2.0)) * (1.0 - uLightMode * 0.55);
        vec3 twilight = vec3(0.95, 0.42, 0.16) * terminator * 0.18;

        // Ocean / surface specular glint
        vec3 H = normalize(L + V);
        float specMask = uHasSpec > 0.5
          ? texture2D(uSpecMap, vUv).r
          : smoothstep(0.45, 0.85, dot(albedo, vec3(0.3, 0.55, 0.15))) * 0.25;
        float spec = pow(max(dot(N, H), 0.0), 38.0) * specMask * day * (uHasSpec > 0.5 ? 0.65 : 0.25);

        // Rayleigh Fresnel atmospheric rim
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        vec3 rim = uAccent * fresnel * (0.58 + day * 0.58) * (1.0 - uLightMode * 0.32);

        // Real night-side Earth city lights (or subtle dark-side glow on non-Earth planets)
        float nightMask = smoothstep(0.14, -0.28, ndotl);
        vec3 nightLights = uHasNight > 0.5
          ? texture2D(uNightMap, vUv).rgb * vec3(1.15, 0.92, 0.65) * nightMask * 1.15 * (1.0 - uLightMode * 0.72)
          : uEmissive * albedo * nightMask * 0.16 * (1.0 - uLightMode * 0.7);

        vec3 color = albedo * diff + twilight + spec * vec3(0.94, 0.98, 1.0) + rim + nightLights;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

export function createCloudLayerShaderMaterial(cloudMap: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: cloudMap },
      uSunPos: { value: new THREE.Vector3(0, 0, 0) },
      uLightMode: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uSunPos;
      uniform float uLightMode;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        vec3 N = normalize(vNormal);
        vec3 L = normalize(uSunPos - vWorldPos);
        float day = smoothstep(-0.22, 0.55, dot(N, L));
        float light = mix(mix(0.14, 0.72, uLightMode), 1.15, day);
        float alpha = tex.a * 0.88 * mix(0.22, 1.0, day + uLightMode * 0.5);
        gl_FragColor = vec4(tex.rgb * light, clamp(alpha, 0.0, 0.85));
      }
    `,
  });
}

export function createAtmosphereShaderMaterial(accentHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(accentHex) },
      uLightMode: { value: 0 },
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uLightMode;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float rim = 1.0 - max(dot(-normalize(vNormal), viewDir), 0.0);
        float glow = pow(clamp(rim, 0.0, 1.0), 3.4) * 0.68 * (1.0 - uLightMode * 0.52);
        gl_FragColor = vec4(uColor, glow);
      }
    `,
  });
}

export function createStarfieldShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.92 },
      uPixelRatio: { value: 1 },
      uColorTint: { value: new THREE.Color(0xffffff) },
    },
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = color;
        vTwinkle = 0.72 + 0.28 * sin(uTime * 1.4 + aPhase);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (180.0 / max(1.0, -mvPosition.z)), 1.0, 5.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uColorTint;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.04, d);
        float alpha = pow(core, 1.7) * uOpacity * vTwinkle;
        gl_FragColor = vec4(vColor * uColorTint, alpha);
      }
    `,
  });
}

export function createThrusterPlumeShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uThrust: { value: 0.35 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uThrust;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = abs(dot(normalize(vNormal), viewDir));
        float along = clamp(vUv.y, 0.0, 1.0);
        float mach = 0.72 + 0.28 * sin(along * 18.0 + uTime * 30.0);
        float fade = pow(along, 1.35) * pow(fresnel, 0.75);

        vec3 hotCore = vec3(0.9, 0.99, 1.0);
        vec3 ionCyan = vec3(0.13, 0.83, 0.93);
        vec3 deepBlue = vec3(0.15, 0.35, 0.98);

        vec3 color = mix(deepBlue, ionCyan, smoothstep(0.08, 0.55, along));
        color = mix(color, hotCore, smoothstep(0.55, 0.96, along));

        float intensity = 0.65 + clamp(abs(uThrust), 0.0, 1.0) * 0.65;
        gl_FragColor = vec4(color * mach * intensity, clamp(fade * 0.92, 0.0, 0.95));
      }
    `,
  });
}

/**
 * Simulated Space-Time Gravitational Well Grid Shader:
 * Deforms a high-resolution plane downward beneath the Sun and every orbiting planet
 * (`uWells[i] = vec4(x, y, z, mass)`) plus tidal ripples around the live Starfury (`uShipPos`).
 */
export function createSpacetimeGridShaderMaterial(): THREE.ShaderMaterial {
  const initialWells = Array.from({ length: 7 }, () => new THREE.Vector4(0, 0, 0, 0));
  return new THREE.ShaderMaterial({
    uniforms: {
      uWells: { value: initialWells },
      uShipPos: { value: new THREE.Vector3(0, 0, 22) },
      uTime: { value: 0 },
      uLightMode: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform vec4 uWells[7];
      uniform vec3 uShipPos;
      uniform float uTime;
      varying vec2 vGridUv;
      varying float vDepth;
      varying float vShipProx;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        float pull = 0.0;
        for (int i = 0; i < 7; i++) {
          vec2 d = worldPos.xz - uWells[i].xz;
          float distSq = dot(d, d);
          pull += uWells[i].w / (distSq + 36.0);
        }
        float shipDist = length(worldPos.xz - uShipPos.xz);
        float shipWave = sin(shipDist * 0.65 - uTime * 3.8) * exp(-shipDist * 0.085) * 0.45;
        pull = min(pull, 18.0);
        worldPos.y -= pull;
        worldPos.y += shipWave;

        vGridUv = worldPos.xz * 0.28;
        vDepth = clamp(pull / 10.0, 0.0, 1.0);
        vShipProx = exp(-shipDist * 0.08);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLightMode;
      varying vec2 vGridUv;
      varying float vDepth;
      varying float vShipProx;

      void main() {
        vec2 grid = abs(fract(vGridUv - 0.5) - 0.5) / max(fwidth(vGridUv), vec2(0.001));
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);

        // Distance vignette from center
        vec2 radial = vGridUv / 25.0;
        float fade = smoothstep(1.05, 0.28, length(radial));

        vec3 baseDark = vec3(0.18, 0.36, 0.72);
        vec3 wellCyan = vec3(0.13, 0.83, 0.93);
        vec3 wellViolet = vec3(0.65, 0.45, 0.98);
        vec3 lightSlate = vec3(0.28, 0.36, 0.52);

        vec3 col = mix(baseDark, wellViolet, vDepth);
        col = mix(col, wellCyan, vShipProx * 0.7 + smoothstep(0.5, 1.0, vDepth) * 0.5);
        col = mix(col, lightSlate, uLightMode * 0.7);

        float alpha = line * fade * (mix(0.16, 0.24, uLightMode) + vDepth * 0.52 + vShipProx * 0.22);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.78));
      }
    `,
  });
}

/**
 * Relativistic Wormhole Hyper-Warp Tunnel Shader:
 * Swirling concentric Einstein-Rosen warp rings, cyan/violet/accent plasma streaks,
 * and white-hot core convergence rushing past the Starfury during planet/star entry.
 */
export function createWormholeTunnelShaderMaterial(accentHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uAccent: { value: new THREE.Color(accentHex) },
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uAccent;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        float angle = vUv.x * 6.2831853;
        // Twist angle smoothly along tunnel length
        float swirl = angle + vUv.y * 5.2 - uTime * 2.1;

        // Multi-layer high-velocity plasma streaks
        float streak1 = pow(max(0.0, sin(swirl * 12.0 + uTime * 6.0)), 4.0);
        float streak2 = pow(max(0.0, cos(swirl * 23.0 - uTime * 9.5 + vUv.y * 18.0)), 6.0);

        // Concentric warp ring pulses rushing toward camera
        float rings = pow(0.5 + 0.5 * sin(vUv.y * 42.0 - uTime * 18.0), 6.0);

        // Fine relativistic starlight lines
        vec2 cell = vec2(floor(vUv.x * 64.0), fract(vUv.y * 6.0 - uTime * 4.5));
        float spark = step(0.84, hash(vec2(cell.x, floor(vUv.y * 6.0 - uTime * 4.5))));
        float sparkLen = smoothstep(0.0, 0.2, cell.y) * smoothstep(1.0, 0.35, cell.y);

        // End fade so tunnel blends seamlessly at both ends + hot far core
        float endFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        float coreGlow = smoothstep(0.32, 0.0, vUv.y);

        vec3 cyan = vec3(0.14, 0.86, 0.98);
        vec3 violet = vec3(0.58, 0.36, 0.98);
        vec3 whiteHot = vec3(0.95, 0.98, 1.0);

        vec3 col = mix(violet, cyan, 0.5 + 0.5 * sin(swirl * 3.0 + uTime));
        col = mix(col, uAccent, 0.38);
        col += whiteHot * (streak2 * 0.65 + rings * 0.55 + spark * sparkLen * 0.9 + coreGlow * 0.85);

        float alpha = (streak1 * 0.38 + streak2 * 0.35 + rings * 0.42 + spark * sparkLen * 0.48 + coreGlow * 0.65);
        alpha *= endFade * clamp(uIntensity, 0.0, 1.0);

        gl_FragColor = vec4(col * (0.95 + uIntensity * 0.5), clamp(alpha, 0.0, 0.96));
      }
    `,
  });
}

/**
 * Infinite GPU-Procedural 7-World Surface Arena Terrain Shader:
 * Evaluates world-space height and analytical finite-difference normals directly
 * on the GPU so the terrain grid snaps seamlessly under the Starfury forever
 * with ZERO invisible walls and ZERO CPU geometry rebuilds.
 *   0 = Sun (photosphere convection & plasma granulation)
 *   1 = Mars (wind-scoured crimson canyon strata & dusty mesa ridges)
 *   2 = Earth (specular ocean glint & cyan tectonic seismic grid)
 *   3 = Neptune (sharp cryo-ice crystal facets & emerald zero-trust veins)
 *   4 = Venus (bubbling volcanic basalt & glowing molten magma/acid fissures)
 *   5 = Jupiter (swirling gas-giant storm bands & electric cyan lightning streaks)
 *   6 = Saturn (golden frosted ice dunes & diagonal Saturnian ring-shadow bands)
 */
export function createSurfaceTerrainShaderMaterial(
  surfaceMap: THREE.Texture,
  accentHex: string,
  emissiveHex: string,
  surfaceStyle: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: surfaceMap },
      uAccent: { value: new THREE.Color(accentHex) },
      uEmissive: { value: new THREE.Color(emissiveHex) },
      uTime: { value: 0 },
      uSurfaceStyle: { value: surfaceStyle },
      uPlayerPos: { value: new THREE.Vector3(0, 12, 26) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSurfaceStyle;
      varying vec2 vWorldUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying float vHeight;

      float terrainHeight(vec2 wp, float style, float t) {
        if (style < 0.5) {
          // 0: SUN — undulating solar plasma waves
          return sin(wp.x * 0.055 + t * 0.65) * cos(wp.y * 0.055 - t * 0.45) * 4.2
               + sin((wp.x + wp.y) * 0.03 + t * 0.3) * 2.1;
        } else if (abs(style - 1.0) < 0.5) {
          // 1: MARS — stepped crimson canyon mesas & terraces
          float raw = sin(wp.x * 0.045) * cos(wp.y * 0.04) * 7.2 + sin(wp.x * 0.018 + wp.y * 0.02) * 3.8;
          return floor(raw * 0.65 + 0.5) / 0.65;
        } else if (abs(style - 2.0) < 0.5) {
          // 2: EARTH — coastal islands & ocean ridges
          return sin(wp.x * 0.038) * sin(wp.y * 0.038) * 5.2 + cos(wp.x * 0.085 - wp.y * 0.06) * 2.0;
        } else if (abs(style - 3.0) < 0.5) {
          // 3: NEPTUNE — jagged angular cryo-ice canyons
          return abs(sin(wp.x * 0.072 + wp.y * 0.038)) * 8.4 - 2.8 + sin(wp.y * 0.03) * 2.0;
        } else if (abs(style - 4.0) < 0.5) {
          // 4: VENUS — volcanic basalt calderas & lava basins
          return sin(wp.x * 0.055) * sin(wp.y * 0.048) * 5.8 + cos(wp.x * 0.11 + wp.y * 0.07) * 2.4;
        } else if (abs(style - 5.0) < 0.5) {
          // 5: JUPITER — billowing gas-giant storm swells
          return sin(wp.y * 0.068 + t * 0.25) * 4.8 + cos(wp.x * 0.042) * 3.0;
        }
        // 6: SATURN — sweeping golden frosted ice dunes
        return sin((wp.x + wp.y * 0.6) * 0.06) * 5.4 + cos(wp.x * 0.025 - wp.y * 0.04) * 2.6;
      }

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vec2 wp = worldPos.xz;
        float h = terrainHeight(wp, uSurfaceStyle, uTime);
        worldPos.y += h;

        float eps = 1.6;
        float hX = terrainHeight(wp + vec2(eps, 0.0), uSurfaceStyle, uTime);
        float hZ = terrainHeight(wp + vec2(0.0, eps), uSurfaceStyle, uTime);
        vec3 n = normalize(vec3(h - hX, eps, h - hZ));

        vWorldUv = wp * 0.011;
        vWorldPos = worldPos.xyz;
        vNormal = n;
        vHeight = h;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uAccent;
      uniform vec3 uEmissive;
      uniform float uTime;
      uniform float uSurfaceStyle;
      uniform vec3 uPlayerPos;
      varying vec2 vWorldUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying float vHeight;

      void main() {
        vec2 uv = vWorldUv * (uSurfaceStyle < 0.5 ? 0.9 : 1.15);
        if (uSurfaceStyle < 0.5) {
          uv.x += uTime * 0.018;
          uv.y += sin(uTime * 0.4 + vWorldUv.x * 9.0) * 0.016;
        } else if (abs(uSurfaceStyle - 5.0) < 0.5) {
          uv.x += uTime * 0.025 + sin(vWorldUv.y * 12.0) * 0.025;
        } else if (abs(uSurfaceStyle - 4.0) < 0.5) {
          uv += vec2(sin(uTime * 0.14 + vWorldUv.y * 6.0), cos(uTime * 0.12 + vWorldUv.x * 6.0)) * 0.008;
        }

        vec3 tex = texture2D(uMap, uv).rgb;
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(vec3(0.42, 0.72, -0.55));
        float diff = max(dot(N, L), 0.0);
        float rim = pow(1.0 - max(dot(N, V), 0.0), 2.5);
        vec3 H = normalize(L + V);

        float dist = length(vWorldPos.xz - uPlayerPos.xz);
        float fogFactor = smoothstep(75.0, 195.0, dist);
        vec3 baseCol = tex * mix(0.44, 1.26, diff);

        if (uSurfaceStyle < 0.5) {
          float pulse = 0.88 + 0.28 * sin(uTime * 2.4 + vHeight * 0.5);
          float gran = pow(max(0.0, sin(vWorldPos.x * 0.22 + uTime * 1.4) * cos(vWorldPos.z * 0.22 - uTime)), 3.0);
          baseCol = tex * (1.18 * pulse) + vec3(1.0, 0.58, 0.12) * (smoothstep(1.0, 6.5, vHeight) * 0.55 + gran * 0.35);
        } else if (abs(uSurfaceStyle - 1.0) < 0.5) {
          float strata = 0.5 + 0.5 * sin(vHeight * 2.1);
          baseCol = mix(baseCol, baseCol * vec3(1.22, 0.78, 0.65), strata * 0.45);
          baseCol += uAccent * rim * 0.28;
        } else if (abs(uSurfaceStyle - 2.0) < 0.5) {
          float spec = pow(max(dot(N, H), 0.0), 42.0) * 0.55;
          vec2 sg = abs(fract(vWorldPos.xz * 0.065) - 0.5);
          float gridLine = smoothstep(0.46, 0.495, max(sg.x, sg.y));
          float pulseRing = smoothstep(0.88, 1.0, sin(dist * 0.24 - uTime * 2.2));
          baseCol += vec3(0.7, 0.95, 1.0) * spec + vec3(0.14, 0.86, 0.98) * (gridLine * 0.14 + pulseRing * 0.32);
        } else if (abs(uSurfaceStyle - 3.0) < 0.5) {
          float facet = pow(max(dot(N, H), 0.0), 28.0) * 0.65;
          float vein = smoothstep(0.78, 0.96, sin(vWorldPos.x * 0.21 + sin(vWorldPos.z * 0.13) * 2.0));
          baseCol = mix(baseCol, vec3(0.06, 0.25, 0.34), 0.25) + vec3(0.08, 0.92, 0.62) * vein * 0.42 + vec3(0.55, 1.0, 0.92) * facet;
        } else if (abs(uSurfaceStyle - 4.0) < 0.5) {
          float magma = smoothstep(0.42, 0.88, sin(vWorldPos.x * 0.18 + uTime * 0.4) * cos(vWorldPos.z * 0.18 - uTime * 0.3) + 0.4);
          float flicker = 0.78 + 0.22 * sin(uTime * 3.8 + vWorldPos.x * 0.1);
          baseCol = mix(baseCol * 0.7, vec3(0.98, 0.44, 0.18) * flicker, magma * 0.52) + uAccent * rim * 0.32;
        } else if (abs(uSurfaceStyle - 5.0) < 0.5) {
          float band = 0.5 + 0.5 * sin(vWorldPos.z * 0.14 + uTime * 0.8);
          float arc = smoothstep(0.94, 0.995, sin(vWorldPos.x * 0.35 - uTime * 4.2) * cos(vWorldPos.z * 0.28 + uTime * 2.1));
          baseCol = mix(baseCol, baseCol * vec3(0.9, 1.08, 1.25), band * 0.38) + vec3(0.32, 0.78, 1.0) * arc * 0.85;
        } else {
          float ringShadow = 0.62 + 0.38 * sin((vWorldPos.x * 0.08 + vWorldPos.z * 0.05) + 0.5);
          float shimmer = pow(max(dot(N, H), 0.0), 34.0) * 0.45;
          baseCol = baseCol * ringShadow + vec3(0.98, 0.84, 0.52) * shimmer + uAccent * rim * 0.26;
        }

        vec3 horizonFog = mix(uEmissive * 0.32, uAccent * 0.68, 0.55);
        vec3 finalCol = mix(baseCol, horizonFog, fogFactor * (uSurfaceStyle < 0.5 ? 0.88 : 0.92));

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}
