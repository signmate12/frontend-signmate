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

  let sentence = processedTokens.join(" ");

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
