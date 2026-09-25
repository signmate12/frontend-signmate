import { describe, expect, it } from "vitest";
import { getKeycloak } from "./keycloak";

describe("getKeycloak", () => {
  it("initializes and returns a singleton Keycloak instance", () => {
    const kc1 = getKeycloak();
    const kc2 = getKeycloak();
    expect(kc1).toBeDefined();
    expect(kc2).toBe(kc1);
  });
});
