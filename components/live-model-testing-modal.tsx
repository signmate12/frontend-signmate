"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import {
  Camera,
  Loader2,
  StopCircle,
  Play,
  AlertCircle,
  RefreshCw,
  Zap,
  Activity,
  Layers,
  Sparkles,
  History,
  CheckCircle2,
  Clock,
  Gauge,
  X,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";

import { testModelPrediction, type ModelTestResult, type ModelTestCandidate } from "@/lib/api";
import { buildPredictionSequence, type DetectedHand } from "@/lib/camera";
import { TemporalPredictionSmoother } from "@/lib/recognition";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/components/language-provider";

export type ModelOption = {
  version: string;
  name?: string;
  badge?: string;
  accuracy?: number | null;
};

export type LiveModelTestingModalProps = {
  isOpen: boolean;
  onClose: () => void;
  apiUrl: string;
  accessToken?: string;
  initialModelVersion?: string;
  availableModels?: ModelOption[];
};

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const LOCAL_WASM_PATH = "/mediapipe/wasm";
const CDN_WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm";

const HAND_CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [9, 10], [10, 11], [11, 12],
  // Ring
  [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm connections
  [5, 9], [9, 13], [13, 17],
];

type HistoryEntry = {
  id: string;
  text: string;
  khmer_text: string;
  confidence: number;
  timestamp: string;
  model: string;
};

