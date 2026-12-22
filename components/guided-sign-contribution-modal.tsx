"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Hand,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[760px] max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-slate-800 rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Sparkles className="w-5 h-5 text-emerald-500" />
            <span>
              {language === "kh"
                ? "ស្ទូឌីយោចូលរួមកាយវិការដោយផ្ទាល់ (គ្មានវីដេអូដើម)"
                : "Guided Sign Contribution Studio (Privacy-First)"}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {language === "kh"
              ? "ថតកាយវិការ ៣ វិនាទី (៣០ ស៊ុម) តាមកាមេរ៉ា។ ប្រព័ន្ធបញ្ជូនតែចំណុចឆ្អឹងដៃ (~15 KB) ដោយមិនបញ្ជូនវីដេអូមុខរបស់អ្នកឡើយ។"
              : "Record a 3-second sign (30 frames) in your browser. Only anonymized hand/pose landmark coordinates (~15 KB) are uploaded—never raw video."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 py-2">
          {/* Left: Needed Low-Sample Labels */}
          <div className="md:col-span-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{language === "kh" ? "កាយវិការដែលត្រូវការបន្ថែម" : "Priority Needed Signs"}</span>
              <Badge variant="outline" className="text-[10px]">
                {neededLabels.length}
              </Badge>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
              {loadingLabels ? (
                <div className="flex items-center justify-center py-8 text-xs text-slate-400 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading needed signs...</span>
                </div>
              ) : (
                neededLabels.map((item) => {
                  const selected = selectedLabel?.label === item.label;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setSelectedLabel(item);
                        setRecordedFrames([]);
                        setActiveFrameCount(0);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? "border-emerald-500 bg-emerald-500/10"
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs truncate">
                          {item.kh} · {item.en}
                        </span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            item.priority === "critical"
                              ? "border-rose-500/40 text-rose-500"
                              : "border-amber-500/40 text-amber-500"
                          }`}
                        >
                          {item.current_samples}/{item.target_samples}
                        </Badge>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5 font-mono flex items-center gap-1.5">
                        <span>{item.label} · {item.category}</span>
                        {item.drift_flagged && (
                          <span className="px-1.5 py-0.2 rounded bg-rose-500/15 text-rose-500 font-sans font-semibold">
                            Drift Priority
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Recorder + Skeleton Replay + Consent */}
          <div className="md:col-span-7 space-y-3">
            {selectedLabel && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    {selectedLabel.kh} ({selectedLabel.en})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Needs {selectedLabel.remaining_samples} more approved samples
                  </p>
                </div>
                {selectedLabel.reference_clip_url && (
                  <a
                    href={`${apiUrl.replace(/\/$/, "")}${selectedLabel.reference_clip_url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Reference
                  </a>
                )}
              </div>
            )}

            <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-video border border-slate-800 flex items-center justify-center">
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
              {!cameraReady && recordedFrames.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/80 text-slate-300 text-xs">
                  <Camera className="w-8 h-8 text-emerald-400" />
                  <Button type="button" size="sm" onClick={() => void startCamera()} className="cursor-pointer">
                    Enable Camera & MediaPipe
                  </Button>
                </div>
              )}
              {recording && (
                <div className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  Recording {recordedFrames.length}/{TARGET_FRAMES} frames
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Hand className="w-3.5 h-3.5 text-emerald-500" />
                <span>
                  Hand presence: <strong>{activeFrameCount}/{TARGET_FRAMES}</strong>
                </span>
                {meetsPresence && (
                  <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {(["right", "left", "both"] as const).map((hand) => (
                  <button
                    key={hand}
                    type="button"
                    onClick={() => setDominantHand(hand)}
                    className={`px-2 py-0.5 rounded-md border text-[11px] capitalize cursor-pointer ${
                      dominantHand === hand
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold"
                        : "border-slate-200 dark:border-slate-700 text-slate-500"
                    }`}
                  >
                    {hand}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor="sm-dialect-tag" className="text-slate-600 dark:text-slate-300 font-medium">
                {language === "kh" ? "តំបន់ / គ្រាមភាសា KSL (ស្រេចចិត្ត)" : "Regional KSL Dialect (optional)"}
              </label>
              <select
                id="sm-dialect-tag"
                value={dialectTag}
                onChange={(e) => setDialectTag(e.target.value as DialectTag | "")}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200"
              >
                {DIALECT_OPTIONS.map((opt) => (
                  <option key={opt.value || "none"} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!cameraReady || recording}
                onClick={handleRecordClip}
                className="flex-1 cursor-pointer gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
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
                  className="cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>

            <label className="flex items-start gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 accent-emerald-500"
              />
              <span>
                <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-emerald-500" />
                I consent to contributing these anonymized 30-frame hand/pose landmark coordinates (no video or face imagery) for open SignMate KSL model training.
              </span>
            </label>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="cursor-pointer">
            Close
          </Button>
          <Button
            type="button"
            disabled={submitting || !consentAccepted || !meetsPresence || !selectedLabel}
            onClick={() => void handleSubmit()}
            className="bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer gap-1.5"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Submit Anonymized Landmarks
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
