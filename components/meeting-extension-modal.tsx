"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Download,
  Video,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
  PictureInPicture2,
  Layers,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/language-provider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface MeetingExtensionModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiUrl: string;
  token?: string;
  latestSignKhmer?: string;
  latestSignEnglish?: string;
  latestConfidence?: number;
}

export function MeetingExtensionModal({
  isOpen,
  onClose,
  apiUrl,
  token,
  latestSignKhmer = "ជំរាបសួរ",
  latestSignEnglish = "Hello / Greetings",
  latestConfidence = 0.96,
}: MeetingExtensionModalProps) {
  const { language } = useLanguage();
  const [copiedApi, setCopiedApi] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [isPipActive, setIsPipActive] = useState(false);

  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);

  const drawPipOverlayFrame = useCallback(() => {
    const canvas = pipCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Dark glass background
    ctx.fillStyle = "#080c18";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Emerald top accent bar
    ctx.fillStyle = "#10b981";
    ctx.fillRect(0, 0, canvas.width, 6);

    // Header label
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.fillText("SIGNMATE LIVE VIDEO CALL OVERLAY · KSL AI", 24, 38);

    // Main Khmer Sign
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px system-ui, sans-serif";
    ctx.fillText(latestSignKhmer || "ជំរាបសួរ", 24, 92);

    // English subtitle
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.fillText(latestSignEnglish || "Hello / Greetings", 24, 126);

    // Confidence & Status footer
    const pct = Math.round((latestConfidence || 0.95) * 100);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "13px monospace";
    ctx.fillText(`EMA Stabilized · ${pct}% Confidence · Ready for Meet / Zoom / Teams`, 24, 162);
  }, [latestSignKhmer, latestSignEnglish, latestConfidence]);

  useEffect(() => {
    drawPipOverlayFrame();
  }, [drawPipOverlayFrame]);

  const handleTogglePipOverlay = async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPipActive(false);
        return;
      }

      drawPipOverlayFrame();
      const canvas = pipCanvasRef.current;
      const video = pipVideoRef.current;
      if (!canvas || !video) return;

      const stream = canvas.captureStream(10);
      video.srcObject = stream;
      await video.play();
      if ("requestPictureInPicture" in video) {
        await video.requestPictureInPicture();
        setIsPipActive(true);
        toast.success(
          language === "kh"
            ? "បានបើកផ្ទាំងអណ្តែតលើការហៅវីដេអូ (Picture-in-Picture)"
            : "Floating Video Call Overlay launched (stays on top of Zoom / Meet / Teams)",
        );
      } else {
        toast.error("Picture-in-Picture is not supported by this browser.");
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to start Picture-in-Picture overlay",
      );
    }
  };

  const handleDownloadExtensionZip = () => {
    const a = document.createElement("a");
    a.href = "/downloads/signmate-video-call-extension.zip";
    a.download = "signmate-video-call-extension.zip";
    a.click();
    toast.success(
      language === "kh"
        ? "កំពុងទាញយកកម្មវិធីបន្ថែមសម្រាប់ការហៅវីដេអូ (.zip)"
        : "SignMate Video Call Extension (.zip) downloaded!",
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[min(1100px,95vw)] max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#070b14] dark:text-white sm:p-8">
        <DialogHeader className="border-b border-slate-100 pb-5 pr-10 dark:border-slate-800/80">
          <div className="flex items-start gap-4 text-left">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 ring-1 ring-inset ring-emerald-500/25">
              <Video className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="flex flex-wrap items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                <span>
                  {language === "kh"
                    ? "កម្មវិធីបន្ថែមសម្រាប់ការហៅវីដេអូ និងកិច្ចប្រជុំអនឡាញ"
                    : "SignMate Video Call & Meeting Extension"}
                </span>
                <Badge className="rounded-full border border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-600 dark:text-emerald-400">
                  MV3 v1.2
                </Badge>
              </DialogTitle>
              <DialogDescription className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                {language === "kh"
                  ? "បកប្រែកាយវិការភាសាសញ្ញាខ្មែរផ្ទាល់នៅក្នុង Google Meet, Zoom, Microsoft Teams និងការហៅវីដេអូ"
                  : "Apply real-time Cambodian Sign Language (KSL) captions directly inside Google Meet, Zoom, Microsoft Teams, and video calls."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 pt-1">
          {/* Supported platforms */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Layers className="h-3.5 w-3.5" />
              {language === "kh" ? "គាំទ្រនៅលើ" : "Works with"}
            </span>
            {[
              { name: "Google Meet", domain: "meet.google.com" },
              { name: "Zoom Meetings", domain: "app.zoom.us" },
              { name: "Microsoft Teams", domain: "teams.microsoft.com" },
              { name: "Desktop / Web Calls", domain: "PiP Overlay" },
            ].map((plat) => (
              <span
                key={plat.name}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900/60"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {plat.name}
                </span>
                <span className="hidden font-mono text-[10px] text-slate-400 sm:inline">
                  {plat.domain}
                </span>
              </span>
            ))}
          </div>

          {/* Primary actions */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Option 1: Browser extension */}
            <div className="flex flex-col gap-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.05] p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Badge
                    variant="outline"
                    className="border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-600 dark:text-emerald-400"
                  >
                    Chrome · Edge · Brave
                  </Badge>
                  <h4 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                    {language === "kh"
                      ? "១. ទាញយក Browser Extension (.zip)"
                      : "1. Download Browser Extension (.zip)"}
                  </h4>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                  <Sparkles className="h-4 w-4" />
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {language === "kh"
                  ? "បញ្ចូលរបារអក្សររត់ KSL ដោយស្វ័យប្រវត្តិទៅក្នុងផ្ទាំង Google Meet, Zoom និង Microsoft Teams។"
                  : "Automatically injects a live KSL caption bar inside Google Meet, Zoom Web, and Microsoft Teams tabs."}
              </p>
              <Button
                type="button"
                onClick={handleDownloadExtensionZip}
                className="mt-auto h-10 w-full cursor-pointer gap-2 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-sm hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" />
                <span>
                  {language === "kh"
                    ? "ទាញយក Extension (.zip)"
                    : "Download Extension (.zip)"}
                </span>
              </Button>
            </div>

            {/* Option 2: Floating PiP overlay */}
            <div className="flex flex-col gap-4 rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.05] p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Badge
                    variant="outline"
                    className="border-indigo-500/40 bg-indigo-500/10 text-[10px] text-indigo-600 dark:text-indigo-400"
                  >
                    Zero-Install · Desktop Apps
                  </Badge>
                  <h4 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                    {language === "kh"
                      ? "២. បើកផ្ទាំងអណ្តែតលើការហៅ (PiP Overlay)"
                      : "2. Launch Floating Call Overlay (PiP)"}
                  </h4>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                  <PictureInPicture2 className="h-4 w-4" />
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {language === "kh"
                  ? "បង្ហាញផ្ទាំងបកប្រែកាយវិការអណ្តែតពីលើកម្មវិធី Zoom Desktop, Telegram, Messenger ឬ Teams ភ្លាមៗ។"
                  : "Pop out an always-on-top live subtitle window that floats over Zoom Desktop, Teams, Telegram, or Messenger calls."}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleTogglePipOverlay()}
                className="mt-auto h-10 w-full cursor-pointer gap-2 rounded-xl border-indigo-500/40 text-xs font-bold text-indigo-600 hover:bg-indigo-500/15 dark:text-indigo-400"
              >
                <PictureInPicture2 className="h-4 w-4" />
                <span>
                  {isPipActive
                    ? language === "kh"
                      ? "បិទផ្ទាំងអណ្តែត PiP"
                      : "Close Floating PiP Overlay"
                    : language === "kh"
                      ? "បើកផ្ទាំងអណ្តែតលើការហៅ"
                      : "Launch Floating Call Overlay"}
                </span>
              </Button>
            </div>
          </div>

          {/* Hidden canvas & video for the PiP stream */}
          <div className="hidden" aria-hidden="true">
            <canvas ref={pipCanvasRef} width={640} height={190} />
            <video ref={pipVideoRef} muted playsInline />
          </div>

          {/* Live caption preview */}
          <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                {language === "kh"
                  ? "គំរូរបារអក្សររត់ក្នុងពេលប្រជុំវីដេអូ"
                  : "In-Meeting Live Caption Preview"}
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {Math.round((latestConfidence || 0.96) * 100)}% confidence
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3">
              <div className="min-w-0">
                <p className="text-2xl font-black leading-tight text-white">
                  {latestSignKhmer}
                </p>
                <p className="text-sm font-semibold text-emerald-400">
                  {latestSignEnglish}
                </p>
              </div>
              <Badge
                variant="outline"
                className="border-slate-700 font-mono text-[10px] text-slate-300"
              >
                Google Meet / Zoom / Teams
              </Badge>
            </div>
          </div>

          {/* Sync configuration & install steps */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900/40">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <Terminal className="h-3.5 w-3.5 text-emerald-500" />
              <span>
                {language === "kh"
                  ? "ការកំណត់តភ្ជាប់សម្រាប់ Extension"
                  : "Extension Sync Configuration"}
              </span>
            </h4>
            <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="min-w-0 truncate">
                  <span className="block text-[10px] text-slate-400">
                    API Gateway URL
                  </span>
                  <code className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {apiUrl}
                  </code>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    void navigator.clipboard.writeText(apiUrl);
                    setCopiedApi(true);
                    toast.success("API URL copied");
                    setTimeout(() => setCopiedApi(false), 2000);
                  }}
                  className="h-7 shrink-0 cursor-pointer px-2 text-xs"
                >
                  {copiedApi ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="min-w-0 truncate">
                  <span className="block text-[10px] text-slate-400">
                    Session Bearer Token
                  </span>
                  <code className="font-mono text-slate-800 dark:text-slate-200">
                    {token ? `${token.slice(0, 16)}...` : "Public / Local Mode"}
                  </code>
                </div>
                {token && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      void navigator.clipboard.writeText(token);
                      setCopiedToken(true);
                      toast.success("Bearer token copied for extension");
                      setTimeout(() => setCopiedToken(false), 2000);
                    }}
                    className="h-7 shrink-0 cursor-pointer px-2 text-xs"
                  >
                    {copiedToken ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                )}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {language === "kh"
                  ? "របៀបដំឡើងក្នុង Chrome / Edge (៣ ជំហានងាយៗ)៖"
                  : "How to install in Chrome / Microsoft Edge (3 quick steps):"}
              </p>
              <ol className="mt-2 list-inside list-decimal space-y-1.5">
                <li>
                  {language === "kh"
                    ? "ទាញយកឯកសារ signmate-video-call-extension.zip ហើយពន្លា (Unzip) ទៅក្នុងថតឯកសារមួយ។"
                    : "Download and unzip signmate-video-call-extension.zip to a folder."}
                </li>
                <li>
                  {language === "kh"
                    ? "បើក chrome://extensions (ឬ edge://extensions) ហើយបើក Developer mode។"
                    : "Open chrome://extensions (or edge://extensions) and toggle on Developer mode."}
                </li>
                <li>
                  {language === "kh"
                    ? "ចុច Load unpacked ហើយជ្រើសរើសថតដែលបានពន្លា រួចចូលរួមកិច្ចប្រជុំ Google Meet / Zoom / Teams!"
                    : "Click Load unpacked, select the unzipped folder, and join any Google Meet, Zoom, or Teams call!"}
                </li>
              </ol>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-xl px-5 text-xs font-semibold"
            >
              {language === "kh" ? "បិទ" : "Close"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
