import * as THREE from "three";

export type PlanetTextureStyle =
  | "sun"
  | "aurora"
  | "projects"
  | "security"
  | "opensource"
  | "armory"
  | "career";

function hash2D(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    value += amp * smoothNoise(x * freq, y * freq, seed + i * 19.3);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

const PALETTES: Record<PlanetTextureStyle, { base: string; mid: string; high: string; seed: number }> = {
  sun: { base: "#d9460f", mid: "#f59e0b", high: "#fef08a", seed: 1 },
  aurora: { base: "#7c2d12", mid: "#f15a29", high: "#fde68a", seed: 7 },
  projects: { base: "#0c4a6e", mid: "#06b6d4", high: "#a5f3fc", seed: 13 },
  security: { base: "#064e3b", mid: "#10b981", high: "#a7f3d0", seed: 23 },
  opensource: { base: "#3b0764", mid: "#8b5cf6", high: "#ddd6fe", seed: 31 },
  armory: { base: "#172554", mid: "#3b82f6", high: "#bfdbfe", seed: 47 },
  career: { base: "#581c87", mid: "#e879f9", high: "#fde68a", seed: 59 },
};

export function createPlanetTexture(style: PlanetTextureStyle, size = 512): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size / 2;
  const ctx = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;
  const img = ctx.createImageData(w, h);
  const data = img.data;
  const pal = PALETTES[style];
  const c0 = hexToRgb(pal.base);
  const c1 = hexToRgb(pal.mid);
  const c2 = hexToRgb(pal.high);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      let n = fbm(u * 8, v * 5, pal.seed);

      if (style === "aurora" || style === "career") {
        n = 0.55 * n + 0.45 * (0.5 + 0.5 * Math.sin(v * Math.PI * 14 + n * 5));
      } else if (style === "sun") {
        n = Math.pow(n * 0.8 + 0.25 * smoothNoise(u * 18, v * 10, 99), 0.9);
      } else if (style === "projects" || style === "armory") {
        const band = smoothNoise(u * 10, v * 6, pal.seed + 5);
        n = n * 0.7 + band * 0.3;
      }

      const idx = (y * w + x) * 4;
      let r: number;
      let g: number;
      let b: number;
      if (n < 0.5) {
        const t = n * 2;
        r = lerp(c0[0], c1[0], t);
        g = lerp(c0[1], c1[1], t);
        b = lerp(c0[2], c1[2], t);
      } else {
        const t = (n - 0.5) * 2;
        r = lerp(c1[0], c2[0], t);
        g = lerp(c1[1], c2[1], t);
        b = lerp(c1[2], c2[2], t);
      }
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Add subtle tech circuit / grid lines for AI/engineering planets
  if (style === "projects" || style === "security" || style === "armory") {
    ctx.strokeStyle =
      style === "security"
        ? "rgba(167, 243, 208, 0.28)"
        : style === "projects"
          ? "rgba(165, 243, 252, 0.25)"
          : "rgba(191, 219, 254, 0.22)";
    ctx.lineWidth = 1;
    const step = style === "security" ? 28 : 32;
    for (let y = step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createGlowSpriteTexture(innerColor = "#ffffff", outerColor = "#22d3ee"): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.22, outerColor);
  grad.addColorStop(0.55, `${outerColor}44`);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createRingTexture(primaryHex: string, secondaryHex: string): THREE.CanvasTexture {
  const w = 512;
  const h = 16;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  for (let x = 0; x < w; x++) {
    const t = x / w;
    const band =
      Math.sin(t * Math.PI * 18) * 0.25 +
      Math.sin(t * Math.PI * 46) * 0.15 +
      0.6;
    const edgeFade = Math.sin(t * Math.PI);
    const alpha = Math.max(0, Math.min(1, band * edgeFade * 0.85));
    ctx.fillStyle = t < 0.55 ? primaryHex : secondaryHex;
    ctx.globalAlpha = alpha;
    ctx.fillRect(x, 0, 1, h);
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
