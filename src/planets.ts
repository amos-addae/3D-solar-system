export interface PlanetData {
  name: string;
  radius: number; // visual radius
  distance: number; // visual orbit radius
  period: number; // orbital period in earth years
  spin: number; // rotation speed multiplier
  tilt: number; // axial tilt in degrees
  colors: string[]; // palette for procedural texture
  style: "rocky" | "bands" | "clouds" | "smooth";
  ring?: { inner: number; outer: number; color: string };
  facts: string;
  diameter: string;
  dayLength: string;
  yearLength: string;
}

export const PLANETS: PlanetData[] = [
  {
    name: "Mercury", radius: 0.6, distance: 10, period: 0.24, spin: 0.4, tilt: 0,
    colors: ["#8c8c8c", "#a9a39b", "#6f6b66"], style: "rocky",
    facts: "The smallest planet and the closest to the Sun. Its surface is covered in craters like our Moon.",
    diameter: "4,879 km", dayLength: "59 Earth days", yearLength: "88 days",
  },
  {
    name: "Venus", radius: 1.0, distance: 14, period: 0.62, spin: -0.2, tilt: 177,
    colors: ["#e8c98a", "#d6a85c", "#f1deb0"], style: "clouds",
    facts: "Wrapped in thick clouds of sulfuric acid, Venus is the hottest planet and spins backwards.",
    diameter: "12,104 km", dayLength: "243 Earth days", yearLength: "225 days",
  },
  {
    name: "Earth", radius: 1.1, distance: 19, period: 1, spin: 3, tilt: 23.4,
    colors: ["#1f5fa8", "#2e8b57", "#e8f0f5"], style: "smooth",
    facts: "Our home — the only known world with life, liquid oceans and a protective atmosphere.",
    diameter: "12,742 km", dayLength: "24 hours", yearLength: "365 days",
  },
  {
    name: "Mars", radius: 0.8, distance: 24, period: 1.88, spin: 2.9, tilt: 25,
    colors: ["#b5502d", "#c9683f", "#8a3a20"], style: "rocky",
    facts: "The Red Planet is home to Olympus Mons, the tallest volcano in the solar system.",
    diameter: "6,779 km", dayLength: "24.6 hours", yearLength: "687 days",
  },
  {
    name: "Jupiter", radius: 3.4, distance: 33, period: 11.86, spin: 7, tilt: 3,
    colors: ["#c9a27a", "#e8d5b5", "#a6704a", "#f2e6d0"], style: "bands",
    facts: "A gas giant more massive than all other planets combined, with a storm (the Great Red Spot) wider than Earth.",
    diameter: "139,820 km", dayLength: "10 hours", yearLength: "11.9 years",
  },
  {
    name: "Saturn", radius: 2.9, distance: 44, period: 29.45, spin: 6.5, tilt: 26.7,
    colors: ["#e3cf9c", "#cdb77d", "#f0e2b8"], style: "bands",
    ring: { inner: 3.6, outer: 6.2, color: "#d8c79a" },
    facts: "Famous for its spectacular rings made of ice and rock. It's less dense than water.",
    diameter: "116,460 km", dayLength: "10.7 hours", yearLength: "29.5 years",
  },
  {
    name: "Uranus", radius: 2.0, distance: 54, period: 84, spin: -4, tilt: 97.8,
    colors: ["#9fdfe3", "#86d0d6", "#b7eef0"], style: "smooth",
    ring: { inner: 2.7, outer: 3.3, color: "#a9d7db" },
    facts: "An ice giant that rotates on its side, orbiting the Sun like a rolling ball.",
    diameter: "50,724 km", dayLength: "17 hours", yearLength: "84 years",
  },
  {
    name: "Neptune", radius: 1.9, distance: 63, period: 164.8, spin: 4, tilt: 28,
    colors: ["#3558d6", "#2a45b0", "#5a7df0"], style: "bands",
    facts: "The windiest planet, with supersonic storms — and the farthest from the Sun.",
    diameter: "49,244 km", dayLength: "16 hours", yearLength: "165 years",
  },
];
