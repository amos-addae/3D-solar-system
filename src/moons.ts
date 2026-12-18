export interface MoonData {
  name: string;
  parent: string;
  radius: number; // visual radius
  distance: number; // visual orbit radius from parent centre
  period: number; // orbital period in Earth days (negative = retrograde)
  inclination: number; // degrees relative to the parent's moon plane
  color: string;
  facts: string;
  diameter: string;
  orbitalPeriod: string;
}

export const MOONS: MoonData[] = [
  {
    name: "Moon", parent: "Earth", radius: 0.3, distance: 2.4, period: 27.3, inclination: 5, color: "#b5b5b5",
    facts: "Earth's only natural satellite. It's tidally locked, always showing us the same face, and drives our ocean tides.",
    diameter: "3,474 km", orbitalPeriod: "27.3 days",
  },
  {
    name: "Phobos", parent: "Mars", radius: 0.13, distance: 1.5, period: 0.32, inclination: 1, color: "#8a7f76",
    facts: "A lumpy, cratered moon that orbits so close to Mars it circles the planet three times a day.",
    diameter: "22 km", orbitalPeriod: "7.7 hours",
  },
  {
    name: "Deimos", parent: "Mars", radius: 0.1, distance: 2.1, period: 1.26, inclination: 2, color: "#a39686",
    facts: "The smaller, outer moon of Mars. Its smooth surface is blanketed in fine dust.",
    diameter: "12 km", orbitalPeriod: "30.3 hours",
  },
  {
    name: "Io", parent: "Jupiter", radius: 0.36, distance: 5.2, period: 1.77, inclination: 0, color: "#e8d36a",
    facts: "The most volcanically active body in the solar system, with hundreds of erupting volcanoes.",
    diameter: "3,643 km", orbitalPeriod: "1.8 days",
  },
  {
    name: "Europa", parent: "Jupiter", radius: 0.31, distance: 6.3, period: 3.55, inclination: 0.5, color: "#d9cdb8",
    facts: "An icy shell hides a global ocean with more water than all of Earth's — a top candidate for life.",
    diameter: "3,122 km", orbitalPeriod: "3.6 days",
  },
  {
    name: "Ganymede", parent: "Jupiter", radius: 0.52, distance: 7.6, period: 7.15, inclination: 0.2, color: "#9c9486",
    facts: "The largest moon in the solar system — bigger than Mercury — and the only moon with its own magnetic field.",
    diameter: "5,268 km", orbitalPeriod: "7.2 days",
  },
  {
    name: "Callisto", parent: "Jupiter", radius: 0.47, distance: 9.0, period: 16.7, inclination: 0.3, color: "#6b5f55",
    facts: "One of the most heavily cratered surfaces known, ancient and little changed for billions of years.",
    diameter: "4,821 km", orbitalPeriod: "16.7 days",
  },
  {
    name: "Enceladus", parent: "Saturn", radius: 0.2, distance: 7.0, period: 1.37, inclination: 0, color: "#f2f6f8",
    facts: "Bright white and icy, it shoots geysers of water vapor from its south pole into space.",
    diameter: "504 km", orbitalPeriod: "1.4 days",
  },
  {
    name: "Tethys", parent: "Saturn", radius: 0.26, distance: 8.0, period: 1.89, inclination: 1, color: "#e4e2dc",
    facts: "Mostly water ice, with a giant canyon system, Ithaca Chasma, running most of the way around it.",
    diameter: "1,062 km", orbitalPeriod: "1.9 days",
  },
  {
    name: "Rhea", parent: "Saturn", radius: 0.32, distance: 9.2, period: 4.52, inclination: 0.5, color: "#cfcac2",
    facts: "Saturn's second-largest moon, an icy world covered in bright craters.",
    diameter: "1,527 km", orbitalPeriod: "4.5 days",
  },
  {
    name: "Titan", parent: "Saturn", radius: 0.58, distance: 11.0, period: 15.9, inclination: 0.3, color: "#d9a441",
    facts: "The only moon with a thick atmosphere, and the only other world with stable lakes — of liquid methane.",
    diameter: "5,150 km", orbitalPeriod: "15.9 days",
  },
  {
    name: "Iapetus", parent: "Saturn", radius: 0.32, distance: 14.0, period: 79.3, inclination: 8, color: "#8d8478",
    facts: "Two-faced: one hemisphere is dark as coal, the other bright as snow.",
    diameter: "1,469 km", orbitalPeriod: "79 days",
  },
  {
    name: "Miranda", parent: "Uranus", radius: 0.2, distance: 4.1, period: 1.41, inclination: 4, color: "#b9b6b0",
    facts: "A patchwork world with towering cliffs up to 20 km high — the tallest known in the solar system.",
    diameter: "472 km", orbitalPeriod: "1.4 days",
  },
  {
    name: "Ariel", parent: "Uranus", radius: 0.3, distance: 4.9, period: 2.52, inclination: 0, color: "#c4c0b8",
    facts: "The brightest of Uranus's moons, with deep canyons and smooth, young-looking plains.",
    diameter: "1,158 km", orbitalPeriod: "2.5 days",
  },
  {
    name: "Umbriel", parent: "Uranus", radius: 0.3, distance: 5.7, period: 4.14, inclination: 0, color: "#6e6b67",
    facts: "The darkest of the large Uranian moons, with an ancient, heavily cratered surface.",
    diameter: "1,169 km", orbitalPeriod: "4.1 days",
  },
  {
    name: "Titania", parent: "Uranus", radius: 0.38, distance: 6.6, period: 8.71, inclination: 0, color: "#a8a199",
    facts: "The largest moon of Uranus, marked by huge fault valleys and craters.",
    diameter: "1,577 km", orbitalPeriod: "8.7 days",
  },
  {
    name: "Oberon", parent: "Uranus", radius: 0.36, distance: 7.5, period: 13.5, inclination: 0, color: "#8f857b",
    facts: "The outermost large moon of Uranus, old and pocked with bright-rayed craters.",
    diameter: "1,523 km", orbitalPeriod: "13.5 days",
  },
  {
    name: "Proteus", parent: "Neptune", radius: 0.22, distance: 3.2, period: 1.12, inclination: 1, color: "#7d7a78",
    facts: "A dark, boxy moon — about as large as a body can be without gravity pulling it round.",
    diameter: "420 km", orbitalPeriod: "26.9 hours",
  },
  {
    name: "Triton", parent: "Neptune", radius: 0.46, distance: 5.2, period: -5.88, inclination: 40, color: "#d8c9c4",
    facts: "Orbits backwards — likely a captured Kuiper Belt object. Nitrogen geysers erupt across its frozen surface.",
    diameter: "2,707 km", orbitalPeriod: "5.9 days (retrograde)",
  },
];
