import type { Prediction } from "./api";

/**
 * Question markers in English and Khmer.
 */
const ENGLISH_QUESTION_STARTERS = new Set([
  "what",
  "who",
  "where",
  "when",
  "why",
  "how",
  "is",
  "are",
  "can",
  "could",
  "do",
  "does",
  "did",
  "will",
  "would",
]);

const ENGLISH_QUESTION_ENDERS = new Set(["what", "where", "who", "when", "why", "how", "question"]);

const KHMER_QUESTION_MARKERS = [
  "ទេ",
  "ឬទេ",
  "ឬ",
  "មែនទេ",
  "ណា",
  "ឯណា",
  "អ្វី",
  "ប៉ុន្មាន",
  "ម៉េច",
  "យ៉ាងម៉េច",
  "ហេតុអ្វី",
  "ពេលណា",
  "អ្នកណា",
];

const EXCLAMATION_WORDS = new Set([
  "hello",
  "goodbye",
  "bye",
  "perfect",
  "help",
  "congratulations",
  "wow",
  "sorry",
  "thanks",
  "thank you",
]);

const KHMER_EXCLAMATION_MARKERS = [
  "សួស្តី",
  "ជំរាបសួរ",
  "លាហើយ",
  "ជំរាបលា",
  "អរគុណ",
  "សុំទោស",
  "ល្អឥតខ្ចោះ",
  "ជួយខ្ញុំ",
  "ជួយផង",
];

/**
 * Common Sign Language Gloss -> Natural English patterns
 */
const GLOSS_PATTERNS: Array<{ pattern: RegExp; replacement: string }> = [
  { pattern: /^you name what$/i, replacement: "What is your name?" },
  { pattern: /^name you what$/i, replacement: "What is your name?" },
  { pattern: /^what your name$/i, replacement: "What is your name?" },
  { pattern: /^how are you$/i, replacement: "How are you?" },
  { pattern: /^you how$/i, replacement: "How are you?" },
  { pattern: /^i want water$/i, replacement: "I want water." },
  { pattern: /^i need water$/i, replacement: "I need water." },
  { pattern: /^i love you$/i, replacement: "I love you." },
  { pattern: /^nice meet you$/i, replacement: "Nice to meet you." },
  { pattern: /^nice to meet you$/i, replacement: "Nice to meet you." },
  { pattern: /^see you later$/i, replacement: "See you later." },
  { pattern: /^help me$/i, replacement: "Please help me!" },
  { pattern: /^thank you$/i, replacement: "Thank you!" },
  { pattern: /^good morning$/i, replacement: "Good morning!" },
  { pattern: /^good afternoon$/i, replacement: "Good afternoon!" },
  { pattern: /^good evening$/i, replacement: "Good evening!" },
  { pattern: /^good night$/i, replacement: "Good night!" },
  { pattern: /^sorry late$/i, replacement: "Sorry I'm late." },

  // CADT20 Place and Question patterns
  { pattern: /^(market where|where market)$/i, replacement: "Where is the market?" },
  { pattern: /^(teacher where|where teacher)$/i, replacement: "Where is the teacher?" },
  { pattern: /^(director where|where director)$/i, replacement: "Where is the director?" },
  { pattern: /^(female director where|where female director)$/i, replacement: "Where is the female director?" },
  { pattern: /^(deputy director where|where deputy director)$/i, replacement: "Where is the deputy director?" },
  { pattern: /^(location where|where location)$/i, replacement: "Where is the location?" },
  { pattern: /^location market$/i, replacement: "Market location." },

  // CADT20 Directions & Locations
  { pattern: /^market left$/i, replacement: "The market is on the left." },
  { pattern: /^market right$/i, replacement: "The market is on the right." },
  { pattern: /^market north$/i, replacement: "The market is to the north." },
  { pattern: /^market south$/i, replacement: "The market is to the south." },
  { pattern: /^(turn\s+)?left$/i, replacement: "Turn left." },
  { pattern: /^(turn\s+)?right$/i, replacement: "Turn right." },

  // CADT20 Actions & Stationery (Buy)
  { pattern: /^buy blue pen$/i, replacement: "Buy a blue pen." },
  { pattern: /^buy red pen$/i, replacement: "Buy a red pen." },
  { pattern: /^buy pen$/i, replacement: "Buy a pen." },
  { pattern: /^buy pencil$/i, replacement: "Buy a pencil." },
  { pattern: /^buy book$/i, replacement: "Buy a book." },
  { pattern: /^buy line$/i, replacement: "Buy a ruler." },
  { pattern: /^buy eraser$/i, replacement: "Buy an eraser." },
  { pattern: /^buy book pencil$/i, replacement: "Buy a book and a pencil." },
  { pattern: /^buy book pen$/i, replacement: "Buy a book and a pen." },
  { pattern: /^(when buy book|buy book when)$/i, replacement: "When to buy the book?" },
  { pattern: /^(when buy pen|buy pen when)$/i, replacement: "When to buy the pen?" },

  // Greetings & Courtesies
  { pattern: /^hello teacher$/i, replacement: "Hello, teacher!" },
  { pattern: /^thank you teacher$/i, replacement: "Thank you, teacher!" },
  { pattern: /^goodbye teacher$/i, replacement: "Goodbye, teacher!" },
  { pattern: /^hello director$/i, replacement: "Hello, director!" },
  { pattern: /^thank you director$/i, replacement: "Thank you, director!" },
  { pattern: /^hello female director$/i, replacement: "Hello, female director!" },
  { pattern: /^hello deputy director$/i, replacement: "Hello, deputy director!" },
];

