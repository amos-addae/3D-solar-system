import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { PLANETS } from "./planets";
import { MOONS } from "./moons";
import { advanceAngle, moonAngularSpeed, orbitXZ, planetAngularSpeed } from "./orbits";
import { mulberry32 } from "./rng";
import { makeGlowTexture, makeMoonTexture, makePlanetTexture, makeRingTexture, makeSunTexture } from "./textures";

export interface SceneSettings {
  speed: number;
  paused: boolean;
  orbits: boolean;
  labels: boolean;
  autoRotate: boolean;
}

export const DEFAULT_SETTINGS: SceneSettings = {
  speed: 1,
  paused: false,
  orbits: true,
  labels: true,
  autoRotate: true,
};

export interface SceneOptions {
  /** Initial UI state, so React and the scene start from one source of truth. */
  settings?: Partial<SceneSettings>;
  onSelect?: (name: string | null) => void;
  /** Reports texture generation progress, from 0 to 1. */
  onLoadProgress?: (progress: number) => void;
  /** Seed for the star field and initial orbital angles. */
  seed?: number;
}

/** Thrown when the browser cannot create a WebGL context. */
export class WebGLUnavailableError extends Error {
  constructor(message = "Could not create a WebGL context.") {
    super(message);
    this.name = "WebGLUnavailableError";
  }
}

export interface SceneApi {
  setSpeed(v: number): void;
  setPaused(v: boolean): void;
  setOrbits(v: boolean): void;
  setLabels(v: boolean): void;
  setAutoRotate(v: boolean): void;
  focus(name: string | null): void;
  dispose(): void;
}

const SUN_RADIUS = 5;
const OVERVIEW_DISTANCE = 120;
const FOCUS_SECONDS = 1.6;
/** Main-thread budget spent generating textures per frame. */
const TEXTURE_BUDGET_MS = 14;

