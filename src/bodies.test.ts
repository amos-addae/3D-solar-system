import { describe, expect, it } from "vitest";
import { PLANETS } from "./planets";
import { MOONS } from "./moons";
import { SUN, allBodyNames, findBody, moonBarOwner, moonCount, moonsFor } from "./bodies";

const HEX = /^#[0-9a-fA-F]{3,8}$/;
const planet = (name: string) => PLANETS.find((p) => p.name === name)!;

describe("planetary data", () => {
  it("describes eight planets with unique names", () => {
    expect(PLANETS).toHaveLength(8);
    expect(new Set(PLANETS.map((p) => p.name)).size).toBe(8);
  });

  it("ships the nineteen moons documented in the README", () => {
    expect(MOONS).toHaveLength(19);
    expect(new Set(MOONS.map((m) => m.name)).size).toBe(19);
  });

  it("never reuses a name across the Sun, planets and moons", () => {
    const names = allBodyNames();
    expect(new Set(names).size).toBe(names.length);
  });

  it("points every moon at a real planet", () => {
    for (const moon of MOONS) {
      expect(planet(moon.parent), `${moon.name} orbits unknown planet ${moon.parent}`).toBeDefined();
    }
  });

  it("keeps every moon clear of its planet's surface", () => {
    for (const moon of MOONS) {
      expect(moon.distance, `${moon.name} is inside ${moon.parent}`).toBeGreaterThan(planet(moon.parent).radius);
    }
  });

  it("keeps rings outside the planet and in the right order", () => {
    for (const p of PLANETS.filter((x) => x.ring)) {
      expect(p.ring!.inner, `${p.name} ring inner`).toBeGreaterThan(p.radius);
      expect(p.ring!.outer, `${p.name} ring outer`).toBeGreaterThan(p.ring!.inner);
      expect(p.ring!.color).toMatch(HEX);
      if (p.ring!.opacity !== undefined) {
        expect(p.ring!.opacity).toBeGreaterThan(0);
        expect(p.ring!.opacity).toBeLessThanOrEqual(1);
      }
    }
  });

  it("gives every planet a usable palette and swatch", () => {
    for (const p of PLANETS) {
      expect(p.colors.length, `${p.name} palette`).toBeGreaterThanOrEqual(2);
      for (const c of p.colors) expect(c, `${p.name} colour ${c}`).toMatch(HEX);
      expect(p.swatch, `${p.name} swatch`).toMatch(HEX);
    }
  });

  it("uses only positive orbital periods and radii", () => {
    for (const p of PLANETS) {
      expect(p.period).toBeGreaterThan(0);
      expect(p.radius).toBeGreaterThan(0);
      expect(p.distance).toBeGreaterThan(p.radius);
    }
    for (const m of MOONS) {
      expect(m.period).not.toBe(0);
      expect(m.radius).toBeGreaterThan(0);
      expect(m.color).toMatch(HEX);
    }
  });

  it("gives every planet exactly one surface style", () => {
    const styles = new Set(PLANETS.map((p) => p.style));
    for (const s of styles) {
      expect(["rocky", "bands", "clouds", "smooth", "earth"]).toContain(s);
    }
    // Only Earth uses the bespoke Earth algorithm, and only Jupiter has a storm.
    expect(PLANETS.filter((p) => p.style === "earth").map((p) => p.name)).toEqual(["Earth"]);
    expect(PLANETS.filter((p) => p.storm).map((p) => p.name)).toEqual(["Jupiter"]);
  });

  it("keeps texture parameters in their documented ranges", () => {
    for (const p of PLANETS) {
      if (p.bands !== undefined) expect(p.bands).toBeGreaterThan(0);
      if (p.craters !== undefined) expect(p.craters).toBeGreaterThanOrEqual(0);
      if (p.storm) {
        expect(p.storm.u).toBeGreaterThanOrEqual(0);
        expect(p.storm.u).toBeLessThanOrEqual(1);
        expect(p.storm.v).toBeGreaterThanOrEqual(0);
        expect(p.storm.v).toBeLessThanOrEqual(1);
        expect(p.storm.radius).toBeGreaterThan(0);
        expect(p.storm.radius).toBeLessThan(0.5);
      }
    }
  });

  it("gives every planet facts and the three info-card rows", () => {
    for (const p of PLANETS) {
      expect(p.facts.length).toBeGreaterThan(20);
      expect(p.diameter).toMatch(/\d/);
      expect(p.dayLength).toMatch(/\d/);
      expect(p.yearLength).toMatch(/\d/);
    }
    for (const m of MOONS) {
      expect(m.facts.length).toBeGreaterThan(20);
      expect(m.diameter).toMatch(/\d/);
      expect(m.orbitalPeriod).toMatch(/\d/);
    }
  });
});

describe("findBody", () => {
  it("resolves the Sun, every planet and every moon", () => {
    expect(findBody("Sun")?.kind).toBe("star");
    for (const p of PLANETS) expect(findBody(p.name)?.kind).toBe("planet");
    for (const m of MOONS) expect(findBody(m.name)?.kind).toBe("moon");
  });

  it("returns null for empty or unknown names", () => {
    expect(findBody(null)).toBeNull();
    expect(findBody("")).toBeNull();
    expect(findBody("Vulcan")).toBeNull();
  });

  it("builds three info rows for every body", () => {
    for (const name of allBodyNames()) {
      const body = findBody(name)!;
      expect(body.rows).toHaveLength(3);
      expect(body.facts.length).toBeGreaterThan(20);
      expect(body.color).toMatch(HEX);
    }
  });

  it("attaches planets' moons and never moons' moons", () => {
    expect(findBody("Saturn")!.moons).toHaveLength(moonCount("Saturn"));
    expect(findBody("Titan")!.moons).toHaveLength(0);
    expect(findBody("Sun")!.moons).toHaveLength(0);
  });

  it("records the parent planet for moons", () => {
    expect(findBody("Triton")!.parent).toBe("Neptune");
    expect(findBody("Earth")!.parent).toBeUndefined();
  });

  it("gives the Sun its own colour and no moons", () => {
    expect(findBody(SUN.name)!.color).toBe(SUN.color);
    expect(moonCount(SUN.name)).toBe(0);
  });
});

describe("moon bar", () => {
  it("lists a planet's moons", () => {
    expect(moonsFor("Jupiter").map((m) => m.name)).toEqual(["Io", "Europa", "Ganymede", "Callisto"]);
  });

  it("lists siblings when a moon is selected", () => {
    expect(moonsFor("Titan").map((m) => m.name)).toEqual(moonsFor("Saturn").map((m) => m.name));
    expect(moonBarOwner("Titan")).toBe("Saturn");
  });

  it("shows nothing for the Sun or for no selection", () => {
    expect(moonsFor("Sun")).toEqual([]);
    expect(moonsFor(null)).toEqual([]);
    expect(moonBarOwner(null)).toBeNull();
    expect(moonBarOwner("Sun")).toBeNull();
  });

  it("never shows a moon bar for a moonless planet", () => {
    expect(moonsFor("Mercury")).toEqual([]);
  });
});