/**
 * Idiomatic CADT20 & Khmer Sign Language (KSL) -> Natural Khmer sentence patterns
 */
const KHMER_GLOSS_PATTERNS: Array<{ pattern: RegExp; replacement: string }> = [
  // Greetings & Courtesies
  { pattern: /^(hello|សួស្តី|ជំរាបសួរ) (teacher|គ្រូ|លោកគ្រូ)$/i, replacement: "ជំរាបសួរលោកគ្រូ!" },
  { pattern: /^(thank you|thanks|អរគុណ) (teacher|គ្រូ|លោកគ្រូ)$/i, replacement: "អរគុណលោកគ្រូ!" },
  { pattern: /^(goodbye|bye|លាហើយ|ជំរាបលា) (teacher|គ្រូ|លោកគ្រូ)$/i, replacement: "ជំរាបលាលោកគ្រូ!" },
  { pattern: /^(hello|សួស្តី|ជំរាបសួរ) (director|នាយក|លោកនាយក)$/i, replacement: "ជំរាបសួរលោកនាយក!" },
  { pattern: /^(thank you|thanks|អរគុណ) (director|នាយក|លោកនាយក)$/i, replacement: "អរគុណលោកនាយក!" },
  { pattern: /^(hello|សួស្តី|ជំរាបសួរ) (female director|នាយិកា)$/i, replacement: "ជំរាបសួរលោកស្រីនាយិកា!" },
  { pattern: /^(hello|សួស្តី|ជំរាបសួរ) (deputy director|នាយករង)$/i, replacement: "ជំរាបសួរលោកនាយករង!" },

  // CADT20 Place & Question patterns
  { pattern: /^(market|ផ្សារ) (where|កន្លែងណា|ឯណា)$/i, replacement: "តើផ្សារនៅឯណា?" },
  { pattern: /^(where|កន្លែងណា|ឯណា) (market|ផ្សារ)$/i, replacement: "តើផ្សារនៅឯណា?" },
  { pattern: /^(teacher|គ្រូ) (where|កន្លែងណា|ឯណា)$/i, replacement: "តើលោកគ្រូនៅឯណា?" },
  { pattern: /^(where|កន្លែងណា|ឯណា) (teacher|គ្រូ)$/i, replacement: "តើលោកគ្រូនៅឯណា?" },
  { pattern: /^(director|នាយក) (where|កន្លែងណា|ឯណា)$/i, replacement: "តើនាយកនៅឯណា?" },
  { pattern: /^(where|កន្លែងណា|ឯណា) (director|នាយក)$/i, replacement: "តើនាយកនៅឯណា?" },
  { pattern: /^(female director|នាយិកា) (where|កន្លែងណា|ឯណា)$/i, replacement: "តើនាយិកានៅឯណា?" },
  { pattern: /^(deputy director|នាយករង) (where|កន្លែងណា|ឯណា)$/i, replacement: "តើនាយករងនៅឯណា?" },
  { pattern: /^(location|ទីតាំង) (where|កន្លែងណា|ឯណា)$/i, replacement: "តើទីតាំងនៅឯណា?" },
  { pattern: /^(where|កន្លែងណា|ឯណា) (location|ទីតាំង)$/i, replacement: "តើទីតាំងនៅឯណា?" },
  { pattern: /^(location|ទីតាំង) (market|ផ្សារ)$/i, replacement: "ទីតាំងផ្សារ។" },

  // CADT20 Directions & Locations
  { pattern: /^(market|ផ្សារ) (left|ឆ្វេង)$/i, replacement: "ផ្សារនៅខាងឆ្វេង។" },
  { pattern: /^(market|ផ្សារ) (right|ស្តាំ)$/i, replacement: "ផ្សារនៅខាងស្តាំ។" },
  { pattern: /^(market|ផ្សារ) (north|ខាងជើង)$/i, replacement: "ផ្សារនៅខាងជើង។" },
  { pattern: /^(market|ផ្សារ) (south|ខាងត្បូង)$/i, replacement: "ផ្សារនៅខាងត្បូង។" },
  { pattern: /^(turn\s+)?(left|ឆ្វេង)$/i, replacement: "បត់ឆ្វេង។" },
  { pattern: /^(turn\s+)?(right|ស្តាំ)$/i, replacement: "បត់ស្តាំ។" },

  // CADT20 Actions & Stationery (Buy)
  { pattern: /^(buy|ទិញ) (blue pen|ប៊ិចពណ៌ខៀវ)$/i, replacement: "ទិញប៊ិចពណ៌ខៀវ។" },
  { pattern: /^(buy|ទិញ) (red pen|ប៊ិចពណ៌ក្រហម)$/i, replacement: "ទិញប៊ិចពណ៌ក្រហម។" },
  { pattern: /^(buy|ទិញ) (pen|ប៊ិច)$/i, replacement: "ទិញប៊ិច។" },
  { pattern: /^(buy|ទិញ) (pencil|ខ្មៅដៃ)$/i, replacement: "ទិញខ្មៅដៃ។" },
  { pattern: /^(buy|ទិញ) (book|សៀវភៅ)$/i, replacement: "ទិញសៀវភៅ។" },
  { pattern: /^(buy|ទិញ) (line|បន្ទាត់)$/i, replacement: "ទិញបន្ទាត់។" },
  { pattern: /^(buy|ទិញ) (eraser|ជ័រលុប)$/i, replacement: "ទិញជ័រលុប។" },
  { pattern: /^(buy|ទិញ) (book|សៀវភៅ) (pencil|ខ្មៅដៃ)$/i, replacement: "ទិញសៀវភៅ និងខ្មៅដៃ។" },
  { pattern: /^(buy|ទិញ) (book|សៀវភៅ) (pen|ប៊ិច)$/i, replacement: "ទិញសៀវភៅ និងប៊ិច។" },
  { pattern: /^(when|ពេលណា) (buy|ទិញ) (book|សៀវភៅ)$/i, replacement: "តើទិញសៀវភៅនៅពេលណា?" },
  { pattern: /^(buy|ទិញ) (book|សៀវភៅ) (when|ពេលណា)$/i, replacement: "តើទិញសៀវភៅនៅពេលណា?" },
  { pattern: /^(when|ពេលណា) (buy|ទិញ) (pen|ប៊ិច|blue pen|red pen)$/i, replacement: "តើទិញប៊ិចនៅពេលណា?" },
  { pattern: /^(buy|ទិញ) (pen|ប៊ិច|blue pen|red pen) (when|ពេលណា)$/i, replacement: "តើទិញប៊ិចនៅពេលណា?" },

  // Common conversational patterns
  { pattern: /^(you|អ្នក) (name|ឈ្មោះ) (what|អ្វី|ម៉េច)$/i, replacement: "តើអ្នកឈ្មោះអ្វី?" },
  { pattern: /^(name|ឈ្មោះ) (you|អ្នក) (what|អ្វី|ម៉េច)$/i, replacement: "តើអ្នកឈ្មោះអ្វី?" },
  { pattern: /^(how are you|សុខសប្បាយជាទេ)$/i, replacement: "សុខសប្បាយជាទេ?" },
  { pattern: /^(i|ខ្ញុំ) (want|ចង់) (water|ទឹក)$/i, replacement: "ខ្ញុំចង់បានទឹក។" },
  { pattern: /^(water|ទឹក) (want|ចង់)$/i, replacement: "ខ្ញុំចង់បានទឹក។" },
  { pattern: /^(help|ជួយ) (me|ខ្ញុំ)$/i, replacement: "សូមជួយខ្ញុំផង!" },
  { pattern: /^(thank you|thanks|អរគុណ)$/i, replacement: "អរគុណ!" },
  { pattern: /^(sorry|សុំទោស)$/i, replacement: "សុំទោស!" },
  { pattern: /^(goodbye|bye|លាហើយ|ជំរាបលា)$/i, replacement: "ជំរាបលា!" },
];

