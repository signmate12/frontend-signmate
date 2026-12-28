import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildReauthenticationRedirectUri,
  clearStoredSession,
  loadStoredSession,
  LocalAuthApiError,
  loginWithPassword,
  parseJwtToTokenParsed,
  refreshLocalSession,
  registerWithPassword,
  sanitizeRedirectPath,
  saveStoredSession,
  type LocalAuthResponse,
} from "./local-auth";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

const sampleAuthResponse: LocalAuthResponse = {
  access_token: "acc-1",
  refresh_token: "ref-1",
  token_type: "bearer",
  expires_in: 1800,
  session_expires_in: 43200,
  user: {
    id: "u1",
    email: "dara@signmate.kh",
    username: "dara",
    display_name: "Dara",
    roles: ["user"],
    primary_role: "user",
    email_verified: true,
    account_status: "ACTIVE",
  },
};

describe("local-auth client", () => {
  beforeEach(() => {
    const sessionStorage = createMemoryStorage();
    const localStorage = createMemoryStorage();
    vi.stubGlobal("window", {
      sessionStorage,
      localStorage,
      atob: (value: string) => Buffer.from(value, "base64").toString("binary"),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("sanitizes redirect paths safely", () => {
    expect(sanitizeRedirectPath("/dashboard?tab=1")).toBe("/dashboard?tab=1");
    expect(sanitizeRedirectPath("https://evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath(null)).toBe("/dashboard");
  });

  it("builds reauthentication redirect URI to /login", () => {
    expect(
      buildReauthenticationRedirectUri("https://signmate.app", "/translate", "?mode=live", "#top"),
    ).toBe("https://signmate.app/login?redirect=%2Ftranslate%3Fmode%3Dlive%23top");
  });

  it("parses JWT payload claims into AuthTokenClaims", () => {
    const payload = {
      sub: "user-123",
      email: "dara@signmate.kh",
      preferred_username: "dara_sok",
      name: "Dara Sok",
      roles: ["admin", "researcher", "user"],
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const token = `eyJhbGciOiJIUzI1NiJ9.${encoded}.sig`;
    const parsed = parseJwtToTokenParsed(token);

    expect(parsed.sub).toBe("user-123");
    expect(parsed.email).toBe("dara@signmate.kh");
    expect(parsed.preferred_username).toBe("dara_sok");
    expect(parsed.roles).toEqual(["admin", "researcher", "user"]);
    expect(parsed.realm_access?.roles).toEqual(["admin", "researcher", "user"]);
  });

  it("stores default login in sessionStorage and rememberMe in localStorage", () => {
    saveStoredSession(sampleAuthResponse, false);
    expect(window.sessionStorage.getItem("signmate_local_auth_session")).not.toBeNull();
    expect(window.localStorage.getItem("signmate_local_auth_session")).toBeNull();
    expect(loadStoredSession()?.rememberMe).toBe(false);

    saveStoredSession({ ...sampleAuthResponse, session_expires_in: 86400 }, true);
    expect(window.localStorage.getItem("signmate_local_auth_session")).not.toBeNull();
    expect(window.sessionStorage.getItem("signmate_local_auth_session")).toBeNull();
    expect(loadStoredSession()?.rememberMe).toBe(true);

    clearStoredSession();
    expect(window.sessionStorage.getItem("signmate_local_auth_session")).toBeNull();
    expect(window.localStorage.getItem("signmate_local_auth_session")).toBeNull();
  });

  it("expires and clears sessions once sessionExpiresAt passes", () => {
    vi.useFakeTimers();
    const baseTime = new Date("2026-12-28T00:00:00Z").getTime();
    vi.setSystemTime(baseTime);

    saveStoredSession({ ...sampleAuthResponse, session_expires_in: 3600 }, true);
    expect(loadStoredSession()).not.toBeNull();

    // Advance past 1h absolute session deadline
    vi.setSystemTime(baseTime + 3601 * 1000);
    expect(loadStoredSession()).toBeNull();
    expect(window.localStorage.getItem("signmate_local_auth_session")).toBeNull();
  });

  it("calls /api/v1/auth/login and sends remember_me", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(sampleAuthResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res = await loginWithPassword(
      "http://localhost:8000",
      "dara@signmate.kh",
      "Password123!",
      true,
      fetcher,
    );
    expect(res.access_token).toBe("acc-1");
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/auth/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          identifier: "dara@signmate.kh",
          password: "Password123!",
          remember_me: true,
        }),
      }),
    );
  });

  it("throws LocalAuthApiError on 401 login failure", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Invalid email/username or password" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(
      loginWithPassword("http://localhost:8000", "bad@signmate.kh", "wrong", fetcher),
    ).rejects.toThrow(LocalAuthApiError);
  });

  it("calls /api/v1/auth/register and /api/v1/auth/refresh", async () => {
    const payload = {
      ...sampleAuthResponse,
      access_token: "acc-2",
      refresh_token: "ref-2",
      user: { ...sampleAuthResponse.user, id: "u2", email: "new@signmate.kh", username: "newuser" },
    };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(payload), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(payload), { status: 200 }));

    const reg = await registerWithPassword(
      "http://localhost:8000",
      {
        email: "new@signmate.kh",
        password: "Password123!",
        displayName: "New User",
        rememberMe: false,
      },
      fetcher,
    );
    expect(reg.user.username).toBe("newuser");

    const ref = await refreshLocalSession("http://localhost:8000", "ref-2", fetcher);
    expect(ref.access_token).toBe("acc-2");
  });
});
