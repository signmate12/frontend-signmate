export type SpeechController = Pick<
  SpeechSynthesis,
  "getVoices" | "cancel" | "speak" | "addEventListener" | "removeEventListener"
>;

type SpeakTranslationOptions = {
  text: string;
  english: string;
  preferKhmer?: boolean;
  langMode?: "khmer" | "english" | "both";
  controller?: SpeechController;
  Utterance?: typeof SpeechSynthesisUtterance;
  apiUrl?: string;
  token?: string;
  fetcher?: typeof fetch;
  audioPlayer?: (blob: Blob) => Promise<void>;
  onKhmerUnavailable?: () => void;
  onError?: (message: string) => void;
};

export function playAudioChime(): void {
  try {
    if (typeof window === "undefined") return;
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // AudioContext blocked or not supported
  }
}

const KHMER_PHONETIC_MAP: Record<string, string> = {
  "ជំរាបសួរ": "Jom reab sour",
  "ជម្រាបសួរ": "Jom reab sour",
  "សួស្តី": "Sous-dey",
  "សួស្ដី": "Sous-dey",
  "អរគុណ": "Or-koon",
  "អរគុណច្រើន": "Or-koon chran",
  "សុខសប្បាយ": "Sok sabay",
  "សុខសប្បាយទេ": "Sok sabay tey",
  "សុំទោស": "Som toh",
  "ជួយខ្ញុំ": "Juoy khnhom",
  "ជួយខ្ញុំផង": "Juoy khnhom phorng",
  "ស្រឡាញ់": "Srolanh",
  "ស្រលាញ់": "Srolanh",
  "បាទ": "Baht",
  "ចាស": "Chaa",
  "ចាស៎": "Chaa",
  "ទេ": "Tey",
  "លាហើយ": "Lea heuy",
  "ជួបគ្នាថ្ងៃក្រោយ": "Juob knea thngai kraoy",
  "ឃ្លាន": "Khlean",
  "ហត់": "Hort",
  "ឈឺ": "Chheu",
  "គ្រូពេទ្យ": "Kru peyd",
  "មន្ទីរពេទ្យ": "Mon-ti peyd",
  "សាលារៀន": "Sala rean",
  "ផ្ទះ": "Phteah",
};

export function toKhmerPhoneticPronunciation(khmerText: string): string {
  const clean = khmerText.trim();
  if (KHMER_PHONETIC_MAP[clean]) {
    return KHMER_PHONETIC_MAP[clean];
  }

  // Check if phrase contains known phrases or signs
  for (const [key, phonetic] of Object.entries(KHMER_PHONETIC_MAP)) {
    if (clean.includes(key)) {
      return clean.replaceAll(key, phonetic);
    }
  }

  return clean;
}

function isKhmerVoice(voice: SpeechSynthesisVoice): boolean {
  const lang = (voice.lang || "").toLowerCase();
  const name = (voice.name || "").toLowerCase();
  return (
    lang.startsWith("km") ||
    lang.includes("khmer") ||
    name.includes("khmer") ||
    name.includes("cambod")
  );
}

function isEnglishVoice(voice: SpeechSynthesisVoice): boolean {
  const lang = (voice.lang || "").toLowerCase();
  const name = (voice.name || "").toLowerCase();
  return lang.startsWith("en") || name.includes("english") || name.includes("us") || name.includes("uk");
}

function getSystemVoices(controller: SpeechController): SpeechSynthesisVoice[] {
  try {
    return controller.getVoices() || [];
  } catch {
    return [];
  }
}

