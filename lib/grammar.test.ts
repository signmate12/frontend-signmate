import { describe, expect, it } from "vitest";
import {
  buildEnglishSentence,
  buildKhmerSentence,
  coalesceTokens,
  deduplicateConsecutiveWords,
  exportSentenceToSrt,
  exportSessionTranscript,
  formatSrtTimestamp,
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

  it("smooths CADT20 location questions in English and Khmer", () => {
    const marketWhere = [p("market", "ផ្សារ"), p("where", "កន្លែងណា")];
    expect(buildEnglishSentence(marketWhere)).toBe("Where is the market?");
    expect(buildKhmerSentence(marketWhere)).toBe("តើផ្សារនៅឯណា?");

    const teacherWhere = [p("where", "កន្លែងណា"), p("teacher", "គ្រូ")];
    expect(buildEnglishSentence(teacherWhere)).toBe("Where is the teacher?");
    expect(buildKhmerSentence(teacherWhere)).toBe("តើលោកគ្រូនៅឯណា?");
  });

  it("smooths CADT20 shopping actions with school stationery in English and Khmer", () => {
    const buyBluePen = [p("buy", "ទិញ"), p("blue_pen", "ប៊ិចពណ៌ខៀវ")];
    expect(buildEnglishSentence(buyBluePen)).toBe("Buy a blue pen.");
    expect(buildKhmerSentence(buyBluePen)).toBe("ទិញប៊ិចពណ៌ខៀវ។");

    const buyBook = [p("buy", "ទិញ"), p("book", "សៀវភៅ")];
    expect(buildEnglishSentence(buyBook)).toBe("Buy a book.");
    expect(buildKhmerSentence(buyBook)).toBe("ទិញសៀវភៅ។");
  });

  it("smooths CADT20 directions and location positions in English and Khmer", () => {
    const marketLeft = [p("market", "ផ្សារ"), p("left", "ឆ្វេង")];
    expect(buildEnglishSentence(marketLeft)).toBe("The market is on the left.");
    expect(buildKhmerSentence(marketLeft)).toBe("ផ្សារនៅខាងឆ្វេង។");

    const turnRight = [p("right", "ស្តាំ")];
    expect(buildEnglishSentence(turnRight)).toBe("Turn right.");
    expect(buildKhmerSentence(turnRight)).toBe("បត់ស្តាំ។");
  });

  it("smooths CADT20 respect greetings and courtesy phrases in English and Khmer", () => {
    const helloTeacher = [p("hello", "សួស្តី"), p("teacher", "គ្រូ")];
    expect(buildEnglishSentence(helloTeacher)).toBe("Hello, teacher!");
    expect(buildKhmerSentence(helloTeacher)).toBe("ជំរាបសួរលោកគ្រូ!");

    const thankTeacher = [p("thank_you", "អរគុណ"), p("teacher", "គ្រូ")];
    expect(buildEnglishSentence(thankTeacher)).toBe("Thank you, teacher!");
    expect(buildKhmerSentence(thankTeacher)).toBe("អរគុណលោកគ្រូ!");
  });

  it("formats SubRip (.srt) timestamps and exports bilingual sentence cues", () => {
    expect(formatSrtTimestamp(0)).toBe("00:00:00,000");
    expect(formatSrtTimestamp(1.5)).toBe("00:00:01,500");
    expect(formatSrtTimestamp(65.25)).toBe("00:01:05,250");

    const srt = exportSentenceToSrt([
      { text: "market", khmer_text: "ផ្សារ", start_sec: 0, end_sec: 1.2 },
      { text: "where", khmer_text: "កន្លែងណា", start_sec: 1.2, end_sec: 2.5 },
    ]);

    expect(srt).toContain("00:00:00,000 --> 00:00:01,200\nផ្សារ (market)");
    expect(srt).toContain("00:00:01,200 --> 00:00:02,500\nកន្លែងណា (where)");
    expect(srt).toContain("តើផ្សារនៅឯណា?\nWhere is the market?");
  });

  it("exports session transcripts to Markdown, text, and JSON formats", () => {
    const items = [
      {
        text: "Where is the market?",
        khmer_text: "តើផ្សារនៅឯណា?",
        confidence: 0.94,
        timestamp: "2026-10-23T10:00:00Z",
      },
      {
        text: "Thank you, teacher!",
        khmer_text: "អរគុណលោកគ្រូ!",
        confidence: 0.98,
        timestamp: "2026-10-23T10:01:00Z",
      },
    ];

    // Markdown
    const md = exportSessionTranscript(items, "markdown", "CSL Demo Session");
    expect(md).toContain("# 📜 CSL Demo Session");
    expect(md).toContain("| 1 |");
    expect(md).toContain("តើផ្សារនៅឯណា?");
    expect(md).toContain("Where is the market?");
    expect(md).toContain("94%");
    expect(md).toContain("98%");

    // Text
    const txt = exportSessionTranscript(items, "txt", "CSL Demo Session");
    expect(txt).toContain("CSL DEMO SESSION");
    expect(txt).toContain("តើផ្សារនៅឯណា? (Where is the market?) [94%]");

    // JSON
    const jsonStr = exportSessionTranscript(items, "json", "CSL Demo Session");
    const parsed = JSON.parse(jsonStr);
    expect(parsed.metadata.title).toBe("CSL Demo Session");
    expect(parsed.metadata.total_sentences).toBe(2);
    expect(parsed.records).toHaveLength(2);
    expect(parsed.records[0].english).toBe("Where is the market?");

    // Empty list fallback
    expect(exportSessionTranscript([], "markdown")).toContain("No translations recorded");
  });
});
