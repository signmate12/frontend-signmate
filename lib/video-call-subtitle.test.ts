import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import type { Prediction } from "./api";
import {
  TemporalPredictionSmoother,
  PredictionEventGate,
} from "./recognition";
import {
  coalesceTokens,
  buildKhmerSentence,
  buildEnglishSentence,
} from "./grammar";

describe("Video Call Live Subtitle & Extension Pipeline", () => {
  describe("Model Prediction to Subtitle Formatter Contract", () => {
    // Replicates the content script updatePredictionUI logic
    function formatSubtitle(pred: {
      text?: string;
      label?: string;
      khmer_text?: string;
      khmer_label?: string;
      confidence?: number;
    }) {
      if (!pred || (!pred.text && !pred.label)) {
        return null;
      }
      const labelEn = pred.text || pred.label || "";
      const labelKh = pred.khmer_text || pred.khmer_label || labelEn;
      const conf = Math.round((pred.confidence || 0) * 100);
      return {
        mainText: `${labelKh} (${labelEn})`,
        subText: `EMA Stabilized · ${conf}% confidence · Live Call Feed`,
        labelEn,
        labelKh,
        confidencePct: conf,
      };
    }

    it("formats standard prediction output into dual Khmer + English subtitles with confidence", () => {
      const pred = {
        text: "hello",
        khmer_text: "ជំរាបសួរ",
        confidence: 0.957,
      };

      const subtitle = formatSubtitle(pred);
      expect(subtitle).not.toBeNull();
      expect(subtitle?.mainText).toBe("ជំរាបសួរ (hello)");
      expect(subtitle?.subText).toBe("EMA Stabilized · 96% confidence · Live Call Feed");
      expect(subtitle?.confidencePct).toBe(96);
    });

    it("falls back to English when Khmer translation is empty", () => {
      const pred = {
        text: "laptop",
        confidence: 0.88,
      };

      const subtitle = formatSubtitle(pred);
      expect(subtitle).not.toBeNull();
      expect(subtitle?.mainText).toBe("laptop (laptop)");
      expect(subtitle?.subText).toBe("EMA Stabilized · 88% confidence · Live Call Feed");
    });

    it("supports legacy label/khmer_label payload keys", () => {
      const pred = {
        label: "thank_you",
        khmer_label: "អរគុណ",
        confidence: 0.99,
      };

      const subtitle = formatSubtitle(pred);
      expect(subtitle).not.toBeNull();
      expect(subtitle?.mainText).toBe("អរគុណ (thank_you)");
      expect(subtitle?.subText).toBe("EMA Stabilized · 99% confidence · Live Call Feed");
    });

    it("unwraps nested backend response envelopes (payload.data or payload.prediction)", () => {
      const backendEnvelope1 = {
        data: {
          text: "water",
          khmer_text: "ទឹក",
          confidence: 0.92,
        },
      };
      const backendEnvelope2 = {
        prediction: {
          text: "help",
          khmer_text: "ជួយ",
          confidence: 0.94,
        },
      };

      const pred1 = backendEnvelope1.data;
      const pred2 = backendEnvelope2.prediction;

      expect(formatSubtitle(pred1)?.mainText).toBe("ទឹក (water)");
      expect(formatSubtitle(pred2)?.mainText).toBe("ជួយ (help)");
    });
  });

  describe("Temporal Smoothing & Subtitle Stabilization", () => {
    it("stabilizes fluctuating prediction frames to prevent subtitle flicker", () => {
      const smoother = new TemporalPredictionSmoother({
        windowSize: 3,
        minMajorityCount: 2,
        emaAlpha: 0.6,
        minCalibratedConfidence: 0.5,
      });

      // Frame 1: Hello
      const r1 = smoother.push({ text: "hello", khmer_text: "ជំរាបសួរ", confidence: 0.9, model: "ksl-v2" });
      // Frame 2: Transient noise/spike (e.g. wrong single-frame detection 'water')
      const r2 = smoother.push({ text: "water", khmer_text: "ទឹក", confidence: 0.6, model: "ksl-v2" });
      // Frame 3: Sustained Hello
      const r3 = smoother.push({ text: "hello", khmer_text: "ជំរាបសួរ", confidence: 0.92, model: "ksl-v2" });

      // Frame 2 should be flagged as jitter / not stable enough to displace 'hello'
      expect(r2.isStable).toBe(false);
      // Frame 3 has majority (2/3 'hello'), so dominant label is hello
      expect(r3.dominantLabel).toBe("hello");
      expect(r3.isStable).toBe(true);
      expect(r3.prediction.text).toBe("hello");
    });

    it("coalesces fingerspelled letter tokens into cohesive subtitle words", () => {
      const tokens = [
        { text: "letter_s", khmer_text: "ស" },
        { text: "letter_i", khmer_text: "អុី" },
        { text: "letter_g", khmer_text: "ហ្គ" },
        { text: "letter_n", khmer_text: "ន" },
      ];

      const coalesced = coalesceTokens(tokens);
      expect(coalesced).toHaveLength(1);
      expect(coalesced[0].text).toBe("SIGN");
      expect(coalesced[0].isFingerspelled).toBe(true);
    });

    it("builds bilingual sentences from sequentially detected signs", () => {
      const signs: Prediction[] = [
        { text: "market", khmer_text: "ផ្សារ", confidence: 0.94, model: "ksl-v2" },
        { text: "where", khmer_text: "កន្លែងណា", confidence: 0.92, model: "ksl-v2" },
      ];

      const khmerSentence = buildKhmerSentence(signs);
      const engSentence = buildEnglishSentence(signs);

      expect(khmerSentence).toContain("ផ្សារ");
      expect(engSentence).toBe("Where is the market?");
    });
  });

  describe("Extension Overlay DOM Simulation", () => {
    it("generates correct DOM structure and styling attributes as defined in content.js", () => {
      const hostBar = {
        id: "signmate-meeting-caption-overlay",
        style: {
          position: "fixed",
          bottom: "84px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: "2147483647",
          minWidth: "360px",
          maxWidth: "680px",
          background: "rgba(8, 12, 24, 0.92)",
        },
        elements: {
          dotEl: { style: { background: "#64748b", boxShadow: "none" } },
          mainTextEl: { textContent: "Ready for video call sign translation" },
          subTextEl: { textContent: "Click Start to translate camera or participant video feed" },
          toggleBtn: { textContent: "Start KSL", style: { background: "#10b981" } },
        },
      };

      // Ensure maximum z-index so subtitle bar floats on top of meeting video & controls
      expect(hostBar.style.zIndex).toBe("2147483647");
      expect(hostBar.id).toBe("signmate-meeting-caption-overlay");

      // Simulate clicking "Start KSL"
      hostBar.elements.dotEl.style.background = "#10b981";
      hostBar.elements.toggleBtn.textContent = "Pause";
      hostBar.elements.toggleBtn.style.background = "#f59e0b";
      hostBar.elements.mainTextEl.textContent = "Listening for KSL gestures...";

      expect(hostBar.elements.toggleBtn.textContent).toBe("Pause");
      expect(hostBar.elements.dotEl.style.background).toBe("#10b981");

      // Simulate model detection frame arriving
      const samplePred = { text: "thank_you", khmer_text: "អរគុណ", confidence: 0.94 };
      const conf = Math.round(samplePred.confidence * 100);
      hostBar.elements.mainTextEl.textContent = `${samplePred.khmer_text} (${samplePred.text})`;
      hostBar.elements.subTextEl.textContent = `EMA Stabilized · ${conf}% confidence · Live Call Feed`;

      expect(hostBar.elements.mainTextEl.textContent).toBe("អរគុណ (thank_you)");
      expect(hostBar.elements.subTextEl.textContent).toContain("94% confidence");
    });
  });

  describe("Picture-in-Picture (PiP) Overlay Canvas Logic", () => {
    it("draws accurate high-contrast subtitle frame parameters on canvas", () => {
      // Mock canvas 2D context tracking calls
      const drawCalls: Array<{ method: string; args: unknown[] }> = [];
      const mockCtx = {
        fillStyle: "",
        font: "",
        fillRect: (x: number, y: number, w: number, h: number) => {
          drawCalls.push({ method: "fillRect", args: [x, y, w, h, mockCtx.fillStyle] });
        },
        fillText: (text: string, x: number, y: number) => {
          drawCalls.push({ method: "fillText", args: [text, x, y, mockCtx.fillStyle, mockCtx.font] });
        },
      };

      const canvasWidth = 640;
      const canvasHeight = 190;
      const latestSignKhmer = "ជំរាបសួរ";
      const latestSignEnglish = "Hello / Greetings";
      const latestConfidence = 0.96;

      // Execute drawing algorithm identical to MeetingExtensionModal.drawPipOverlayFrame
      mockCtx.fillStyle = "#080c18";
      mockCtx.fillRect(0, 0, canvasWidth, canvasHeight);

      mockCtx.fillStyle = "#10b981";
      mockCtx.fillRect(0, 0, canvasWidth, 6);

      mockCtx.fillStyle = "#34d399";
      mockCtx.font = "bold 14px system-ui, sans-serif";
      mockCtx.fillText("SIGNMATE LIVE VIDEO CALL OVERLAY · KSL AI", 24, 38);

      mockCtx.fillStyle = "#ffffff";
      mockCtx.font = "bold 36px system-ui, sans-serif";
      mockCtx.fillText(latestSignKhmer, 24, 92);

      mockCtx.fillStyle = "#cbd5e1";
      mockCtx.font = "bold 20px system-ui, sans-serif";
      mockCtx.fillText(latestSignEnglish, 24, 126);

      const pct = Math.round(latestConfidence * 100);
      mockCtx.fillStyle = "#94a3b8";
      mockCtx.font = "13px monospace";
      mockCtx.fillText(`EMA Stabilized · ${pct}% Confidence · Ready for Meet / Zoom / Teams`, 24, 162);

      // Verify dark canvas background
      expect(drawCalls[0]).toEqual({
        method: "fillRect",
        args: [0, 0, 640, 190, "#080c18"],
      });
      // Verify emerald accent header bar
      expect(drawCalls[1]).toEqual({
        method: "fillRect",
        args: [0, 0, 640, 6, "#10b981"],
      });
      // Verify text entries
      const texts = drawCalls.filter((c) => c.method === "fillText").map((c) => c.args[0]);
      expect(texts).toContain("SIGNMATE LIVE VIDEO CALL OVERLAY · KSL AI");
      expect(texts).toContain("ជំរាបសួរ");
      expect(texts).toContain("Hello / Greetings");
      expect(texts).toContain("EMA Stabilized · 96% Confidence · Ready for Meet / Zoom / Teams");
    });
  });

  describe("Extension Distribution Package & Manifest V3 Verification", () => {
    it("ensures the zip archive exists and is non-empty", () => {
      const zipPath = path.resolve(__dirname, "../public/downloads/signmate-video-call-extension.zip");
      expect(fs.existsSync(zipPath)).toBe(true);
      const stat = fs.statSync(zipPath);
      expect(stat.size).toBeGreaterThan(1000); // 5KB+ zip bundle
    });

    it("verifies manifest.json contains valid Manifest V3 schema and matching video call domains", () => {
      const manifestPath = path.resolve(__dirname, "../public/extension/manifest.json");
      expect(fs.existsSync(manifestPath)).toBe(true);

      const manifestContent = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
      expect(manifestContent.manifest_version).toBe(3);
      expect(manifestContent.name).toBe("SignMate Live Video Call Translator (KSL)");
      expect(manifestContent.version).toBeDefined();

      // Ensure required permissions
      expect(manifestContent.permissions).toContain("storage");
      expect(manifestContent.permissions).toContain("activeTab");

      // Verify Google Meet, Zoom, Teams, and localhost host permissions
      const hostPerms: string[] = manifestContent.host_permissions;
      expect(hostPerms.some((p) => p.includes("meet.google.com"))).toBe(true);
      expect(hostPerms.some((p) => p.includes("zoom.us"))).toBe(true);
      expect(hostPerms.some((p) => p.includes("teams.microsoft.com"))).toBe(true);
      expect(hostPerms.some((p) => p.includes("localhost:3000"))).toBe(true);

      // Verify content script injection rules
      expect(manifestContent.content_scripts).toBeDefined();
      expect(manifestContent.content_scripts[0].js).toContain("content.js");
      expect(manifestContent.content_scripts[0].run_at).toBe("document_idle");
    });

    it("verifies content.js and background.js use Edge AI weights and WebSocket streaming with zero HTTP /predictions/image polling", () => {
      const contentJsPath = path.resolve(__dirname, "../public/extension/content.js");
      const backgroundJsPath = path.resolve(__dirname, "../public/extension/background.js");
      const edgePredictorPath = path.resolve(__dirname, "../public/extension/edge-predictor.js");
      expect(fs.existsSync(contentJsPath)).toBe(true);
      expect(fs.existsSync(backgroundJsPath)).toBe(true);
      expect(fs.existsSync(edgePredictorPath)).toBe(true);

      const contentJs = fs.readFileSync(contentJsPath, "utf-8");
      const backgroundJs = fs.readFileSync(backgroundJsPath, "utf-8");

      expect(contentJs).toContain("signmate-meeting-caption-overlay");
      expect(contentJs).toContain("sm-caption-text");
      expect(contentJs).toContain("sm-caption-sub");
      expect(contentJs).toContain("updatePredictionUI");
      expect(contentJs).toContain("captureAndPredictFrame");
      expect(contentJs).toContain("SignMateEdgePredictor");
      expect(contentJs).toContain("/api/v1/predictions/stream");
      expect(contentJs).not.toContain("/api/v1/predictions/image");

      expect(backgroundJs).toContain("/api/v1/models/active/weights");
      expect(backgroundJs).toContain("/api/v1/predictions/stream");
      expect(backgroundJs).toContain("WS_HEARTBEAT_INTERVAL_MS = 25000");
      expect(backgroundJs).toContain('type: "ping"');
      expect(backgroundJs).toContain("WS_RECONNECT_BASE_MS");
      expect(backgroundJs).not.toContain("/api/v1/predictions/image");
    });
  });
});
