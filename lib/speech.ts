export type SpeechController = Pick<
  SpeechSynthesis,
  "getVoices" | "cancel" | "speak" | "addEventListener" | "removeEventListener"
>;

type SpeakTranslationOptions = {
  text: string;
  english: string;
  preferKhmer: boolean;
  controller?: SpeechController;
  Utterance?: typeof SpeechSynthesisUtterance;
  onKhmerUnavailable?: () => void;
  onError?: (message: string) => void;
  voiceLoadTimeoutMs?: number;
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
  preferKhmer,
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

  // If voices list is already populated or empty (some browsers don't load async), proceed
  const khmerVoice = preferKhmer ? voices.find(isKhmerVoice) : undefined;
  const englishVoice = voices.find(isEnglishVoice);
  const voice = khmerVoice ?? englishVoice ?? voices[0];

  const speechText = khmerVoice ? text : (english || text);

  if (preferKhmer && !khmerVoice && english) {
    onKhmerUnavailable?.();
  }

  try {
    controller.cancel();
  } catch {
    // Ignore cancel errors
  }

  const utterance = new Utterance(speechText);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang || (khmerVoice ? "km-KH" : "en-US");
  } else {
    utterance.lang = preferKhmer && !english ? "km-KH" : "en-US";
  }

  utterance.rate = 0.95;
  utterance.volume = 1.0;

  try {
    controller.speak(utterance);
    // Double-check resume for Chrome on Windows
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
