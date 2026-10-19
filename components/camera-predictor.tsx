"use client";

import { useEffect, useRef, useState } from "react";
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { Camera, Loader2, StopCircle, Play, AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { getRecognitionRules, predictLandmarks, type Prediction } from "@/lib/api";
import { buildPredictionSequence, type DetectedHand } from "@/lib/camera";
import {
  PredictionEventGate,
  TemporalPredictionSmoother,
  type RecognitionRules,
} from "@/lib/recognition";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-provider";

type Props = {
  apiUrl: string;
  accessToken: string;
  eventGate: PredictionEventGate;
  onPrediction: (prediction: Prediction) => void;
  onStatus: (status: string) => void;
  onHandPresence?: (hasHand: boolean) => void;
};

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const LOCAL_WASM_PATH = "/mediapipe/wasm";
const CDN_WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm";

export function CameraPredictor({
  apiUrl,
  accessToken,
  eventGate,
  onPrediction,
  onStatus,
  onHandPresence,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const frameRef = useRef<number | null>(null);
  const lastRequestRef = useRef(0);
  const requestingRef = useRef(false);
  const rulesRef = useRef<RecognitionRules | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastTimestampRef = useRef<number>(0);
  const lastHandSeenMsRef = useRef<number>(0);
  const handPresenceEmittedRef = useRef<boolean>(false);
  const smootherRef = useRef<TemporalPredictionSmoother>(
    new TemporalPredictionSmoother({
      windowSize: 3,
      minMajorityCount: 1,
      emaAlpha: 0.65,
      minCalibratedConfidence: 0.5,
    })
  );

  const onPredictionRef = useRef(onPrediction);
  onPredictionRef.current = onPrediction;

  const onStatusRef = useRef(onStatus);
  onStatusRef.current = onStatus;

  const onHandPresenceRef = useRef(onHandPresence);
  onHandPresenceRef.current = onHandPresence;

  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [handsCount, setHandsCount] = useState<number>(0);
  const [stabilityRatio, setStabilityRatio] = useState<number | null>(null);

  const { t, language } = useLanguage();

  function stopCamera() {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    eventGate.reset();
    smootherRef.current.reset();
    rulesRef.current = null;
    lastVideoTimeRef.current = -1;
    lastTimestampRef.current = 0;
    lastHandSeenMsRef.current = 0;
    handPresenceEmittedRef.current = false;
    onHandPresenceRef.current?.(false);
    setHandsCount(0);
    setStabilityRatio(null);
    setRunning(false);
    onStatusRef.current(language === "kh" ? "កាមេរ៉ាត្រូវបានបញ្ឈប់។" : "Camera stopped.");
  }

  async function startCamera() {
    setLoading(true);
    setErrorMessage(null);
    onStatusRef.current(language === "kh" ? "កំពុងស្នើសុំការអនុញ្ញាតកាមេរ៉ា…" : "Requesting camera permission…");

    try {
      const rules = await getRecognitionRules(apiUrl, fetch, accessToken);
      rulesRef.current = rules;
      eventGate.updateRules(rules);
      eventGate.reset();
      smootherRef.current.reset();

      // 1. Check browser mediaDevices support
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          language === "kh"
            ? "កម្មវិធីរុករករបស់អ្នកមិនគាំទ្រការប្រើប្រាស់កាមេរ៉ាទេ ឬតម្រូវឱ្យប្រើប្រាស់ HTTPS/localhost។"
            : "Camera API is not supported in this browser environment. Please use HTTPS or localhost."
        );
      }

      // 2. Request camera stream with fallback constraints
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (mediaErr: unknown) {
        const err = mediaErr as { name?: string; message?: string };
        if (err.name === "OverconstrainedError") {
          // Fallback to basic video without constraints
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } else if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          throw new Error(
            language === "kh"
              ? "ការអនុញ្ញាតកាមេរ៉ាត្រូវបានបដិសេធ។ សូមចុចលើរូបសញ្ញាកាមេរ៉ានៅរបារអាសយដ្ឋាន (URL) ដើម្បីអនុញ្ញាត។"
              : "Camera access was denied. Please allow camera permissions in your browser settings."
          );
        } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
          throw new Error(
            language === "kh"
              ? "រកមិនឃើញឧបករណ៍កាមេរ៉ាទេ។ សូមភ្ជាប់កាមេរ៉ា webcam រួចព្យាយាមម្តងទៀត។"
              : "No webcam detected. Please connect a camera and try again."
          );
        } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
          throw new Error(
            language === "kh"
              ? "កាមេរ៉ាកំពុងត្រូវបានប្រើប្រាស់ដោយកម្មវិធីផ្សេង (ឧ. Zoom, Teams ឬ tab ផ្សេង)។"
              : "Camera is currently in use by another application or browser tab."
          );
        } else {
          throw new Error(err.message || "Unable to access camera");
        }
      }

      // 3. Load MediaPipe vision wasm (local with CDN fallback)
      onStatus(language === "kh" ? "កំពុងដំណើរការម៉ូដែលតាមដានដៃ…" : "Loading hand detection model…");
      let vision;
      try {
        vision = await FilesetResolver.forVisionTasks(LOCAL_WASM_PATH);
      } catch {
        // Fallback to version 1.0.1 CDN
        vision = await FilesetResolver.forVisionTasks(CDN_WASM_URL);
      }

      // 4. Create HandLandmarker (GPU with CPU fallback)
      let landmarker: HandLandmarker;
      try {
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
          runningMode: "VIDEO",
          numHands: 2,
        });
      } catch {
        // Fallback to CPU delegate if GPU/WebGL is unavailable
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
          runningMode: "VIDEO",
          numHands: 2,
        });
      }

      streamRef.current = stream;
      landmarkerRef.current = landmarker;

      if (!videoRef.current) throw new Error("Camera preview element is unavailable");
      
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
      onStatus(language === "kh" ? "កាមេរ៉ារួចរាល់ — សូមបង្ហាញកាយវិការដៃដើម្បីបកប្រែ។" : "Camera ready — show a hand sign to predict.");
      processFrame();
    } catch (error) {
      handPresenceEmittedRef.current = false;
      lastHandSeenMsRef.current = 0;
      onHandPresence?.(false);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      landmarkerRef.current?.close();
      const msg = error instanceof Error ? error.message : "Unable to start camera";
      setErrorMessage(msg);
      onStatus(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  function processFrame() {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    const rules = rulesRef.current;

    if (!video || !landmarker || !rules || video.readyState < 2) {
      frameRef.current = requestAnimationFrame(processFrame);
      return;
    }

    if (video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;
      try {
        const nowMs = performance.now();
        const monotonicTimestamp = Math.max(nowMs, lastTimestampRef.current + 1);
        lastTimestampRef.current = monotonicTimestamp;

        const result = landmarker.detectForVideo(video, monotonicTimestamp);
        const hands: DetectedHand[] = result.landmarks.map((landmarks, index) => ({
          handedness: result.handedness[index]?.[0]?.categoryName ?? "",
          landmarks,
        }));

        setHandsCount(hands.length);

        if (hands.length > 0) {
          lastHandSeenMsRef.current = nowMs;
          if (!handPresenceEmittedRef.current) {
            handPresenceEmittedRef.current = true;
            onHandPresenceRef.current?.(true);
          }
        } else {
          if (handPresenceEmittedRef.current && nowMs - lastHandSeenMsRef.current > 350) {
            handPresenceEmittedRef.current = false;
            onHandPresenceRef.current?.(false);
          }
        }

        // Render landmark points on overlay canvas
        if (canvasRef.current) {
          const canvas = canvasRef.current;
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
          }
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (hands.length > 0) {
              for (const hand of hands) {
                ctx.fillStyle = "#10b981";
                for (const pt of hand.landmarks) {
                  ctx.beginPath();
                  ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 3.5, 0, 2 * Math.PI);
                  ctx.fill();
                }
              }
            }
          }
        }

        const now = Date.now();
        eventGate.observeHandPresence(hands.length > 0, now);
        if (
          hands.length &&
          !requestingRef.current &&
          now - lastRequestRef.current >= rules.request_interval_ms
        ) {
          requestingRef.current = true;
          lastRequestRef.current = now;
          predictLandmarks(apiUrl, buildPredictionSequence(hands), fetch, accessToken)
            .then((res) => {
              const smoothed = smootherRef.current.push(res, Date.now());
              setStabilityRatio(smoothed.stabilityRatio);
              onPredictionRef.current(smoothed.prediction);
              onStatusRef.current(
                language === "kh"
                  ? `បានរកឃើញ: ${smoothed.prediction.khmer_text || smoothed.prediction.text} (${Math.round(smoothed.prediction.confidence * 100)}%)`
                  : `Detected: ${smoothed.prediction.text} (${Math.round(smoothed.prediction.confidence * 100)}%)`
              );
            })
            .catch((error) => {
              onStatusRef.current(
                error instanceof Error ? error.message : "Prediction request failed"
              );
            })
            .finally(() => {
              requestingRef.current = false;
            });
        }
      } catch (err) {
        if (process.env.NODE_ENV !== "production") {
          console.warn("Hand landmark detection frame error:", err);
        }
      }
    }

    frameRef.current = requestAnimationFrame(processFrame);
  }

  useEffect(() => () => stopCamera(), []);

  return (
    <div className="space-y-4">
      {/* Video preview container */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-neutral-950 min-h-[360px] sm:min-h-[440px] aspect-video w-full flex items-center justify-center shadow-md">
        <video
          ref={videoRef}
          className="camera-preview w-full h-full object-cover"
          muted
          playsInline
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none object-cover -scale-x-100"
        />

        {/* Unauthenticated guest barrier */}
        {!accessToken && !running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3.5 bg-neutral-950/90 backdrop-blur-sm z-20 p-6 text-center select-none">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/10">
              <Camera className="h-7 w-7" />
            </div>
            <div className="max-w-sm">
              <p className="text-base font-bold text-white mb-1">
                {language === "kh" ? "ទាមទារការចូលគណនី" : "Account Required for Live AI"}
              </p>
              <p className="text-xs text-neutral-300 leading-relaxed">
                {language === "kh"
                  ? "សូមចូលគណនីរបស់អ្នកដើម្បីដំណើរការការចាប់កាយវិការកាមេរ៉ាផ្ទាល់ និងកត់ត្រាប្រវត្តិបកប្រែ។"
                  : "Sign in to enable real-time 21-joint hand landmark telemetry and save your session predictions."}
              </p>
            </div>
            <Button
              asChild
              className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20 px-5 h-9"
            >
              <a href="/login?redirect=/dashboard%3Ftab%3Ddetection">
                {language === "kh" ? "ចូលគណនីឥឡូវនេះ" : "Sign In to Enable"}
              </a>
            </Button>
          </div>
        )}

        {/* Idle prompt state */}
        {!running && !errorMessage && !loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-neutral-900/90 via-neutral-950/95 to-neutral-950 p-6 text-center z-10 select-none">
            {/* Ambient inner glow */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(21,128,61,0.15)_0%,transparent_70%)] pointer-events-none" />

            <div className="relative z-10 w-20 h-20 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shadow-lg shadow-primary/10">
              <Camera className="h-10 w-10 text-emerald-400" />
            </div>
            <div className="relative z-10 max-w-sm">
              <p className="text-lg font-bold text-white mb-1.5">
                {t.translate.tabCamera}
              </p>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {t.translate.cameraPrompt}
              </p>
            </div>
            <div className="relative z-10 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] text-neutral-300 backdrop-blur-sm mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{language === "kh" ? "ត្រៀមស្គាល់កាយវិការដៃ ២១ ចំណុច" : "Ready for 21 Hand Landmarks"}</span>
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 backdrop-blur-sm z-10 p-6 text-center">
            <Loader2 className="h-10 w-10 text-primary animate-spin" />
            <p className="text-sm font-medium text-foreground">
              {t.translate.loadingCamera}
            </p>
          </div>
        )}

        {/* Error state with guidance */}
        {errorMessage && !running && !loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/90 backdrop-blur-md p-6 text-center z-10">
            <div className="w-14 h-14 rounded-full bg-destructive/15 text-destructive flex items-center justify-center mb-1">
              <AlertCircle className="h-7 w-7" />
            </div>
            <p className="text-base font-semibold text-foreground">
              {language === "kh" ? "មិនអាចបើកកាមេរ៉ាបានទេ" : "Camera Access Issue"}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-md leading-relaxed mb-2">
              {errorMessage}
            </p>
            <Button
              onClick={startCamera}
              size="sm"
              variant="outline"
              className="gap-2 rounded-xl border-primary/30 text-foreground hover:bg-primary/10"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {language === "kh" ? "ព្យាយាមម្តងទៀត" : "Try Again"}
            </Button>
          </div>
        )}

        {/* Live recording indicator */}
        {running && (
          <div className="absolute top-4 left-4 flex items-center gap-2 rounded-full bg-black/70 border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-green-400 backdrop-blur-md shadow-lg">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.8)]" />
            <span>{t.translate.recording}</span>
          </div>
        )}

        {/* Live hand presence & temporal smoother indicator */}
        {running && handsCount > 0 && (
          <div className="absolute top-4 right-4 flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 px-3 py-1 text-xs font-semibold text-emerald-400 backdrop-blur-md shadow-lg">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{language === "kh" ? `ចាប់បានដៃ (${handsCount})` : `Hand Detected (${handsCount})`}</span>
            </div>
            {stabilityRatio !== null && stabilityRatio > 0 && (
              <div className="flex items-center gap-1.5 rounded-full bg-slate-950/80 border border-cyan-500/30 px-2.5 py-0.5 text-[10px] font-mono text-cyan-300 backdrop-blur-md">
                <span>
                  {language === "kh"
                    ? `ស្ថិរភាព EMA: ${Math.round(stabilityRatio * 100)}%`
                    : `EMA Stabilized · ${Math.round(stabilityRatio * 100)}%`}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Control button */}
      <div className="flex gap-2">
        {!accessToken ? (
          <Button
            asChild
            className="w-full h-12 rounded-xl text-base font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md cursor-pointer"
            size="lg"
          >
            <a href="/login?redirect=/dashboard%3Ftab%3Ddetection">
              <Play className="h-5 w-5 mr-2" />
              {language === "kh" ? "ចូលគណនីដើម្បីចាប់ផ្តើមកាមេរ៉ា" : "Sign In to Start Camera"}
            </a>
          </Button>
        ) : (
          <Button
            onClick={running ? stopCamera : startCamera}
            disabled={loading}
            variant={running ? "destructive" : "default"}
            className="w-full h-12 rounded-xl text-base font-semibold transition-all shadow-md cursor-pointer"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                {t.translate.loadingCamera}
              </>
            ) : running ? (
              <>
                <StopCircle className="h-5 w-5 mr-2" />
                {t.translate.stopCamera}
              </>
            ) : (
              <>
                <Play className="h-5 w-5 mr-2" />
                {t.translate.startCamera}
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
