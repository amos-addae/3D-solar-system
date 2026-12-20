/**
 * Planetary data.
 *
 * Every visual behaviour (which texture algorithm runs, how many craters are
 * stamped, ring opacity, whether moons follow the planet's tilt) is described
 * here as data. `src/textures.ts` and `src/scene.ts` read these fields instead
 * of comparing planet names, so adding or renaming a body cannot silently
 * change how something renders.
 */

/** Which texture algorithm `makePlanetTexture` runs for this body. */
export type SurfaceStyle = "rocky" | "bands" | "clouds" | "smooth" | "earth";

/** The Great Red Spot — position and size as fractions of the texture canvas. */
export interface Storm {
  /** Horizontal centre, 0-1 across the map. */
  u: number;
  /** Vertical centre, 0-1 down the map. */
  v: number;
  /** Radius as a fraction of the canvas width. */
  radius: number;
}

export interface RingData {
  /** Inner radius, in scene units. Must be greater than the planet radius. */
  inner: number;
  /** Outer radius, in scene units. */
  outer: number;
  /** Base colour of the ring particles. */
  color: string;
  /** Opacity of the ring mesh, 0-1. Defaults to 0.6. */
  opacity?: number;
}

export interface PlanetData {
  name: string;
  radius: number; // visual radius
  distance: number; // visual orbit radius
  period: number; // orbital period in earth years
  spin: number; // rotation speed multiplier (negative = retrograde)
  tilt: number; // axial tilt in degrees
  colors: string[]; // palette for the procedural texture
  style: SurfaceStyle;

  /** Swatch colour used by the UI for this body's dot. */
  swatch: string;

  // Optional texture parameters. Absent means "not applicable".
  /** Band count for the "bands" style. Defaults to 9. */
  bands?: number;
  /** Crater count for the "rocky" style. Defaults to 0. */
  craters?: number;
  /** Draw bright polar caps (Mars). */
  polarCaps?: boolean;
  /** Draw a storm oval (Jupiter's Great Red Spot). */
  storm?: Storm;
  /** Composite an extra cloud layer over the surface (Earth). */
  clouds?: boolean;

  /** Moons orbit in the planet's tilted plane rather than the ecliptic. */
  moonPlaneTilt?: boolean;
  ring?: RingData;

  facts: string;
  diameter: string;
  dayLength: string;
  yearLength: string;
}

export const PLANETS: PlanetData[] = [
  {
    name: "Mercury", radius: 0.6, distance: 10, period: 0.24, spin: 0.4, tilt: 0,
    colors: ["#8c8c8c", "#a9a39b", "#6f6b66"], style: "rocky", swatch: "#9a958e",
    craters: 140,
    facts: "The smallest planet and the closest to the Sun. Its surface is covered in craters like our Moon.",
    diameter: "4,879 km", dayLength: "59 Earth days", yearLength: "88 days",
  },
  {
    name: "Venus", radius: 1.0, distance: 14, period: 0.62, spin: -0.2, tilt: 177,
    colors: ["#e8c98a", "#d6a85c", "#f1deb0"], style: "clouds", swatch: "#e0b970",
    facts: "Wrapped in thick clouds of sulfuric acid, Venus is the hottest planet and spins backwards.",
    diameter: "12,104 km", dayLength: "243 Earth days", yearLength: "225 days",
  },
  {
    name: "Earth", radius: 1.1, distance: 19, period: 1, spin: 3, tilt: 23.4,
    colors: ["#1f5fa8", "#2e8b57", "#e8f0f5"], style: "earth", swatch: "#2f78c4",
    clouds: true,
    facts: "Our home — the only known world with life, liquid oceans and a protective atmosphere.",
    diameter: "12,742 km", dayLength: "24 hours", yearLength: "365 days",
  },
  {
    name: "Mars", radius: 0.8, distance: 24, period: 1.88, spin: 2.9, tilt: 25,
    colors: ["#b5502d", "#c9683f", "#8a3a20"], style: "rocky", swatch: "#c0573a",
    craters: 60, polarCaps: true,
    facts: "The Red Planet is home to Olympus Mons, the tallest volcano in the solar system.",
    diameter: "6,779 km", dayLength: "24.6 hours", yearLength: "687 days",
  },
  {
    name: "Jupiter", radius: 3.4, distance: 33, period: 11.86, spin: 7, tilt: 3,
    colors: ["#c9a27a", "#e8d5b5", "#a6704a", "#f2e6d0"], style: "bands", swatch: "#d3aa80",
    bands: 14, storm: { u: 0.3, v: 0.62, radius: 0.047 }, moonPlaneTilt: true,
    facts: "A gas giant more massive than all other planets combined, with a storm (the Great Red Spot) wider than Earth.",
    diameter: "139,820 km", dayLength: "10 hours", yearLength: "11.9 years",
  },
  {
    name: "Saturn", radius: 2.9, distance: 44, period: 29.45, spin: 6.5, tilt: 26.7,
    colors: ["#e3cf9c", "#cdb77d", "#f0e2b8"], style: "bands", swatch: "#e3cf9c",
    ring: { inner: 3.6, outer: 6.2, color: "#d8c79a", opacity: 0.95 },
    moonPlaneTilt: true,
    facts: "Famous for its spectacular rings made of ice and rock. It's less dense than water.",
    diameter: "116,460 km", dayLength: "10.7 hours", yearLength: "29.5 years",
  },
  {
    name: "Uranus", radius: 2.0, distance: 54, period: 84, spin: -4, tilt: 97.8,
    colors: ["#9fdfe3", "#86d0d6", "#b7eef0"], style: "smooth", swatch: "#9fdfe3",
    ring: { inner: 2.7, outer: 3.3, color: "#a9d7db", opacity: 0.45 },
    moonPlaneTilt: true,
    facts: "An ice giant that rotates on its side, orbiting the Sun like a rolling ball.",
    diameter: "50,724 km", dayLength: "17 hours", yearLength: "84 years",
  },
  {
    name: "Neptune", radius: 1.9, distance: 63, period: 164.8, spin: 4, tilt: 28,
    colors: ["#3558d6", "#2a45b0", "#5a7df0"], style: "bands", swatch: "#3f62dc",
    facts: "The windiest planet, with supersonic storms — and the farthest from the Sun.",
    diameter: "49,244 km", dayLength: "16 hours", yearLength: "165 years",
  },
];
