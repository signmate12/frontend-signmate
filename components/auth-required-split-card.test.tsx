import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AuthRequiredSplitCard } from "./auth-required-split-card";

describe("AuthRequiredSplitCard", () => {
  it("renders English split layout with banner image and action buttons", () => {
    const onLogin = vi.fn();
    const html = renderToStaticMarkup(
      <AuthRequiredSplitCard onLogin={onLogin} language="en" backHref="/" />
    );

    // Verify left image banner and branding
    expect(html).toContain("signmate-auth-banner.jpg");
    expect(html).toContain("SignMate AI");
    expect(html).toContain("CSL Studio");
    expect(html).toContain("Real-time Cambodian Sign Language Recognition");
    expect(html).toContain("98.5% Landmark Precision");

    // Verify right authentication card and buttons
    expect(html).toContain("Sign In Required");
    expect(html).toContain("Please sign in to access your personal SignMate recognition studio");
    expect(html).toContain("Sign In with Keycloak");
    expect(html).toContain("Back to Website");
    expect(html).toContain("Protected by Keycloak Single Sign-On");
  });

  it("renders Khmer localized content correctly", () => {
    const onLogin = vi.fn();
    const html = renderToStaticMarkup(
      <AuthRequiredSplitCard onLogin={onLogin} language="kh" backHref="/" />
    );

    // Verify Khmer text
    expect(html).toContain("សូមចូលគណនីដើម្បីបន្ត");
    expect(html).toContain("ចូលគណនីជាមួយ Keycloak");
    expect(html).toContain("ត្រឡប់ទៅទំព័រដើម");
    expect(html).toContain("ការបកប្រែកាយវិការភាសាខ្មែរតាមពេលវេលាជាក់ស្តែង");
  });
});
