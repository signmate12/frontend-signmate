"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  KeycloakInstance,
  KeycloakLoginOptions,
  KeycloakLogoutOptions,
  KeycloakRegisterOptions,
  KeycloakTokenParsed,
} from "keycloak-js";

import { getKeycloak, buildKeycloakAuthUrl, buildReauthenticationRedirectUri } from "../lib/keycloak";
import {
  clearStoredSession,
  getAuthMode,
  loadStoredSession,
  loginWithPassword,
  parseJwtToTokenParsed,
  refreshLocalSession,
  registerWithPassword,
  saveStoredSession,
  type AuthMode,
  type LocalAuthResponse,
} from "../lib/local-auth";
import { getMyProfile, ProfileApiError, type Profile } from "../lib/profile";
import { useOptionalTheme } from "@/components/theme-provider";
import { useOptionalLanguage } from "@/components/language-provider";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type AuthContextValue = {
  authMode: AuthMode;
  keycloak: KeycloakInstance;
  isReady: boolean;
  isAuthenticated: boolean;
  user: KeycloakTokenParsed | null;
  profile: Profile | null;
  profileLoading: boolean;
  profileError: string | null;
  refreshProfile: (profileOverride?: Profile) => Promise<Profile | null>;
  handleSessionExpired: () => Promise<void>;
  login: (options?: KeycloakLoginOptions | unknown) => Promise<void>;
  register: (options?: KeycloakRegisterOptions | unknown) => Promise<void>;
  loginWithCredentials: (identifier: string, password: string) => Promise<LocalAuthResponse>;
  registerWithCredentials: (params: {
    email: string;
    password: string;
    displayName?: string;
    username?: string;
  }) => Promise<LocalAuthResponse>;
  logout: (options?: KeycloakLogoutOptions | unknown) => Promise<void>;
  token: string | undefined;
};

const AuthContext = createContext<AuthContextValue | null>(null);
let initialization: Promise<boolean> | null = null;

