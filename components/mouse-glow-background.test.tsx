import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ThemeProvider } from "./theme-provider";
import { MouseGlowBackground } from "./mouse-glow-background";

describe("MouseGlowBackground", () => {
  it("renders nothing during SSR / before desktop fine-pointer hydration (safe for touch & reduced-motion)", () => {
    const html = renderToStaticMarkup(
      <ThemeProvider>
        <MouseGlowBackground />
      </ThemeProvider>
    );
    expect(html).toBe("");
  });
});
