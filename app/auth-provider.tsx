"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { KeycloakInstance, KeycloakTokenParsed } from "keycloak-js";

import { getKeycloak } from "../lib/keycloak";

type AuthContextValue = {
  keycloak: KeycloakInstance;
  isReady: boolean;
  isAuthenticated: boolean;
  user: KeycloakTokenParsed | null;
  login: () => void;
  logout: () => void;
  token: string | undefined;
};

const AuthContext = createContext<AuthContextValue | null>(null);
let initialization: Promise<boolean> | null = null;

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [keycloak] = useState(getKeycloak);
  const [isReady, setIsReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<KeycloakTokenParsed | null>(null);
  const [token, setToken] = useState<string>();

  useEffect(() => {
    let active = true;
    initialization ??= keycloak.init({ onLoad: "check-sso", pkceMethod: "S256", silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html` });
    initialization
      .then((authenticated) => {
        if (!active) return;
        setIsAuthenticated(authenticated);
        setUser(authenticated ? keycloak.tokenParsed ?? null : null);
        setToken(keycloak.token);
        setIsReady(true);
      })
      .catch(() => active && setIsReady(true));

    const refresh = window.setInterval(() => {
      if (keycloak.authenticated) keycloak.updateToken(30).then(() => setToken(keycloak.token)).catch(() => undefined);
    }, 10000);
    return () => { active = false; window.clearInterval(refresh); };
  }, [keycloak]);

  const value = useMemo(() => ({
    keycloak, isReady, isAuthenticated, user, token,
    login: () => keycloak.login(), logout: () => keycloak.logout({ redirectUri: window.location.origin }),
  }), [keycloak, isReady, isAuthenticated, user, token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
