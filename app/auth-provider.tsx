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
import { getMyProfile, ProfileApiError, type Profile } from "../lib/profile";
import { useOptionalTheme } from "@/components/theme-provider";
import { useOptionalLanguage } from "@/components/language-provider";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type AuthContextValue = {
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
  logout: (options?: KeycloakLogoutOptions | unknown) => Promise<void>;
  token: string | undefined;
};

const AuthContext = createContext<AuthContextValue | null>(null);
let initialization: Promise<boolean> | null = null;

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const [keycloak] = useState(getKeycloak);
  const [isReady, setIsReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<KeycloakTokenParsed | null>(null);
  const [token, setToken] = useState<string>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const sessionRecoveryStarted = useRef(false);

  const handleSessionExpired = useCallback(async () => {
    if (typeof window === "undefined" || sessionRecoveryStarted.current) return;
    sessionRecoveryStarted.current = true;

    const redirectUri = buildReauthenticationRedirectUri(
      window.location.origin,
      window.location.pathname,
      window.location.search,
      window.location.hash,
    );
    setIsAuthenticated(false);
    setUser(null);
    setToken(undefined);
    setProfile(null);
    setProfileError(null);

    try {
      await keycloak.logout({ redirectUri });
    } catch {
      window.location.assign(redirectUri);
    }
  }, [keycloak]);

  const refreshProfile = useCallback(async (profileOverride?: Profile) => {
    if (profileOverride) {
      setProfile(profileOverride);
      setProfileError(null);
      return profileOverride;
    }

    if (!keycloak.token) {
      setProfile(null);
      return null;
    }

    setProfileLoading(true);
    setProfileError(null);
    try {
      const nextProfile = await getMyProfile(apiUrl, keycloak.token);
      setProfile(nextProfile);
      return nextProfile;
    } catch (error) {
      if (error instanceof ProfileApiError && error.status === 401) {
        // Attempt a token refresh before concluding the session is dead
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
        if (keycloak.tokenParsed) {
          const p = keycloak.tokenParsed;
          const fallbackRoles = [
            ...((p.realm_access?.roles as string[]) || []),
            ...((p.resource_access?.["signmate-web"]?.roles as string[]) || []),
          ];
          const primaryRole = fallbackRoles.includes("admin")
            ? "admin"
            : fallbackRoles.includes("researcher")
            ? "researcher"
            : "user";
          const restrictedProfile: Profile = {
            id: p.sub || "",
            name: (p.name as string) || (p.preferred_username as string) || "User",
            username: (p.preferred_username as string) || (p.sub as string) || "",
            email: (p.email as string) || "",
            roles: fallbackRoles,
            emailVerified: Boolean(p.email_verified),
            primaryRole,
            accountStatus: isDisabled ? "DISABLED" : "SUSPENDED",
            createdAt: null,
            profilePreferences: {},
            suspensionReason: detail,
          };
          setProfile(restrictedProfile);
        }
        setProfileError(detail);
        return null;
      }

      // If profile API fails for reasons other than confirmed expired or restricted session,
      // construct a fallback profile from verified JWT claims to avoid infinite logout loops.
      if (keycloak.tokenParsed) {
        const p = keycloak.tokenParsed;
        const fallbackRoles = [
          ...((p.realm_access?.roles as string[]) || []),
          ...((p.resource_access?.["signmate-web"]?.roles as string[]) || []),
        ];
        const primaryRole = fallbackRoles.includes("admin")
          ? "admin"
          : fallbackRoles.includes("researcher")
          ? "researcher"
          : "user";
        const fallbackProfile: Profile = {
          id: p.sub || "",
          name: (p.name as string) || (p.preferred_username as string) || "User",
          username: (p.preferred_username as string) || (p.sub as string) || "",
          email: (p.email as string) || "",
          roles: fallbackRoles,
          emailVerified: Boolean(p.email_verified),
          primaryRole,
          accountStatus: "ACTIVE",
          createdAt: null,
          profilePreferences: {},
        };
        setProfile(fallbackProfile);
        return fallbackProfile;
      }

      setProfileError(error instanceof Error ? error.message : "Unable to load profile");
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, [handleSessionExpired, keycloak]);

  useEffect(() => {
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
          // Authentication is complete once Keycloak validates the callback. Do not
          // keep the application behind the profile API request; that request can
          // finish in the background after the dashboard has rendered.
          void refreshProfile();
          // Automatic post-login routing check:
          // If the page was loaded with OAuth callback artifacts (state/code/session_state)
          // while on public entry paths ("/" or "/login"), route immediately to the dashboard.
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
            // Only trigger session expiration if user is not in a temporary suspension state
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
  }, [handleSessionExpired, keycloak, refreshProfile, router]);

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
  const currentTheme = themeCtx?.theme ?? storedTheme ?? "dark";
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

  const login = useCallback(
    async (options?: KeycloakLoginOptions | unknown) => {
      if (initialization) {
        await initialization.catch(() => undefined);
      }
      const cleanOptions =
        options && typeof options === "object" && !("nativeEvent" in options) && !("preventDefault" in options)
          ? (options as KeycloakLoginOptions)
          : undefined;

      // Determine smart contextual redirect destination
      let defaultRedirect = "/dashboard";
      if (typeof window !== "undefined") {
        const currentPath = window.location.pathname;
        if (currentPath !== "/" && currentPath !== "/login") {
          defaultRedirect = window.location.pathname + window.location.search;
        }
        defaultRedirect = `${window.location.origin}${defaultRedirect.startsWith("/") ? defaultRedirect : `/${defaultRedirect}`}`;
      }

      const finalRedirectUri = cleanOptions?.redirectUri || defaultRedirect;

      // If already authenticated, route immediately into the application!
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
    [keycloak, isAuthenticated, prepareAuthUrl, router]
  );

  const register = useCallback(
    async (options?: KeycloakRegisterOptions | unknown) => {
      if (initialization) {
        await initialization.catch(() => undefined);
      }
      const cleanOptions =
        options && typeof options === "object" && !("nativeEvent" in options) && !("preventDefault" in options)
          ? (options as KeycloakRegisterOptions)
          : undefined;

      const defaultRedirect = typeof window !== "undefined" ? `${window.location.origin}/dashboard` : undefined;
      const finalRedirectUri = cleanOptions?.redirectUri || defaultRedirect;

      // If already authenticated, route directly into the dashboard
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
    [keycloak, isAuthenticated, prepareAuthUrl, router]
  );

  const logout = useCallback(async (options?: KeycloakLogoutOptions | unknown) => {
    if (initialization) {
      await initialization.catch(() => undefined);
    }
    const cleanOptions =
      options && typeof options === "object" && !("nativeEvent" in options) && !("preventDefault" in options)
        ? (options as KeycloakLogoutOptions)
        : undefined;
    const redirectUri = cleanOptions?.redirectUri ?? (typeof window !== "undefined" ? window.location.origin : undefined);
    return keycloak.logout({ ...cleanOptions, redirectUri });
  }, [keycloak]);

  const value = useMemo(() => ({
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
    logout,
  }), [keycloak, isReady, isAuthenticated, user, profile, profileLoading, profileError, refreshProfile, handleSessionExpired, token, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