export interface SampleSentencePreset {
  id: string;
  labelEn: string;
  labelKh: string;
  tokens: Array<{ text: string; khmer_text: string; confidence?: number }>;
}

export const CADT20_SAMPLE_PRESETS: SampleSentencePreset[] = [
  {
    id: "where_market",
    labelEn: "Where is the market?",
    labelKh: "តើផ្សារនៅឯណា?",
    tokens: [
      { text: "market", khmer_text: "ផ្សារ" },
      { text: "where", khmer_text: "កន្លែងណា" },
    ],
  },
  {
    id: "buy_blue_pen",
    labelEn: "Buy a blue pen",
    labelKh: "ទិញប៊ិចពណ៌ខៀវ",
    tokens: [
      { text: "buy", khmer_text: "ទិញ" },
      { text: "blue_pen", khmer_text: "ប៊ិចពណ៌ខៀវ" },
    ],
  },
  {
    id: "hello_teacher",
    labelEn: "Hello, teacher!",
    labelKh: "ជំរាបសួរលោកគ្រូ!",
    tokens: [
      { text: "hello", khmer_text: "សួស្តី" },
      { text: "teacher", khmer_text: "គ្រូ" },
    ],
  },
  {
    id: "thank_you_teacher",
    labelEn: "Thank you, teacher!",
    labelKh: "អរគុណលោកគ្រូ!",
    tokens: [
      { text: "thank_you", khmer_text: "អរគុណ" },
      { text: "teacher", khmer_text: "គ្រូ" },
    ],
  },
  {
    id: "market_left",
    labelEn: "The market is on the left",
    labelKh: "ផ្សារនៅខាងឆ្វេង",
    tokens: [
      { text: "market", khmer_text: "ផ្សារ" },
      { text: "left", khmer_text: "ឆ្វេង" },
    ],
  },
  {
    id: "buy_book_pencil",
    labelEn: "Buy a book and pencil",
    labelKh: "ទិញសៀវភៅ និងខ្មៅដៃ",
    tokens: [
      { text: "buy", khmer_text: "ទិញ" },
      { text: "book", khmer_text: "សៀវភៅ" },
      { text: "pencil", khmer_text: "ខ្មៅដៃ" },
    ],
  },
];

