import { Fragment, useEffect, useRef, useState } from "react";
import { createSolarScene, WebGLUnavailableError, type SceneApi, type SceneSettings } from "./scene";
import { PLANETS } from "./planets";
import { SUN, findBody, moonBarOwner, moonCount, moonsFor } from "./bodies";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
        on ? "bg-indigo-500/80 border-indigo-300/50 text-white" : "bg-white/5 border-white/15 text-white/60 hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}

const NAV_BODIES = [
  { name: SUN.name, color: SUN.color },
  ...PLANETS.map((p) => ({ name: p.name, color: p.swatch })),
];

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const api = useRef<SceneApi | null>(null);

  const [selected, setSelected] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<SceneSettings>(() => ({
    speed: 1,
    paused: false,
    orbits: true,
    labels: true,
    // Respect the OS setting instead of spinning by default.
    autoRotate: !prefersReducedMotion(),
  }));
  /** The scene is created once, from the values above. */
  const initialSettings = useRef(settings);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let scene: SceneApi;
    try {
      scene = createSolarScene(container, {
        settings: initialSettings.current,
        onSelect: setSelected,
        onLoadProgress: setProgress,
      });
    } catch (err) {
      setError(
        err instanceof WebGLUnavailableError
          ? err.message
          : "Something went wrong while starting the 3D view."
      );
      return;
    }
    api.current = scene;
    return () => {
      scene.dispose();
      api.current = null;
    };
  }, []);

  // Settings live in React; each change is pushed to the scene. No mirrored
  // copies, so the controls can never disagree with what is rendered.
  useEffect(() => { api.current?.setSpeed(settings.speed); }, [settings.speed]);
  useEffect(() => { api.current?.setPaused(settings.paused); }, [settings.paused]);
  useEffect(() => { api.current?.setOrbits(settings.orbits); }, [settings.orbits]);
  useEffect(() => { api.current?.setLabels(settings.labels); }, [settings.labels]);
  useEffect(() => { api.current?.setAutoRotate(settings.autoRotate); }, [settings.autoRotate]);

  // Escape returns to the overview / closes the info card.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") api.current?.focus(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pick = (name: string | null) => api.current?.focus(name);
  const body = findBody(selected);
  const moonOwner = moonBarOwner(selected);
  const moonList = moonsFor(selected);
  const loading = !error && progress < 1;

  return (
    <div className="fixed inset-0 bg-[#02030a] text-white overflow-hidden">
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {error && (
        <div className="absolute inset-0 grid place-items-center p-6 bg-[#02030a]" role="alert">
          <div className="max-w-md rounded-2xl border border-white/10 bg-slate-900/80 p-6 text-center">
            <h2 className="text-lg font-semibold">3D view unavailable</h2>
            <p className="mt-2 text-sm text-white/70 leading-relaxed">{error}</p>
            <p className="mt-3 text-xs text-white/40">
              The solar system needs WebGL. Try a current version of Chrome, Firefox, Safari or Edge, and make sure
              hardware acceleration is enabled.
            </p>
          </div>
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none" aria-live="polite">
          <div className="rounded-2xl border border-white/10 bg-slate-900/80 px-5 py-4 text-center backdrop-blur-md">
            <div className="scene-spinner mx-auto h-6 w-6 rounded-full border-2 border-white/20 border-t-indigo-300" />
            <p className="mt-3 text-xs text-white/60">
              Generating surfaces… {Math.round(progress * 100)}%
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 pointer-events-none select-none">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Solar System</h1>
        <p className="text-xs sm:text-sm text-white/60 mt-1">
          Drag to spin · scroll to zoom · click a body for facts · Esc to reset
        </p>
      </div>

      {/* Info card */}
      {body && (
        <div
          className="absolute top-4 right-4 sm:top-6 sm:right-6 w-64 sm:w-72 rounded-2xl bg-slate-900/70 backdrop-blur-md border border-white/10 p-4 shadow-2xl"
          role="region"
          aria-label={`${body.name} facts`}
          aria-live="polite"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full" style={{ background: body.color }} aria-hidden="true" />
              <h2 className="text-lg font-semibold">{body.name}</h2>
            </div>
            <button
              type="button"
              onClick={() => pick(null)}
              className="text-white/50 hover:text-white text-xl leading-none cursor-pointer"
              aria-label="Close and return to overview"
            >
              ×
            </button>
          </div>
          <p className="text-sm text-white/70 mt-2 leading-relaxed">{body.facts}</p>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            {body.rows.map(([k, v]) => (
              <Fragment key={k}>
                <dt className="text-white/40">{k}</dt>
                <dd className="text-right">{v}</dd>
              </Fragment>
            ))}
          </dl>
        </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-3 left-3 right-3 sm:bottom-6 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[min(760px,92vw)] rounded-2xl bg-slate-900/70 backdrop-blur-md border border-white/10 p-3 sm:p-4 shadow-2xl select-none">
        <div className="flex flex-wrap gap-1.5 justify-center">
          {NAV_BODIES.map((n) => (
            <button
              key={n.name}
              type="button"
              onClick={() => pick(n.name)}
              aria-pressed={selected === n.name}
              aria-label={`Focus ${n.name}`}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition cursor-pointer ${
                selected === n.name ? "bg-white/20 border-white/40" : "bg-white/5 border-white/10 hover:bg-white/10"
              }`}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: n.color }} aria-hidden="true" />
              {n.name}
              {moonCount(n.name) > 0 && <span className="text-[10px] text-white/40">{moonCount(n.name)}☾</span>}
            </button>
          ))}
          <button
            type="button"
            onClick={() => pick(null)}
            className="px-2.5 py-1 rounded-full text-xs border border-white/10 bg-white/5 hover:bg-white/10 cursor-pointer"
          >
            ⟲ Overview
          </button>
        </div>

        {moonList.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5 justify-center items-center border-t border-white/10 pt-2">
            <span className="text-[11px] text-white/40 mr-1">{moonOwner} moons</span>
            {moonList.map((m) => (
              <button
                key={m.name}
                type="button"
                onClick={() => pick(m.name)}
                aria-pressed={selected === m.name}
                aria-label={`Focus ${m.name}`}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] border transition cursor-pointer ${
                  selected === m.name ? "bg-white/20 border-white/40" : "bg-white/5 border-white/10 hover:bg-white/10"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.color }} aria-hidden="true" />
                {m.name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={() => setSettings((s) => ({ ...s, paused: !s.paused }))}
            aria-pressed={settings.paused}
            className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/20 border border-white/15 cursor-pointer w-20"
          >
            {settings.paused ? "▶ Play" : "⏸ Pause"}
          </button>
          <label htmlFor="speed" className="flex items-center gap-2 text-xs text-white/70">
            Speed
            <input
              id="speed"
              type="range"
              min={0}
              max={5}
              step={0.1}
              value={settings.speed}
              onChange={(e) => setSettings((s) => ({ ...s, speed: Number(e.target.value) }))}
              aria-label="Animation speed"
              className="w-32 sm:w-44"
            />
            <span className="w-8 tabular-nums text-white">{settings.speed.toFixed(1)}×</span>
          </label>
          <div className="flex gap-1.5">
            <Toggle label="Orbits" on={settings.orbits} onChange={(v) => setSettings((s) => ({ ...s, orbits: v }))} />
            <Toggle label="Labels" on={settings.labels} onChange={(v) => setSettings((s) => ({ ...s, labels: v }))} />
            <Toggle label="Auto-spin" on={settings.autoRotate} onChange={(v) => setSettings((s) => ({ ...s, autoRotate: v }))} />
          </div>
        </div>
      </div>
    </div>
  );
}
