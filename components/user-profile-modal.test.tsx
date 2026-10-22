import { describe, expect, it } from "vitest";
import { UserProfileModal } from "./user-profile-modal";

describe("UserProfileModal", () => {
  it("exports UserProfileModal component", () => {
    expect(typeof UserProfileModal).toBe("function");
  });
});