/**
 * Normalizes single tokens: extracts letters from 'letter_a', cleans underscores, etc.
 */
export function normalizeTokenText(text: string): { isLetter: boolean; value: string } {
  const trimmed = text.trim();
  const letterMatch = trimmed.match(/^letter_([a-z0-9])$/i);
  if (letterMatch) {
    return { isLetter: true, value: letterMatch[1].toUpperCase() };
  }
  // Single English alphabet character is also a letter
  if (/^[a-z]$/i.test(trimmed)) {
    return { isLetter: true, value: trimmed.toUpperCase() };
  }
  return { isLetter: false, value: trimmed.replace(/_/g, " ") };
}

/**
 * Groups consecutive fingerspelled letter tokens into cohesive words.
 * e.g., ["letter_h", "letter_e", "letter_l", "letter_l", "letter_o", "world"] -> ["HELLO", "world"]
 */
export function coalesceTokens(tokens: Array<{ text: string; khmer_text?: string; confidence?: number }>): Array<{
  text: string;
  khmer_text: string;
  isFingerspelled?: boolean;
}> {
  const coalesced: Array<{ text: string; khmer_text: string; isFingerspelled?: boolean }> = [];
  let currentWord = "";
  let currentKhmerWord = "";

  for (const token of tokens) {
    const { isLetter, value } = normalizeTokenText(token.text || "");
    if (isLetter) {
      currentWord += value;
      currentKhmerWord += token.khmer_text?.trim() || value;
    } else {
      if (currentWord) {
        coalesced.push({
          text: currentWord,
          khmer_text: currentKhmerWord || currentWord,
          isFingerspelled: true,
        });
        currentWord = "";
        currentKhmerWord = "";
      }
      if (value) {
        coalesced.push({
          text: value,
          khmer_text: token.khmer_text?.trim() || value,
          isFingerspelled: false,
        });
      }
    }
  }

  if (currentWord) {
    coalesced.push({
      text: currentWord,
      khmer_text: currentKhmerWord || currentWord,
      isFingerspelled: true,
    });
  }

  return coalesced;
}

