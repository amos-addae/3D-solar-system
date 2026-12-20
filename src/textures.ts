import * as THREE from "three";
import type { PlanetData } from "./planets";
import { mulberry32 } from "./rng";

/**
 * Converts an sRGB hex string (as authored in `planets.ts` / `moons.ts`) into
 * the byte values that should be written into a canvas.
 *
 * `THREE.Color` stores *linear* values when colour management is enabled (the
 * default), so `new THREE.Color("#8c8c8c").r * 255` yields 67, not 140. Writing
 * that into a canvas that is later tagged `SRGBColorSpace` decodes the same
 * pixel twice and crushes every mid-tone, which is why the palette is read with
 * `LinearSRGBColorSpace` here: the bytes then match the authored colour exactly
 * and the GPU applies the single conversion the texture format expects.
 */
export function srgbBytes(hexColor: string): [number, number, number] {
  const c = new THREE.Color().setStyle(hexColor, THREE.LinearSRGBColorSpace);
  return [c.r * 255, c.g * 255, c.b * 255];
}

export function makeNoise(seed: number) {
  const rand = mulberry32(seed);
  const N = 256;
  const perm = new Float32Array(N * N);
  for (let i = 0; i < perm.length; i++) perm[i] = rand();
  const lat = (x: number, y: number) => perm[(y & 255) * N + (x & 255)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  // periodic in x with period px (integer lattice units)
  const noise = (x: number, y: number, px: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = smooth(x - xi), yf = smooth(y - yi);
    const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px;
    const a = lat(x0, yi), b = lat(x1, yi), c = lat(x0, yi + 1), d = lat(x1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  const fbm = (u: number, v: number, base: number, oct = 5, vscale = 1) => {
    let amp = 0.5, sum = 0, norm = 0, f = base;
    for (let o = 0; o < oct; o++) {
      sum += amp * noise(u * f, v * f * vscale * 0.5, f);
      norm += amp; amp *= 0.5; f *= 2;
    }
    return sum / norm;
  };
  return { fbm, rand };
}

/** Blends a colour palette at `t`, clamped to the palette's range. */
export function palette(cols: number[][], t: number) {
  const scaled = Math.min(0.9999, Math.max(0, t)) * (cols.length - 1);
  const i = Math.floor(scaled), f = scaled - i;
  const a = cols[i], b = cols[Math.min(i + 1, cols.length - 1)];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

const W = 512, H = 256;

function canvasTex(draw: (img: ImageData, ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(W, H);
  draw(img, ctx);
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { tex: t, ctx };
}

export function makePlanetTexture(p: PlanetData, seed: number) {
  const { fbm, rand } = makeNoise(seed);
  const cols = p.colors.map(srgbBytes);
  const bandCount = p.bands ?? 9;

  const { tex, ctx } = canvasTex((img) => {
    const d = img.data;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const u = x / W, v = y / H;
        let rgb: number[];
        if (p.style === "earth") {
          const h = fbm(u, v, 4, 6);
          const lat = Math.abs(v - 0.5) * 2;
          if (lat > 0.88 + (fbm(u, v, 8, 3) - 0.5) * 0.1) rgb = cols[2];
          else if (h > 0.5) {
            const e = (h - 0.5) * 3;
            rgb = e > 0.7 ? [150, 130, 100] : palette([[60, 130, 70], [110, 140, 70], [170, 150, 95]], e);
          } else rgb = palette([[10, 35, 90], cols[0], [50, 120, 190]], h * 1.8 - 0.2);
        } else if (p.style === "bands") {
          const warp = fbm(u, v, 6, 4, 0.4) - 0.5;
          const band = Math.sin((v + warp * 0.12) * Math.PI * bandCount) * 0.5 + 0.5;
          const t = band * 0.7 + fbm(u, v, 8, 4, 3) * 0.3;
          rgb = palette(cols, t);
        } else if (p.style === "clouds") {
          const w = fbm(u, v, 3, 5);
          const t = fbm(u + w * 0.2, v + w * 0.1, 5, 5, 2.5);
          rgb = palette(cols, t * 1.2 - 0.1);
        } else if (p.style === "smooth") {
          const band = Math.sin(v * Math.PI * 6) * 0.1 + 0.5;
          rgb = palette(cols, band + (fbm(u, v, 4, 3) - 0.5) * 0.3);
        } else {
          const t = fbm(u, v, 6, 6);
          rgb = palette(cols, t * 1.3 - 0.15);
        }
        const i = (y * W + x) * 4;
        d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
      }
    }
  });

  // Craters, stamped with wrap-around copies so the seam stays hidden.
  for (let i = 0; i < (p.craters ?? 0); i++) {
    const x = rand() * W, y = (0.1 + rand() * 0.8) * H, r = 1.5 + Math.pow(rand(), 3) * 14;
    for (const ox of [0, -W, W]) {
      ctx.beginPath(); ctx.arc(x + ox, y, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fill();
      ctx.beginPath(); ctx.arc(x + ox - r * 0.12, y - r * 0.12, r * 0.85, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1; ctx.stroke();
    }
  }

  if (p.polarCaps) {
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillRect(0, 0, W, 8); ctx.fillRect(0, H - 8, W, 8);
  }

  if (p.storm) {
    const rx = W * p.storm.radius, ry = H * p.storm.radius;
    ctx.beginPath();
    ctx.ellipse(W * p.storm.u, H * p.storm.v, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(170,60,35,0.85)"; ctx.fill();
    ctx.strokeStyle = "rgba(240,220,190,0.5)"; ctx.lineWidth = 3; ctx.stroke();
  }

  if (p.clouds) {
    // A second, independent noise field blended over the surface.
    const { fbm: cloudFbm } = makeNoise(seed + 99);
    const img = ctx.getImageData(0, 0, W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = Math.max(0, cloudFbm(x / W, y / H, 5, 5) - 0.52) * 2.4;
      const i = (y * W + x) * 4, a = Math.min(0.85, c);
      img.data[i] += (255 - img.data[i]) * a;
      img.data[i + 1] += (255 - img.data[i + 1]) * a;
      img.data[i + 2] += (255 - img.data[i + 2]) * a;
    }
    ctx.putImageData(img, 0, 0);
  }

  tex.needsUpdate = true;
  return tex;
}

export function makeMoonTexture(color: string, seed: number) {
  const w = 256, h = 128;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  const { fbm, rand } = makeNoise(seed);
  const base = srgbBytes(color);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = fbm(x / w, y / h, 5, 5);
    const k = 0.6 + n * 0.8;
    const i = (y * w + x) * 4;
    img.data[i] = Math.min(255, base[0] * k);
    img.data[i + 1] = Math.min(255, base[1] * k);
    img.data[i + 2] = Math.min(255, base[2] * k);
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  for (let i = 0; i < 45; i++) {
    const x = rand() * w, y = (0.1 + rand() * 0.8) * h, r = 1 + Math.pow(rand(), 3) * 9;
    for (const ox of [0, -w, w]) {
      ctx.beginPath(); ctx.arc(x + ox, y, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.15)"; ctx.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeSunTexture() {
  const { fbm } = makeNoise(7);
  // Authored directly as sRGB bytes — no hex parsing involved.
  const cols = [[190, 50, 0], [255, 120, 10], [255, 200, 60], [255, 245, 190]];
  const { tex } = canvasTex((img) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H;
      const t = fbm(u, v, 6, 6) * 0.7 + fbm(u, v, 16, 3) * 0.5;
      const rgb = palette(cols, t * 1.1 - 0.05);
      const i = (y * W + x) * 4;
      img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255;
    }
  });
  return tex;
}

export function makeGlowTexture(inner: string, outer: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, inner);
  g.addColorStop(0.25, outer);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export function makeRingTexture(color: string) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 4;
  const ctx = c.getContext("2d")!;
  const base = srgbBytes(color);
  const rand = mulberry32(5);
  for (let x = 0; x < 512; x++) {
    const t = x / 512;
    let a = 0.35 + rand() * 0.55;
    if (t > 0.58 && t < 0.62) a = 0.05; // Cassini-like gap
    if (t < 0.04 || t > 0.96) a *= 0.4;
    const k = 0.75 + rand() * 0.35;
    ctx.fillStyle = `rgba(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0},${a})`;
    ctx.fillRect(x, 0, 1, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
