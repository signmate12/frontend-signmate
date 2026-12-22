import { describe, expect, it, vi } from "vitest";
import {
  getAuthMode,
  LocalAuthApiError,
  loginWithPassword,
  parseJwtToTokenParsed,
  refreshLocalSession,
  registerWithPassword,
} from "./local-auth";

describe("local-auth client", () => {
  it("defaults to built-in local auth mode", () => {
    expect(getAuthMode()).toBe("local");
  });

  it("parses JWT payload claims into KeycloakTokenParsed-compatible object", () => {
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
    expect(parsed.realm_access?.roles).toEqual(["admin", "researcher", "user"]);
  });

  it("calls /api/v1/auth/login and returns tokens", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          access_token: "acc-1",
          refresh_token: "ref-1",
          token_type: "bearer",
          expires_in: 3600,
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
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const res = await loginWithPassword("http://localhost:8000", "dara@signmate.kh", "Password123!", fetcher);
    expect(res.access_token).toBe("acc-1");
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/auth/login",
      expect.objectContaining({ method: "POST" }),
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
      access_token: "acc-2",
      refresh_token: "ref-2",
      token_type: "bearer",
      expires_in: 3600,
      user: {
        id: "u2",
        email: "new@signmate.kh",
        username: "newuser",
        display_name: "New User",
        roles: ["user"],
        primary_role: "user",
        email_verified: true,
        account_status: "ACTIVE",
      },
    };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(payload), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(payload), { status: 200 }));

    const reg = await registerWithPassword(
      "http://localhost:8000",
      { email: "new@signmate.kh", password: "Password123!", displayName: "New User" },
      fetcher,
    );
    expect(reg.user.username).toBe("newuser");

    const ref = await refreshLocalSession("http://localhost:8000", "ref-2", fetcher);
    expect(ref.access_token).toBe("acc-2");
  });
});