/**
 * Removes immediate consecutive duplicate tokens from a prediction list.
 */
export function deduplicateConsecutiveWords<T extends { text?: string }>(words: T[]): T[] {
  if (words.length <= 1) return words;
  const result: T[] = [];
  let prevText: string | null = null;

  for (const w of words) {
    const current = (w.text || "").trim().toLowerCase();
    if (current && current !== prevText) {
      result.push(w);
      prevText = current;
    }
  }
  return result;
}

/**
 * Assembles and smooths an English sentence from consecutive sign predictions.
 */
export function buildEnglishSentence(words: Prediction[]): string {
  if (!words || words.length === 0) return "";

  // 1. Deduplicate consecutive identical words
  const deduplicated = deduplicateConsecutiveWords(words);

  // 2. Coalesce fingerspelling letters
  const coalesced = coalesceTokens(deduplicated);
  if (coalesced.length === 0) return "";

  const rawTokens = coalesced.map((c) => c.text.trim()).filter(Boolean);
  if (rawTokens.length === 0) return "";

  const joinedRaw = rawTokens.join(" ");

  // 3. Match against known idioms and gloss patterns
  for (const { pattern, replacement } of GLOSS_PATTERNS) {
    if (pattern.test(joinedRaw)) {
      return replacement;
    }
  }

  // 4. Grammar restructuring: capitalize 'I', capitalize first word
  const processedTokens = rawTokens.map((token, index) => {
    // Isolated lowercase 'i' becomes capital 'I'
    if (token.toLowerCase() === "i") return "I";
    if (token.toLowerCase() === "im" || token.toLowerCase() === "i'm") return "I'm";
    if (index === 0) {
      return token.charAt(0).toUpperCase() + token.slice(1);
    }
    return token;
  });

  const sentence = processedTokens.join(" ");

  // 5. Determine end punctuation
  const firstWord = rawTokens[0].toLowerCase();
  const lastWord = rawTokens[rawTokens.length - 1].toLowerCase();

  const isQuestion =
    ENGLISH_QUESTION_STARTERS.has(firstWord) ||
    ENGLISH_QUESTION_ENDERS.has(lastWord) ||
    sentence.endsWith("?");

  const isExclamation =
    (rawTokens.length === 1 && EXCLAMATION_WORDS.has(firstWord)) ||
    sentence.endsWith("!");

  // If already has end punctuation, preserve it
  if (/[.!?]$/.test(sentence)) {
    return sentence;
  }

  if (isQuestion) {
    // If the question ends with a redundant question tag like 'what' at the end, clean it
    return `${sentence}?`;
  }

  if (isExclamation) {
    return `${sentence}!`;
  }

  return `${sentence}.`;
}

/**
 * Assembles and smooths a Khmer sentence from consecutive sign predictions.
 */
export function buildKhmerSentence(words: Prediction[]): string {
  if (!words || words.length === 0) return "";

  const deduplicated = deduplicateConsecutiveWords(words);
  const coalesced = coalesceTokens(deduplicated);

  const rawTokens = coalesced.map((c) => (c.khmer_text || c.text).trim()).filter(Boolean);
  if (rawTokens.length === 0) return "";

  const englishTokens = coalesced.map((c) => c.text.trim().toLowerCase()).filter(Boolean).join(" ");
  const khmerTokens = rawTokens.join(" ");

  // Match against Khmer idiomatic & CADT20 gloss patterns
  for (const { pattern, replacement } of KHMER_GLOSS_PATTERNS) {
    if (pattern.test(englishTokens) || pattern.test(khmerTokens)) {
      return replacement;
    }
  }

  // Filter out any entries that might be empty
  const joined = rawTokens.join(" ");
  if (!joined) return "";

  // Check if it's an exclamatory phrase (e.g. single greeting or thanks)
  const isExclamation =
    rawTokens.length === 1 &&
    KHMER_EXCLAMATION_MARKERS.some((marker) => joined.includes(marker));

  // Check if it's a question
  const isQuestion = KHMER_QUESTION_MARKERS.some((marker) => joined.endsWith(marker) || joined.includes(marker));

  if (/[។?!]$/.test(joined)) {
    return joined;
  }

  if (isQuestion) {
    return `${joined}?`;
  }

  if (isExclamation) {
    return `${joined}!`;
  }

  return `${joined}។`;
}

