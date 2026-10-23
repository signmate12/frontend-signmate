import { describe, expect, it } from "vitest";
import { PwaRegister, usePwaInstall } from "./pwa-register";

describe("PwaRegister and usePwaInstall", () => {
  it("exports PwaRegister component and usePwaInstall hook", () => {
    expect(typeof PwaRegister).toBe("function");
    expect(typeof usePwaInstall).toBe("function");
  });
});
