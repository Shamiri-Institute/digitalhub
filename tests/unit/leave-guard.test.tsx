import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { confirmLeave, useLeaveGuard } from "#/lib/hooks/use-leave-guard";

function Guarded({ unsaved }: { unsaved: boolean }) {
  useLeaveGuard(unsaved, "Leave the draft?");
  return null;
}

function closingTabAsks() {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

describe("confirmLeave", () => {
  let root: Root;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    root = createRoot(document.createElement("div"));
  });

  afterEach(() => {
    act(() => root.unmount());
    vi.restoreAllMocks();
  });

  it("agrees without asking when nothing is unsaved", () => {
    const confirm = vi.spyOn(window, "confirm");
    act(() => root.render(<Guarded unsaved={false} />));
    expect(confirmLeave()).toBeTypeOf("function");
    expect(confirm).not.toHaveBeenCalled();
  });

  it("refuses when the user stays, and the page stays guarded", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    act(() => root.render(<Guarded unsaved />));
    expect(confirmLeave()).toBeNull();
    expect(confirm).toHaveBeenCalledWith("Leave the draft?");
    expect(closingTabAsks()).toBe(true);
  });

  it("keeps the page guarded after the user agrees until the caller leaves", () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    act(() => root.render(<Guarded unsaved />));
    const leave = confirmLeave();
    if (!leave) throw new Error("the user agreed to leave");

    // The action the user agreed to, such as signing out, failed, so the page never unloaded.
    expect(closingTabAsks()).toBe(true);

    leave();
    expect(closingTabAsks()).toBe(false);
  });
});
