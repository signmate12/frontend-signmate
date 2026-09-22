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
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // AudioContext blocked or not supported
  }
}

function isKhmerVoice(voice: SpeechSynthesisVoice) {
  const label = `${voice.lang} ${voice.name}`.toLowerCase();
  return label.includes("km") || label.includes("khmer") || label.includes("cambodian");
}

function waitForVoices(controller: SpeechController, timeoutMs: number) {
  const voices = controller.getVoices();
  if (voices.length > 0) return Promise.resolve(voices);

  return new Promise<SpeechSynthesisVoice[]>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      controller.removeEventListener("voiceschanged", finish);
      resolve(controller.getVoices());
    };

    controller.addEventListener("voiceschanged", finish);
    globalThis.setTimeout(finish, timeoutMs);
  });
}

export async function speakTranslation({
  text,
  english,
  preferKhmer,
  controller = typeof window !== "undefined" ? window.speechSynthesis : undefined,
  Utterance = typeof window !== "undefined" ? window.SpeechSynthesisUtterance : undefined,
  onKhmerUnavailable,
  onError,
  voiceLoadTimeoutMs = 1500,
}: SpeakTranslationOptions): Promise<"spoken" | "unsupported" | "unavailable"> {
  if (!controller || !Utterance) {
    onError?.("Text-to-speech is not supported in this browser.");
    return "unsupported";
  }

  // Ensure Chromium speechSynthesis is not stuck in suspended/paused state
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.resume();
    } catch {
      // Ignored
    }
  }

  const voices = await waitForVoices(controller, voiceLoadTimeoutMs);
  if (voices.length === 0) {
    onError?.("No text-to-speech voice is available. Install a system voice and try again.");
    return "unavailable";
  }

  const khmerVoice = preferKhmer ? voices.find(isKhmerVoice) : undefined;
  const voice =
    khmerVoice ??
    voices.find((candidate) => candidate.lang.toLowerCase().startsWith("en")) ??
    voices[0];

  if (preferKhmer && !khmerVoice) onKhmerUnavailable?.();

  controller.cancel();
  const utterance = new Utterance(khmerVoice ? text : preferKhmer ? english : text);
  utterance.voice = voice;
  utterance.lang = voice.lang || (khmerVoice ? "km-KH" : "en-US");
  utterance.rate = 0.9;
  controller.speak(utterance);
  return "spoken";
}

export default speakTranslation;
