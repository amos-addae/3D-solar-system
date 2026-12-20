// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * UI tests for App.tsx.
 *
 * The scene is mocked out (it is covered separately in scene.test.ts) so these
 * tests focus on the wiring: which body is selected, what the info card shows,
 * how the controls push state into the scene, and the loading/error states.
 */

const focusMock = vi.fn();
const setSpeed = vi.fn();
const setPaused = vi.fn();
const setOrbits = vi.fn();
const setLabels = vi.fn();
const setAutoRotate = vi.fn();
const dispose = vi.fn();

type Options = {
  settings?: { speed: number; paused: boolean; orbits: boolean; labels: boolean; autoRotate: boolean };
  onSelect?: (name: string | null) => void;
  onLoadProgress?: (progress: number) => void;
};

let lastOptions: Options = {};
let createError: Error | null = null;

class WebGLUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WebGLUnavailableError";
  }
}

vi.mock("./scene", () => ({
  WebGLUnavailableError,
  DEFAULT_SETTINGS: { speed: 1, paused: false, orbits: true, labels: true, autoRotate: true },
  createSolarScene: (_container: HTMLElement, options: Options = {}) => {
    if (createError) throw createError;
    lastOptions = options;
    return {
      setSpeed,
      setPaused,
      setOrbits,
      setLabels,
      setAutoRotate,
      // Mirrors the real scene: focusing notifies the UI through onSelect.
      focus: (name: string | null) => {
        focusMock(name);
        options.onSelect?.(name);
      },
      dispose,
    };
  },
}));

const { default: App } = await import("./App");

let container: HTMLElement;
let root: Root | null = null;

const render = async () => {
  root = createRoot(container);
  await act(async () => {
    root!.render(<App />);
  });
};

const button = (text: string) =>
  [...container.querySelectorAll("button")].find((el) => el.textContent?.trim() === text);

/** Body buttons are found by their accessible name ("Focus Saturn"). */
const bodyButton = (name: string) => container.querySelector<HTMLButtonElement>(`button[aria-label="Focus ${name}"]`);

const click = async (el: Element | null | undefined) => {
  expect(el).toBeDefined();
  expect(el).not.toBeNull();
  await act(async () => {
    (el as HTMLElement).click();
  });
};

describe("App", () => {
  beforeEach(() => {
    lastOptions = {};
    createError = null;
    vi.clearAllMocks();
    container = document.createElement("div");
    document.body.appendChild(container);
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    act(() => root?.unmount());
    root = null;
    document.body.innerHTML = "";
  });

  it("renders the heading and a button for every body", async () => {
    await render();
    expect(container.querySelector("h1")?.textContent).toBe("Solar System");
    for (const name of ["Sun", "Mercury", "Earth", "Saturn", "Neptune"]) {
      expect(bodyButton(name), `missing button for ${name}`).toBeDefined();
    }
    expect(button("⟲ Overview")).toBeDefined();
  });

  it("shows a progress overlay until textures finish", async () => {
    await render();
    expect(container.textContent).toContain("Generating surfaces");

    await act(async () => {
      lastOptions.onLoadProgress?.(1);
    });
    expect(container.textContent).not.toContain("Generating surfaces");
  });

  it("shows the info card and moon bar for a selected planet", async () => {
    await render();
    await click(bodyButton("Saturn"));

    expect(focusMock).toHaveBeenCalledWith("Saturn");
    expect(container.textContent).toContain("Famous for its spectacular rings");
    expect(container.textContent).toContain("Diameter");
    expect(container.textContent).toContain("Saturn moons");
    expect(bodyButton("Titan")).toBeDefined();
  });

  it("switches to a moon's facts", async () => {
    await render();
    await click(bodyButton("Earth"));
    await click(bodyButton("Moon"));
    expect(container.textContent).toContain("Earth's only natural satellite");
    expect(container.textContent).toContain("Orbital period");
  });

  it("closes the info card when Overview is picked", async () => {
    await render();
    await click(bodyButton("Mars"));
    expect(container.textContent).toContain("Olympus Mons");

    await click(button("⟲ Overview"));
    expect(focusMock).toHaveBeenLastCalledWith(null);
    expect(container.textContent).not.toContain("Olympus Mons");
  });

  it("returns to the overview on Escape", async () => {
    await render();
    await click(bodyButton("Venus"));
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(focusMock).toHaveBeenLastCalledWith(null);
  });

  it("pushes control changes into the scene and reflects pressed state", async () => {
    await render();
    const orbits = button("Orbits");
    expect(orbits?.getAttribute("aria-pressed")).toBe("true");

    await click(orbits);
    expect(setOrbits).toHaveBeenCalledWith(false);
    expect(button("Orbits")?.getAttribute("aria-pressed")).toBe("false");

    await click(button("⏸ Pause"));
    expect(setPaused).toHaveBeenCalledWith(true);
    expect(button("▶ Play")).toBeDefined();
  });

  it("sends the speed slider value to the scene", async () => {
    await render();
    const slider = container.querySelector<HTMLInputElement>("input[type=range]")!;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(slider, "3.5");
      slider.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(setSpeed).toHaveBeenCalledWith(3.5);
  });

  it("starts the scene with the UI's own initial settings", async () => {
    await render();
    expect(lastOptions.settings).toMatchObject({ speed: 1, paused: false, orbits: true, labels: true });
  });

  it("explains itself when WebGL cannot start", async () => {
    createError = new WebGLUnavailableError("No WebGL here.");
    await render();
    expect(container.querySelector("[role=alert]")?.textContent).toContain("3D view unavailable");
    expect(container.textContent).toContain("No WebGL here.");
  });

  it("disposes the scene on unmount", async () => {
    await render();
    act(() => root?.unmount());
    root = null;
    expect(dispose).toHaveBeenCalledTimes(1);
  });
});
