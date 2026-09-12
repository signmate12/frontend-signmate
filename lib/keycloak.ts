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
