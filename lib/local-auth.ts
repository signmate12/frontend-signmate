export type AuthTokenClaims = {
  sub?: string;
  email?: string;
  preferred_username?: string;
  name?: string;
  picture?: string;
  email_verified?: boolean;
  roles?: string[];
  realm_access?: { roles?: string[] };
  resource_access?: Record<string, { roles?: string[] }>;
  exp?: number;
  iat?: number;
  [key: string]: unknown;
};

export type LocalAuthUser = {
  id: string;
  email: string;
  username: string;
  display_name: string;
  roles: string[];
  primary_role: string;
  email_verified: boolean;
  account_status: string;
};

export type LocalAuthResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  session_expires_in?: number;
  user: LocalAuthUser;
};

export type StoredAuthSession = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  sessionExpiresAt: number;
  rememberMe: boolean;
  user: LocalAuthUser;
};

const SESSION_STORAGE_KEY = "signmate_local_auth_session";

export class LocalAuthApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "LocalAuthApiError";
  }
}

export function buildReauthenticationRedirectUri(
  origin: string,
  pathname: string,
  search = "",
  hash = "",
): string {
  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("redirect", `${pathname}${search}${hash}` || "/dashboard");
  return loginUrl.toString();
}

export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  return trimmed;
}

export function parseJwtToTokenParsed(token: string, fallbackUser?: LocalAuthUser | null): AuthTokenClaims {
  try {
    const parts = token.split(".");
    if (parts.length === 3) {
      const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
      const json = typeof window !== "undefined" ? window.atob(padded) : Buffer.from(padded, "base64").toString("utf-8");
      const decoded = JSON.parse(json) as Record<string, unknown>;
      const roles = Array.isArray(decoded.roles)
        ? (decoded.roles as string[])
        : Array.isArray((decoded.realm_access as { roles?: string[] } | undefined)?.roles)
          ? ((decoded.realm_access as { roles: string[] }).roles)
          : fallbackUser?.roles ?? ["user"];
      return {
        ...decoded,
        sub: String(decoded.sub ?? fallbackUser?.id ?? ""),
        email: String(decoded.email ?? fallbackUser?.email ?? ""),
        preferred_username: String(decoded.preferred_username ?? fallbackUser?.username ?? ""),
        name: String(decoded.name ?? fallbackUser?.display_name ?? ""),
        roles,
        realm_access: { roles },
      };
    }
  } catch {
    // Fall back to user object below
  }
  const roles = fallbackUser?.roles ?? ["user"];
  return {
    sub: fallbackUser?.id ?? "",
    email: fallbackUser?.email ?? "",
    preferred_username: fallbackUser?.username ?? "",
    name: fallbackUser?.display_name ?? "",
    roles,
    realm_access: { roles },
  };
}

export function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function loadStoredSession(): StoredAuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const fromSession = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    const fromLocal = fromSession ? null : window.localStorage.getItem(SESSION_STORAGE_KEY);
    const raw = fromSession ?? fromLocal;
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
    if (!parsed.accessToken || !parsed.refreshToken || !parsed.user) return null;

    const expiresAt = typeof parsed.expiresAt === "number" ? parsed.expiresAt : 0;
    const hasSessionExpiry = typeof parsed.sessionExpiresAt === "number" && parsed.sessionExpiresAt > 0;
    const sessionExpiresAt = hasSessionExpiry ? (parsed.sessionExpiresAt as number) : expiresAt;

    // Enforce absolute session deadline (and expire legacy sessions lacking sessionExpiresAt once access token expires)
    if (sessionExpiresAt <= Date.now()) {
      clearStoredSession();
      return null;
    }

    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      expiresAt,
      sessionExpiresAt,
      rememberMe: typeof parsed.rememberMe === "boolean" ? parsed.rememberMe : Boolean(fromLocal),
      user: parsed.user,
    };
  } catch {
    return null;
  }
}

export function saveStoredSession(response: LocalAuthResponse, rememberMe = false): StoredAuthSession {
  const defaultSessionSeconds = rememberMe ? 86400 : 43200;
  const sessionTtlSeconds = Math.max(60, response.session_expires_in || defaultSessionSeconds);
  const accessTtlSeconds = Math.max(60, response.expires_in || 1800);
  const now = Date.now();
  const session: StoredAuthSession = {
    accessToken: response.access_token,
    refreshToken: response.refresh_token,
    expiresAt: now + accessTtlSeconds * 1000,
    sessionExpiresAt: now + sessionTtlSeconds * 1000,
    rememberMe: Boolean(rememberMe),
    user: response.user,
  };
  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(session);
    try {
      if (rememberMe) {
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
        window.localStorage.setItem(SESSION_STORAGE_KEY, serialized);
      } else {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, serialized);
      }
    } catch {
      // Ignore storage quota errors
    }
  }
  return session;
}

async function readAuthResponse(response: Response, fallbackMessage: string): Promise<LocalAuthResponse> {
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const detail =
      payload && typeof payload === "object" && "detail" in payload && typeof (payload as { detail?: unknown }).detail === "string"
        ? (payload as { detail: string }).detail
        : payload && typeof payload === "object" && "message" in payload && typeof (payload as { message?: unknown }).message === "string"
          ? (payload as { message: string }).message
          : fallbackMessage;
    throw new LocalAuthApiError(detail, response.status);
  }
  return payload as LocalAuthResponse;
}

export async function loginWithPassword(
  apiUrl: string,
  identifier: string,
  password: string,
  rememberMeOrFetcher: boolean | typeof fetch = false,
  maybeFetcher?: typeof fetch,
): Promise<LocalAuthResponse> {
  const rememberMe = typeof rememberMeOrFetcher === "boolean" ? rememberMeOrFetcher : false;
  const fetcher = typeof rememberMeOrFetcher === "function" ? rememberMeOrFetcher : (maybeFetcher ?? fetch);
  const response = await fetcher(`${apiUrl.replace(/\/$/, "")}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: identifier.trim(), password, remember_me: rememberMe }),
  });
  return readAuthResponse(response, "Invalid email/username or password");
}

export async function registerWithPassword(
  apiUrl: string,
  params: {
    email: string;
    password: string;
    displayName?: string;
    username?: string;
    rememberMe?: boolean;
  },
  fetcher: typeof fetch = fetch,
): Promise<LocalAuthResponse> {
  const response = await fetcher(`${apiUrl.replace(/\/$/, "")}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: params.email.trim(),
      password: params.password,
      display_name: params.displayName?.trim() || undefined,
      username: params.username?.trim() || undefined,
      remember_me: Boolean(params.rememberMe),
    }),
  });
  return readAuthResponse(response, "Registration failed");
}

export async function refreshLocalSession(
  apiUrl: string,
  refreshToken: string,
  fetcher: typeof fetch = fetch,
): Promise<LocalAuthResponse> {
  const response = await fetcher(`${apiUrl.replace(/\/$/, "")}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  return readAuthResponse(response, "Session expired. Please sign in again.");
}

export async function logoutSession(
  apiUrl: string,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  try {
    await fetcher(`${apiUrl.replace(/\/$/, "")}/api/v1/auth/logout`, {
      method: "POST",
    });
  } catch {
    // Best-effort logout acknowledgement
  }
}
