"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Download,
  Video,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  PictureInPicture2,
  ShieldCheck,
  Monitor,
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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 p-6 text-slate-900 dark:text-white shadow-2xl">
        <DialogHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 flex items-center justify-center">
                <Video className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>
                    {language === "kh"
                      ? "កម្មវិធីបន្ថែមសម្រាប់ការហៅវីដេអូ និងកិច្ចប្រជុំអនឡាញ"
                      : "SignMate Video Call & Meeting Extension"}
                  </span>
                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px]">
                    MV3 v1.2
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {language === "kh"
                    ? "បកប្រែកាយវិការភាសាសញ្ញាខ្មែរផ្ទាល់នៅក្នុង Google Meet, Zoom, Microsoft Teams និងការហៅវីដេអូ"
                    : "Apply real-time Cambodian Sign Language (KSL) captions directly inside Google Meet, Zoom, Microsoft Teams, and video calls."}
                </DialogDescription>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* Supported Video Call Platforms Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { name: "Google Meet", domain: "meet.google.com", status: "Verified" },
              { name: "Zoom Meetings", domain: "app.zoom.us", status: "Verified" },
              { name: "Microsoft Teams", domain: "teams.microsoft.com", status: "Verified" },
              { name: "Desktop / Web Calls", domain: "PiP Overlay Mode", status: "Instant" },
            ].map((plat) => (
              <div
                key={plat.name}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                    {plat.status}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">{plat.name}</p>
                <p className="text-[10px] text-slate-400 font-mono truncate">{plat.domain}</p>
              </div>
            ))}
          </div>

          {/* Primary Actions: Download Extension (.zip) + Instant Floating PiP Call Overlay */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Option 1: Browser Extension Download */}
            <div className="p-4 rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/30 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Badge
                    variant="outline"
                    className="text-[10px] border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                  >
                    Chrome · Edge · Brave
                  </Badge>
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {language === "kh"
                    ? "១. ទាញយក Browser Extension (.zip)"
                    : "1. Download Browser Extension (.zip)"}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === "kh"
                    ? "បញ្ចូលរបារអក្សររត់ KSL ដោយស្វ័យប្រវត្តិទៅក្នុងផ្ទាំង Google Meet, Zoom និង Microsoft Teams។"
                    : "Automatically injects a live KSL caption bar & frame translator inside Google Meet, Zoom Web, and Microsoft Teams tabs."}
                </p>
              </div>
              <Button
                type="button"
                onClick={handleDownloadExtensionZip}
                className="w-full h-9 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-2 cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>
                  {language === "kh"
                    ? "ទាញយក Extension (.zip)"
                    : "Download Extension (.zip)"}
                </span>
              </Button>
            </div>

            {/* Option 2: Instant Picture-in-Picture Floating Call Overlay */}
            <div className="p-4 rounded-2xl bg-indigo-500/[0.06] border border-indigo-500/30 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Badge
                    variant="outline"
                    className="text-[10px] border-indigo-500/40 text-indigo-600 dark:text-indigo-400 bg-indigo-500/10"
                  >
                    Zero-Install · Desktop Apps
                  </Badge>
                  <PictureInPicture2 className="w-4 h-4 text-indigo-500" />
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {language === "kh"
                    ? "២. បើកផ្ទាំងអណ្តែតលើការហៅ (PiP Overlay)"
                    : "2. Launch Floating Call Overlay (PiP)"}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === "kh"
                    ? "បង្ហាញផ្ទាំងបកប្រែកាយវិការអណ្តែតពីលើកម្មវិធី Zoom Desktop, Telegram, Messenger ឬ Teams ភ្លាមៗ។"
                    : "Pop out an always-on-top live subtitle window that floats over Zoom Desktop, Teams, Telegram, or Messenger calls."}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleTogglePipOverlay()}
                className="w-full h-9 rounded-xl border-indigo-500/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/15 font-bold text-xs gap-2 cursor-pointer"
              >
                <PictureInPicture2 className="w-4 h-4" />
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

          {/* Hidden Canvas & Video for Picture-in-Picture Call Overlay Stream */}
          <div className="hidden" aria-hidden="true">
            <canvas ref={pipCanvasRef} width={640} height={190} />
            <video ref={pipVideoRef} muted playsInline />
          </div>

          {/* Live Preview of In-Call Caption Bar */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>
                  {language === "kh"
                    ? "គំរូរបារអក្សររត់ក្នុងពេលប្រជុំវីដេអូ"
                    : "In-Meeting Live Caption Overlay Preview"}
                </span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                EMA Stabilized · {Math.round((latestConfidence || 0.96) * 100)}%
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <div>
                <p className="text-xl font-black text-white">{latestSignKhmer}</p>
                <p className="text-xs font-semibold text-emerald-400">{latestSignEnglish}</p>
              </div>
              <Badge
                variant="outline"
                className="text-[10px] border-slate-700 text-slate-300 font-mono"
              >
                Google Meet / Zoom / Teams Active Stream
              </Badge>
            </div>
          </div>

          {/* Quick Connection Credentials for Extension Popup */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                {language === "kh"
                  ? "ការកំណត់តភ្ជាប់សម្រាប់ Extension"
                  : "Extension Sync Configuration"}
              </span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="truncate">
                  <span className="text-[10px] text-slate-400 block">API Gateway URL</span>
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
                  className="h-7 px-2 text-xs cursor-pointer"
                >
                  {copiedApi ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </Button>
              </div>

              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="truncate">
                  <span className="text-[10px] text-slate-400 block">Session Bearer Token</span>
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
                    className="h-7 px-2 text-xs cursor-pointer"
                  >
                    {copiedToken ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </Button>
                )}
              </div>
            </div>

            {/* 3-Step Installation Instructions */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {language === "kh"
                  ? "របៀបដំឡើងក្នុង Chrome / Edge (៣ ជំហានងាយៗ)៖"
                  : "How to Install in Chrome / Microsoft Edge (3 Quick Steps):"}
              </p>
              <ol className="list-decimal list-inside space-y-1">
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

          <div className="flex justify-end pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-xl text-xs cursor-pointer"
            >
              {language === "kh" ? "បិទ" : "Close"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
