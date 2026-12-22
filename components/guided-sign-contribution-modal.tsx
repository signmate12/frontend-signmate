"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Loader2,
  Play,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/components/language-provider";
import {
  getNeededContributionLabels,
  submitLandmarkContribution,
  type DialectTag,
  type NeededContributionLabel,
} from "@/lib/api";

const DIALECT_OPTIONS: Array<{ value: DialectTag | ""; label: string }> = [
  { value: "", label: "Unspecified" },
  { value: "phnom_penh", label: "Phnom Penh" },
  { value: "siem_reap", label: "Siem Reap" },
  { value: "nise", label: "NISE" },
  { value: "krousar_thmey", label: "Krousar Thmey" },
  { value: "other", label: "Other" },
];

const TARGET_FRAMES = 30;
const MIN_ACTIVE_FRAMES = 20;
const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

export interface GuidedSignContributionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  apiUrl: string;
  token?: string;
  onSubmitted?: () => void;
}

export function GuidedSignContributionModal({
  open,
  onOpenChange,
  apiUrl,
  token,
  onSubmitted,
}: GuidedSignContributionModalProps) {
  const { language } = useLanguage();
  const [neededLabels, setNeededLabels] = useState<NeededContributionLabel[]>([]);
  const [loadingLabels, setLoadingLabels] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState<NeededContributionLabel | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [dominantHand, setDominantHand] = useState<"right" | "left" | "both">("right");
  const [dialectTag, setDialectTag] = useState<DialectTag | "">("");
  const [labelSearch, setLabelSearch] = useState("");

  const [cameraReady, setCameraReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordedFrames, setRecordedFrames] = useState<number[][][]>([]);
  const [activeFrameCount, setActiveFrameCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [replayFrameIdx, setReplayFrameIdx] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const handLandmarkerRef = useRef<{
    detectForVideo: (
      video: HTMLVideoElement,
      timestampMs: number,
    ) => { landmarks?: Array<Array<{ x: number; y: number; z: number }>> };
  } | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
    setRecording(false);
  }, []);

  useEffect(() => {
    if (!open || !token) return;
    setLoadingLabels(true);
    void getNeededContributionLabels(apiUrl, token, 50)
      .then((items) => {
        setNeededLabels(items);
        if (items.length > 0 && !selectedLabel) {
          setSelectedLabel(items[0]);
        }
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Unable to load needed labels");
      })
      .finally(() => setLoadingLabels(false));
  }, [open, token, apiUrl, selectedLabel]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setRecordedFrames([]);
      setActiveFrameCount(0);
    }
  }, [open, stopCamera]);

  // Skeleton replay preview animation after recording finishes
  useEffect(() => {
    if (recordedFrames.length < TARGET_FRAMES) return;
    const id = window.setInterval(() => {
      setReplayFrameIdx((prev) => (prev + 1) % recordedFrames.length);
    }, 95);
    return () => window.clearInterval(id);
  }, [recordedFrames]);

  useEffect(() => {
    if (recordedFrames.length < TARGET_FRAMES || !previewCanvasRef.current) return;
    const canvas = previewCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#090f1d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const frame = recordedFrames[replayFrameIdx] || [];
    const drawHand = (offset: number, color: string) => {
      const pts = frame.slice(offset, offset + 21);
      if (!pts.some((p) => Math.abs(p[0]) > 1e-3 || Math.abs(p[1]) > 1e-3)) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      for (const [a, b] of HAND_CONNECTIONS) {
        if (!pts[a] || !pts[b]) continue;
        ctx.beginPath();
        ctx.moveTo(pts[a][0] * canvas.width, pts[a][1] * canvas.height);
        ctx.lineTo(pts[b][0] * canvas.width, pts[b][1] * canvas.height);
        ctx.stroke();
      }
      ctx.fillStyle = "#ecfdf5";
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p[0] * canvas.width, p[1] * canvas.height, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    drawHand(0, "#34d399");
    drawHand(21, "#38bdf8");
  }, [recordedFrames, replayFrameIdx]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      if (!handLandmarkerRef.current) {
        const vision = await import("@mediapipe/tasks-vision");
        const resolver = await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");
        handLandmarkerRef.current = await vision.HandLandmarker.createFromOptions(resolver, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 2,
        });
      }
      setCameraReady(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not initialize camera or MediaPipe WASM");
    }
  };

  const handleRecordClip = () => {
    if (!videoRef.current || !handLandmarkerRef.current) {
      toast.error("Start the camera first");
      return;
    }
    setRecordedFrames([]);
    setActiveFrameCount(0);
    setRecording(true);

    const buffer: number[][][] = [];
    let active = 0;
    let lastSampleTs = 0;

    const step = (now: number) => {
      if (!videoRef.current || !handLandmarkerRef.current) {
        setRecording(false);
        return;
      }
      if (now - lastSampleTs >= 90) {
        lastSampleTs = now;
        const result = handLandmarkerRef.current.detectForVideo(videoRef.current, now);
        const frame: number[][] = Array.from({ length: 42 }, () => [0, 0, 0]);
        const hands = result.landmarks || [];
        if (hands.length > 0) {
          active += 1;
          hands.slice(0, 2).forEach((hand, idx) => {
            const offset = idx === 0 ? 0 : 21;
            hand.slice(0, 21).forEach((lm, j) => {
              frame[offset + j] = [
                Number(lm.x.toFixed(5)),
                Number(lm.y.toFixed(5)),
                Number(lm.z.toFixed(5)),
              ];
            });
          });
        }
        buffer.push(frame);
        setRecordedFrames([...buffer]);
        setActiveFrameCount(active);

        if (buffer.length >= TARGET_FRAMES) {
          setRecording(false);
          return;
        }
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const handleSubmit = async () => {
    if (!token || !selectedLabel) return;
    if (!consentAccepted) {
      toast.error("Please accept the anonymized landmark consent checkbox first.");
      return;
    }
    const minRequired = selectedLabel.label === "non_signing" ? 0 : MIN_ACTIVE_FRAMES;
    if (recordedFrames.length < TARGET_FRAMES || activeFrameCount < minRequired) {
      toast.error(
        `Keep your hand visible in at least ${minRequired}/${TARGET_FRAMES} frames (detected ${activeFrameCount}).`,
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitLandmarkContribution(apiUrl, token, {
        label: selectedLabel.label,
        landmarks: recordedFrames,
        consent_accepted: true,
        dominant_hand: dominantHand,
        dialect_tag: dialectTag || undefined,
        feature_schema: "hands_126_v1",
        device_meta: {
          source: "guided_studio_modal",
          active_frames: activeFrameCount,
        },
      });
      toast.success(
        language === "kh"
          ? `បានបញ្ជូនគំរូកាយវិការ "${selectedLabel.kh}" ដោយគ្មានវីដេអូដើម!`
          : `Submitted anonymized skeleton clip for "${selectedLabel.en}"!`,
      );
      setRecordedFrames([]);
      setActiveFrameCount(0);
      onSubmitted?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit contribution");
    } finally {
      setSubmitting(false);
    }
  };

  const meetsPresence =
    recordedFrames.length >= TARGET_FRAMES &&
    (selectedLabel?.label === "non_signing" || activeFrameCount >= MIN_ACTIVE_FRAMES);

  const filteredLabels = neededLabels.filter((item) => {
    const q = labelSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.en.toLowerCase().includes(q) ||
      item.kh.toLowerCase().includes(q)
    );
  });

  const capturePct = Math.min(100, Math.round((recordedFrames.length / TARGET_FRAMES) * 100));
  const captureCircumference = 2 * Math.PI * 18;
  const captureOffset = captureCircumference * (1 - capturePct / 100);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[960px] max-h-[92vh] overflow-y-auto bg-[#FAF9F6] dark:bg-[#0E0E10] border border-[#E7E5E4] dark:border-zinc-800 rounded-2xl p-6">
        <DialogHeader className="space-y-1 text-left">
          <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Studio / Contribution Workspace
          </div>
          <DialogTitle className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {language === "kh"
              ? "ស្ទូឌីយោចូលរួមកាយវិការដោយផ្ទាល់"
              : "Guided Sign Contribution Studio"}
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400">
            {language === "kh"
              ? "ចូលរួមចំណុចឆ្អឹងដៃ និងកាយវិការដោយគ្មានវីដេអូដើម ដើម្បីពង្រីកធនធានភាសាសញ្ញាខ្មែរ។"
              : "Contribute anonymized pose and hand landmarks to expand Khmer Sign Language resources."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2">
          {/* Left Card: Priority Needed Signs */}
          <div className="md:col-span-4 rounded-2xl bg-white dark:bg-[#161619] border border-[#E7E5E4] dark:border-zinc-800 overflow-hidden flex flex-col">
            <div className="p-4 border-b border-[#E7E5E4] dark:border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {language === "kh" ? "កាយវិការដែលត្រូវការបន្ថែម" : "Priority Needed Signs"}
                  </h4>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {filteredLabels.length} active targets
                  </p>
                </div>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={labelSearch}
                  onChange={(e) => setLabelSearch(e.target.value)}
                  placeholder={language === "kh" ? "ស្វែងរកកាយវិការ..." : "Search signs..."}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-[#FAF9F6] dark:bg-zinc-900 border border-[#E7E5E4] dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#0F766E]"
                />
              </div>
            </div>

            <div className="max-h-[360px] overflow-y-auto divide-y divide-[#F0EEE9] dark:divide-zinc-800/80">
              {loadingLabels ? (
                <div className="flex items-center justify-center py-10 text-xs text-zinc-400 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading needed signs...</span>
                </div>
              ) : (
                filteredLabels.map((item) => {
                  const selected = selectedLabel?.label === item.label;
                  const ratio = Math.min(1, item.current_samples / Math.max(1, item.target_samples));
                  const ringCirc = 2 * Math.PI * 10;
                  const ringOffset = ringCirc * (1 - ratio);
                  const badgeStyle = item.drift_flagged
                    ? "bg-[#FCE7E2] text-[#B91C1C] dark:bg-rose-500/15 dark:text-rose-300"
                    : item.priority === "critical" || item.priority === "high"
                    ? "bg-[#FEF3C7] text-[#B45309] dark:bg-amber-500/15 dark:text-amber-300"
                    : "bg-[#F4F2EC] text-[#57534E] dark:bg-zinc-800 dark:text-zinc-300";
                  const badgeText = item.drift_flagged
                    ? "Drift Priority"
                    : item.priority === "critical" || item.priority === "high"
                    ? "High Need"
                    : "Standard";

                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setSelectedLabel(item);
                        setRecordedFrames([]);
                        setActiveFrameCount(0);
                      }}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-center justify-between gap-2 border-l-[3px] ${
                        selected
                          ? "border-l-[#D97757] bg-[#F6F4EF] dark:bg-zinc-800/70"
                          : "border-l-transparent hover:bg-[#FAF9F6] dark:hover:bg-zinc-900/50"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 truncate">
                          {item.kh}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {item.en}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <svg width="24" height="24" viewBox="0 0 24 24" className="-rotate-90">
                          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[#E7E5E4] dark:text-zinc-700" />
                          <circle
                            cx="12"
                            cy="12"
                            r="10"
                            fill="none"
                            stroke="#115E59"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeDasharray={ringCirc}
                            strokeDashoffset={ringOffset}
                          />
                        </svg>
                        <div className="text-right">
                          <div className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                            {item.current_samples}/{item.target_samples} clips
                          </div>
                          <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${badgeStyle}`}>
                            {badgeText}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Card: Guided Recording Studio */}
          <div className="md:col-span-8 rounded-2xl bg-white dark:bg-[#161619] border border-[#E7E5E4] dark:border-zinc-800 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    Guided Recording Studio
                  </h4>
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    <span className={`w-2 h-2 rounded-full ${cameraReady ? "bg-[#0F766E]" : "bg-zinc-300 dark:bg-zinc-600"}`} />
                    <span>{cameraReady ? "Live Camera Tracking Ready" : "Enable camera to begin tracking"}</span>
                    {selectedLabel?.reference_clip_url && (
                      <a
                        href={`${apiUrl.replace(/\/$/, "")}${selectedLabel.reference_clip_url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-2 inline-flex items-center gap-1 text-[#0F766E] hover:underline font-medium"
                      >
                        <Video className="w-3 h-3" />
                        Reference
                      </a>
                    )}
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="rounded-full px-3 py-1 text-[11px] font-medium border-[#F1DDD7] bg-[#FDF4F2] text-[#8C4A3E] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200 gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Privacy-First · Landmarks Only (No Video)
                </Badge>
              </div>

              <div className="relative rounded-2xl overflow-hidden bg-zinc-950 aspect-video border border-[#E7E5E4] dark:border-zinc-800 flex items-center justify-center">
                {recordedFrames.length >= TARGET_FRAMES ? (
                  <canvas
                    ref={previewCanvasRef}
                    width={480}
                    height={270}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                )}

                {selectedLabel && (
                  <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md text-xs font-semibold text-zinc-900 dark:text-zinc-100 shadow-xs">
                    KSL Sign: {selectedLabel.kh} ({selectedLabel.en})
                  </div>
                )}

                {/* Bottom-right circular 30-frame capture ring */}
                <div className="absolute bottom-3 right-3 flex flex-col items-center rounded-2xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md px-3 py-2 border border-white/60 dark:border-zinc-700 shadow-sm">
                  <svg width="44" height="44" viewBox="0 0 44 44" className="-rotate-90">
                    <circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-zinc-200 dark:text-zinc-700" />
                    <circle
                      cx="22"
                      cy="22"
                      r="18"
                      fill="none"
                      stroke="#115E59"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={captureCircumference}
                      strokeDashoffset={captureOffset}
                    />
                  </svg>
                  <span className="text-[10px] font-medium text-zinc-600 dark:text-zinc-300 mt-1">
                    Frame capture {recordedFrames.length}/{TARGET_FRAMES}
                  </span>
                </div>

                {!cameraReady && recordedFrames.length === 0 && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-zinc-950/75 text-zinc-200 text-xs">
                    <Camera className="w-8 h-8 text-teal-400" />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void startCamera()}
                      className="bg-[#115E59] hover:bg-[#0F766E] text-white rounded-xl cursor-pointer"
                    >
                      Enable Camera &amp; MediaPipe
                    </Button>
                  </div>
                )}

                {recording && (
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-semibold animate-pulse">
                    Recording {recordedFrames.length}/{TARGET_FRAMES}
                  </div>
                )}
              </div>

              {/* Record & Replay controls */}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!cameraReady || recording}
                  onClick={handleRecordClip}
                  className="flex-1 rounded-xl border-[#E7E5E4] dark:border-zinc-700 cursor-pointer gap-1.5 text-xs"
                >
                  <Play className="w-3.5 h-3.5 text-[#115E59]" />
                  {recordedFrames.length >= TARGET_FRAMES ? "Re-record 3s Sign" : "Record 3s Sign (30 frames)"}
                </Button>
                {recordedFrames.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setRecordedFrames([]);
                      setActiveFrameCount(0);
                    }}
                    className="rounded-xl cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>

            {/* Bottom Controls Row matching Style 4 Mockup */}
            <div className="space-y-3 pt-2 border-t border-[#F0EEE9] dark:border-zinc-800">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label htmlFor="sm-dialect-tag" className="block text-[10px] font-medium text-zinc-500 mb-1">
                      {language === "kh" ? "គ្រាមភាសា KSL" : "Regional Dialect"}
                    </label>
                    <select
                      id="sm-dialect-tag"
                      value={dialectTag}
                      onChange={(e) => setDialectTag(e.target.value as DialectTag | "")}
                      className="rounded-xl border border-[#E7E5E4] dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200"
                    >
                      {DIALECT_OPTIONS.map((opt) => (
                        <option key={opt.value || "none"} value={opt.value}>
                          {opt.value ? `Regional Dialect: ${opt.label}` : "Regional Dialect: Unspecified"}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="block text-[10px] font-medium text-zinc-500 mb-1">
                      Dominant Hand
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-[#E7E5E4] dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-900 p-0.5">
                      {(["right", "left", "both"] as const).map((hand) => (
                        <button
                          key={hand}
                          type="button"
                          onClick={() => setDominantHand(hand)}
                          className={`px-3 py-1 rounded-lg text-xs capitalize transition-all cursor-pointer ${
                            dominantHand === hand
                              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold shadow-2xs"
                              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
                          }`}
                        >
                          {hand}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <DialogFooter className="flex-row gap-2 sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    className="rounded-xl border-[#E7E5E4] dark:border-zinc-700 text-xs cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    disabled={submitting || !consentAccepted || !meetsPresence || !selectedLabel}
                    onClick={() => void handleSubmit()}
                    className="rounded-xl bg-[#115E59] hover:bg-[#0F766E] text-white text-xs font-semibold cursor-pointer gap-1.5"
                  >
                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    Submit Anonymized Landmarks
                  </Button>
                </DialogFooter>
              </div>

              <label className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="accent-[#115E59]"
                />
                <Check className="w-3.5 h-3.5 text-[#115E59] shrink-0" />
                <span>
                  Your video never leaves your device. Only anonymized coordinate landmarks are extracted and transmitted.
                </span>
              </label>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
