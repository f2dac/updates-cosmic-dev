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
