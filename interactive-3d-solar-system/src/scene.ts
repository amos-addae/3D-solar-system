import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { PLANETS } from "./planets";
import { MOONS } from "./moons";
import { makeGlowTexture, makeMoonTexture, makePlanetTexture, makeRingTexture, makeSunTexture } from "./textures";

export interface SceneApi {
  setSpeed(v: number): void;
  setPaused(v: boolean): void;
  setOrbits(v: boolean): void;
  setLabels(v: boolean): void;
  setAutoRotate(v: boolean): void;
  focus(name: string | null): void;
  dispose(): void;
}

export function createSolarScene(
  container: HTMLElement,
  onSelect: (name: string | null) => void
): SceneApi {
  let width = container.clientWidth, height = container.clientHeight;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.domElement.style.display = "block";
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

  // Stars
  {
    const n = 5000;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 600 + Math.random() * 300;
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = new THREE.Color().setHSL(Math.random() < 0.5 ? 0.6 : 0.1, 0.5, 0.6 + Math.random() * 0.4);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.8, vertexColors: true, sizeAttenuation: false, transparent: true, opacity: 0.9 })));
  }

  // Lights
  scene.add(new THREE.AmbientLight(0x404868, 0.8));
  const sunLight = new THREE.PointLight(0xfff0d8, 6, 0, 0);
  scene.add(sunLight);

  // Sun
  const SUN_R = 5;
  const sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_R, 64, 64), new THREE.MeshBasicMaterial({ map: makeSunTexture() }));
  scene.add(sun);
  const glow1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture("rgba(255,220,120,0.9)", "rgba(255,140,30,0.35)"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow1.scale.setScalar(SUN_R * 6);
  scene.add(glow1);
  const glow2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture("rgba(255,180,80,0.25)", "rgba(255,100,20,0.08)"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow2.scale.setScalar(SUN_R * 14);
  scene.add(glow2);

  const labelEls: HTMLElement[] = [];
  const moonLabels: { el: HTMLElement; parent: string; name: string }[] = [];
  const makeLabel = (name: string, parent: THREE.Object3D, y: number, click: boolean, moonOf?: string) => {
    const el = document.createElement("div");
    el.textContent = name;
    el.className = moonOf ? "planet-label moon-label" : "planet-label";
    if (click) {
      el.style.pointerEvents = "auto";
      el.style.cursor = "pointer";
      el.addEventListener("click", () => focus(name));
    }
    const obj = new CSS2DObject(el);
    obj.position.set(0, y, 0);
    parent.add(obj);
    if (moonOf) moonLabels.push({ el, parent: moonOf, name });
    else labelEls.push(el);
  };
  makeLabel("Sun", sun, SUN_R + 1.5, true);

  // Planets
  interface Body {
    name: string; data: (typeof PLANETS)[number];
    pivot: THREE.Group; mesh: THREE.Mesh; angle: number; omega: number;
    moons: { data: (typeof MOONS)[number]; mesh: THREE.Mesh; angle: number; omega: number; line: THREE.Line }[];
  }
  const bodies: Body[] = [];
  const orbitLines: THREE.Line[] = [];
  const pickables: THREE.Object3D[] = [sun];
  sun.userData.name = "Sun";

  PLANETS.forEach((p, idx) => {
    const pivot = new THREE.Group();
    scene.add(pivot);
    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = THREE.MathUtils.degToRad(p.tilt);
    pivot.add(tiltGroup);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.radius, 48, 48),
      new THREE.MeshStandardMaterial({ map: makePlanetTexture(p, 11 + idx * 17), roughness: 0.9, metalness: 0 })
    );
    mesh.userData.name = p.name;
    tiltGroup.add(mesh);
    pickables.push(mesh);

    if (p.ring) {
      const rg = new THREE.RingGeometry(p.ring.inner, p.ring.outer, 128, 1);
      const uv = rg.attributes.uv, pos = rg.attributes.position;
      for (let i = 0; i < uv.count; i++) {
        const r = Math.hypot(pos.getX(i), pos.getY(i));
        uv.setXY(i, (r - p.ring.inner) / (p.ring.outer - p.ring.inner), 0.5);
      }
      const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({
        map: makeRingTexture(p.ring.color), side: THREE.DoubleSide, transparent: true, depthWrite: false,
        opacity: p.name === "Saturn" ? 0.95 : 0.45,
      }));
      ring.rotation.x = Math.PI / 2;
      ring.userData.name = p.name;
      tiltGroup.add(ring);
    }

    const moons: Body["moons"] = [];
    const planesWithTilt = ["Jupiter", "Saturn", "Uranus"];
    const moonPlane = new THREE.Group();
    if (planesWithTilt.includes(p.name)) moonPlane.rotation.z = THREE.MathUtils.degToRad(p.tilt);
    pivot.add(moonPlane);
    MOONS.filter((m) => m.parent === p.name).forEach((m, mi) => {
      const incl = new THREE.Group();
      incl.rotation.x = THREE.MathUtils.degToRad(m.inclination);
      incl.rotation.z = THREE.MathUtils.degToRad(m.inclination * 0.5);
      moonPlane.add(incl);
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(m.radius, 28, 28),
        new THREE.MeshStandardMaterial({ map: makeMoonTexture(m.color, 301 + idx * 31 + mi * 7), roughness: 1 })
      );
      mesh.userData.name = m.name;
      incl.add(mesh);
      pickables.push(mesh);
      makeLabel(m.name, mesh, m.radius + 0.5, true, p.name);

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
      const dir = Math.sign(m.period);
      moons.push({
        data: m, mesh, line, angle: Math.random() * Math.PI * 2,
        omega: dir * Math.min(5, 1.2 * Math.pow(27.3 / Math.abs(m.period), 0.5)),
      });
    });

    makeLabel(p.name, pivot, p.radius + 1.4, true);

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
      name: p.name, data: p, pivot, mesh,
      angle: Math.random() * Math.PI * 2,
      omega: 0.9 / Math.pow(p.period, 0.6),
      moons,
    });
  });

  // State
  let speed = 1, paused = false;
  let focusName: string | null = null;
  let transition = 0; // seconds remaining for camera zoom transition
  let desiredDist = 120;
  const lastTarget = new THREE.Vector3();

  let showLabels = true, showOrbits = true;
  const findMoon = (name: string | null) => {
    for (const b of bodies) for (const m of b.moons) if (m.data.name === name) return m;
    return null;
  };
  const relevantParent = () => {
    if (!focusName) return null;
    const m = findMoon(focusName);
    return m ? m.data.parent : focusName;
  };
  const updateVisibility = () => {
    labelEls.forEach((l) => (l.style.display = showLabels ? "" : "none"));
    const rp = relevantParent();
    moonLabels.forEach((l) => (l.el.style.display = showLabels && l.parent === rp ? "" : "none"));
    bodies.forEach((b) => b.moons.forEach((m) => (m.line.visible = showOrbits && b.name === rp)));
  };

  const posOf = (name: string | null, out: THREE.Vector3) => {
    if (!name || name === "Sun") return out.set(0, 0, 0);
    const m = findMoon(name);
    if (m) return m.mesh.getWorldPosition(out);
    const b = bodies.find((x) => x.name === name)!;
    return out.copy(b.pivot.position);
  };

  function focus(name: string | null) {
    focusName = name;
    transition = 1.6;
    if (name === null) desiredDist = camera.position.distanceTo(controls.target) < 60 ? 120 : camera.position.distanceTo(controls.target);
    else if (name === "Sun") desiredDist = 30;
    else if (findMoon(name)) desiredDist = findMoon(name)!.data.radius * 7 + 2;
    else desiredDist = bodies.find((b) => b.name === name)!.data.radius * 4.5 + 4;
    updateVisibility();
    onSelect(name);
  }

  // Picking
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downX = 0, downY = 0;
  const el = renderer.domElement;
  const onDown = (e: PointerEvent) => { downX = e.clientX; downY = e.clientY; };
  const onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (hit) focus(hit.object.userData.name);
  };
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointerup", onUp);

  const onResize = () => {
    width = container.clientWidth; height = container.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    labelRenderer.setSize(width, height);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  updateVisibility();

  const clock = new THREE.Clock();
  let raf = 0;
  const tmp = new THREE.Vector3(), off = new THREE.Vector3();

  const tick = () => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.1);

    if (!paused) {
      sun.rotation.y += dt * 0.05 * speed;
      for (const b of bodies) {
        b.angle += dt * b.omega * speed * 0.35;
        b.mesh.rotation.y += dt * b.data.spin * 0.25 * speed;
        for (const m of b.moons) m.angle += dt * m.omega * speed * 0.35;
      }
    }
    for (const b of bodies) {
      b.pivot.position.set(Math.cos(b.angle) * b.data.distance, 0, Math.sin(b.angle) * b.data.distance);
      for (const m of b.moons) m.mesh.position.set(Math.cos(m.angle) * m.data.distance, 0, Math.sin(m.angle) * m.data.distance);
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
  tick();

  return {
    setSpeed: (v) => { speed = v; },
    setPaused: (v) => { paused = v; },
    setOrbits: (v) => { showOrbits = v; orbitLines.forEach((l) => (l.visible = v)); updateVisibility(); },
    setLabels: (v) => { showLabels = v; updateVisibility(); },
    setAutoRotate: (v) => { controls.autoRotate = v; },
    focus,
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      labelRenderer.domElement.remove();
    },
  };
}