/**
 * Formats seconds into standard SubRip (.srt) timestamp: HH:MM:SS,mmm
 */
export function formatSrtTimestamp(seconds: number): string {
  const safeSec = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalMs = Math.round(safeSec * 1000);
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const pad3 = (n: number) => String(n).padStart(3, "0");

  return `${pad2(hours)}:${pad2(minutes)}:${pad2(secs)},${pad3(ms)}`;
}

/**
 * Generates a standard bilingual SubRip (.srt) subtitle file from sequential sign tokens
 * or timestamped video segments, ending with the full grammar-smoothed summary cue.
 */
export function exportSentenceToSrt(
  words: Array<{
    text: string;
    khmer_text?: string;
    confidence?: number;
    start_sec?: number;
    end_sec?: number;
  }>,
  stepSeconds = 1.5
): string {
  if (!words || words.length === 0) return "";

  const blocks: string[] = [];
  let cueIndex = 1;
  let lastEndSec = 0;

  words.forEach((word, idx) => {
    const startSec =
      typeof word.start_sec === "number" ? word.start_sec : idx * stepSeconds;
    const endSec =
      typeof word.end_sec === "number" && word.end_sec > startSec
        ? word.end_sec
        : startSec + stepSeconds;
    lastEndSec = Math.max(lastEndSec, endSec);

    const en = word.text.replace(/_/g, " ").trim();
    const kh = (word.khmer_text || "").trim();
    const line = kh && kh !== en ? `${kh} (${en})` : en;

    blocks.push(
      `${cueIndex}\n${formatSrtTimestamp(startSec)} --> ${formatSrtTimestamp(endSec)}\n${line}`
    );
    cueIndex++;
  });

  // Append final full smoothed sentence cue if there are multiple words
  if (words.length > 1) {
    const predictions: Prediction[] = words.map((w) => ({
      text: w.text,
      khmer_text: w.khmer_text || w.text,
      confidence: w.confidence ?? 0.9,
      model: "signmate",
    }));
    const fullKhmer = buildKhmerSentence(predictions);
    const fullEnglish = buildEnglishSentence(predictions);
    const summaryStart = lastEndSec;
    const summaryEnd = lastEndSec + Math.max(2.5, stepSeconds * 1.5);
    const summaryText =
      fullKhmer && fullKhmer !== fullEnglish
        ? `${fullKhmer}\n${fullEnglish}`
        : fullEnglish;

    blocks.push(
      `${cueIndex}\n${formatSrtTimestamp(summaryStart)} --> ${formatSrtTimestamp(summaryEnd)}\n${summaryText}`
    );
  }

  return blocks.join("\n\n") + "\n";
}

export type SessionTranscriptItem = {
  text: string;
  khmer_text?: string;
  confidence?: number;
  timestamp?: string | number | Date;
  speaker?: string;
};

/**
 * Exports a series of translation items to Markdown meeting minutes, plain text, or structured JSON.
 */
