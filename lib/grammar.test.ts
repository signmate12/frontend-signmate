import { describe, expect, it } from "vitest";
import {
  buildEnglishSentence,
  buildKhmerSentence,
  coalesceTokens,
  deduplicateConsecutiveWords,
  normalizeTokenText,
} from "./grammar";

const p = (text: string, khmer = "", confidence = 0.9) => ({
  text,
  khmer_text: khmer,
  confidence,
  model: "test_v2",
});

describe("grammar smoothing engine", () => {
  it("normalizes single tokens and letters correctly", () => {
    expect(normalizeTokenText("letter_a")).toEqual({ isLetter: true, value: "A" });
    expect(normalizeTokenText("letter_z")).toEqual({ isLetter: true, value: "Z" });
    expect(normalizeTokenText("b")).toEqual({ isLetter: true, value: "B" });
    expect(normalizeTokenText("thank_you")).toEqual({ isLetter: false, value: "thank you" });
    expect(normalizeTokenText("hello")).toEqual({ isLetter: false, value: "hello" });
  });

  it("coalesces consecutive fingerspelled letters into cohesive words", () => {
    const tokens = [
      p("letter_h"),
      p("letter_e"),
      p("letter_l"),
      p("letter_l"),
      p("letter_o"),
      p("world"),
    ];
    const coalesced = coalesceTokens(tokens);
    expect(coalesced).toHaveLength(2);
    expect(coalesced[0].text).toBe("HELLO");
    expect(coalesced[0].isFingerspelled).toBe(true);
    expect(coalesced[1].text).toBe("world");
    expect(coalesced[1].isFingerspelled).toBe(false);
  });

  it("deduplicates immediate consecutive identical words", () => {
    const words = [p("hello"), p("hello"), p("friend"), p("friend"), p("hello")];
    const deduplicated = deduplicateConsecutiveWords(words);
    expect(deduplicated).toHaveLength(3);
    expect(deduplicated.map((w) => w.text)).toEqual(["hello", "friend", "hello"]);
  });

  it("smooths English declarative sentences with capitalization and period", () => {
    const words = [p("i"), p("love"), p("you")];
    const sentence = buildEnglishSentence(words);
    expect(sentence).toBe("I love you.");
  });

  it("smooths gloss order for question patterns", () => {
    const words = [p("you"), p("name"), p("what")];
    const sentence = buildEnglishSentence(words);
    expect(sentence).toBe("What is your name?");
  });

  it("adds question marks to English questions", () => {
    const words = [p("how"), p("are"), p("you")];
    const sentence = buildEnglishSentence(words);
    expect(sentence).toBe("How are you?");
  });

  it("adds exclamation mark to single greeting or exclamation", () => {
    expect(buildEnglishSentence([p("hello")])).toBe("Hello!");
    expect(buildEnglishSentence([p("perfect")])).toBe("Perfect!");
  });

  it("smooths Khmer declarative sentence with khan (។)", () => {
    const words = [p("mother", "ម្តាយ"), p("love", "ស្រឡាញ់"), p("me", "ខ្ញុំ")];
    const sentence = buildKhmerSentence(words);
    expect(sentence).toBe("ម្តាយ ស្រឡាញ់ ខ្ញុំ។");
  });

  it("smooths Khmer questions with question mark (?)", () => {
    const words = [p("how are you", "សុខសប្បាយជាទេ")];
    const sentence = buildKhmerSentence(words);
    expect(sentence).toBe("សុខសប្បាយជាទេ?");
  });

  it("smooths Khmer exclamations with exclamation mark (!)", () => {
    const words = [p("hello", "សួស្តី")];
    const sentence = buildKhmerSentence(words);
    expect(sentence).toBe("សួស្តី!");
  });

  it("handles empty arrays gracefully", () => {
    expect(buildEnglishSentence([])).toBe("");
    expect(buildKhmerSentence([])).toBe("");
  });
});
