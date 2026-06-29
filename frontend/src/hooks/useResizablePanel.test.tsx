import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useResizablePanel, type PanelSize } from "./useResizablePanel";

const STORAGE_KEY = "test-panel-size";
const MIN: PanelSize = { width: 384, height: 500 };
const DEFAULT: PanelSize = { width: 384, height: 500 };

const setViewport = (width: number, height: number) => {
  window.innerWidth = width;
  window.innerHeight = height;
};

const renderPanel = (margin = 24) =>
  renderHook(() =>
    useResizablePanel({
      storageKey: STORAGE_KEY,
      defaultSize: DEFAULT,
      minSize: MIN,
      margin,
    }),
  );

describe("useResizablePanel", () => {
  beforeEach(() => {
    localStorage.clear();
    setViewport(1280, 1024);
  });

  it("starts at the default size when nothing is persisted", () => {
    const { result } = renderPanel();
    expect(result.current.size).toEqual(DEFAULT);
  });

  it("clamps a requested size up to the minimum", () => {
    const { result } = renderPanel();
    act(() => result.current.resizeTo({ width: 100, height: 100 }));
    expect(result.current.size).toEqual(MIN);
  });

  it("clamps a requested size down to the viewport (minus margin)", () => {
    setViewport(1000, 900);
    const margin = 24;
    const { result } = renderPanel(margin);
    act(() => result.current.resizeTo({ width: 5000, height: 5000 }));
    expect(result.current.size).toEqual({
      width: 1000 - margin,
      height: 900 - margin,
    });
  });

  it("persists the chosen size and restores it on a fresh mount", () => {
    const { result, unmount } = renderPanel();
    act(() => result.current.resizeTo({ width: 700, height: 640 }));
    expect(result.current.size).toEqual({ width: 700, height: 640 });
    unmount();

    const { result: restored } = renderPanel();
    expect(restored.current.size).toEqual({ width: 700, height: 640 });
  });

  it("re-clamps a persisted size that no longer fits the viewport", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ width: 5000, height: 5000 }),
    );
    setViewport(900, 800);
    const margin = 24;
    const { result } = renderPanel(margin);
    expect(result.current.size).toEqual({
      width: 900 - margin,
      height: 800 - margin,
    });
  });
});
