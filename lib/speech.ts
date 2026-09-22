export type SpeechController = Pick<SpeechSynthesis, "getVoices" | "cancel" | "speak" | "addEventListener" | "removeEventListener">;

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

  const voices = await waitForVoices(controller, voiceLoadTimeoutMs);
  if (voices.length === 0) {
    onError?.("No text-to-speech voice is available. Install a system voice and try again.");
    return "unavailable";
  }

  const khmerVoice = preferKhmer ? voices.find(isKhmerVoice) : undefined;
  const voice = khmerVoice ?? voices.find((candidate) => candidate.lang.toLowerCase().startsWith("en")) ?? voices[0];
  if (preferKhmer && !khmerVoice) onKhmerUnavailable?.();

  controller.cancel();
  const utterance = new Utterance(khmerVoice ? text : preferKhmer ? english : text);
  utterance.voice = voice;
  utterance.lang = voice.lang || (khmerVoice ? "km-KH" : "en-US");
  utterance.rate = 0.9;
  controller.speak(utterance);
  return "spoken";
}

