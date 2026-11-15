import { describe, expect, it } from "vitest";
import { getKeycloak, buildKeycloakAuthUrl, sanitizeRedirectPath } from "./keycloak";

describe("getKeycloak", () => {
  it("initializes and returns a singleton Keycloak instance", () => {
    const kc1 = getKeycloak();
    const kc2 = getKeycloak();
    expect(kc1).toBeDefined();
    expect(kc2).toBe(kc1);
  });
});

describe("buildKeycloakAuthUrl", () => {
  it("appends dark theme and Khmer locale parameters to authorization URL while preserving redirect_uri", () => {
    const base = "http://localhost:8080/realms/signmate/protocol/openid-connect/auth?client_id=signmate-web&redirect_uri=http%3A%2F%2Flocalhost%3A3000%2Fdashboard";
    const result = buildKeycloakAuthUrl(base, "dark", "kh");

    const url = new URL(result);
    expect(url.searchParams.get("theme")).toBe("dark");
    expect(url.searchParams.get("lang")).toBe("kh");
    expect(url.searchParams.get("ui_locales")).toBe("km");
    expect(url.searchParams.get("kc_locale")).toBe("km");

    // The redirect_uri must remain clean so PKCE token exchange succeeds without mismatch
    expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:3000/dashboard");
  });

  it("appends light theme and English locale parameters to authorization URL while preserving redirect_uri", () => {
    const base = "http://localhost:8080/realms/signmate/protocol/openid-connect/auth?client_id=signmate-web&redirect_uri=http%3A%2F%2Flocalhost%3A3000%2F";
    const result = buildKeycloakAuthUrl(base, "light", "en");

    const url = new URL(result);
    expect(url.searchParams.get("theme")).toBe("light");
    expect(url.searchParams.get("lang")).toBe("en");
    expect(url.searchParams.get("ui_locales")).toBe("en");
    expect(url.searchParams.get("kc_locale")).toBe("en");

    // The redirect_uri must remain clean
    expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:3000/");
  });

  it("sanitizes redirect paths to prevent open redirects", () => {
    expect(sanitizeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/datasets/123?tab=files")).toBe("/datasets/123?tab=files");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("")).toBe("/dashboard");
  });
});
