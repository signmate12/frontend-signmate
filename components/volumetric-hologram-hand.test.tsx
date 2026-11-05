import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  VolumetricHologramHand,
  SIGN_TEMPLATES,
  resolveHologramSignKey,
} from "./volumetric-hologram-hand";
import { ThemeProvider } from "./theme-provider";

describe("VolumetricHologramHand", () => {
  it("contains 21 valid 3D landmarks for all 13 sign templates", () => {
    const expectedKeys = [
      "hello",
      "thank_you",
      "perfect",
      "yes",
      "no",
      "bye",
      "love",
      "sorry",
      "help",
      "stop",
      "water",
      "food",
      "understand",
    ];
    for (const key of expectedKeys) {
      const template = SIGN_TEMPLATES[key];
      expect(template, `Missing template for ${key}`).toBeDefined();
      expect(template.length).toBe(21);
      for (const pt of template) {
        expect(typeof pt.x).toBe("number");
        expect(typeof pt.y).toBe("number");
        expect(typeof pt.z).toBe("number");
      }
    }
  });

  it("resolves English, Khmer, and glossary IDs to canonical hologram sign keys", () => {
    expect(resolveHologramSignKey("sign-thankyou")).toBe("thank_you");
    expect(resolveHologramSignKey("", "How are you?", "សុខសប្បាយទេ")).toBe("perfect");
    expect(resolveHologramSignKey("sign-water", "Water", "ទឹក")).toBe("water");
    expect(resolveHologramSignKey("sign-food", "Food / Eat", "បាយ")).toBe("food");
    expect(resolveHologramSignKey("sign-understand", "Understand", "យល់")).toBe("understand");
    expect(resolveHologramSignKey("", "", "សុំទោស")).toBe("sorry");
    expect(resolveHologramSignKey("", "", "ស្រឡាញ់")).toBe("love");
  });

  it("renders canvas, bilingual status badge, render mode switcher, and camera presets", () => {
    const html = renderToStaticMarkup(
      <ThemeProvider>
        <VolumetricHologramHand
          signKey="hello"
          signKhmer="ជំរាបសួរ"
          signEnglish="Hello"
          initialMode="wireframe"
        />
      </ThemeProvider>
    );

    expect(html).toContain("<canvas");
    expect(html).toContain("ជំរាបសួរ");
    expect(html).toContain("HELLO");
    expect(html).toContain("wireframe");
    expect(html).toContain("FRONT");
    expect(html).toContain("SIDE");
  });
});
