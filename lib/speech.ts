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

export async function speakTranslation({
  text,
  english,
  preferKhmer = true,
  langMode,
  controller = typeof window !== "undefined" ? window.speechSynthesis : undefined,
  Utterance = typeof window !== "undefined" ? window.SpeechSynthesisUtterance : undefined,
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
        onKhmerUnavailable?.();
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
        // Fallback: speak english meaning if khmer voice is absent
        if (english) onKhmerUnavailable?.();
        const fallbackUtterance = new Utterance(english || text);
        if (englishVoice) {
          fallbackUtterance.voice = englishVoice;
          fallbackUtterance.lang = englishVoice.lang || "en-US";
        } else {
          fallbackUtterance.lang = "en-US";
        }
        fallbackUtterance.rate = 0.95;
        fallbackUtterance.volume = 1.0;
        controller.speak(fallbackUtterance);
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
