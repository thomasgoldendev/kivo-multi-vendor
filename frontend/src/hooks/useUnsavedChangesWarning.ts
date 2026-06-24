import { useEffect } from "react";

/**
 * Warns before the browser unloads (refresh, tab close, external navigation)
 * while `enabled` is true. Complements the in-app navigation guard so unsaved
 * customization edits are not lost to a stray reload or closed tab.
 */
export function useUnsavedChangesWarning(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Legacy browsers require a returnValue to trigger the native prompt.
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [enabled]);
}
