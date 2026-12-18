<img width="1119" height="832" alt="image" src="https://github.com/user-attachments/assets/69e15c19-17b6-4817-924c-d4a6c9763c32" />

# 3D Solar System

An interactive 3D solar system built with **Three.js**, **React**, and **TypeScript**, featuring a glowing Sun, all eight planets with axial tilts and rings, and 19 major moons with procedural textures.

![3D Solar System Preview](screenshot.png)

## Features

- **Interactive 3D Scene:** Drag to rotate, scroll or pinch to zoom, and toggle slow auto-spin.
- **8 Planets & Rings:** Mercury through Neptune with custom axial tilts, orbital speeds, and planetary rings for Saturn and Uranus.
- **19 Major Moons:**
  - **Earth:** Moon
  - **Mars:** Phobos, Deimos
  - **Jupiter:** Io, Europa, Ganymede, Callisto
  - **Saturn:** Enceladus, Tethys, Rhea, Titan, Iapetus
  - **Uranus:** Miranda, Ariel, Umbriel, Titania, Oberon
  - **Neptune:** Proteus, Triton *(retrograde orbit on a steep tilt)*
- **Procedural Textures:** Planet and cratered moon textures are generated directly in code (`src/textures.ts`) with no external image files required.
- **Click-to-Focus & Info Cards:** Click any planet, moon, label, or bottom navigation button to smoothly zoom in and view facts (diameter, day length, orbital period, and parent planet). Clicking a planet also reveals its moon orbit lines, labels, and moon selector bar.
- **Controls:**
  - Speed slider (`0×` to `5×`) and Pause/Play button
  - Toggle buttons for **Orbits**, **Labels**, and **Auto-spin**
  - **⟲ Overview** button to reset the camera to the full solar system view

> *Note: Sizes, distances, and orbital speeds are scaled for visual clarity and readability rather than true astronomical scale.*

## Project Structure

```text
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── App.tsx        # UI controls, info cards, and planet/moon navigation
    ├── scene.ts       # Three.js scene, camera controls, orbits, and lighting
    ├── planets.ts     # Planetary data, tilts, and orbital parameters
    ├── moons.ts       # Data for the 19 major moons
    └── textures.ts    # Procedural canvas textures for planets and moons

```

## Getting Started

1. Clone the repository:
```bash
git clone [https://github.com/amos-addae/3D-solar-system.git](https://github.com/amos-addae/3D-solar-system.git)

```


2. Navigate into the project directory:
```bash
cd 3D-solar-system

```


3. Install dependencies:
```bash
npm install

```


4. Start the development server:
```bash
npm run dev

```


5. Build for production:
```bash
npm run build

```



## Tech Stack

* [Three.js](https://threejs.org/)
* React & TypeScript
* Vite

```

*(Tip: Keep your existing image link in `README.md` if you already uploaded the screenshot via GitHub's attachment URL rather than a local `screenshot.png` file in the repo root.)*

```