async function playBlobInBrowser(blob: Blob): Promise<void> {
  if (typeof window === "undefined" || typeof Audio === "undefined") {
    throw new Error("Audio playback unavailable");
  }
  const objectUrl = URL.createObjectURL(blob);
  const audio = new Audio(objectUrl);
  try {
    await new Promise<void>((resolve, reject) => {
      audio.onended = () => resolve();
      audio.onerror = () => reject(new Error("Audio element playback error"));
      void audio.play().then(() => {
        if (audio.ended) resolve();
      }, reject);
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function tryServerKhmerTts({
  text,
  apiUrl,
  token,
  fetcher = fetch,
  audioPlayer = playBlobInBrowser,
}: {
  text: string;
  apiUrl?: string;
  token?: string;
  fetcher?: typeof fetch;
  audioPlayer?: (blob: Blob) => Promise<void>;
}): Promise<boolean> {
  if (!apiUrl || !token || !text.trim()) return false;
  try {
    const response = await fetcher(`${apiUrl.replace(/\/$/, "")}/api/v1/tts/speak`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: text.trim(), lang: "km" }),
    });
    if (!response.ok) return false;
    const blob = await response.blob();
    if (!blob || blob.size === 0) return false;
    await audioPlayer(blob);
    return true;
  } catch {
    return false;
  }
}

export async function speakTranslation({
  text,
  english,
  preferKhmer = true,
  langMode,
  controller = typeof window !== "undefined" ? window.speechSynthesis : undefined,
  Utterance = typeof window !== "undefined" ? window.SpeechSynthesisUtterance : undefined,
  apiUrl,
  token,
  fetcher,
  audioPlayer,
  onKhmerUnavailable,
  onError,
}: SpeakTranslationOptions): Promise<"spoken" | "unsupported" | "unavailable"> {
  if (!controller || !Utterance) {
    onError?.("Text-to-speech is not supported in this browser.");
    return "unsupported";
  }

  // Ensure Chromium speechSynthesis is not stuck in suspended/paused state
  try {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.resume();
    }
  } catch {
    // Ignored
  }

  const voices = getSystemVoices(controller);
  const khmerVoice = voices.find(isKhmerVoice);
  const englishVoice = voices.find(isEnglishVoice) ?? voices[0];

  const mode = langMode ?? (preferKhmer ? "khmer" : "english");

  try {
    controller.cancel();
  } catch {
    // Ignore cancel errors
  }

  try {
    if (mode === "english") {
      // Speak English text using English voice
      const utterance = new Utterance(english || text);
      if (englishVoice) {
        utterance.voice = englishVoice;
        utterance.lang = englishVoice.lang || "en-US";
      } else {
        utterance.lang = "en-US";
      }
      utterance.rate = 0.95;
      utterance.volume = 1.0;
      controller.speak(utterance);
    } else if (mode === "both") {
      // Speak Khmer first (or notify fallback) then speak English
      if (khmerVoice) {
        const uKhmer = new Utterance(text);
        uKhmer.voice = khmerVoice;
        uKhmer.lang = khmerVoice.lang || "km-KH";
        uKhmer.rate = 0.95;
        uKhmer.volume = 1.0;
        controller.speak(uKhmer);
      } else {
        const playedServer = await tryServerKhmerTts({
          text,
          apiUrl,
          token,
          fetcher,
          audioPlayer,
        });
        if (!playedServer) {
          onKhmerUnavailable?.();
        }
      }

      if (english) {
        const uEng = new Utterance(english);
        if (englishVoice) {
          uEng.voice = englishVoice;
          uEng.lang = englishVoice.lang || "en-US";
        } else {
          uEng.lang = "en-US";
        }
        uEng.rate = 0.95;
        uEng.volume = 1.0;
        controller.speak(uEng);
      }
    } else {
      // mode === "khmer"
      if (khmerVoice) {
        const utterance = new Utterance(text);
        utterance.voice = khmerVoice;
        utterance.lang = khmerVoice.lang || "km-KH";
        utterance.rate = 0.95;
        utterance.volume = 1.0;
        controller.speak(utterance);
      } else {
        const playedServer = await tryServerKhmerTts({
          text,
          apiUrl,
          token,
          fetcher,
          audioPlayer,
        });
        if (!playedServer) {
          // When device has no native Khmer voice engine and server TTS is unavailable,
          // speak the romanized Khmer pronunciation (e.g. "Jom reab sour" for "ជំរាបសួរ").
          if (english) onKhmerUnavailable?.();
          const phoneticKhmer = toKhmerPhoneticPronunciation(text);
          const fallbackUtterance = new Utterance(phoneticKhmer || english || text);
          if (englishVoice) {
            fallbackUtterance.voice = englishVoice;
            fallbackUtterance.lang = englishVoice.lang || "en-US";
          } else {
            fallbackUtterance.lang = "en-US";
          }
          fallbackUtterance.rate = 0.88; // Slightly deliberate pace for clear Khmer phonetics
          fallbackUtterance.volume = 1.0;
          controller.speak(fallbackUtterance);
        }
      }
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.resume();
    }
    return "spoken";
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "Speech playback failed";
    onError?.(errorMsg);
    return "unavailable";
  }
}

export default speakTranslation;