export function LiveModelTestingModal({
  isOpen,
  onClose,
  apiUrl,
  accessToken,
  initialModelVersion,
  availableModels = [],
}: LiveModelTestingModalProps) {
  const { language } = useLanguage();

  const [selectedVersion, setSelectedVersion] = useState<string>(initialModelVersion || "");
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [handsCount, setHandsCount] = useState<number>(0);
  const [currentResult, setCurrentResult] = useState<ModelTestResult | null>(null);
  const [rttMs, setRttMs] = useState<number>(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [fps, setFps] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const frameRef = useRef<number | null>(null);
  const lastRequestRef = useRef<number>(0);
  const requestingRef = useRef<boolean>(false);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastTimestampRef = useRef<number>(0);
  const selectedVersionRef = useRef<string>(selectedVersion);
  selectedVersionRef.current = selectedVersion;

  const frameCountRef = useRef<number>(0);
  const lastFpsCheckRef = useRef<number>(performance.now());
  const smootherRef = useRef<TemporalPredictionSmoother>(
    new TemporalPredictionSmoother({ windowSize: 3, minMajorityCount: 2, emaAlpha: 0.6, minCalibratedConfidence: 0.5 })
  );

  // Update selected version if initialModelVersion changes
  useEffect(() => {
    if (initialModelVersion) {
      setSelectedVersion(initialModelVersion);
    }
  }, [initialModelVersion]);

  // Clean stop of camera resources
  const stopCamera = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    lastVideoTimeRef.current = -1;
    lastTimestampRef.current = 0;
    smootherRef.current.reset();
    setHandsCount(0);
    setRunning(false);
    setLoading(false);
  }, []);

  // Draw skeleton connections and landmark points
  const drawSkeleton = useCallback((ctx: CanvasRenderingContext2D, hands: DetectedHand[], width: number, height: number) => {
    ctx.clearRect(0, 0, width, height);

    hands.forEach((hand, handIdx) => {
      const isRight = hand.handedness.toLowerCase().includes("right");
      const boneColor = isRight ? "#06b6d4" : "#10b981"; // Cyan for right, Emerald for left
      const jointColor = "#ffffff";

      // 1. Draw bones (connections)
      ctx.strokeStyle = boneColor;
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
        const p1 = hand.landmarks[startIdx];
        const p2 = hand.landmarks[endIdx];
        if (p1 && p2) {
          ctx.beginPath();
          ctx.moveTo(p1.x * width, p1.y * height);
          ctx.lineTo(p2.x * width, p2.y * height);
          ctx.stroke();
        }
      });

      // 2. Draw joints (points)
      hand.landmarks.forEach((pt, idx) => {
        const isFingertip = [4, 8, 12, 16, 20].includes(idx);
        const isWrist = idx === 0;

        const radius = isWrist ? 5.5 : isFingertip ? 4.5 : 3;

        ctx.beginPath();
        ctx.arc(pt.x * width, pt.y * height, radius, 0, 2 * Math.PI);
        ctx.fillStyle = isFingertip ? "#f59e0b" : jointColor; // Amber tips
        ctx.fill();
        ctx.strokeStyle = boneColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    });
  }, []);

  // Animation frame loop
  const processFrame = useCallback(() => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;

    if (!video || !landmarker || video.readyState < 2) {
      frameRef.current = requestAnimationFrame(processFrame);
      return;
    }

    // FPS calculation
    frameCountRef.current++;
    const nowPerf = performance.now();
    if (nowPerf - lastFpsCheckRef.current >= 1000) {
      setFps(Math.round((frameCountRef.current * 1000) / (nowPerf - lastFpsCheckRef.current)));
      frameCountRef.current = 0;
      lastFpsCheckRef.current = nowPerf;
    }

    if (video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;
      try {
        const monotonicTimestamp = Math.max(nowPerf, lastTimestampRef.current + 1);
        lastTimestampRef.current = monotonicTimestamp;

        const result = landmarker.detectForVideo(video, monotonicTimestamp);
        const hands: DetectedHand[] = result.landmarks.map((landmarks, index) => ({
          handedness: result.handedness[index]?.[0]?.categoryName ?? "",
          landmarks,
        }));

        setHandsCount(hands.length);

        if (canvasRef.current) {
          const canvas = canvasRef.current;
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
          }
          const ctx = canvas.getContext("2d");
          if (ctx) {
            drawSkeleton(ctx, hands, canvas.width, canvas.height);
          }
        }

        const now = Date.now();
        if (
          hands.length > 0 &&
          !requestingRef.current &&
          now - lastRequestRef.current >= 260
        ) {
          requestingRef.current = true;
          lastRequestRef.current = now;
          const reqStart = performance.now();
          const seq = buildPredictionSequence(hands);

          testModelPrediction(
            apiUrl,
            seq,
            accessToken,
            selectedVersionRef.current || undefined
          )
            .then((res) => {
              const latency = Math.round(performance.now() - reqStart);
              setRttMs(latency);

              const smoothed = smootherRef.current.push(
                {
                  text: res.text,
                  khmer_text: res.khmer_text,
                  confidence: res.confidence,
                  model: res.model,
                },
                Date.now()
              );

              setCurrentResult({
                ...res,
                text: smoothed.prediction.text,
                khmer_text: smoothed.prediction.khmer_text || res.khmer_text,
                confidence: smoothed.prediction.confidence,
              });

              if (smoothed.isStable && smoothed.prediction.confidence >= 0.45 && smoothed.prediction.text !== "waiting") {
                setHistory((prev) => {
                  const last = prev[0];
                  if (last && last.text === smoothed.prediction.text && Date.now() - new Date(last.timestamp).getTime() < 3000) {
                    return prev;
                  }
                  const newEntry: HistoryEntry = {
                    id: `${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                    text: smoothed.prediction.text,
                    khmer_text: smoothed.prediction.khmer_text || res.khmer_text,
                    confidence: smoothed.prediction.confidence,
                    timestamp: new Date().toLocaleTimeString(),
                    model: res.model,
                  };
                  return [newEntry, ...prev.slice(0, 7)];
                });
              }
            })
            .catch((err) => {
              if (process.env.NODE_ENV !== "production") {
                console.warn("Model test prediction error:", err);
              }
            })
            .finally(() => {
              requestingRef.current = false;
            });
        }
      } catch (err) {
        if (process.env.NODE_ENV !== "production") {
          console.warn("Hand detection error:", err);
        }
      }
    }

    frameRef.current = requestAnimationFrame(processFrame);
  }, [apiUrl, accessToken, drawSkeleton]);

  // Start webcam and MediaPipe hand landmarker
  const startCamera = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          language === "kh"
            ? "កម្មវិធីរុករករបស់អ្នកមិនគាំទ្រការប្រើប្រាស់កាមេរ៉ាទេ។"
            : "Camera API is not supported in this browser environment."
        );
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      let vision;
      try {
        vision = await FilesetResolver.forVisionTasks(LOCAL_WASM_PATH);
      } catch {
        vision = await FilesetResolver.forVisionTasks(CDN_WASM_URL);
      }

      let landmarker: HandLandmarker;
      try {
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
          runningMode: "VIDEO",
          numHands: 2,
        });
      } catch {
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
          runningMode: "VIDEO",
          numHands: 2,
        });
      }

      streamRef.current = stream;
      landmarkerRef.current = landmarker;

      if (!videoRef.current) throw new Error("Video element is unavailable");

      videoRef.current.srcObject = stream;
      videoRef.current.playsInline = true;
      videoRef.current.muted = true;

      await new Promise<void>((resolve) => {
        if (!videoRef.current) return resolve();
        videoRef.current.onloadedmetadata = () => resolve();
        setTimeout(resolve, 500);
      });

      await videoRef.current.play();
      setRunning(true);
      frameRef.current = requestAnimationFrame(processFrame);
    } catch (error) {
      stopCamera();
      const msg = error instanceof Error ? error.message : "Unable to start live test camera";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [language, processFrame, stopCamera]);

  // Manage start/stop on modal open/close
  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
      setCurrentResult(null);
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, startCamera, stopCamera]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl w-full p-0 overflow-hidden bg-slate-950 text-slate-100 border-slate-800 rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-800/80 bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-900/30">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base sm:text-lg font-bold tracking-tight text-white">
                  {language === "kh" ? "កន្លែងសាកល្បងម៉ូដែលផ្ទាល់ (Playground)" : "Live Model Testing Playground"}
                </DialogTitle>
                <Badge variant="outline" className="border-indigo-500/40 text-indigo-400 bg-indigo-500/10 text-[10px] uppercase font-mono px-2">
                  Interactive
                </Badge>
              </div>
              <DialogDescription className="text-xs text-slate-400">
                {language === "kh"
                  ? "សាកល្បងកាយវិការដៃផ្ទាល់ជាមួយម៉ូដែលដែលបានជ្រើសរើស និងមើលស្ថិតិលម្អិត"
                  : "Test gestures in real-time with camera feed, skeletal tracking & top prediction candidates."}
              </DialogDescription>
            </div>
          </div>

          {/* Model Selector Dropdown */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-slate-400 font-medium">Model:</span>
              <select
                aria-label="Model Version"
                value={selectedVersion}
                onChange={(e) => setSelectedVersion(e.target.value)}
                className="bg-transparent text-white font-mono text-xs focus:outline-none cursor-pointer"
              >
                <option value="" className="bg-slate-900 text-slate-200">
                  {language === "kh" ? "★ ម៉ូដែលសកម្ម (Default Active)" : "★ Active Production Model"}
                </option>
                {availableModels.map((m) => (
                  <option key={m.version} value={m.version} className="bg-slate-900 text-slate-200">
                    {m.version} {m.badge ? `[${m.badge}]` : ""} {typeof m.accuracy === "number" ? `(${(m.accuracy * 100).toFixed(0)}%)` : ""}
                  </option>
                ))}
              </select>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 max-h-[82vh] overflow-y-auto">
          {/* Left Column: Camera View (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-800/80 shadow-inner flex items-center justify-center">
              {/* Live Video */}
              <video
                ref={videoRef}
                className="w-full h-full object-cover scale-x-[-1]"
                playsInline
                muted
              />

              {/* Landmark Canvas Overlay */}
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none scale-x-[-1]"
              />

              {/* Status Overlay Badges */}
              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold font-mono uppercase tracking-wider backdrop-blur-md border ${
                    handsCount > 0
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      : "bg-slate-800/70 text-slate-400 border-slate-700/50"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      handsCount > 0 ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                    }`}
                  />
                  <span>{handsCount > 0 ? `${handsCount} Hand${handsCount > 1 ? "s" : ""} in Frame` : "Searching Hands"}</span>
                </span>

                {running && (
                  <span className="px-2 py-1 rounded-full text-[10px] font-mono text-cyan-300 bg-cyan-950/70 border border-cyan-800/50 backdrop-blur-md">
                    {fps} FPS
                  </span>
                )}
              </div>

              {/* Live Latency Overlay Badge */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                {currentResult && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold bg-slate-900/85 text-indigo-300 border border-indigo-700/50 backdrop-blur-md">
                    <Zap className="w-3 h-3 text-amber-400" />
                    <span>{currentResult.latency_ms} ms</span>
                    <span className="text-slate-500">|</span>
                    <span className="text-slate-400">{rttMs} ms rtt</span>
                  </span>
                )}
              </div>

              {/* Fallback / Loading State */}
              {!running && (
                <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center space-y-3">
                  {loading ? (
                    <>
                      <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                      <p className="text-sm font-medium text-slate-300">
                        {language === "kh" ? "កំពុងបើកដំណើរការកាមេរ៉ា និង MediaPipe…" : "Initializing Camera & MediaPipe Engine…"}
                      </p>
                    </>
                  ) : errorMessage ? (
                    <>
                      <AlertCircle className="w-8 h-8 text-rose-400" />
                      <p className="text-sm text-rose-300 max-w-sm">{errorMessage}</p>
                      <Button
                        size="sm"
                        onClick={startCamera}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded-xl gap-2 mt-2"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{language === "kh" ? "ព្យាយាមម្តងទៀត" : "Retry Camera"}</span>
                      </Button>
                    </>
                  ) : (
                    <>
                      <Camera className="w-8 h-8 text-slate-500" />
                      <p className="text-sm text-slate-400">
                        {language === "kh" ? "កាមេរ៉ាត្រូវបានបញ្ឈប់" : "Camera is currently paused"}
                      </p>
                      <Button
                        size="sm"
                        onClick={startCamera}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded-xl gap-2 mt-2"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{language === "kh" ? "ចាប់ផ្តើមកាមេរ៉ា" : "Start Camera"}</span>
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Camera Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-900/60 border border-slate-800/70 text-xs">
              <div className="flex items-center gap-2">
                {running ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={stopCamera}
                    className="h-8 rounded-xl border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 text-xs gap-1.5 cursor-pointer"
                  >
                    <StopCircle className="w-3.5 h-3.5 text-rose-400" />
                    <span>{language === "kh" ? "បញ្ឈប់" : "Pause Camera"}</span>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={startCamera}
                    disabled={loading}
                    className="h-8 rounded-xl border-indigo-700/50 bg-indigo-950/40 text-indigo-300 hover:bg-indigo-900/50 text-xs gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{language === "kh" ? "បើកដំណើរការ" : "Resume"}</span>
                  </Button>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setHistory([])}
                  disabled={history.length === 0}
                  className="h-8 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 text-xs gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{language === "kh" ? "សម្អាតប្រវត្តិ" : "Clear History"}</span>
                </Button>
              </div>

              <div className="text-[11px] text-slate-400 font-mono">
                Model: <span className="text-indigo-300">{currentResult?.model || selectedVersion || "active"}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Diagnostic & Results Panel (5 cols) */}
          <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
            {/* 1. Primary Prediction Display Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950/40 border border-indigo-500/20 shadow-lg space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-indigo-400 font-mono flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "លទ្ធផលស្គាល់ផ្ទាល់" : "Live Recognition"}</span>
                </span>
                {currentResult?.category && (
                  <Badge variant="outline" className="border-indigo-500/30 text-indigo-300 bg-indigo-500/10 text-[10px] capitalize">
                    {currentResult.category}
                  </Badge>
                )}
              </div>

              {currentResult && currentResult.text !== "waiting" ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <h3 className="text-3xl font-black text-white tracking-tight">
                      {currentResult.khmer_text || currentResult.text}
                    </h3>
                    <p className="text-sm font-semibold text-indigo-300">
                      {currentResult.text}
                    </p>
                  </div>

                  {/* Confidence Meter */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-400">Confidence</span>
                      <span
                        className={`font-bold ${
                          currentResult.confidence >= 0.75
                            ? "text-emerald-400"
                            : currentResult.confidence >= 0.5
                            ? "text-amber-400"
                            : "text-rose-400"
                        }`}
                      >
                        {(currentResult.confidence * 100).toFixed(1)}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all duration-300 ${
                          currentResult.confidence >= 0.75
                            ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                            : currentResult.confidence >= 0.5
                            ? "bg-gradient-to-r from-amber-500 to-yellow-400"
                            : "bg-gradient-to-r from-rose-500 to-red-400"
                        }`}
                        style={{ width: `${Math.min(100, currentResult.confidence * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-slate-500 space-y-1.5">
                  <Activity className="w-7 h-7 mx-auto opacity-40 animate-pulse text-indigo-400" />
                  <p className="text-xs font-medium">
                    {language === "kh" ? "រង់ចាំបង្ហាញកាយវិការដៃ…" : "Perform a gesture in front of the camera…"}
                  </p>
                </div>
              )}
            </div>

            {/* 2. Top-3 Candidate Probabilities */}
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-slate-400 font-mono text-[11px] flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{language === "kh" ? "បេក្ខភាពលទ្ធភាពខ្ពស់បំផុត (Top-3)" : "Top-3 Candidate Probabilities"}</span>
                </span>
              </div>

              {currentResult?.top_candidates && currentResult.top_candidates.length > 0 ? (
                <div className="space-y-2">
                  {currentResult.top_candidates.map((cand, idx) => {
                    const pct = Math.round(cand.confidence * 100);
                    return (
                      <div key={cand.label} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full bg-slate-800 text-slate-400 text-[10px] font-mono flex items-center justify-center font-bold">
                              {idx + 1}
                            </span>
                            <span className="font-semibold text-slate-200">
                              {cand.khmer_text || cand.text}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              ({cand.text})
                            </span>
                          </div>
                          <span className="font-mono font-bold text-indigo-300 text-xs">
                            {pct}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-800/80 rounded-full h-1 overflow-hidden">
                          <div
                            className="bg-indigo-500 h-1 rounded-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-4 text-center text-[11px] text-slate-500">
                  {language === "kh" ? "គ្មានទិន្នន័យបេក្ខភាព" : "No candidate distribution available"}
                </div>
              )}
            </div>

            {/* 3. Live Recognized Signs History */}
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-slate-400 font-mono text-[11px] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-teal-400" />
                  <span>{language === "kh" ? "ប្រវត្តិកាយវិការដែលបានស្គាល់" : "Recent Detections"}</span>
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {history.length} items
                </span>
              </div>

              {history.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {history.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px] text-slate-200"
                    >
                      <span className="font-medium">{item.khmer_text || item.text}</span>
                      <span className="text-[10px] text-indigo-400 font-mono">
                        {Math.round(item.confidence * 100)}%
                      </span>
                    </span>
                  ))}
                </div>
              ) : (
                <div className="py-3 text-center text-[11px] text-slate-500">
                  {language === "kh" ? "មិនទាន់មានកាយវិការដែលបានស្គាល់" : "No detections logged in this session"}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
