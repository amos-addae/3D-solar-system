# 3D Solar System

An interactive 3D solar system built with **Three.js**, **React** and **TypeScript**: a glowing Sun, all eight planets with axial tilts and rings, and 19 major moons — every surface generated procedurally at runtime, with no image assets.

**[Live demo →](https://amos-addae.github.io/3D-solar-system/)**

<img width="1119" height="832" alt="The 3D solar system view: the Sun in the centre with planets and orbit lines, an info card for Saturn on the right, and the body picker along the bottom" src="https://github.com/user-attachments/assets/69e15c19-17b6-4817-924c-d4a6c9763c32" />

## Features

- **Interactive 3D scene** — drag to orbit, scroll or pinch to zoom, optional slow auto-spin.
- **8 planets with rings** — Mercury through Neptune, with per-planet axial tilt, spin direction, orbital speed, and rings for Saturn and Uranus.
- **19 major moons** — Moon (Earth); Phobos, Deimos (Mars); Io, Europa, Ganymede, Callisto (Jupiter); Enceladus, Tethys, Rhea, Titan, Iapetus (Saturn); Miranda, Ariel, Umbriel, Titania, Oberon (Uranus); Proteus, Triton (Neptune, retrograde on a steep tilt).
- **Procedural textures** — planet and cratered moon surfaces are generated in code (`src/textures.ts`), including Earth's continents and clouds, Jupiter's bands and Great Red Spot, and Mars's polar caps.
- **Click to focus** — click any body, its label, or its ring to fly to it and read facts (diameter, day length, orbital period, parent planet). Focusing a planet reveals its moons, their orbit lines and labels.
- **Controls** — speed slider (0×–5×), pause/play, and toggles for **Orbits**, **Labels** and **Auto-spin**.
- **Keyboard and screen-reader friendly** — body labels are real buttons, the controls expose `aria-pressed`, and **Esc** returns to the overview.
- **Respects `prefers-reduced-motion`** — auto-spin starts off when the OS asks for reduced motion.

> Sizes, distances and orbital speeds are compressed for readability rather than being to true astronomical scale. The exact compression lives in `src/orbits.ts` and `src/planets.ts`.

## Tech stack

- [Three.js](https://threejs.org/) for WebGL rendering (including `OrbitControls` and `CSS2DRenderer`)
- React 19 + TypeScript
- Vite 7 with Tailwind CSS 4
- Vitest for unit tests

## Requirements

- **Node.js `^20.19` or `>=22.12`** (required by Vite 7). The repo ships an `.nvmrc` pinning version 22 — run `nvm use` if you use nvm.
- A **WebGL-capable browser**. If WebGL is unavailable the app shows an explanatory message instead of a blank screen.

## Getting started

```bash
git clone https://github.com/amos-addae/3D-solar-system.git
cd 3D-solar-system
npm ci
npm run dev
```

Open the URL printed by Vite (by default `http://localhost:5173/3D-solar-system/`).

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Typecheck, then build to `dist/` as a single self-contained `index.html` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Run the unit test suite once |
| `npm run test:watch` | Run tests in watch mode |

## Project structure

```text
├── index.html                  # Document shell: meta tags, inline favicon, noscript fallback
├── src/
│   ├── main.tsx                # React entry point
│   ├── App.tsx                 # UI: info card, navigation, controls, loading and error states
│   ├── scene.ts                # Three.js scene: renderer, camera, bodies, picking, lifecycle
│   ├── planets.ts              # Planet data, incl. texture and ring parameters
│   ├── moons.ts                # Moon data
│   ├── bodies.ts               # Uniform view over Sun/planets/moons for the UI
│   ├── orbits.ts               # Pure orbital-speed and position maths
│   ├── textures.ts             # Procedural canvas textures
│   ├── rng.ts                  # Seeded PRNG (deterministic scenes)
│   ├── index.css               # Tailwind import plus label, spinner and reduced-motion styles
│   └── *.test.ts / *.test.tsx  # Unit tests (data, orbit maths, textures, scene + UI)
├── .github/workflows/          # ci.yml (typecheck/test/build) and deploy.yml (GitHub Pages)
└── vite.config.ts
```

## How it works

**Orbital motion.** Real periods span 88 days to 165 years. `src/orbits.ts` compresses that range with a power curve so every body visibly moves while preserving the *ordering* of the periods and the direction of travel — Triton's negative period keeps its retrograde orbit. All of it is pure functions, unit tested, and frame-rate independent; angles are wrapped to `[0, 2π)` so long sessions cannot accumulate float error.

**Textures.** `src/textures.ts` draws each surface into a canvas with seeded fBm noise, then wraps it in a `CanvasTexture`. Two details worth knowing:

- The palette is read with `THREE.LinearSRGBColorSpace` so the bytes written to the canvas match the authored hex colour. `THREE.Color` normally stores linear values, and writing those into an sRGB-tagged texture applies gamma twice — this is covered by a regression test.
- Generation costs roughly half a second of CPU in total, so it is sliced across frames (`scene.ts` pumps one texture job per frame within a small time budget) while a progress indicator is shown. The scene is interactive during that time.

**Labels.** Body labels are `CSS2DObject`s, so their visibility is controlled through `object.visible` — `CSS2DRenderer` rewrites each element's `display` every frame from that flag.

**State.** React owns the UI settings; `App.tsx` pushes each one into the scene through the `SceneApi` (see the `useEffect` block). The scene never keeps a second copy that could drift out of sync.

**Determinism.** The star field, initial orbital angles and all texture noise derive from a seed, so reloads look identical and tests are reproducible.

## Adding a planet or a moon

No rendering code needs to change — appearance comes from data, not from names.

To add a **moon**, append an entry to `MOONS` in `src/moons.ts` with its `parent` planet. It appears in the scene, the labels and the moon bar automatically.

To add a **planet**, append an entry to `PLANETS` in `src/planets.ts`. Required fields: `name`, `radius`, `distance`, `period` (Earth years), `spin`, `tilt`, `colors`, `style`, `swatch`, and the three fact strings. Optional fields control the surface and rings:

| Field | Effect |
| --- | --- |
| `style` | `"rocky"`, `"bands"`, `"clouds"`, `"smooth"` or `"earth"` texture algorithm |
| `bands` | Number of cloud bands for the `"bands"` style (default 9) |
| `craters` | Number of craters stamped for the `"rocky"` style |
| `polarCaps` | Bright caps at both poles |
| `storm` | Oval storm (position and size, as fractions of the texture) |
| `clouds` | Composite an extra cloud layer over the surface |
| `ring` | `{ inner, outer, color, opacity }` — the mesh is clickable |
| `moonPlaneTilt` | Moons orbit in the planet's tilted plane instead of the ecliptic |

Then run `npm test`: the data tests enforce the invariants that are easy to get wrong — unique names, a real parent for every moon, moons outside their planet's surface, rings outside the planet with `inner < outer`, valid palettes and fact strings.

## Testing

```bash
npm test
```

Coverage is deliberately aimed at logic rather than pixels:

- **Data invariants** (`bodies.test.ts`) — every moon points at a real planet and stays outside it, rings are ordered and outside the surface, names are unique, palettes and facts are present, and the UI body model resolves every name.
- **Orbit maths** (`orbits.test.ts`) — speed ordering and direction, retrograde handling, angle wrapping, position on the orbit circle, and rejection of invalid periods.
- **Textures** (`textures.test.ts`) — the sRGB colour-space regression, palette clamping, and seeded-noise determinism and range.
- **Scene lifecycle** (`scene.test.ts`) — mounts with a stubbed GPU and a fake DOM: labels appear and hide, click-to-focus works, textures finish and report progress to 1, and `dispose()` stops the loop and leaves no DOM behind.

CI (`.github/workflows/ci.yml`) runs typecheck, tests and build on every push to `main` and every pull request.

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which runs the tests, builds, and publishes `dist/` to GitHub Pages. Documentation-only changes are skipped.

The build inlines all JS and CSS into a single ~800 kB HTML file (roughly 215 kB gzipped), so the app is a portable file, at the cost of HTTP caching and code splitting.

`vite.config.ts` uses `base: "/3D-solar-system/"` to match the project-page URL. For a fork, a renamed repo or a custom domain, override it:

```bash
VITE_BASE=/ npm run build
```

## Accessibility

- Every body label is a `<button>`, reachable with Tab and announced with a descriptive `aria-label`; hidden labels are removed from the tab order.
- The bottom navigation mirrors every selectable body, with `aria-pressed` state.
- **Esc** closes the info card and returns to the overview.
- The canvas carries a descriptive `role`/`aria-label`, and a `<noscript>` fallback explains when JavaScript is off.
- Auto-spin is off by default when the OS requests reduced motion, and the loading spinner stops animating.

## Contributing

Issues and pull requests are welcome. Before opening a PR:

```bash
npm run typecheck && npm test
```

CI runs the same checks, plus a production build.

## License

[MIT](LICENSE) © 2026 Amos Addae