export function exportSessionTranscript(
  items: SessionTranscriptItem[],
  format: "markdown" | "txt" | "json" = "markdown",
  title = "SignMate Live Translation Session"
): string {
  if (!items || items.length === 0) {
    if (format === "json") {
      return JSON.stringify(
        {
          metadata: {
            title,
            exported_at: new Date().toISOString(),
            total_sentences: 0,
            average_confidence: 0,
          },
          records: [],
        },
        null,
        2
      );
    }
    if (format === "txt") {
      return `=== ${title.toUpperCase()} ===\nNo translations recorded in this session.\n`;
    }
    return `# 📜 ${title}\n\n*No translations recorded in this session.*\n`;
  }

  const exportDate = new Date().toISOString();
  const avgConfidence =
    items.reduce((acc, curr) => acc + (curr.confidence ?? 0.85), 0) / items.length;

  if (format === "json") {
    return JSON.stringify(
      {
        metadata: {
          title,
          exported_at: exportDate,
          total_sentences: items.length,
          average_confidence: parseFloat(avgConfidence.toFixed(4)),
        },
        records: items.map((item, idx) => ({
          id: idx + 1,
          khmer: item.khmer_text || item.text,
          english: item.text,
          confidence: item.confidence ?? 0.85,
          timestamp: item.timestamp
            ? new Date(item.timestamp).toISOString()
            : exportDate,
          speaker: item.speaker || "Presenter",
        })),
      },
      null,
      2
    );
  }

  if (format === "txt") {
    const lines = [
      `============================================================`,
      `  ${title.toUpperCase()}`,
      `  Exported: ${exportDate}`,
      `  Total Entries: ${items.length}`,
      `  Avg Confidence: ${Math.round(avgConfidence * 100)}%`,
      `============================================================\n`,
    ];
    items.forEach((item, idx) => {
      let timeStr = `Entry ${idx + 1}`;
      if (item.timestamp) {
        try {
          timeStr = new Date(item.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          });
        } catch {
          timeStr = String(item.timestamp);
        }
      }
      const confStr =
        item.confidence !== undefined
          ? ` [${Math.round(item.confidence * 100)}%]`
          : "";
      const kh = item.khmer_text || item.text;
      const en = item.text;
      lines.push(`[${timeStr}] ${kh} (${en})${confStr}`);
    });
    return lines.join("\n") + "\n";
  }

  // Markdown format (default)
  const mdLines = [
    `# 📜 ${title}`,
    `\n> **Export Date:** \`${exportDate}\`  `,
    `> **Total Translations:** \`${items.length}\`  `,
    `> **Average Model Confidence:** \`${Math.round(avgConfidence * 100)}%\`\n`,
    `---\n`,
    `### 📋 Translation Transcript\n`,
    `| # | Timestamp | Khmer (កាយវិការ) | English Translation | Confidence |`,
    `|---|-----------|-------------------|---------------------|------------|`,
  ];

  items.forEach((item, idx) => {
    let timeStr = `${idx + 1}`;
    if (item.timestamp) {
      try {
        timeStr = new Date(item.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
      } catch {
        timeStr = String(item.timestamp);
      }
    }
    const kh = (item.khmer_text || item.text).replace(/\|/g, "\\|");
    const en = item.text.replace(/\|/g, "\\|");
    const conf =
      item.confidence !== undefined
        ? `${Math.round(item.confidence * 100)}%`
        : "N/A";
    mdLines.push(`| ${idx + 1} | \`${timeStr}\` | **${kh}** | *${en}* | \`${conf}\` |`);
  });

  mdLines.push(`\n---\n*Generated by SignMate AI Engine (CSL & ASL Bilingual Translation System)*\n`);

  return mdLines.join("\n");
}

export type NonManualTag = "question" | "negation" | "affirmation";

/**
 * Apply KSL grammatical non-manual markers (head shake -> negation, eyebrow raise -> question)
 * to a smoothed English or Khmer sentence locally for offline PWA parity.
 */
export function applyNonManualGrammar(
  sentence: string,
  lang: "en" | "kh",
  nonManualTags?: NonManualTag[],
): string {
  if (!sentence || !nonManualTags || nonManualTags.length === 0) {
    return sentence;
  }
  const tags = new Set(nonManualTags);
  if (lang === "en") {
    let body = sentence.replace(/[.!?]+$/, "").trim();
    let punct = /[.!?]$/.test(sentence) ? sentence.slice(-1) : ".";
    if (tags.has("negation") && !/\b(not|no|don't|do not|never|isn't|aren't)\b/i.test(body)) {
      if (/^i\s+/i.test(body)) {
        body = `I do not ${body.slice(2).trimStart()}`;
      } else {
        body = body.length > 1 ? `Not ${body[0].toLowerCase()}${body.slice(1)}` : `Not ${body.toLowerCase()}`;
      }
    }
    if (tags.has("question")) {
      punct = "?";
    }
    return `${body}${punct}`;
  }

  let body = sentence.replace(/[។?!]+$/, "").trim();
  let punct = /[។?!]$/.test(sentence) ? sentence.slice(-1) : "។";
  if (tags.has("negation") && !body.includes("មិន") && !body.endsWith("ទេ")) {
    body = `មិន${body}ទេ`;
  }
  if (tags.has("question")) {
    if (!body.startsWith("តើ") && !KHMER_QUESTION_MARKERS.some((m) => body.includes(m))) {
      body = `តើ${body}ទេ`;
    }
    punct = "?";
  }
  return `${body}${punct}`;
}
