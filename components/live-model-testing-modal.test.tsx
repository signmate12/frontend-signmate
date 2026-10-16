import { describe, expect, it } from "vitest";
import { LiveModelTestingModal } from "./live-model-testing-modal";

describe("LiveModelTestingModal", () => {
  it("is exported as a React component function", () => {
    expect(typeof LiveModelTestingModal).toBe("function");
  });
});
