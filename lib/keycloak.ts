import Keycloak, { type KeycloakInstance } from "keycloak-js";

let instance: KeycloakInstance | null = null;

export function getKeycloak(): KeycloakInstance {
  if (!instance) {
    instance = new Keycloak({
      url: process.env.NEXT_PUBLIC_KEYCLOAK_URL ?? "http://localhost:8080",
      realm: process.env.NEXT_PUBLIC_KEYCLOAK_REALM ?? "signmate",
      clientId: process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID ?? "signmate-web",
    });
  }
  return instance;
}

export function buildKeycloakAuthUrl(
  rawUrl: string,
  theme: "dark" | "light" | string,
  language: "kh" | "en" | string
): string {
  const targetLocale = language === "kh" || language === "km" ? "km" : "en";
  const url = new URL(rawUrl);
  url.searchParams.set("theme", theme);
  url.searchParams.set("lang", language);
  url.searchParams.set("ui_locales", targetLocale);
  url.searchParams.set("kc_locale", targetLocale);

  const ru = url.searchParams.get("redirect_uri");
  if (ru) {
    try {
      const ruUrl = new URL(ru);
      ruUrl.searchParams.set("theme", theme);
      ruUrl.searchParams.set("lang", language);
      url.searchParams.set("redirect_uri", ruUrl.toString());
    } catch {
      // ignore
    }
  }

  return url.toString();
}
