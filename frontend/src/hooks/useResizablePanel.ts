import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";

export interface PanelSize {
  width: number;
  height: number;
}

interface UseResizablePanelOptions {
  /** localStorage key the chosen size is persisted under. */
  storageKey: string;
  /** Size used on first run, before the user resizes. */
  defaultSize: PanelSize;
  /** Smallest the panel may shrink to. The panel never goes below this. */
  minSize: PanelSize;
  /** Gap kept between the panel and the viewport edges (px). */
  margin?: number;
}

interface UseResizablePanelResult {
  size: PanelSize;
  /** Clamp `size` to the min/viewport bounds, apply it, and persist it. */
  resizeTo: (size: PanelSize) => void;
  /** Pointer-down handler for the corner drag handle (grows toward top-left). */
  beginResize: (event: PointerEvent) => void;
  isResizing: boolean;
}

const DEFAULT_MARGIN = 24;

/**
 * Clamp a desired size so it never drops below `minSize` nor exceeds the
 * viewport (minus `margin`). The minimum always wins, so on viewports smaller
 * than the minimum the panel stays usable rather than collapsing.
 */
export function clampSize(
  desired: PanelSize,
  minSize: PanelSize,
  margin: number,
): PanelSize {
  const maxWidth = window.innerWidth - margin;
  const maxHeight = window.innerHeight - margin;
  return {
    width: Math.max(minSize.width, Math.min(desired.width, maxWidth)),
    height: Math.max(minSize.height, Math.min(desired.height, maxHeight)),
  };
}

function readPersisted(storageKey: string): PanelSize | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PanelSize>;
    if (typeof parsed.width !== "number" || typeof parsed.height !== "number") {
      return null;
    }
    return { width: parsed.width, height: parsed.height };
  } catch {
    return null;
  }
}

/**
 * Encapsulates the resizeable-panel behaviour: a clamped, persisted size plus a
 * pointer-driven corner drag. Kept free of rendering so it can be unit-tested in
 * isolation. The panel is anchored bottom-right, so dragging the handle toward
 * the top-left grows it.
 */
export function useResizablePanel({
  storageKey,
  defaultSize,
  minSize,
  margin = DEFAULT_MARGIN,
}: UseResizablePanelOptions): UseResizablePanelResult {
  const [size, setSize] = useState<PanelSize>(() =>
    clampSize(readPersisted(storageKey) ?? defaultSize, minSize, margin),
  );
  const [isResizing, setIsResizing] = useState(false);

  const resizeTo = useCallback(
    (next: PanelSize) => {
      const clamped = clampSize(next, minSize, margin);
      setSize(clamped);
      try {
        localStorage.setItem(storageKey, JSON.stringify(clamped));
      } catch {
        // Ignore persistence failures (private mode, quota); size still applies.
      }
    },
    [storageKey, minSize, margin],
  );

  // Keep the panel within bounds when the viewport shrinks.
  useEffect(() => {
    const onResize = () =>
      setSize((current) => clampSize(current, minSize, margin));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [minSize, margin]);

  const dragState = useRef<{
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
  } | null>(null);

  const beginResize = useCallback(
    (event: PointerEvent) => {
      event.preventDefault();
      dragState.current = {
        startX: event.clientX,
        startY: event.clientY,
        startWidth: size.width,
        startHeight: size.height,
      };
      setIsResizing(true);

      const onMove = (e: globalThis.PointerEvent) => {
        const drag = dragState.current;
        if (!drag) return;
        // Handle is top-left of a bottom-right-anchored panel: moving up/left
        // (negative delta) enlarges it.
        resizeTo({
          width: drag.startWidth + (drag.startX - e.clientX),
          height: drag.startHeight + (drag.startY - e.clientY),
        });
      };
      const onUp = () => {
        dragState.current = null;
        setIsResizing(false);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [size.width, size.height, resizeTo],
  );

  return { size, resizeTo, beginResize, isResizing };
}
