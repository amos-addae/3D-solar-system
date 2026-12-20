/**
 * A single, uniform view of every body in the system.
 *
 * The UI used to branch on "is this the Sun / a moon / a planet" and cast
 * between three different data shapes. Everything now goes through
 * `findBody`, which returns one normalised shape with the info-card rows
 * already built, so `App.tsx` stays declarative and the mapping is unit tested.
 */
import { PLANETS, type PlanetData } from "./planets";
import { MOONS, type MoonData } from "./moons";

export type BodyKind = "star" | "planet" | "moon";

export interface SunData {
  name: string;
  color: string;
  facts: string;
  diameter: string;
  dayLength: string;
  yearLength: string;
}

export const SUN: SunData = {
  name: "Sun",
  color: "#ffb02e",
  facts: "A G-type star containing 99.8% of the solar system's mass. Its core reaches 15 million °C.",
  diameter: "1,391,000 km",
  dayLength: "~25 Earth days",
  yearLength: "230M years / galaxy orbit",
};

export interface BodyInfo {
  name: string;
  kind: BodyKind;
  /** Colour of the dot shown next to this body's name in the UI. */
  color: string;
  facts: string;
  /** Label/value pairs for the info card. */
  rows: [string, string][];
  /** Moons belonging to this body (planets only, empty otherwise). */
  moons: MoonData[];
  /** For moons: the name of the planet they orbit. */
  parent?: string;
}

const planetInfo = (p: PlanetData): BodyInfo => ({
  name: p.name,
  kind: "planet",
  color: p.swatch,
  facts: p.facts,
  rows: [
    ["Diameter", p.diameter],
    ["Day length", p.dayLength],
    ["Year", p.yearLength],
  ],
  moons: MOONS.filter((m) => m.parent === p.name),
});

const moonInfo = (m: MoonData): BodyInfo => ({
  name: m.name,
  kind: "moon",
  color: m.color,
  facts: m.facts,
  rows: [
    ["Diameter", m.diameter],
    ["Orbits", m.parent],
    ["Orbital period", m.orbitalPeriod],
  ],
  moons: [],
  parent: m.parent,
});

const sunInfo = (): BodyInfo => ({
  name: SUN.name,
  kind: "star",
  color: SUN.color,
  facts: SUN.facts,
  rows: [
    ["Diameter", SUN.diameter],
    ["Day length", SUN.dayLength],
    ["Year", SUN.yearLength],
  ],
  moons: [],
});

/** Resolves any body name (star, planet or moon). Returns null for null/unknown. */
export function findBody(name: string | null | undefined): BodyInfo | null {
  if (!name) return null;
  if (name === SUN.name) return sunInfo();
  const planet = PLANETS.find((p) => p.name === name);
  if (planet) return planetInfo(planet);
  const moon = MOONS.find((m) => m.name === name);
  if (moon) return moonInfo(moon);
  return null;
}

/** Number of moons rendered for a planet. */
export function moonCount(planetName: string): number {
  return MOONS.filter((m) => m.parent === planetName).length;
}

/**
 * The planet whose moon bar the UI should show for a selection: the planet
 * itself when a planet is selected, or the parent when a moon is selected.
 */
export function moonBarOwner(selected: string | null): string | null {
  const body = findBody(selected);
  if (!body) return null;
  if (body.kind === "moon") return body.parent ?? null;
  return body.kind === "planet" ? body.name : null;
}

/** Moons to offer in the moon bar for the current selection. */
export function moonsFor(selected: string | null): MoonData[] {
  const owner = moonBarOwner(selected);
  return owner ? MOONS.filter((m) => m.parent === owner) : [];
}

/** Every selectable body name, in navigation order. */
export function allBodyNames(): string[] {
  return [SUN.name, ...PLANETS.map((p) => p.name), ...MOONS.map((m) => m.name)];
}
