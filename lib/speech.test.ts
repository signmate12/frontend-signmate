import { describe, expect, it, vi } from "vitest";

import { speakTranslation, playAudioChime, type SpeechController } from "./speech";

function createController(voices: SpeechSynthesisVoice[]): SpeechController & { utterances: SpeechSynthesisUtterance[] } {
  const utterances: SpeechSynthesisUtterance[] = [];
  const controller = {
    utterances,
    getVoices: vi.fn(() => voices),
    cancel: vi.fn(),
    speak: vi.fn((utterance: SpeechSynthesisUtterance) => utterances.push(utterance)),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as SpeechController & { utterances: SpeechSynthesisUtterance[] };
  return controller;
}

describe("speakTranslation", () => {
  it("uses a loaded Khmer voice and cancels previous speech", async () => {
    const khmerVoice = { lang: "km-KH", name: "Khmer voice" } as SpeechSynthesisVoice;
    const controller = createController([khmerVoice]);
    const Utterance = vi.fn(function (this: SpeechSynthesisUtterance, text: string) {
      Object.assign(this, { text, lang: "", rate: 1 });
    }) as unknown as typeof SpeechSynthesisUtterance;

    await speakTranslation({
      text: "ជំរាបសួរ",
      english: "Hello",
      preferKhmer: true,
      controller,
      Utterance,
    });

    expect(controller.cancel).toHaveBeenCalledOnce();
    expect(controller.utterances[0]).toMatchObject({ text: "ជំរាបសួរ", lang: "km-KH", voice: khmerVoice });
  });

  it("speaks the phonetic Khmer pronunciation and reports an informational fallback when Khmer voice is unavailable", async () => {
    const englishVoice = { lang: "en-US", name: "English voice" } as SpeechSynthesisVoice;
    const controller = createController([englishVoice]);
    const Utterance = vi.fn(function (this: SpeechSynthesisUtterance, text: string) {
      Object.assign(this, { text, lang: "", rate: 1 });
    }) as unknown as typeof SpeechSynthesisUtterance;
    const onFallback = vi.fn();

    await speakTranslation({
      text: "ជំរាបសួរ",
      english: "Hello",
      preferKhmer: true,
      controller,
      Utterance,
      onKhmerUnavailable: onFallback,
    });

    expect(onFallback).toHaveBeenCalledOnce();
    expect(controller.utterances[0]).toMatchObject({ text: "Jom reab sour", lang: "en-US", voice: englishVoice });
  });

  it("speaks fallback utterance when voices list is empty", async () => {
    const controller = createController([]);
    const Utterance = vi.fn(function (this: SpeechSynthesisUtterance, text: string) {
      Object.assign(this, { text, lang: "", rate: 1 });
    }) as unknown as typeof SpeechSynthesisUtterance;

    await speakTranslation({
      text: "ជំរាបសួរ",
      english: "Hello",
      preferKhmer: true,
      controller,
      Utterance,
    });

    expect(controller.cancel).toHaveBeenCalledOnce();
    expect(controller.utterances[0]).toMatchObject({ text: "Jom reab sour", lang: "en-US" });
  });

  it("speaks English directly when langMode is english", async () => {
    const englishVoice = { lang: "en-US", name: "English voice" } as SpeechSynthesisVoice;
    const controller = createController([englishVoice]);
    const Utterance = vi.fn(function (this: SpeechSynthesisUtterance, text: string) {
      Object.assign(this, { text, lang: "", rate: 1 });
    }) as unknown as typeof SpeechSynthesisUtterance;

    await speakTranslation({
      text: "ជំរាបសួរ",
      english: "Hello",
      langMode: "english",
      controller,
      Utterance,
    });

    expect(controller.utterances[0]).toMatchObject({ text: "Hello", lang: "en-US", voice: englishVoice });
  });

  it("speaks both Khmer and English when langMode is both and voice is present", async () => {
    const khmerVoice = { lang: "km-KH", name: "Khmer voice" } as SpeechSynthesisVoice;
    const englishVoice = { lang: "en-US", name: "English voice" } as SpeechSynthesisVoice;
    const controller = createController([khmerVoice, englishVoice]);
    const Utterance = vi.fn(function (this: SpeechSynthesisUtterance, text: string) {
      Object.assign(this, { text, lang: "", rate: 1 });
    }) as unknown as typeof SpeechSynthesisUtterance;

    await speakTranslation({
      text: "ជំរាបសួរ",
      english: "Hello",
      langMode: "both",
      controller,
      Utterance,
    });

    expect(controller.utterances.length).toBe(2);
    expect(controller.utterances[0]).toMatchObject({ text: "ជំរាបសួរ", lang: "km-KH" });
    expect(controller.utterances[1]).toMatchObject({ text: "Hello", lang: "en-US" });
  });

  it("calls server POST /api/v1/tts/speak when no local Khmer voice is installed", async () => {
    const englishVoice = { lang: "en-US", name: "English voice" } as SpeechSynthesisVoice;
    const controller = createController([englishVoice]);
    const Utterance = vi.fn(function (this: SpeechSynthesisUtterance, text: string) {
      Object.assign(this, { text, lang: "", rate: 1 });
    }) as unknown as typeof SpeechSynthesisUtterance;
    const fakeBlob = new Blob([new Uint8Array([0x49, 0x44, 0x33, 0x03])], { type: "audio/mpeg" });
    const fetcher = vi.fn(async () => new Response(fakeBlob, { status: 200 })) as unknown as typeof fetch;
    const audioPlayer = vi.fn(async () => undefined);

    const status = await speakTranslation({
      text: "ជំរាបសួរ",
      english: "Hello",
      preferKhmer: true,
      controller,
      Utterance,
      apiUrl: "http://localhost:8000",
      token: "test-jwt",
      fetcher,
      audioPlayer,
    });

    expect(status).toBe("spoken");
    expect(fetcher).toHaveBeenCalledOnce();
    expect(audioPlayer).toHaveBeenCalledOnce();
    // Should not fall back to English romanization when server Khmer audio succeeded
    expect(controller.utterances.length).toBe(0);
  });

  it("safely handles playAudioChime when AudioContext is undefined or present", () => {
    expect(() => playAudioChime()).not.toThrow();
  });
});
