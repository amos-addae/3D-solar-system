import { describe, expect, it } from "vitest";
import { advanceAngle, moonAngularSpeed, orbitXZ, planetAngularSpeed, wrapAngle } from "./orbits";

const TWO_PI = Math.PI * 2;

describe("planetAngularSpeed", () => {
  it("is positive and slows down with longer periods", () => {
    const mercury = planetAngularSpeed(0.24);
    const earth = planetAngularSpeed(1);
    const neptune = planetAngularSpeed(164.8);
    expect(mercury).toBeGreaterThan(earth);
    expect(earth).toBeGreaterThan(neptune);
    expect(neptune).toBeGreaterThan(0);
  });

  it("rejects non-positive or non-finite periods", () => {
    expect(() => planetAngularSpeed(0)).toThrow();
    expect(() => planetAngularSpeed(-1)).toThrow();
    expect(() => planetAngularSpeed(Number.NaN)).toThrow();
    expect(() => planetAngularSpeed(Number.POSITIVE_INFINITY)).toThrow();
  });
});

describe("moonAngularSpeed", () => {
  it("keeps retrograde orbits retrograde", () => {
    expect(moonAngularSpeed(-5.88)).toBeLessThan(0);
    expect(moonAngularSpeed(5.88)).toBeGreaterThan(0);
  });

  it("caps the fastest moons", () => {
    expect(moonAngularSpeed(0.32)).toBe(5);
  });

  it("moves shorter-period moons faster", () => {
    expect(moonAngularSpeed(1.77)).toBeGreaterThan(moonAngularSpeed(16.7));
  });

  it("rejects a zero or non-finite period", () => {
    expect(() => moonAngularSpeed(0)).toThrow();
    expect(() => moonAngularSpeed(Number.NaN)).toThrow();
  });
});

describe("wrapAngle", () => {
  it("keeps angles inside [0, 2π)", () => {
    for (const a of [0, 1, TWO_PI, -0.5, -TWO_PI * 3, TWO_PI * 10 + 0.25]) {
      const w = wrapAngle(a);
      expect(w).toBeGreaterThanOrEqual(0);
      expect(w).toBeLessThan(TWO_PI);
    }
  });
});

describe("advanceAngle", () => {
  it("does not move when paused", () => {
    expect(advanceAngle(1, 2, 0, 0.016)).toBe(1);
  });

  it("does not move when no time passes", () => {
    expect(advanceAngle(1, 2, 1, 0)).toBe(1);
  });

  it("advances and stays bounded over many frames", () => {
    let angle = 0;
    const first = advanceAngle(angle, 1, 1, 1);
    expect(first).toBeGreaterThan(0);
    for (let i = 0; i < 10000; i++) angle = advanceAngle(angle, planetAngularSpeed(0.24), 5, 0.1);
    expect(angle).toBeGreaterThanOrEqual(0);
    expect(angle).toBeLessThan(TWO_PI);
  });
});

describe("orbitXZ", () => {
  it("stays on the orbit radius", () => {
    for (const a of [0, 0.5, 2, 4]) {
      const [x, z] = orbitXZ(a, 12);
      expect(Math.hypot(x, z)).toBeCloseTo(12, 6);
    }
  });

  it("starts on the +x axis", () => {
    const [x, z] = orbitXZ(0, 8);
    expect(x).toBeCloseTo(8, 6);
    expect(z).toBeCloseTo(0, 6);
  });
});
