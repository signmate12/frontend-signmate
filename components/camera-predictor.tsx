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
  Volume2,
  Eye,
  EyeOff,
  Crosshair,
  Sparkles,
  Zap,
  Activity,
  Subtitles,
  X,
  SwitchCamera,
  Flame,
  Trophy,
  CheckCircle2,
  SkipForward,
  Maximize,
  Minimize,
  Keyboard,
  PictureInPicture2,
} from "lucide-react";
import { toast } from "sonner";

import { getRecognitionRules, predictLandmarks, type Prediction } from "@/lib/api";
import {
  buildPredictionSequence,
  computeHandBoundingBox,
  drawHandLandmarks,
  type DetectedHand,
  type HandBoundingBox,
} from "@/lib/camera";
import { speakTranslation, playAudioChime } from "@/lib/speech";
import {
  PredictionEventGate,
  TemporalPredictionSmoother,
  type RecognitionRules,
} from "@/lib/recognition";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-provider";
import { PresenterShortcutsModal } from "@/components/presenter-shortcuts-modal";
import {
  InteractiveDemoModal,
  type DemoSignPreset,
} from "@/components/interactive-demo-modal";

type Props = {
  apiUrl: string;
  accessToken: string;
  eventGate: PredictionEventGate;
  onPrediction: (prediction: Prediction) => void;
  onStatus: (status: string) => void;
  onHandPresence?: (hasHand: boolean) => void;
  sentenceTokens?: Prediction[];
  sentenceKhmer?: string;
  sentenceEnglish?: string;
  onClearSentence?: () => void;
  onSpeakSentence?: (mode?: "khmer" | "english") => void;
  targetPracticeSign?: string;
  hasMatchedTarget?: boolean;
  practiceStreak?: number;
  onNextPracticeSign?: () => void;
  onPracticeSuccess?: (sign: string, confidence: number) => void;
  onInjectDemoSign?: (sign: DemoSignPreset) => void;
  onStartPracticeTarget?: (target: string) => void;
  onExportTranscript?: () => void;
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
  sentenceTokens = [],
  sentenceKhmer = "",
  sentenceEnglish = "",
  onClearSentence,
  onSpeakSentence,
  targetPracticeSign,
  hasMatchedTarget = false,
  practiceStreak = 0,
  onNextPracticeSign,
  onPracticeSuccess,
  onInjectDemoSign,
  onStartPracticeTarget,
  onExportTranscript,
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

  const onPracticeSuccessRef = useRef(onPracticeSuccess);
  onPracticeSuccessRef.current = onPracticeSuccess;

  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [handsCount, setHandsCount] = useState<number>(0);
  const [stabilityRatio, setStabilityRatio] = useState<number | null>(null);

  // Multi-camera switcher state
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
  const [isSwitchingCamera, setIsSwitchingCamera] = useState<boolean>(false);

  // Real-time AI HUD telemetry and visual controls
  const [detectedBoxes, setDetectedBoxes] = useState<
    Array<{ handedness: string; box: HandBoundingBox }>
  >([]);
  const [activePrediction, setActivePrediction] = useState<Prediction | null>(null);
  const [fps, setFps] = useState<number>(30);
  const [inferenceLatencyMs, setInferenceLatencyMs] = useState<number>(0);
  const [showBoundingBoxes, setShowBoundingBoxes] = useState<boolean>(true);
  const [showSkeleton, setShowSkeleton] = useState<boolean>(true);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [autoSpeakOnPause, setAutoSpeakOnPause] = useState<boolean>(true);

  // Sign Practice Mastery Hold State
  const [practiceHoldProgress, setPracticeHoldProgress] = useState<number>(0);
  const [isMasteredCelebration, setIsMasteredCelebration] = useState<boolean>(false);
  const practiceHoldStartMsRef = useRef<number | null>(null);
  const celebrationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fpsFrameCountRef = useRef(0);
  const fpsLastTimeRef = useRef(performance.now());
  const activePredictionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastAutoSpokenKeyRef = useRef<string>("");

  const { t, language } = useLanguage();

  // Presenter mode: Fullscreen & Keyboard Shortcuts
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState<boolean>(false);
  const [isDemoModalOpen, setIsDemoModalOpen] = useState<boolean>(false);
  const [isPiP, setIsPiP] = useState<boolean>(false);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const togglePiP = useCallback(async () => {
    if (!videoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPiP(false);
      } else if (document.pictureInPictureEnabled) {
        await videoRef.current.requestPictureInPicture();
        setIsPiP(true);
        toast.success(
          language === "kh"
            ? "បានបើកផ្ទាំងអណ្តែតលើកិច្ចប្រជុំ (Zoom / Google Meet)"
            : "Floating window launched (stays on top of Zoom / Google Meet)"
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Picture-in-Picture is not supported"
      );
    }
  }, [language]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onEnter = () => setIsPiP(true);
    const onLeave = () => setIsPiP(false);
    video.addEventListener("enterpictureinpicture", onEnter);
    video.addEventListener("leavepictureinpicture", onLeave);
    return () => {
      video.removeEventListener("enterpictureinpicture", onEnter);
      video.removeEventListener("leavepictureinpicture", onLeave);
    };
  }, [running]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const refreshVideoDevices = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === "videoinput");
      setAvailableCameras(videoInputs);
    } catch {
      // ignore enumeration errors
    }
  }, []);

  async function switchCameraSource(targetFacingMode?: "user" | "environment", targetDeviceId?: string) {
    if (!running || isSwitchingCamera) return;
    setIsSwitchingCamera(true);
    try {
      const newFacingMode = targetFacingMode || (facingMode === "user" ? "environment" : "user");
      // Stop current camera stream track
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;

      let newStream: MediaStream;
      try {
        newStream = await navigator.mediaDevices.getUserMedia({
          video: targetDeviceId
            ? { deviceId: { exact: targetDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { facingMode: newFacingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        newStream = await navigator.mediaDevices.getUserMedia({
          video: targetDeviceId ? { deviceId: { exact: targetDeviceId } } : true,
          audio: false,
        });
      }

      streamRef.current = newStream;
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
        await videoRef.current.play();
      }
      setFacingMode(newFacingMode);
      if (targetDeviceId) setSelectedCameraId(targetDeviceId);
      await refreshVideoDevices();
      toast.success(
        language === "kh"
          ? (newFacingMode === "environment" ? "បានប្តូរទៅកាមេរ៉ាក្រោយ" : "បានប្តូរទៅកាមេរ៉ាមុខ")
          : (newFacingMode === "environment" ? "Switched to Back Camera" : "Switched to Front Camera")
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to switch camera");
    } finally {
      setIsSwitchingCamera(false);
    }
  }

  // Auto-speak combined sentence when user pauses signing (lowers hands for 2.2s after >= 2 signs)
  useEffect(() => {
    if (!running || !autoSpeakOnPause) return;
    if (handsCount > 0 || sentenceTokens.length < 2) return;

    const currentKey = `${sentenceKhmer}|${sentenceEnglish}|${sentenceTokens.length}`;
    if (!sentenceEnglish || lastAutoSpokenKeyRef.current === currentKey) return;

    const timer = setTimeout(() => {
      lastAutoSpokenKeyRef.current = currentKey;
      if (onSpeakSentence) {
        onSpeakSentence(language === "kh" ? "khmer" : "english");
      } else {
        playAudioChime();
        void speakTranslation({
          text: sentenceKhmer || sentenceEnglish,
          english: sentenceEnglish,
          preferKhmer: language === "kh",
        });
      }
    }, 2200);

    return () => clearTimeout(timer);
  }, [
    running,
    autoSpeakOnPause,
    handsCount,
    sentenceTokens.length,
    sentenceKhmer,
    sentenceEnglish,
    language,
    onSpeakSentence,
  ]);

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
    setDetectedBoxes([]);
    setActivePrediction(null);
    if (activePredictionTimeoutRef.current) {
      clearTimeout(activePredictionTimeoutRef.current);
      activePredictionTimeoutRef.current = null;
    }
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
      const initialConstraints: MediaStreamConstraints = {
        video: selectedCameraId
          ? { deviceId: { exact: selectedCameraId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      };
      try {
        stream = await navigator.mediaDevices.getUserMedia(initialConstraints);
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

  // Presenter Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isInput =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        (e.target as HTMLElement)?.isContentEditable;
      if (isInput) return;

      if (e.code === "Space") {
        e.preventDefault();
        if (running) {
          stopCamera();
        } else {
          void startCamera();
        }
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        void switchCameraSource();
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        if (sentenceTokens.length > 0 && onSpeakSentence) {
          onSpeakSentence(language === "kh" ? "khmer" : "english");
        } else if (activePrediction) {
          playAudioChime();
          void speakTranslation({
            text: activePrediction.khmer_text || activePrediction.text,
            english: activePrediction.text,
            preferKhmer: language === "kh",
          });
        }
      } else if (e.key === "x" || e.key === "X") {
        e.preventDefault();
        onClearSentence?.();
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        setShowBoundingBoxes((prev) => !prev);
      } else if (e.key === "k" || e.key === "K") {
        e.preventDefault();
        setShowSkeleton((prev) => !prev);
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        setAutoSpeakOnPause((prev) => {
          const next = !prev;
          toast.info(
            language === "kh"
              ? next
                ? "បានបើកការអានស្វ័យប្រវត្តិ"
                : "បានផ្អាកការអានស្វ័យប្រវត្តិ"
              : next
              ? "Auto-speak enabled"
              : "Auto-speak paused"
          );
          return next;
        });
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setShowShortcutsModal((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    running,
    sentenceTokens,
    activePrediction,
    onSpeakSentence,
    onClearSentence,
    language,
    toggleFullscreen,
    facingMode,
    isSwitchingCamera,
  ]);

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

        // Calculate dynamic real-time FPS
        fpsFrameCountRef.current++;
        if (nowMs - fpsLastTimeRef.current >= 600) {
          const computedFps = Math.round(
            (fpsFrameCountRef.current * 1000) / (nowMs - fpsLastTimeRef.current)
          );
          setFps(Math.max(1, computedFps));
          fpsFrameCountRef.current = 0;
          fpsLastTimeRef.current = nowMs;
        }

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
          const boxes = hands
            .map((h) => ({
              handedness: h.handedness,
              box: computeHandBoundingBox(h.landmarks),
            }))
            .filter((item): item is { handedness: string; box: HandBoundingBox } => item.box !== null);
          setDetectedBoxes(boxes);
        } else {
          setDetectedBoxes([]);
          if (practiceHoldStartMsRef.current !== null) {
            practiceHoldStartMsRef.current = null;
            setPracticeHoldProgress(0);
          }
          if (handPresenceEmittedRef.current && nowMs - lastHandSeenMsRef.current > 350) {
            handPresenceEmittedRef.current = false;
            onHandPresenceRef.current?.(false);
          }
        }

        // Render landmark points & skeletal connections on overlay canvas
        if (canvasRef.current) {
          const canvas = canvasRef.current;
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
          }
          const ctx = canvas.getContext("2d");
          if (ctx) {
            if (showSkeleton) {
              drawHandLandmarks(ctx, hands, canvas.width, canvas.height);
            } else {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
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
          const reqStart = performance.now();
          predictLandmarks(apiUrl, buildPredictionSequence(hands), fetch, accessToken)
            .then((res) => {
              const latency = Math.round(performance.now() - reqStart);
              setInferenceLatencyMs(latency);
              const smoothed = smootherRef.current.push(res, Date.now());
              setStabilityRatio(smoothed.stabilityRatio);
              onPredictionRef.current(smoothed.prediction);
              setActivePrediction(smoothed.prediction);

              // Evaluate Practice Target Hold Progress
              if (targetPracticeSign) {
                const detected = (smoothed.prediction.khmer_text || smoothed.prediction.text || "").toLowerCase();
                const target = targetPracticeSign.toLowerCase();
                const isMatch =
                  smoothed.prediction.confidence >= 0.55 &&
                  (detected.includes(target) || target.includes(detected));

                if (isMatch) {
                  if (practiceHoldStartMsRef.current === null) {
                    practiceHoldStartMsRef.current = performance.now();
                  }
                  const elapsed = performance.now() - practiceHoldStartMsRef.current;
                  const progress = Math.min(100, Math.round((elapsed / 1200) * 100));
                  setPracticeHoldProgress(progress);

                  if (progress >= 100 && !isMasteredCelebration) {
                    setIsMasteredCelebration(true);
                    playAudioChime();
                    onPracticeSuccessRef.current?.(targetPracticeSign, smoothed.prediction.confidence);
                    if (celebrationTimeoutRef.current) clearTimeout(celebrationTimeoutRef.current);
                    celebrationTimeoutRef.current = setTimeout(() => {
                      setIsMasteredCelebration(false);
                      setPracticeHoldProgress(0);
                      practiceHoldStartMsRef.current = null;
                    }, 4000);
                  }
                } else {
                  practiceHoldStartMsRef.current = null;
                  setPracticeHoldProgress(0);
                }
              }

              if (activePredictionTimeoutRef.current) {
                clearTimeout(activePredictionTimeoutRef.current);
              }
              activePredictionTimeoutRef.current = setTimeout(() => {
                setActivePrediction(null);
              }, 4000);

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
      <div
        ref={containerRef}
        className={`relative overflow-hidden ${
          isFullscreen
            ? "fixed inset-0 z-50 rounded-none w-screen h-screen bg-black"
            : "rounded-2xl border border-border bg-neutral-950 min-h-[360px] sm:min-h-[440px] aspect-video w-full shadow-md"
        } flex items-center justify-center`}
      >
        <video
          ref={videoRef}
          className="camera-preview w-full h-full object-cover transition-transform duration-200"
          style={{ transform: facingMode === "user" ? "scaleX(-1)" : "scaleX(1)" }}
          muted
          playsInline
        />
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full pointer-events-none object-cover ${
            facingMode === "user" ? "-scale-x-100" : "scale-x-100"
          }`}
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

        {/* ── Real-Time HUD Reticle Bounding Boxes ── */}
        {running && showBoundingBoxes && detectedBoxes.map((item, idx) => {
          const leftPercent = facingMode === "user"
            ? Math.max(0, Math.min(95, (1 - item.box.maxX) * 100))
            : Math.max(0, Math.min(95, item.box.minX * 100));
          const topPercent = Math.max(0, Math.min(95, item.box.minY * 100));
          const widthPercent = Math.min(100 - leftPercent, item.box.width * 100);
          const heightPercent = Math.min(100 - topPercent, item.box.height * 100);
          const isRight = item.handedness.toLowerCase() === "right";

          return (
            <div
              key={idx}
              className="absolute pointer-events-none transition-all duration-75 ease-out z-10"
              style={{
                left: `${leftPercent}%`,
                top: `${topPercent}%`,
                width: `${widthPercent}%`,
                height: `${heightPercent}%`,
              }}
            >
              {/* Corner Brackets Reticle */}
              <div className="relative w-full h-full border border-emerald-500/30 rounded-xl">
                {/* Top-Left Bracket */}
                <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-emerald-400 rounded-tl-sm shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                {/* Top-Right Bracket */}
                <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-emerald-400 rounded-tr-sm shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                {/* Bottom-Left Bracket */}
                <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-emerald-400 rounded-bl-sm shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                {/* Bottom-Right Bracket */}
                <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-emerald-400 rounded-br-sm shadow-[0_0_8px_rgba(52,211,153,0.8)]" />

                {/* Floating Chirality & Tracking Badge */}
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-emerald-500/40 backdrop-blur-md shadow-md text-white whitespace-nowrap flex items-center gap-1.5 select-none animate-in fade-in duration-150">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-bold text-emerald-300">
                    {isRight
                      ? language === "kh" ? "ដៃស្តាំ" : "Right Hand"
                      : language === "kh" ? "ដៃឆ្វេង" : "Left Hand"}
                  </span>
                  {activePrediction && activePrediction.confidence > 0 && (
                    <>
                      <span className="text-slate-600 text-[10px]">·</span>
                      <span className="text-[10px] font-mono font-bold text-emerald-400">
                        {Math.round(activePrediction.confidence * 100)}%
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* ── Top Telemetry & Controls Bar ── */}
        {running && (
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-20 pointer-events-auto">
            {/* Live Indicator & Telemetry */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-full bg-black/75 border border-white/10 px-3 py-1.5 text-xs font-semibold text-green-400 backdrop-blur-md shadow-lg">
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.8)]" />
                <span>{t.translate.recording}</span>
              </div>

              <div className="hidden sm:flex items-center gap-2 rounded-full bg-slate-950/75 border border-white/10 px-2.5 py-1 text-[11px] font-mono text-slate-300 backdrop-blur-md">
                <Activity className="w-3 h-3 text-cyan-400" />
                <span>{fps} FPS</span>
                {inferenceLatencyMs > 0 && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span className="text-emerald-400 font-semibold">{inferenceLatencyMs}ms</span>
                  </>
                )}
              </div>
            </div>

            {/* Visual HUD Toggles & Hand Indicator */}
            <div className="flex items-center gap-1.5">
              {handsCount > 0 && (
                <div className="flex items-center gap-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 px-2.5 py-1 text-xs font-semibold text-emerald-400 backdrop-blur-md shadow-lg">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>{language === "kh" ? `ដៃ (${handsCount})` : `Hand (${handsCount})`}</span>
                </div>
              )}

              {/* Toggle Bounding Box */}
              <button
                type="button"
                onClick={() => setShowBoundingBoxes(!showBoundingBoxes)}
                className={`h-7 px-2 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 backdrop-blur-md cursor-pointer ${
                  showBoundingBoxes
                    ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                    : "bg-black/60 border-white/10 text-slate-400 hover:text-white"
                }`}
                title={language === "kh" ? "បិទ/បើកប្រអប់កំណត់ដៃ" : "Toggle Bounding Box"}
              >
                <Crosshair className="w-3 h-3" />
                <span className="hidden md:inline">{language === "kh" ? "ប្រអប់" : "Box"}</span>
              </button>

              {/* Toggle Skeleton */}
              <button
                type="button"
                onClick={() => setShowSkeleton(!showSkeleton)}
                className={`h-7 px-2 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 backdrop-blur-md cursor-pointer ${
                  showSkeleton
                    ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-300"
                    : "bg-black/60 border-white/10 text-slate-400 hover:text-white"
                }`}
                title={language === "kh" ? "បិទ/បើកឆ្អឹងដៃ" : "Toggle Skeleton"}
              >
                {showSkeleton ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                <span className="hidden md:inline">{language === "kh" ? "ឆ្អឹងដៃ" : "Skeleton"}</span>
              </button>

              {/* Toggle Closed-Caption Subtitles (CC) */}
              <button
                type="button"
                onClick={() => setShowSubtitles(!showSubtitles)}
                className={`h-7 px-2 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 backdrop-blur-md cursor-pointer ${
                  showSubtitles
                    ? "bg-indigo-500/25 border-indigo-500/50 text-indigo-200"
                    : "bg-black/60 border-white/10 text-slate-400 hover:text-white"
                }`}
                title={language === "kh" ? "បិទ/បើកអក្សររត់ប្រយោគ (CC)" : "Toggle Live Sentence Subtitles (CC)"}
              >
                <Subtitles className="w-3 h-3" />
                <span>CC</span>
              </button>

              {/* Toggle Auto-Speak Sentence on Pause */}
              <button
                type="button"
                onClick={() => setAutoSpeakOnPause(!autoSpeakOnPause)}
                className={`h-7 px-2 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 backdrop-blur-md cursor-pointer ${
                  autoSpeakOnPause
                    ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                    : "bg-black/60 border-white/10 text-slate-400 hover:text-white"
                }`}
                title={
                  language === "kh"
                    ? "អានប្រយោគស្វ័យប្រវត្តិពេលដាក់ដៃចុះ"
                    : "Auto-speak full sentence when hands pause"
                }
              >
                <Volume2 className="w-3 h-3" />
                <span className="hidden md:inline">{language === "kh" ? "អានស្វ័យប្រវត្តិ" : "Auto-Speak"}</span>
              </button>

              {/* Flip Camera (Front / Back Camera) */}
              <button
                type="button"
                disabled={isSwitchingCamera}
                onClick={() => switchCameraSource()}
                className={`h-7 px-2 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 backdrop-blur-md cursor-pointer ${
                  isSwitchingCamera
                    ? "bg-slate-800 border-white/10 text-slate-400"
                    : "bg-black/60 border-white/10 text-slate-300 hover:text-white hover:bg-slate-800"
                }`}
                title={
                  language === "kh"
                    ? facingMode === "user"
                      ? "ប្តូរទៅកាមេរ៉ាក្រោយ (Back Camera)"
                      : "ប្តូរទៅកាមេរ៉ាមុខ (Front Camera)"
                    : facingMode === "user"
                    ? "Switch to Back Camera"
                    : "Switch to Front Camera"
                }
              >
                <SwitchCamera className={`w-3 h-3 ${isSwitchingCamera ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">
                  {facingMode === "user"
                    ? language === "kh" ? "កាមេរ៉ាមុខ" : "Front"
                    : language === "kh" ? "កាមេរ៉ាក្រោយ" : "Back"}
                </span>
              </button>

              {/* Fullscreen Toggle */}
              <button
                type="button"
                onClick={toggleFullscreen}
                className={`h-7 px-2 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 backdrop-blur-md cursor-pointer ${
                  isFullscreen
                    ? "bg-sky-500/20 border-sky-500/40 text-sky-300"
                    : "bg-black/60 border-white/10 text-slate-300 hover:text-white hover:bg-slate-800"
                }`}
                title={
                  isFullscreen
                    ? language === "kh" ? "ចាកចេញពីពេញអេក្រង់ (F)" : "Exit Fullscreen (F)"
                    : language === "kh" ? "ពង្រីកពេញអេក្រង់ (F)" : "Fullscreen Mode (F)"
                }
              >
                {isFullscreen ? <Minimize className="w-3 h-3" /> : <Maximize className="w-3 h-3" />}
                <span className="hidden lg:inline">
                  {isFullscreen
                    ? language === "kh" ? "បង្រួម" : "Exit"
                    : language === "kh" ? "ពេញ" : "Full"}
                </span>
              </button>

              {/* Floating Window for Video Calls (Zoom / Google Meet) */}
              <button
                type="button"
                onClick={togglePiP}
                className={`h-7 px-2 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 backdrop-blur-md cursor-pointer ${
                  isPiP
                    ? "bg-purple-500/25 border-purple-500/50 text-purple-200"
                    : "bg-black/60 border-white/10 text-slate-300 hover:text-white hover:bg-slate-800"
                }`}
                title={
                  isPiP
                    ? language === "kh"
                      ? "បិទផ្ទាំងអណ្តែតលើកិច្ចប្រជុំ (PiP)"
                      : "Exit Floating Meeting Window (PiP)"
                    : language === "kh"
                    ? "បើកផ្ទាំងអណ្តែតលើកិច្ចប្រជុំ Zoom/Meet (PiP)"
                    : "Floating Video Call Overlay for Zoom / Meet (PiP)"
                }
              >
                <PictureInPicture2 className="w-3 h-3" />
                <span className="hidden sm:inline">PiP</span>
              </button>

              {/* Shortcuts Cheatsheet Toggle */}
              <button
                type="button"
                onClick={() => setShowShortcutsModal(true)}
                className="h-7 px-2 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 backdrop-blur-md cursor-pointer bg-slate-900/80 border-slate-700/80 text-emerald-300 hover:bg-slate-800 hover:border-emerald-500/40"
                title={language === "kh" ? "ផ្លូវកាត់ក្តារចុច (?)" : "Presenter Keyboard Shortcuts (?)"}
              >
                <Keyboard className="w-3 h-3" />
                <span>?</span>
              </button>

              {/* Presenter Demo Walkthrough */}
              <button
                type="button"
                onClick={() => setIsDemoModalOpen(true)}
                className="h-7 px-2 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 backdrop-blur-md cursor-pointer bg-cyan-500/20 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/35"
                title={language === "kh" ? "មគ្គុទ្ទេសក៍បទបង្ហាញ (Demo Mode)" : "Presenter Demo Walkthrough"}
              >
                <Sparkles className="w-3 h-3 text-cyan-300 animate-pulse" />
                <span className="hidden sm:inline">Demo</span>
              </button>
            </div>
          </div>
        )}

        {/* ── Interactive Sign Practice Mastery Target HUD ── */}
        {running && targetPracticeSign && (
          <div className="absolute top-12 left-3 z-20 pointer-events-auto animate-in fade-in slide-in-from-top-1 duration-200">
            <div
              className={`rounded-2xl border backdrop-blur-md shadow-2xl p-3 max-w-[280px] sm:max-w-xs transition-all ${
                isMasteredCelebration || hasMatchedTarget
                  ? "bg-emerald-950/90 border-emerald-400/60 shadow-emerald-500/20"
                  : "bg-slate-950/85 border-amber-500/30 shadow-black/80"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <Trophy className="w-3 h-3 text-amber-400" />
                  <span>{language === "kh" ? "គោលដៅអនុវត្ត" : "Practice Goal"}</span>
                </span>

                {practiceStreak > 0 && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-[10px] font-bold text-orange-400">
                    <Flame className="w-3 h-3 fill-orange-400" />
                    <span>{practiceStreak}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-base sm:text-lg font-black text-white leading-tight">
                    {targetPracticeSign}
                  </p>
                  <p className="text-[11px] text-slate-300 font-medium">
                    {isMasteredCelebration || hasMatchedTarget
                      ? language === "kh" ? "✨ បានស្ទាត់ជំនាញ!" : "✨ Mastered!"
                      : language === "kh" ? "កាន់កាយវិការ 1.2s ដើម្បីស្ទាត់" : "Hold sign 1.2s to master"}
                  </p>
                </div>

                {onNextPracticeSign && (
                  <button
                    type="button"
                    onClick={onNextPracticeSign}
                    className="h-7 px-2 text-[10px] rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 flex items-center gap-1 font-semibold transition-colors cursor-pointer"
                    title={language === "kh" ? "កាយវិការបន្ទាប់" : "Next practice target"}
                  >
                    <span>{language === "kh" ? "បន្ទាប់" : "Next"}</span>
                    <SkipForward className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Stability Hold Progress Bar */}
              <div className="mt-2 space-y-1">
                <div className="flex justify-between text-[10px] font-mono font-bold text-slate-400">
                  <span>{language === "kh" ? "ភាពស្ថិតស្ថេរ" : "Stability Hold"}</span>
                  <span className={practiceHoldProgress >= 100 || hasMatchedTarget ? "text-emerald-400" : "text-amber-400"}>
                    {hasMatchedTarget || practiceHoldProgress >= 100 ? "100%" : `${practiceHoldProgress}%`}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800/80 overflow-hidden border border-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      hasMatchedTarget || practiceHoldProgress >= 100
                        ? "bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]"
                        : "bg-gradient-to-r from-amber-500 to-yellow-400"
                    }`}
                    style={{ width: `${hasMatchedTarget ? 100 : practiceHoldProgress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Live Closed-Caption (CC) Word-to-Sentence Subtitle Bar ── */}
        {running && showSubtitles && (sentenceTokens.length > 0 || activePrediction) && (
          <div className="absolute bottom-3 left-3 right-3 z-20 flex justify-center pointer-events-auto animate-in slide-in-from-bottom-2 fade-in duration-200">
            <div className="w-full max-w-2xl rounded-2xl bg-slate-950/90 border border-white/15 backdrop-blur-md shadow-2xl shadow-black/90 px-4 py-3 space-y-2">
              {/* Top Row: Word-by-Word Token Strip & Controls */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/40 text-[9px] font-bold uppercase tracking-wider text-indigo-300">
                    <Subtitles className="w-2.5 h-2.5" />
                    <span>{sentenceTokens.length > 1 ? (language === "kh" ? "ប្រយោគផ្ទាល់ (CC)" : "Live Sentence CC") : "CC"}</span>
                  </span>

                  {sentenceTokens.length > 0 ? (
                    sentenceTokens.slice(-6).map((tok, i) => {
                      const isLatest = i === Math.min(sentenceTokens.length, 6) - 1;
                      return (
                        <span
                          key={`${tok.text}-${i}`}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all ${
                            isLatest
                              ? "bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 shadow-xs"
                              : "bg-white/10 border border-white/10 text-slate-300"
                          }`}
                        >
                          <span>{tok.khmer_text || tok.text}</span>
                          {tok.khmer_text && tok.khmer_text !== tok.text && (
                            <span className="opacity-70 text-[9px]">({tok.text})</span>
                          )}
                        </span>
                      );
                    })
                  ) : activePrediction ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/25 border border-emerald-400/50 text-[10px] font-semibold text-emerald-200">
                      <span>{activePrediction.khmer_text || activePrediction.text}</span>
                      <span className="opacity-75 font-mono">
                        {Math.round(activePrediction.confidence * 100)}%
                      </span>
                    </span>
                  ) : null}
                </div>

                {/* Subtitle Quick Actions (Speak & Clear) */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (sentenceTokens.length > 0 && onSpeakSentence) {
                        onSpeakSentence(language === "kh" ? "khmer" : "english");
                      } else if (activePrediction) {
                        playAudioChime();
                        void speakTranslation({
                          text: activePrediction.khmer_text || activePrediction.text,
                          english: activePrediction.text,
                          preferKhmer: language === "kh",
                        });
                      }
                    }}
                    className="h-6 px-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    title={language === "kh" ? "ស្តាប់ប្រយោគ" : "Speak subtitle sentence"}
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>{language === "kh" ? "ស្តាប់" : "Speak"}</span>
                  </button>

                  {sentenceTokens.length > 0 && onClearSentence && (
                    <button
                      type="button"
                      onClick={onClearSentence}
                      className="h-6 w-6 rounded-lg bg-white/10 hover:bg-rose-500/25 border border-white/10 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer"
                      title={language === "kh" ? "សម្អាតអក្សររត់" : "Clear sentence subtitle"}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Main Broadcast Subtitle Text (Combined Sentence) */}
              <div className="text-center pt-0.5">
                <p className="text-base sm:text-xl font-extrabold text-white tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] leading-snug">
                  {sentenceTokens.length > 0
                    ? sentenceKhmer || sentenceEnglish
                    : activePrediction?.khmer_text || activePrediction?.text}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-emerald-300/95 mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  {sentenceTokens.length > 0
                    ? sentenceEnglish
                    : activePrediction?.text}
                </p>
              </div>
            </div>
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
          <>
            <Button
              onClick={running ? stopCamera : startCamera}
              disabled={loading}
              variant={running ? "destructive" : "default"}
              className="flex-1 h-12 rounded-xl text-base font-semibold transition-all shadow-md cursor-pointer"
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
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDemoModalOpen(true)}
              className="h-12 px-3.5 rounded-xl border-cyan-500/30 text-cyan-500 dark:text-cyan-400 hover:bg-cyan-500/10 cursor-pointer shrink-0"
              title={language === "kh" ? "មគ្គុទ្ទេសក៍បទបង្ហាញ (Demo Mode)" : "Presenter Demo Walkthrough"}
            >
              <Sparkles className="w-5 h-5 text-cyan-400" />
              <span className="sr-only">Demo</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowShortcutsModal(true)}
              className="h-12 px-3.5 rounded-xl border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-emerald-500 dark:hover:text-emerald-400 cursor-pointer shrink-0"
              title={language === "kh" ? "ផ្លូវកាត់ក្តារចុច (?)" : "Keyboard Shortcuts (?)"}
            >
              <Keyboard className="w-5 h-5" />
              <span className="sr-only">Shortcuts</span>
            </Button>
          </>
        )}
      </div>

      <PresenterShortcutsModal
        open={showShortcutsModal}
        onOpenChange={setShowShortcutsModal}
      />

      <InteractiveDemoModal
        open={isDemoModalOpen}
        onOpenChange={setIsDemoModalOpen}
        onInjectSign={(preset) => {
          if (onInjectDemoSign) {
            onInjectDemoSign(preset);
          } else {
            onPredictionRef.current({
              text: preset.text,
              khmer_text: preset.khmer_text,
              confidence: preset.confidence,
              model: "signmate_preset",
            });
          }
        }}
        onStartPracticeTarget={onStartPracticeTarget}
        onExportTranscript={onExportTranscript}
      />
    </div>
  );
}
