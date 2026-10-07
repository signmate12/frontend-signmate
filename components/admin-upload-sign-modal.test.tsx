import { describe, expect, it } from "vitest";
import { AdminUploadSignModal } from "./admin-upload-sign-modal";

describe("AdminUploadSignModal", () => {
  it("is exported as a React functional component", () => {
    expect(typeof AdminUploadSignModal).toBe("function");
  });
});
