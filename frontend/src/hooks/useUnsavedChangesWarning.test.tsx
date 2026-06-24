import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useUnsavedChangesWarning } from "./useUnsavedChangesWarning";

const fireBeforeUnload = (): Event => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event;
};

describe("useUnsavedChangesWarning", () => {
  it("blocks the browser from unloading when there are unsaved changes", () => {
    renderHook(() => useUnsavedChangesWarning(true));
    expect(fireBeforeUnload().defaultPrevented).toBe(true);
  });

  it("does not block unloading when there are no unsaved changes", () => {
    renderHook(() => useUnsavedChangesWarning(false));
    expect(fireBeforeUnload().defaultPrevented).toBe(false);
  });

  it("removes the guard on unmount", () => {
    const { unmount } = renderHook(() => useUnsavedChangesWarning(true));
    unmount();
    expect(fireBeforeUnload().defaultPrevented).toBe(false);
  });
});
