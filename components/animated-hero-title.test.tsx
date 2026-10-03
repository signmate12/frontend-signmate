import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AnimatedHeroTitle } from "./animated-hero-title";

describe("AnimatedHeroTitle", () => {
  it("renders words with staggered animation delays and highlight underline", () => {
    const html = renderToStaticMarkup(
      <AnimatedHeroTitle
        titlePart1="Direct person-to-person"
        titleHighlight="connection."
        className="hero-heading"
      />
    );

    // Verify tokens exist and hyphen-aware breaking is supported
    expect(html).toContain("Direct");
    expect(html).toContain("person-");
    expect(html).toContain("to-");
    expect(html).toContain("person");
    expect(html).toContain("<wbr/>");
    expect(html).toContain("connection.");

    // Verify animation classes are present
    expect(html).toContain("animate-hero-word-reveal");
    expect(html).toContain("animate-hero-line-draw");
    expect(html).toContain("hero-heading");

    // Verify staggered delays
    expect(html).toContain("animation-delay:0ms");
    expect(html).toContain("animation-delay:90ms");
    expect(html).toContain("animation-delay:180ms");
    expect(html).toContain("animation-delay:270ms");
  });

  it("handles Khmer text with staggered reveal", () => {
    const html = renderToStaticMarkup(
      <AnimatedHeroTitle
        titlePart1="ការសន្ទនារវាងមនុស្ស គួរតែមានភាព"
        titleHighlight="រលូន &amp; ជិតស្និទ្ធ។"
      />
    );

    expect(html).toContain("ការសន្ទនារវាងមនុស្ស");
    expect(html).toContain("គួរតែមានភាព");
    expect(html).toContain("animate-hero-word-reveal");
    expect(html).toContain("animate-hero-line-draw");
  });
});
