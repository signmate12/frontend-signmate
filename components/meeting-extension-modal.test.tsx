import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LanguageProvider } from "./language-provider";
import { MeetingExtensionModal } from "./meeting-extension-modal";

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: { children: React.ReactNode; open?: boolean }) =>
    open ? <div data-testid="dialog-root">{children}</div> : null,
  DialogContent: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div className={className} data-testid="dialog-content">{children}</div>
  ),
  DialogHeader: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
  DialogTitle: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <h2 className={className}>{children}</h2>
  ),
  DialogDescription: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <p className={className}>{children}</p>
  ),
  DialogTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  DialogClose: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("MeetingExtensionModal", () => {
  it("exports MeetingExtensionModal component", () => {
    expect(typeof MeetingExtensionModal).toBe("function");
  });

  it("renders null or empty content when isOpen is false", () => {
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <MeetingExtensionModal
          isOpen={false}
          onClose={vi.fn()}
          apiUrl="http://localhost:8000"
        />
      </LanguageProvider>
    );
    expect(html).not.toContain("SignMate Video Call");
    expect(html).not.toContain("signmate-video-call-extension.zip");
  });

  it("renders subtitle HUD elements, download links, and sync credentials when isOpen is true", () => {
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <MeetingExtensionModal
          isOpen={true}
          onClose={vi.fn()}
          apiUrl="https://api.signmate.app"
          token="test-session-jwt-token-xyz"
          latestSignKhmer="ជំរាបសួរ"
          latestSignEnglish="Hello / Greetings"
          latestConfidence={0.96}
        />
      </LanguageProvider>
    );

    // Modal dialog title and description
    expect(html).toContain("SignMate Video Call");
    expect(html).toContain("Meeting Extension");
    expect(html).toContain("Apply real-time Cambodian Sign Language (KSL) captions directly inside Google Meet");

    // Extension download option and zip package name
    expect(html).toContain("signmate-video-call-extension.zip");
    expect(html).toContain("Download Extension (.zip)");

    // Picture-in-Picture floating call overlay option
    expect(html).toContain("Launch Floating Call Overlay");

    // Live Preview of In-Call Caption Bar
    expect(html).toContain("In-Meeting Live Caption Overlay Preview");
    expect(html).toContain("ជំរាបសួរ");
    expect(html).toContain("Hello / Greetings");
    expect(html).toContain("96%");
    expect(html).toContain("Google Meet / Zoom / Teams Active Stream");

    // Sync configuration details
    expect(html).toContain("https://api.signmate.app");
    expect(html).toContain("test-session-jwt...");
    expect(html).toContain("chrome://extensions");
  });
});