function fallbackProfileFromToken(
  tokenParsed: KeycloakTokenParsed,
  accountStatus: string = "ACTIVE",
  suspensionReason?: string | null,
): Profile {
  const fallbackRoles = Array.from(
    new Set([
      ...((tokenParsed.realm_access?.roles as string[]) || []),
      ...((tokenParsed.resource_access?.["signmate-web"]?.roles as string[]) || []),
      ...(Array.isArray((tokenParsed as Record<string, unknown>).roles)
        ? ((tokenParsed as Record<string, unknown>).roles as string[])
        : []),
    ]),
  );
  const primaryRole = fallbackRoles.includes("admin")
    ? "admin"
    : fallbackRoles.includes("researcher")
      ? "researcher"
      : "user";
  return {
    id: tokenParsed.sub || "",
    name: (tokenParsed.name as string) || (tokenParsed.preferred_username as string) || "User",
    username: (tokenParsed.preferred_username as string) || (tokenParsed.sub as string) || "",
    email: (tokenParsed.email as string) || "",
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
  const authMode = getAuthMode();
  const [keycloak] = useState(getKeycloak);
  const [isReady, setIsReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<KeycloakTokenParsed | null>(null);
  const [token, setToken] = useState<string>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const sessionRecoveryStarted = useRef(false);
  const tokenRef = useRef<string | undefined>(undefined);
  const userRef = useRef<KeycloakTokenParsed | null>(null);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const applyLocalAuthResponse = useCallback((res: LocalAuthResponse) => {
    const session = saveStoredSession(res);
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

    const redirectUri = buildReauthenticationRedirectUri(
      window.location.origin,
      window.location.pathname,
      window.location.search,
      window.location.hash,
    );
    clearStoredSession();
    tokenRef.current = undefined;
    userRef.current = null;
    setIsAuthenticated(false);
    setUser(null);
    setToken(undefined);
    setProfile(null);
    setProfileError(null);

    if (authMode === "local") {
      router.replace(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }

    try {
      await keycloak.logout({ redirectUri });
    } catch {
      window.location.assign(redirectUri);
    }
  }, [authMode, keycloak, router]);

  const refreshProfile = useCallback(async (profileOverride?: Profile) => {
    if (profileOverride) {
      setProfile(profileOverride);
      setProfileError(null);
      return profileOverride;
    }

    const activeToken = authMode === "local" ? tokenRef.current : keycloak.token;
    const activeTokenParsed = authMode === "local" ? userRef.current : keycloak.tokenParsed ?? null;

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
        if (authMode === "local") {
          const stored = loadStoredSession();
          if (stored?.refreshToken) {
            try {
              const refreshed = await refreshLocalSession(apiUrl, stored.refreshToken);
              const nextSession = applyLocalAuthResponse(refreshed);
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

        try {
          const refreshed = await keycloak.updateToken(5);
          if (refreshed && keycloak.token) {
            const retryProfile = await getMyProfile(apiUrl, keycloak.token);
            setProfile(retryProfile);
            return retryProfile;
          }
        } catch {
          await handleSessionExpired();
          return null;
        }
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
  }, [applyLocalAuthResponse, authMode, handleSessionExpired, keycloak]);

  // Built-in FastAPI local auth initialization & background token refresh
  useEffect(() => {
    if (authMode !== "local") return;
    let active = true;

    const initLocal = async () => {
      const stored = loadStoredSession();
      if (!stored) {
        if (active) setIsReady(true);
        return;
      }

      const nearExpiry = stored.expiresAt <= Date.now() + 60_000;
      if (nearExpiry) {
        try {
          const refreshed = await refreshLocalSession(apiUrl, stored.refreshToken);
          if (!active) return;
          applyLocalAuthResponse(refreshed);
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

    const interval = window.setInterval(() => {
      const stored = loadStoredSession();
      if (!stored) return;
      if (stored.expiresAt <= Date.now() + 5 * 60_000) {
        void refreshLocalSession(apiUrl, stored.refreshToken)
          .then((res) => {
            applyLocalAuthResponse(res);
          })
          .catch(() => {
            void handleSessionExpired();
          });
      }
    }, 60_000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [applyLocalAuthResponse, authMode, handleSessionExpired, refreshProfile]);

  // Optional Keycloak initialization (only when NEXT_PUBLIC_AUTH_MODE=keycloak)
  useEffect(() => {
    if (authMode !== "keycloak") return;
    let active = true;
    initialization ??= keycloak.init({
      onLoad: "check-sso",
      pkceMethod: "S256",
      silentCheckSsoRedirectUri: window.location.origin + "/silent-check-sso.html",
    });

    initialization
      .then((authenticated) => {
        if (!active) return;
        setIsAuthenticated(authenticated);
        setUser(authenticated ? keycloak.tokenParsed ?? null : null);
        setToken(keycloak.token);
        if (authenticated) {
          void refreshProfile();
          if (typeof window !== "undefined") {
            const hasAuthArtifacts =
              window.location.hash.includes("state=") ||
              window.location.hash.includes("code=") ||
              window.location.hash.includes("session_state=") ||
              window.location.search.includes("code=") ||
              window.location.search.includes("state=");
            const currentPath = window.location.pathname;
            if (currentPath === "/login" || (currentPath === "/" && hasAuthArtifacts)) {
              router.replace("/dashboard");
            }
          }
        } else {
          setProfile(null);
        }
        setIsReady(true);
      })
      .catch(() => active && setIsReady(true));

    const keycloakClient = getKeycloak();
    keycloakClient.onTokenExpired = () => {
      void keycloakClient
        .updateToken(30)
        .then(() => setToken(keycloakClient.token))
        .catch(() => {
          void handleSessionExpired();
        });
    };

    const refresh = window.setInterval(() => {
      if (keycloakClient.authenticated) {
        keycloakClient.updateToken(30)
          .then(() => setToken(keycloakClient.token))
          .catch(() => {
            void handleSessionExpired();
          });
        void refreshProfile();
      }
    }, 60000);

    return () => {
      active = false;
      keycloakClient.onTokenExpired = undefined;
      window.clearInterval(refresh);
    };
  }, [authMode, handleSessionExpired, keycloak, refreshProfile, router]);

  const themeCtx = useOptionalTheme();
  const langCtx = useOptionalLanguage();
  const storedTheme =
    typeof window !== "undefined"
      ? (localStorage.getItem("signmate_theme") as "dark" | "light" | null)
      : null;
  const storedLanguage =
    typeof window !== "undefined"
      ? (localStorage.getItem("signmate_language") as "kh" | "en" | null)
      : null;
  const currentTheme = themeCtx?.theme ?? storedTheme ?? "light";
  const currentLanguage = langCtx?.language ?? storedLanguage ?? "en";

  const prepareAuthUrl = useCallback(
    async (
      type: "login" | "register",
      cleanOptions?: KeycloakLoginOptions | KeycloakRegisterOptions
    ): Promise<string> => {
      const targetLocale = currentLanguage === "kh" ? "km" : "en";
      const mergedOptions = {
        ...cleanOptions,
        locale: cleanOptions?.locale ?? targetLocale,
      };

      const rawUrl =
        type === "register"
          ? typeof keycloak.createRegisterUrl === "function"
            ? await keycloak.createRegisterUrl(mergedOptions)
            : await keycloak.createLoginUrl({ ...mergedOptions, action: "register" })
          : await keycloak.createLoginUrl(mergedOptions);

      return buildKeycloakAuthUrl(rawUrl, currentTheme, currentLanguage);
    },
    [keycloak, currentTheme, currentLanguage]
  );

  const loginWithCredentials = useCallback(
    async (identifier: string, password: string): Promise<LocalAuthResponse> => {
      const response = await loginWithPassword(apiUrl, identifier, password);
      applyLocalAuthResponse(response);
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
    }): Promise<LocalAuthResponse> => {
      const response = await registerWithPassword(apiUrl, params);
      applyLocalAuthResponse(response);
      void refreshProfile();
      return response;
    },
    [applyLocalAuthResponse, refreshProfile],
  );

  const login = useCallback(
    async (options?: KeycloakLoginOptions | unknown) => {
      const cleanOptions =
        options && typeof options === "object" && !("nativeEvent" in options) && !("preventDefault" in options)
          ? (options as KeycloakLoginOptions)
          : undefined;

      if (authMode === "local") {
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
          if (currentPath !== "/" && currentPath !== "/login" && currentPath !== "/register") {
            redirectTarget = window.location.pathname + window.location.search;
          }
        }
        router.push(`/login?redirect=${encodeURIComponent(redirectTarget)}`);
        return;
      }

      if (initialization) {
        await initialization.catch(() => undefined);
      }

      let defaultRedirect = "/dashboard";
      if (typeof window !== "undefined") {
        const currentPath = window.location.pathname;
        if (currentPath !== "/" && currentPath !== "/login") {
          defaultRedirect = window.location.pathname + window.location.search;
        }
        defaultRedirect = `${window.location.origin}${defaultRedirect.startsWith("/") ? defaultRedirect : `/${defaultRedirect}`}`;
      }

      const finalRedirectUri = cleanOptions?.redirectUri || defaultRedirect;

      if (keycloak.authenticated || isAuthenticated) {
        if (typeof window !== "undefined") {
          try {
            const targetUrl = new URL(finalRedirectUri);
            router.push(targetUrl.pathname + targetUrl.search);
          } catch {
            router.push(finalRedirectUri.startsWith("/") ? finalRedirectUri : "/dashboard");
          }
        }
        return;
      }

      const finalOptions: KeycloakLoginOptions = {
        ...cleanOptions,
        redirectUri: finalRedirectUri,
      };

      try {
        const url = await prepareAuthUrl("login", finalOptions);
        if (typeof window !== "undefined") {
          window.location.assign(url);
          return;
        }
      } catch {
        // fallback
      }
      return keycloak.login(finalOptions);
    },
    [authMode, keycloak, isAuthenticated, prepareAuthUrl, router]
  );

  const register = useCallback(
    async (options?: KeycloakRegisterOptions | unknown) => {
      const cleanOptions =
        options && typeof options === "object" && !("nativeEvent" in options) && !("preventDefault" in options)
          ? (options as KeycloakRegisterOptions)
          : undefined;

      if (authMode === "local") {
        if (isAuthenticated) {
          router.push("/dashboard");
          return;
        }
        router.push("/register");
        return;
      }

      if (initialization) {
        await initialization.catch(() => undefined);
      }

      const defaultRedirect = typeof window !== "undefined" ? `${window.location.origin}/dashboard` : undefined;
      const finalRedirectUri = cleanOptions?.redirectUri || defaultRedirect;

      if (keycloak.authenticated || isAuthenticated) {
        if (typeof window !== "undefined") {
          router.push("/dashboard");
        }
        return;
      }

      const finalOptions: KeycloakRegisterOptions = {
        ...cleanOptions,
        redirectUri: finalRedirectUri,
      };

      try {
        const url = await prepareAuthUrl("register", finalOptions);
        if (typeof window !== "undefined") {
          window.location.assign(url);
          return;
        }
      } catch {
        // fallback
      }
      if (typeof keycloak.register === "function") {
        return keycloak.register(finalOptions);
      }
      return keycloak.login({ ...finalOptions, action: "register" });
    },
    [authMode, keycloak, isAuthenticated, prepareAuthUrl, router]
  );

  const logout = useCallback(async (options?: KeycloakLogoutOptions | unknown) => {
    const cleanOptions =
      options && typeof options === "object" && !("nativeEvent" in options) && !("preventDefault" in options)
        ? (options as KeycloakLogoutOptions)
        : undefined;

    if (authMode === "local") {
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
      router.push("/");
      return;
    }

    if (initialization) {
      await initialization.catch(() => undefined);
    }
    const redirectUri = cleanOptions?.redirectUri ?? (typeof window !== "undefined" ? window.location.origin : undefined);
    return keycloak.logout({ ...cleanOptions, redirectUri });
  }, [authMode, keycloak, router]);

  const value = useMemo(() => ({
    authMode,
    keycloak,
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
    authMode,
    keycloak,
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
