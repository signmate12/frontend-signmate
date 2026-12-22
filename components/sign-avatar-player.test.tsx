import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  buildFingerspellAvatarSequence,
  interpolateSignSequences,
} from "@/lib/avatar-interpolator";
import { SignAvatarPlayer } from "./sign-avatar-player";

describe("SignAvatarPlayer and smooth landmark interpolation", () => {
  it("interpolates smooth transition frames between consecutive sign clips", () => {
    const clipA = buildFingerspellAvatarSequence("hello");
    const clipB = buildFingerspellAvatarSequence("letter_r");
    const stitched = interpolateSignSequences([clipA, clipB], 6);

    // 30 + 6 bridge + 30 = 66 frames
    expect(stitched.length).toBe(66);
    expect(stitched[0]).toEqual(clipA[0]);
    expect(stitched[65]).toEqual(clipB[29]);
  });

  it("renders avatar player with known sign and fingerspelled fallback badges", () => {
    const html = renderToStaticMarkup(
      <SignAvatarPlayer
        segments={[
          { label: "hello", textEn: "Hello", textKh: "សួស្តី" },
          { label: "letter_r", textEn: "Letter R", textKh: "អក្សរ R", isFingerspelled: true },
        ]}
      />,
    );
    expect(html).toContain("Smooth KSL Skeleton Avatar");
    expect(html).toContain("66 interpolated frames");
    expect(html).toContain("Fingerspelled");
  });
});