export function createSolarScene(container: HTMLElement, options: SceneOptions = {}): SceneApi {
  const settings: SceneSettings = { ...DEFAULT_SETTINGS, ...options.settings };
  const seed = options.seed ?? 2024;
  const onSelect = options.onSelect ?? (() => {});
  const onLoadProgress = options.onLoadProgress ?? (() => {});
  const rand = mulberry32(seed);

  let width = Math.max(1, container.clientWidth);
  let height = Math.max(1, container.clientHeight);
  let disposed = false;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  } catch {
    throw new WebGLUnavailableError(
      "This browser could not start WebGL. Try a different browser, or enable hardware acceleration."
    );
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.domElement.style.display = "block";
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute(
    "aria-label",
    "Interactive 3D solar system. Drag to orbit, scroll to zoom. Use the body list below to select a planet or moon."
  );
  container.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(width, height);
  Object.assign(labelRenderer.domElement.style, { position: "absolute", top: "0", left: "0", pointerEvents: "none" });
  container.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02030a);

  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 2000);
  camera.position.set(0, 55, 105);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 1.2;
  controls.maxDistance = 400;
  controls.autoRotateSpeed = 0.6;
  controls.autoRotate = settings.autoRotate;

  /** Every texture we create, so dispose() can free the GPU side. */
  const textures = new Set<THREE.Texture>();
  const adopt = <T extends THREE.Texture>(texture: T): T => {
    textures.add(texture);
    return texture;
  };

  /**
   * Texture jobs run one at a time across frames instead of blocking the main
   * thread for the full ~0.5s generation cost. The scene is fully built and
   * interactive first; surfaces fill in as each job completes.
   */
  const jobs: (() => void)[] = [];
  const queue = (job: () => void) => { jobs.push(job); };

  // Stars
  {
    const n = 5000;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 600 + rand() * 300;
      const th = rand() * Math.PI * 2, ph = Math.acos(2 * rand() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = new THREE.Color().setHSL(rand() < 0.5 ? 0.6 : 0.1, 0.5, 0.6 + rand() * 0.4);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.8, vertexColors: true, sizeAttenuation: false, transparent: true, opacity: 0.9 })));
  }

  // Lights
  scene.add(new THREE.AmbientLight(0x404868, 0.8));
  scene.add(new THREE.PointLight(0xfff0d8, 6, 0, 0));

  // Sun
  const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_RADIUS, 64, 64), sunMaterial);
  sun.userData.name = "Sun";
  scene.add(sun);
  queue(() => {
    sunMaterial.map = adopt(makeSunTexture());
    sunMaterial.needsUpdate = true;
  });

  const glow1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: adopt(makeGlowTexture("rgba(255,220,120,0.9)", "rgba(255,140,30,0.35)")), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow1.scale.setScalar(SUN_RADIUS * 6);
  scene.add(glow1);
  const glow2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: adopt(makeGlowTexture("rgba(255,180,80,0.25)", "rgba(255,100,20,0.1)")), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow2.scale.setScalar(SUN_RADIUS * 14);
  scene.add(glow2);

  /**
   * Label visibility must be driven by `CSS2DObject.visible`, not by
   * `element.style.display`: CSS2DRenderer rewrites the element's display
   * every frame from the object's visibility, so styling the element directly
   * would be undone on the next frame.
   */
  const planetLabels: CSS2DObject[] = [];
  const moonLabels: { obj: CSS2DObject; parent: string }[] = [];

  const makeLabel = (name: string, parent: THREE.Object3D, y: number, moonOf?: string) => {
    // A real button, so labels are keyboard reachable and announced properly.
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = name;
    el.className = moonOf ? "planet-label moon-label" : "planet-label";
    el.setAttribute("aria-label", moonOf ? `Focus ${name}, a moon of ${moonOf}` : `Focus ${name}`);
    el.addEventListener("click", () => focus(name));
    const obj = new CSS2DObject(el);
    obj.position.set(0, y, 0);
    parent.add(obj);
    if (moonOf) moonLabels.push({ obj, parent: moonOf });
    else planetLabels.push(obj);
  };
  makeLabel("Sun", sun, SUN_RADIUS + 1.5);

  interface Body {
    name: string;
    data: (typeof PLANETS)[number];
    pivot: THREE.Group;
    mesh: THREE.Mesh;
    angle: number;
    omega: number;
    moons: { data: (typeof MOONS)[number]; mesh: THREE.Mesh; angle: number; omega: number; line: THREE.Line }[];
  }

  const bodies: Body[] = [];
  const orbitLines: THREE.Line[] = [];
  const pickables: THREE.Object3D[] = [sun];

  PLANETS.forEach((p, idx) => {
    const pivot = new THREE.Group();
    scene.add(pivot);

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = THREE.MathUtils.degToRad(p.tilt);
    pivot.add(tiltGroup);

    // Starts tinted with the planet's dominant colour so bodies look right
    // while their texture is still generating.
    const planetMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(p.colors[0]),
      roughness: 0.9,
      metalness: 0,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 48, 48), planetMaterial);
    mesh.userData.name = p.name;
    tiltGroup.add(mesh);
    pickables.push(mesh);
    queue(() => {
      planetMaterial.map = adopt(makePlanetTexture(p, 11 + idx * 17));
      planetMaterial.color.set(0xffffff);
      planetMaterial.needsUpdate = true;
    });

    if (p.ring) {
      const { inner, outer, color, opacity } = p.ring;
      const rg = new THREE.RingGeometry(inner, outer, 128, 1);
      const uv = rg.attributes.uv, pos = rg.attributes.position;
      for (let i = 0; i < uv.count; i++) {
        const r = Math.hypot(pos.getX(i), pos.getY(i));
        uv.setXY(i, (r - inner) / (outer - inner), 0.5);
      }
      const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({
        map: adopt(makeRingTexture(color)),
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        opacity: opacity ?? 0.6,
      }));
      ring.rotation.x = Math.PI / 2;
      ring.userData.name = p.name;
      tiltGroup.add(ring);
      // The rings are the largest visible part of Saturn and Uranus, so they
      // must be clickable too.
      pickables.push(ring);
    }

    const moons: Body["moons"] = [];
    const moonPlane = new THREE.Group();
    if (p.moonPlaneTilt) moonPlane.rotation.z = THREE.MathUtils.degToRad(p.tilt);
    pivot.add(moonPlane);

    MOONS.filter((m) => m.parent === p.name).forEach((m, mi) => {
      const incl = new THREE.Group();
      incl.rotation.x = THREE.MathUtils.degToRad(m.inclination);
      incl.rotation.z = THREE.MathUtils.degToRad(m.inclination * 0.5);
      moonPlane.add(incl);

      const moonMaterial = new THREE.MeshStandardMaterial({
        color: new THREE.Color(m.color),
        roughness: 1,
      });
      const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(m.radius, 28, 28), moonMaterial);
      moonMesh.userData.name = m.name;
      incl.add(moonMesh);
      pickables.push(moonMesh);
      queue(() => {
        moonMaterial.map = adopt(makeMoonTexture(m.color, 301 + idx * 31 + mi * 7));
        moonMaterial.color.set(0xffffff);
        moonMaterial.needsUpdate = true;
      });
      makeLabel(m.name, moonMesh, m.radius + 0.5, p.name);

      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * m.distance, 0, Math.sin(a) * m.distance));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x9fb2e8, transparent: true, opacity: 0.25 })
      );
      line.visible = false;
      incl.add(line);

      moons.push({
        data: m,
        mesh: moonMesh,
        line,
        angle: rand() * Math.PI * 2,
        omega: moonAngularSpeed(m.period),
      });
    });

    makeLabel(p.name, pivot, p.radius + 1.4);

    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 256; i++) {
      const a = (i / 256) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * p.distance, 0, Math.sin(a) * p.distance));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x6f86c9, transparent: true, opacity: 0.28 })
    );
    scene.add(line);
    orbitLines.push(line);

    bodies.push({
      name: p.name,
      data: p,
      pivot,
      mesh,
      angle: rand() * Math.PI * 2,
      omega: planetAngularSpeed(p.period),
      moons,
    });
  });

  const totalJobs = jobs.length;
  let jobsDone = 0;
  if (totalJobs === 0) onLoadProgress(1);

  const pumpTextures = () => {
    if (!jobs.length) return;
    const start = performance.now();
    do {
      const job = jobs.shift();
      if (!job) break;
      job();
      jobsDone++;
      onLoadProgress(jobsDone / totalJobs);
    } while (jobs.length && performance.now() - start < TEXTURE_BUDGET_MS);
  };

  // State
  let speed = settings.speed;
  let paused = settings.paused;
  let showLabels = settings.labels;
  let showOrbits = settings.orbits;
  let focusName: string | null = null;
  let transition = 0;
  let desiredDist = OVERVIEW_DISTANCE;

  const findMoon = (name: string | null) => {
    if (!name) return null;
    for (const b of bodies) for (const m of b.moons) if (m.data.name === name) return m;
    return null;
  };
  const findPlanet = (name: string | null) => (name ? bodies.find((b) => b.name === name) ?? null : null);
  const relevantParent = () => {
    if (!focusName) return null;
    const m = findMoon(focusName);
    return m ? m.data.parent : focusName;
  };

  const updateVisibility = () => {
    planetLabels.forEach((l) => (l.visible = showLabels));
    const rp = relevantParent();
    moonLabels.forEach((l) => (l.obj.visible = showLabels && l.parent === rp));
    orbitLines.forEach((l) => (l.visible = showOrbits));
    bodies.forEach((b) => b.moons.forEach((m) => (m.line.visible = showOrbits && b.name === rp)));
  };

  const posOf = (name: string | null, out: THREE.Vector3) => {
    if (!name || name === "Sun") return out.set(0, 0, 0);
    const moon = findMoon(name);
    if (moon) return moon.mesh.getWorldPosition(out);
    const body = findPlanet(name);
    return body ? out.copy(body.pivot.position) : out.set(0, 0, 0);
  };

  function focus(name: string | null): void {
    // Unknown names are ignored rather than throwing — the UI is the only
    // caller, but a stale name from a URL or console should not break the scene.
    const known = name === "Sun" || findPlanet(name) || findMoon(name);
    const target = name && known ? name : null;
    focusName = target;
    transition = FOCUS_SECONDS;

    const moon = findMoon(target);
    const planet = findPlanet(target);
    if (!target) {
      const current = camera.position.distanceTo(controls.target);
      desiredDist = current < 60 ? OVERVIEW_DISTANCE : current;
    } else if (target === "Sun") desiredDist = 30;
    else if (moon) desiredDist = moon.data.radius * 7 + 2;
    else if (planet) desiredDist = planet.data.radius * 4.5 + 4;

    updateVisibility();
    onSelect(target);
  }

  // Picking
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downX = 0, downY = 0;
  const el = renderer.domElement;
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    downX = e.clientX;
    downY = e.clientY;
  };
  const onUp = (e: PointerEvent) => {
    if (e.button !== 0) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    // Clicking empty space returns to the overview, matching the ⟲ button.
    focus(hit ? (hit.object.userData.name as string) : null);
  };
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointerup", onUp);

  const onResize = () => {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height);
    labelRenderer.setSize(width, height);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  // Context loss (mobile tab switching, GPU resets). three.js re-initialises
  // its own state; we stop drawing and force textures to re-upload.
  let contextLost = false;
  const onContextLost = () => { contextLost = true; };
  const onContextRestored = () => {
    contextLost = false;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    textures.forEach((t) => { t.needsUpdate = true; });
  };
  el.addEventListener("webglcontextlost", onContextLost);
  el.addEventListener("webglcontextrestored", onContextRestored);

  updateVisibility();

  const timer = new THREE.Timer();
  // Lets three zero the delta while the tab is hidden, on top of stopping the loop.
  timer.connect(document);
  let raf = 0;
  const tmp = new THREE.Vector3(), off = new THREE.Vector3(), lastTarget = new THREE.Vector3();

  const renderFrame = () => {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.1);
    if (contextLost) return;

    pumpTextures();

    if (!paused) {
      sun.rotation.y += dt * 0.05 * speed;
      for (const b of bodies) {
        b.angle = advanceAngle(b.angle, b.omega, speed, dt);
        b.mesh.rotation.y += dt * b.data.spin * 0.25 * speed;
        for (const m of b.moons) m.angle = advanceAngle(m.angle, m.omega, speed, dt);
      }
    }
    for (const b of bodies) {
      const [x, z] = orbitXZ(b.angle, b.data.distance);
      b.pivot.position.set(x, 0, z);
      for (const m of b.moons) {
        const [mx, mz] = orbitXZ(m.angle, m.data.distance);
        m.mesh.position.set(mx, 0, mz);
      }
    }

    // Camera follow
    posOf(focusName, tmp);
    if (focusName !== null || transition > 0) {
      const prev = lastTarget.copy(controls.target);
      if (transition > 0) {
        controls.target.lerp(tmp, 1 - Math.pow(0.001, dt));
        off.copy(camera.position).sub(prev);
        const len = off.length();
        const nl = THREE.MathUtils.lerp(len, desiredDist, 1 - Math.pow(0.02, dt));
        off.setLength(nl);
        transition -= dt;
      } else {
        off.copy(camera.position).sub(controls.target);
        controls.target.copy(tmp);
      }
      camera.position.copy(controls.target).add(off);
    }

    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
  };

  const tick = () => {
    raf = requestAnimationFrame(tick);
    renderFrame();
  };
  const startLoop = () => {
    if (raf || disposed) return;
    timer.reset(); // discard time spent paused
    tick();
  };
  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else startLoop();
  };
  document.addEventListener("visibilitychange", onVisibility);
  startLoop();

  return {
    setSpeed: (v) => { speed = v; },
    setPaused: (v) => { paused = v; },
    setOrbits: (v) => { showOrbits = v; updateVisibility(); },
    setLabels: (v) => { showLabels = v; updateVisibility(); },
    setAutoRotate: (v) => { controls.autoRotate = v; },
    focus,
    dispose() {
      disposed = true;
      stopLoop();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("webglcontextlost", onContextLost);
      el.removeEventListener("webglcontextrestored", onContextRestored);
      jobs.length = 0;
      timer.dispose();
      controls.dispose();
      scene.traverse((obj) => {
        const geometry = (obj as THREE.Mesh).geometry;
        if (geometry) geometry.dispose();
        const material = (obj as THREE.Mesh).material;
        if (!material) return;
        for (const m of Array.isArray(material) ? material : [material]) m.dispose();
      });
      textures.forEach((t) => t.dispose());
      textures.clear();
      renderer.dispose();
      // Without this the GPU context survives dispose(), and repeated mounts
      // (StrictMode, HMR) eventually exhaust the browser's context limit.
      renderer.forceContextLoss();
      renderer.domElement.remove();
      labelRenderer.domElement.remove();
      scene.clear();
    },
  };
}
