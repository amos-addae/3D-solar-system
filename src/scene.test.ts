// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSolarScene, type SceneApi, type SceneOptions } from "./scene";

/**
 * Lifecycle tests for the scene, with the GPU stubbed out.
 *
 * There is no WebGL in CI, so the renderer is replaced with a fake that has the
 * same surface area, the CSS2D layer becomes a plain div that mirrors the real
 * renderer's visibility handling, and frames are driven by hand. That still
 * exercises what used to be untested and is easy to break: the scene graph, the
 * data-driven branches, label visibility, click-to-focus, texture progress and
 * disposal.
 */

type FakeNode = { visible: boolean; element?: HTMLElement; children: FakeNode[] };

vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal<typeof import("three")>();
  class FakeWebGLRenderer {
    domElement = document.createElement("canvas");
    setPixelRatio() {}
    setSize() {}
    render() {}
    dispose() {}
    forceContextLoss() {}
  }
  return { ...actual, WebGLRenderer: FakeWebGLRenderer };
});

vi.mock("three/examples/jsm/renderers/CSS2DRenderer.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("three/examples/jsm/renderers/CSS2DRenderer.js")>();

  // Mirrors the real renderer: an object's `visible` flag decides whether its
  // element is shown, and elements are only appended once they are visible.
  const show = (node: FakeNode, dom: HTMLElement) => {
    if (!node.visible) {
      if (node.element) node.element.style.display = "none";
      return;
    }
    if (node.element) {
      if (node.element.parentNode !== dom) dom.appendChild(node.element);
      node.element.style.display = "";
    }
    for (const child of node.children) show(child, dom);
  };

  class FakeCSS2DRenderer {
    domElement = document.createElement("div");
    setSize() {}
    render(scene: FakeNode) {
      show(scene, this.domElement);
    }
  }
  return { ...actual, CSS2DRenderer: FakeCSS2DRenderer };
});

/** Minimal 2D context so the procedural textures can run without a real canvas. */
function fakeContext2D() {
  const imageData = (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
  return {
    createImageData: imageData,
    getImageData: (_x: number, _y: number, w: number, h: number) => imageData(w, h),
    putImageData: () => {},
    beginPath: () => {},
    arc: () => {},
    ellipse: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    createRadialGradient: () => ({ addColorStop: () => {} }),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
  };
}

let nextFrame: (() => void) | null = null;

/** Drives one or more animation-loop iterations, deterministically. */
function step(frames = 1) {
  for (let i = 0; i < frames; i++) {
    const cb = nextFrame;
    nextFrame = null;
    cb?.();
  }
}

const labelButtons = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLButtonElement>("button.planet-label"),
];

/** Names of the labels a user can actually see right now. */
const visibleLabelNames = (container: HTMLElement) =>
  labelButtons(container)
    .filter((el) => el.style.display !== "none")
    .map((el) => el.textContent);

describe("createSolarScene", () => {
  let container: HTMLElement;
  let scene: SceneApi | null = null;

  const mount = (options: SceneOptions = {}) => {
    scene = createSolarScene(container, options);
    return scene;
  };

  beforeEach(() => {
    nextFrame = null;
    container = document.createElement("div");
    document.body.appendChild(container);

    vi.stubGlobal("requestAnimationFrame", (cb: () => void) => {
      nextFrame = cb;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", () => {
      nextFrame = null;
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => fakeContext2D() as unknown as RenderingContext
    );
  });

  afterEach(() => {
    scene?.dispose();
    scene = null;
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("mounts a canvas and a label layer", () => {
    mount();
    expect(container.querySelectorAll("canvas")).toHaveLength(1);
    expect(container.children.length).toBeGreaterThanOrEqual(2);
  });

  it("starts with Sun and planet labels only", () => {
    mount();
    const names = visibleLabelNames(container);
    expect(names).toHaveLength(9);
    expect(names).toContain("Sun");
    expect(names).toContain("Saturn");
    expect(names).not.toContain("Titan");
  });

  it("renders labels as buttons with accessible names", () => {
    mount();
    const buttons = labelButtons(container);
    expect(buttons.every((el) => el.type === "button")).toBe(true);
    expect(buttons.find((el) => el.textContent === "Saturn")?.getAttribute("aria-label")).toBe("Focus Saturn");
  });

  it("reveals only the focused planet's moons", () => {
    const api = mount();

    api.focus("Saturn");
    step();
    expect(visibleLabelNames(container)).toContain("Titan");
    expect(visibleLabelNames(container)).not.toContain("Io");

    api.focus("Jupiter");
    step();
    expect(visibleLabelNames(container)).toContain("Io");
    expect(visibleLabelNames(container)).not.toContain("Titan");
  });

  it("focuses a body when its label is clicked", () => {
    const onSelect = vi.fn();
    const api = mount({ onSelect });
    api.focus("Saturn");
    step();

    const titan = labelButtons(container).find((el) => el.textContent === "Titan");
    titan?.click();
    expect(onSelect).toHaveBeenCalledWith("Titan");
  });

  it("hides and restores every label", () => {
    const api = mount();
    api.setLabels(false);
    step();
    expect(visibleLabelNames(container)).toHaveLength(0);

    api.setLabels(true);
    step();
    expect(visibleLabelNames(container)).toHaveLength(9);
  });

  it("ignores unknown body names instead of throwing", () => {
    const onSelect = vi.fn();
    const api = mount({ onSelect });
    expect(() => api.focus("Vulcan")).not.toThrow();
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });

  it("generates every texture across frames and reports progress up to 1", () => {
    const onLoadProgress = vi.fn();
    mount({ onLoadProgress });
    step(60);

    const values = onLoadProgress.mock.calls.map(([v]) => v as number);
    expect(values.length).toBeGreaterThan(20);
    expect(values.at(-1)).toBe(1);
    expect(values.every((v) => v > 0 && v <= 1)).toBe(true);
  });

  it("runs the loop and stops it cleanly on dispose", () => {
    const api = mount();
    expect(nextFrame).not.toBeNull();
    api.focus("Saturn");
    step(3);

    api.dispose();
    scene = null;
    expect(container.querySelectorAll("canvas")).toHaveLength(0);
    expect(nextFrame).toBeNull();
  });

  it("starts from the settings it is given", () => {
    const api = mount({ settings: { labels: false, orbits: false, paused: true, speed: 3, autoRotate: false } });
    step();
    expect(visibleLabelNames(container)).toHaveLength(0);

    api.setLabels(true);
    step();
    expect(visibleLabelNames(container)).toHaveLength(9);
  });

  it("survives repeated mount and dispose cycles", () => {
    for (let i = 0; i < 3; i++) {
      const api = mount();
      step(2);
      api.dispose();
    }
    scene = null;
    expect(container.querySelectorAll("canvas")).toHaveLength(0);
    expect(container.children).toHaveLength(0);
  });
});
