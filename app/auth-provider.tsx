"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  clearStoredSession,
  loadStoredSession,
  loginWithPassword,
  logoutSession,
  parseJwtToTokenParsed,
  refreshLocalSession,
  registerWithPassword,
  saveStoredSession,
  type AuthTokenClaims,
  type LocalAuthResponse,
} from "../lib/local-auth";
import { getMyProfile, ProfileApiError, type Profile } from "../lib/profile";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type AuthRedirectOptions = {
  redirectUri?: string;
};

type AuthContextValue = {
  isReady: boolean;
  isAuthenticated: boolean;
  user: AuthTokenClaims | null;
  profile: Profile | null;
  profileLoading: boolean;
  profileError: string | null;
  refreshProfile: (profileOverride?: Profile) => Promise<Profile | null>;
  handleSessionExpired: () => Promise<void>;
  login: (options?: AuthRedirectOptions | unknown) => Promise<void>;
  register: (options?: AuthRedirectOptions | unknown) => Promise<void>;
  loginWithCredentials: (
    identifier: string,
    password: string,
    rememberMe?: boolean,
  ) => Promise<LocalAuthResponse>;
  registerWithCredentials: (params: {
    email: string;
    password: string;
    displayName?: string;
    username?: string;
    rememberMe?: boolean;
  }) => Promise<LocalAuthResponse>;
  logout: (options?: AuthRedirectOptions | unknown) => Promise<void>;
  token: string | undefined;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function fallbackProfileFromToken(
  tokenParsed: AuthTokenClaims,
  accountStatus: string = "ACTIVE",
  suspensionReason?: string | null,
): Profile {
  const fallbackRoles = Array.from(
    new Set([
      ...((tokenParsed.realm_access?.roles as string[]) || []),
      ...(Array.isArray(tokenParsed.roles) ? tokenParsed.roles : []),
    ]),
  );
  const primaryRole = fallbackRoles.includes("admin")
    ? "admin"
    : fallbackRoles.includes("researcher")
      ? "researcher"
      : "user";
  return {
    id: tokenParsed.sub || "",
    name: tokenParsed.name || tokenParsed.preferred_username || "User",
    username: tokenParsed.preferred_username || tokenParsed.sub || "",
    email: tokenParsed.email || "",
    roles: fallbackRoles.length > 0 ? fallbackRoles : ["user"],
    emailVerified: Boolean(tokenParsed.email_verified ?? true),
    primaryRole,
    accountStatus,
    createdAt: null,
    profilePreferences: {},
    suspensionReason: suspensionReason ?? null,
  };
}

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<AuthTokenClaims | null>(null);
  const [token, setToken] = useState<string>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const sessionRecoveryStarted = useRef(false);
  const tokenRef = useRef<string | undefined>(undefined);
  const userRef = useRef<AuthTokenClaims | null>(null);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const applyLocalAuthResponse = useCallback((res: LocalAuthResponse, rememberMe = false) => {
    const session = saveStoredSession(res, rememberMe);
    const parsed = parseJwtToTokenParsed(session.accessToken, session.user);
    tokenRef.current = session.accessToken;
    userRef.current = parsed;
    sessionRecoveryStarted.current = false;
    setToken(session.accessToken);
    setUser(parsed);
    setIsAuthenticated(true);
    setProfile({
      id: session.user.id,
      name: session.user.display_name,
      username: session.user.username,
      email: session.user.email,
      roles: session.user.roles,
      emailVerified: session.user.email_verified,
      primaryRole: session.user.primary_role,
      accountStatus: session.user.account_status,
      createdAt: null,
      profilePreferences: {},
      suspensionReason: null,
    });
    setProfileError(null);
    return session;
  }, []);

  const handleSessionExpired = useCallback(async () => {
    if (typeof window === "undefined" || sessionRecoveryStarted.current) return;
    sessionRecoveryStarted.current = true;

    clearStoredSession();
    tokenRef.current = undefined;
    userRef.current = null;
    setIsAuthenticated(false);
    setUser(null);
    setToken(undefined);
    setProfile(null);
    setProfileError(null);

    const currentRedirect = window.location.pathname + window.location.search;
    const isAuthPage =
      window.location.pathname === "/login" ||
      window.location.pathname === "/register" ||
      window.location.pathname === "/signup";
    const target = isAuthPage
      ? "/login?reason=session_expired"
      : `/login?reason=session_expired&redirect=${encodeURIComponent(currentRedirect)}`;
    router.replace(target);
  }, [router]);

  const refreshProfile = useCallback(async (profileOverride?: Profile) => {
    if (profileOverride) {
      setProfile(profileOverride);
      setProfileError(null);
      return profileOverride;
    }

    const activeToken = tokenRef.current;
    const activeTokenParsed = userRef.current;

    if (!activeToken) {
      setProfile(null);
      return null;
    }

    setProfileLoading(true);
    setProfileError(null);
    try {
      const nextProfile = await getMyProfile(apiUrl, activeToken);
      setProfile(nextProfile);
      return nextProfile;
    } catch (error) {
      if (error instanceof ProfileApiError && error.status === 401) {
        const stored = loadStoredSession();
        if (stored?.refreshToken && stored.sessionExpiresAt > Date.now()) {
          try {
            const refreshed = await refreshLocalSession(apiUrl, stored.refreshToken);
            const nextSession = applyLocalAuthResponse(refreshed, stored.rememberMe);
            const retryProfile = await getMyProfile(apiUrl, nextSession.accessToken);
            setProfile(retryProfile);
            return retryProfile;
          } catch {
            await handleSessionExpired();
            return null;
          }
        }
        await handleSessionExpired();
        return null;
      }

      if (error instanceof ProfileApiError && error.status === 403) {
        const detail = error.message || "Account access is restricted";
        const isDisabled = detail.toLowerCase().includes("disabled");
        if (activeTokenParsed) {
          setProfile(
            fallbackProfileFromToken(
              activeTokenParsed,
              isDisabled ? "DISABLED" : "SUSPENDED",
              detail,
            ),
          );
        }
        setProfileError(detail);
        return null;
      }

      if (activeTokenParsed) {
        const fallback = fallbackProfileFromToken(activeTokenParsed, "ACTIVE");
        setProfile(fallback);
        return fallback;
      }

      setProfileError(error instanceof Error ? error.message : "Unable to load profile");
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, [applyLocalAuthResponse, handleSessionExpired]);

  useEffect(() => {
    let active = true;

    const validateAndRefreshSession = () => {
      const stored = loadStoredSession();
      if (!stored) {
        if (tokenRef.current) {
          void handleSessionExpired();
        }
        return;
      }
      if (stored.sessionExpiresAt <= Date.now()) {
        void handleSessionExpired();
        return;
      }
      if (stored.expiresAt <= Date.now() + 5 * 60_000) {
        void refreshLocalSession(apiUrl, stored.refreshToken)
          .then((res) => {
            applyLocalAuthResponse(res, stored.rememberMe);
          })
          .catch(() => {
            void handleSessionExpired();
          });
      }
    };

    const initLocal = async () => {
      const stored = loadStoredSession();
      if (!stored) {
        if (active) setIsReady(true);
        return;
      }

      if (stored.sessionExpiresAt <= Date.now()) {
        clearStoredSession();
        if (active) {
          setIsAuthenticated(false);
          setUser(null);
          setToken(undefined);
          setProfile(null);
          setIsReady(true);
        }
        return;
      }

      const nearExpiry = stored.expiresAt <= Date.now() + 60_000;
      if (nearExpiry) {
        try {
          const refreshed = await refreshLocalSession(apiUrl, stored.refreshToken);
          if (!active) return;
          applyLocalAuthResponse(refreshed, stored.rememberMe);
          void refreshProfile();
        } catch {
          clearStoredSession();
          if (active) {
            setIsAuthenticated(false);
            setUser(null);
            setToken(undefined);
            setProfile(null);
          }
        } finally {
          if (active) setIsReady(true);
        }
        return;
      }

      const parsed = parseJwtToTokenParsed(stored.accessToken, stored.user);
      if (!active) return;
      tokenRef.current = stored.accessToken;
      userRef.current = parsed;
      setToken(stored.accessToken);
      setUser(parsed);
      setIsAuthenticated(true);
      setIsReady(true);
      void refreshProfile();
    };

    void initLocal();

    const interval = window.setInterval(validateAndRefreshSession, 60_000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        validateAndRefreshSession();
      }
    };
    const onFocus = () => {
      validateAndRefreshSession();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [applyLocalAuthResponse, handleSessionExpired, refreshProfile]);

  const loginWithCredentials = useCallback(
    async (identifier: string, password: string, rememberMe = false): Promise<LocalAuthResponse> => {
      const response = await loginWithPassword(apiUrl, identifier, password, rememberMe);
      applyLocalAuthResponse(response, rememberMe);
      void refreshProfile();
      return response;
    },
    [applyLocalAuthResponse, refreshProfile],
  );

  const registerWithCredentials = useCallback(
    async (params: {
      email: string;
      password: string;
      displayName?: string;
      username?: string;
      rememberMe?: boolean;
    }): Promise<LocalAuthResponse> => {
      const response = await registerWithPassword(apiUrl, params);
      applyLocalAuthResponse(response, Boolean(params.rememberMe));
      void refreshProfile();
      return response;
    },
    [applyLocalAuthResponse, refreshProfile],
  );

  const login = useCallback(
    async (options?: AuthRedirectOptions | unknown) => {
      const cleanOptions =
        options && typeof options === "object" && !("nativeEvent" in options) && !("preventDefault" in options)
          ? (options as AuthRedirectOptions)
          : undefined;

      if (isAuthenticated) {
        router.push("/dashboard");
        return;
      }
      let redirectTarget = "/dashboard";
      if (cleanOptions?.redirectUri) {
        try {
          const url = new URL(cleanOptions.redirectUri);
          redirectTarget = url.pathname + url.search;
        } catch {
          if (cleanOptions.redirectUri.startsWith("/")) {
            redirectTarget = cleanOptions.redirectUri;
          }
        }
      } else if (typeof window !== "undefined") {
        const currentPath = window.location.pathname;
        if (currentPath !== "/" && currentPath !== "/login" && currentPath !== "/register" && currentPath !== "/signup") {
          redirectTarget = window.location.pathname + window.location.search;
        }
      }
      router.push(`/login?redirect=${encodeURIComponent(redirectTarget)}`);
    },
    [isAuthenticated, router]
  );

  const register = useCallback(async () => {
    if (isAuthenticated) {
      router.push("/dashboard");
      return;
    }
    router.push("/register");
  }, [isAuthenticated, router]);

  const logout = useCallback(async (options?: AuthRedirectOptions | unknown) => {
    const cleanOptions =
      options && typeof options === "object" && !("nativeEvent" in options) && !("preventDefault" in options)
        ? (options as AuthRedirectOptions)
        : undefined;

    void logoutSession(apiUrl);
    clearStoredSession();
    tokenRef.current = undefined;
    userRef.current = null;
    setIsAuthenticated(false);
    setUser(null);
    setToken(undefined);
    setProfile(null);
    setProfileError(null);
    if (cleanOptions?.redirectUri && typeof window !== "undefined") {
      try {
        const url = new URL(cleanOptions.redirectUri);
        if (url.origin === window.location.origin) {
          router.push(url.pathname + url.search);
          return;
        }
      } catch {
        // fall through
      }
    }
    router.push("/login?logged_out=1");
  }, [router]);

  const value = useMemo(() => ({
    isReady,
    isAuthenticated,
    user,
    profile,
    profileLoading,
    profileError,
    refreshProfile,
    handleSessionExpired,
    token,
    login,
    register,
    loginWithCredentials,
    registerWithCredentials,
    logout,
  }), [
    isReady,
    isAuthenticated,
    user,
    profile,
    profileLoading,
    profileError,
    refreshProfile,
    handleSessionExpired,
    token,
    login,
    register,
    loginWithCredentials,
    registerWithCredentials,
    logout,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
