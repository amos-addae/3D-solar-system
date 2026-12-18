import { Fragment, useEffect, useRef, useState } from "react";
import { createSolarScene, type SceneApi } from "./scene";
import { PLANETS } from "./planets";
import { MOONS } from "./moons";

const SUN_INFO = {
  name: "Sun",
  facts: "A G-type star containing 99.8% of the solar system's mass. Its core reaches 15 million °C.",
  diameter: "1,391,000 km",
  dayLength: "~25 Earth days",
  yearLength: "230M years / galaxy orbit",
};

const SWATCH: Record<string, string> = {
  Sun: "#ffb02e", Mercury: "#9a958e", Venus: "#e0b970", Earth: "#2f78c4",
  Mars: "#c0573a", Jupiter: "#d3aa80", Saturn: "#e3cf9c", Uranus: "#9fdfe3", Neptune: "#3f62dc",
};

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
        on ? "bg-indigo-500/80 border-indigo-300/50 text-white" : "bg-white/5 border-white/15 text-white/60 hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const api = useRef<SceneApi | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [orbits, setOrbits] = useState(true);
  const [labels, setLabels] = useState(true);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    const s = createSolarScene(mountRef.current!, setSelected);
    api.current = s;
    s.setAutoRotate(true);
    return () => { s.dispose(); api.current = null; };
  }, []);

  const moon = MOONS.find((m) => m.name === selected);
  const planet = PLANETS.find((p) => p.name === selected);
  const info = selected === "Sun" ? SUN_INFO : moon ?? planet;
  const rows: [string, string][] = !info ? [] : moon
    ? [["Diameter", moon.diameter], ["Orbits", moon.parent], ["Orbital period", moon.orbitalPeriod]]
    : [["Diameter", (info as typeof SUN_INFO).diameter], ["Day length", (info as typeof SUN_INFO).dayLength], ["Year", (info as typeof SUN_INFO).yearLength]];
  const parentName = moon ? moon.parent : selected;
  const moonList = MOONS.filter((m) => m.parent === parentName);
  const moonCount = (n: string) => MOONS.filter((m) => m.parent === n).length;

  const pick = (n: string | null) => api.current?.focus(n);

  return (
    <div className="fixed inset-0 bg-[#02030a] text-white overflow-hidden select-none">
      <style>{`
        .planet-label { font: 500 11px/1 system-ui, sans-serif; color: rgba(255,255,255,.85);
          padding: 3px 7px; border-radius: 999px; background: rgba(10,14,35,.55);
          border: 1px solid rgba(255,255,255,.15); backdrop-filter: blur(4px); white-space: nowrap; }
        .moon-label { font-size: 10px; padding: 2px 6px; color: rgba(255,255,255,.7); background: rgba(10,14,35,.4); }
        .planet-label:hover { background: rgba(99,102,241,.7); }
        input[type=range] { accent-color: #818cf8; }
      `}</style>

      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* Header */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 pointer-events-none">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Solar System</h1>
        <p className="text-xs sm:text-sm text-white/60 mt-1">Drag to spin · scroll to zoom · click a planet to see its moons</p>
      </div>

      {/* Info card */}
      {info && (
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6 w-64 sm:w-72 rounded-2xl bg-slate-900/70 backdrop-blur-md border border-white/10 p-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full" style={{ background: SWATCH[info.name] ?? moon?.color }} />
              <h2 className="text-lg font-semibold">{info.name}</h2>
            </div>
            <button onClick={() => pick(null)} className="text-white/50 hover:text-white text-xl leading-none cursor-pointer" aria-label="Close">×</button>
          </div>
          <p className="text-sm text-white/70 mt-2 leading-relaxed">{info.facts}</p>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            {rows.map(([k, v]) => (
              <Fragment key={k}>
                <dt className="text-white/40">{k}</dt><dd className="text-right">{v}</dd>
              </Fragment>
            ))}
          </dl>
        </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-3 left-3 right-3 sm:bottom-6 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[min(760px,92vw)] rounded-2xl bg-slate-900/70 backdrop-blur-md border border-white/10 p-3 sm:p-4 shadow-2xl">
        <div className="flex flex-wrap gap-1.5 justify-center">
          {["Sun", ...PLANETS.map((p) => p.name)].map((n) => (
            <button
              key={n}
              onClick={() => pick(n)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition cursor-pointer ${
                selected === n ? "bg-white/20 border-white/40" : "bg-white/5 border-white/10 hover:bg-white/10"
              }`}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: SWATCH[n] }} />
              {n}
              {moonCount(n) > 0 && <span className="text-[10px] text-white/40">{moonCount(n)}☾</span>}
            </button>
          ))}
          <button
            onClick={() => pick(null)}
            className="px-2.5 py-1 rounded-full text-xs border border-white/10 bg-white/5 hover:bg-white/10 cursor-pointer"
          >
            ⟲ Overview
          </button>
        </div>

        {moonList.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5 justify-center items-center border-t border-white/10 pt-2">
            <span className="text-[11px] text-white/40 mr-1">{parentName} moons</span>
            {moonList.map((m) => (
              <button
                key={m.name}
                onClick={() => pick(m.name)}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] border transition cursor-pointer ${
                  selected === m.name ? "bg-white/20 border-white/40" : "bg-white/5 border-white/10 hover:bg-white/10"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.color }} />
                {m.name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <button
            onClick={() => { setPaused(!paused); api.current?.setPaused(!paused); }}
            className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/20 border border-white/15 cursor-pointer w-20"
          >
            {paused ? "▶ Play" : "⏸ Pause"}
          </button>
          <label className="flex items-center gap-2 text-xs text-white/70">
            Speed
            <input
              type="range" min={0} max={5} step={0.1} value={speed}
              onChange={(e) => { const v = +e.target.value; setSpeed(v); api.current?.setSpeed(v); }}
              className="w-32 sm:w-44"
            />
            <span className="w-8 tabular-nums text-white">{speed.toFixed(1)}×</span>
          </label>
          <div className="flex gap-1.5">
            <Toggle label="Orbits" on={orbits} onChange={(v) => { setOrbits(v); api.current?.setOrbits(v); }} />
            <Toggle label="Labels" on={labels} onChange={(v) => { setLabels(v); api.current?.setLabels(v); }} />
            <Toggle label="Auto-spin" on={auto} onChange={(v) => { setAuto(v); api.current?.setAutoRotate(v); }} />
          </div>
        </div>
      </div>
    </div>
  );
}
