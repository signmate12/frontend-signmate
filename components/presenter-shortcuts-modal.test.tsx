import { afterEach, describe, expect, it } from "vitest";
import { PresenterShortcutsModal, isDemoShortcutsEnabled } from "./presenter-shortcuts-modal";

describe("PresenterShortcutsModal", () => {
  const originalEnv = process.env.NEXT_PUBLIC_ENABLE_DEMO_SHORTCUTS;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.NEXT_PUBLIC_ENABLE_DEMO_SHORTCUTS;
    } else {
      process.env.NEXT_PUBLIC_ENABLE_DEMO_SHORTCUTS = originalEnv;
    }
  });

  it("exports PresenterShortcutsModal component function", () => {
    expect(typeof PresenterShortcutsModal).toBe("function");
  });

  it("is disabled by default and enabled only when NEXT_PUBLIC_ENABLE_DEMO_SHORTCUTS=true", () => {
    delete process.env.NEXT_PUBLIC_ENABLE_DEMO_SHORTCUTS;
    expect(isDemoShortcutsEnabled()).toBe(false);

    process.env.NEXT_PUBLIC_ENABLE_DEMO_SHORTCUTS = "false";
    expect(isDemoShortcutsEnabled()).toBe(false);

    process.env.NEXT_PUBLIC_ENABLE_DEMO_SHORTCUTS = "true";
    expect(isDemoShortcutsEnabled()).toBe(true);
  });
});
