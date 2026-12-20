import { describe, expect, it } from "vitest";
import { makeNoise, palette, srgbBytes } from "./textures";

describe("srgbBytes", () => {
  // Regression test: THREE.Color stores linear values, so multiplying its
  // components by 255 wrote 67 instead of 140 for #8c8c8c. Because the canvas
  // texture is tagged SRGBColorSpace, the GPU then decoded it a second time and
  // every surface rendered roughly two stops too dark.
  it("returns the authored sRGB values, not linearised ones", () => {
    expect(srgbBytes("#8c8c8c")[0]).toBeCloseTo(140, 1);
    expect(srgbBytes("#8c8c8c")[1]).toBeCloseTo(140, 1);
    expect(srgbBytes("#8c8c8c")[2]).toBeCloseTo(140, 1);
  });

  it("keeps saturated colours in the right channels", () => {
    const [r, g, b] = srgbBytes("#2f78c4");
    expect(r).toBeCloseTo(47, 1);
    expect(g).toBeCloseTo(120, 1);
    expect(b).toBeCloseTo(196, 1);
  });

  it("handles black and white exactly", () => {
    expect(srgbBytes("#000000")).toEqual([0, 0, 0]);
    expect(srgbBytes("#ffffff").map((v) => Math.round(v))).toEqual([255, 255, 255]);
  });
});

describe("palette", () => {
  const cols = [
    [0, 0, 0],
    [100, 100, 100],
    [200, 200, 200],
  ];

  it("clamps below the first stop", () => {
    expect(palette(cols, -5)).toEqual([0, 0, 0]);
  });

  it("clamps above the last stop", () => {
    const [r] = palette(cols, 5);
    expect(r).toBeGreaterThan(199);
    expect(r).toBeLessThanOrEqual(200);
  });

  it("interpolates between stops", () => {
    const [r] = palette(cols, 0.5);
    expect(r).toBeCloseTo(100, 0);
  });

  it("never returns NaN for a single-colour palette", () => {
    expect(palette([[10, 20, 30]], 0.7)).toEqual([10, 20, 30]);
  });
});

describe("makeNoise", () => {
  it("is deterministic for a given seed", () => {
    const a = makeNoise(42);
    const b = makeNoise(42);
    expect(a.fbm(0.3, 0.7, 5, 4)).toBe(b.fbm(0.3, 0.7, 5, 4));
    expect(a.rand()).toBe(b.rand());
  });

  it("produces different fields for different seeds", () => {
    const a = makeNoise(1);
    const b = makeNoise(2);
    expect(a.fbm(0.5, 0.5, 6, 4)).not.toBe(b.fbm(0.5, 0.5, 6, 4));
  });

  it("stays inside the 0-1 range", () => {
    const { fbm } = makeNoise(7);
    for (let i = 0; i < 200; i++) {
      const v = fbm(i / 200, (i * 7) % 200 / 200, 6, 5);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});
