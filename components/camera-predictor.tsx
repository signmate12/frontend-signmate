"use client";

import { useEffect, useRef, useState } from "react";
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";

import { predictLandmarks, type Prediction } from "../lib/api";
import { buildPredictionSequence, type DetectedHand } from "../lib/camera";

type Props = {
  apiUrl: string;
  accessToken: string;
  onPrediction: (prediction: Prediction) => void;
  onStatus: (status: string) => void;
};

const MIN_REQUEST_INTERVAL = 800;
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm";

export function CameraPredictor({ apiUrl, accessToken, onPrediction, onStatus }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const frameRef = useRef<number | null>(null);
  const lastRequestRef = useRef(0);
  const requestingRef = useRef(false);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);

  function stopCamera() {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    setRunning(false);
  }

  async function startCamera() {
    setLoading(true);
    onStatus("Requesting camera permission…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      const landmarker = await HandLandmarker.createFromOptions(vision, { baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" }, runningMode: "VIDEO", numHands: 2 });
      streamRef.current = stream;
      landmarkerRef.current = landmarker;
      if (!videoRef.current) throw new Error("Camera preview is unavailable");
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setRunning(true);
      onStatus("Camera ready. Show a hand to predict.");
      processFrame();
    } catch (error) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      landmarkerRef.current?.close();
      onStatus(error instanceof Error ? error.message : "Unable to start camera");
    } finally { setLoading(false); }
  }

  function processFrame() {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !landmarker || video.readyState < 2) { frameRef.current = requestAnimationFrame(processFrame); return; }
    const result = landmarker.detectForVideo(video, performance.now());
    const hands: DetectedHand[] = result.landmarks.map((landmarks, index) => ({ handedness: result.handedness[index]?.[0]?.categoryName ?? "", landmarks }));
    const now = Date.now();
    if (hands.length && !requestingRef.current && now - lastRequestRef.current >= MIN_REQUEST_INTERVAL) {
      requestingRef.current = true; lastRequestRef.current = now;
      predictLandmarks(apiUrl, buildPredictionSequence(hands), fetch, accessToken).then(onPrediction).catch((error) => onStatus(error instanceof Error ? error.message : "Prediction request failed")).finally(() => { requestingRef.current = false; });
    }
    frameRef.current = requestAnimationFrame(processFrame);
  }

  useEffect(() => () => stopCamera(), []);

  return <div className="camera-card"><video ref={videoRef} className="camera-preview" muted playsInline /><div className="camera-placeholder" hidden={running}>Camera preview<br /><span>Start the camera to detect signs</span></div><button onClick={running ? stopCamera : startCamera} disabled={loading}>{loading ? "Loading camera…" : running ? "Stop camera" : "Start camera"}</button></div>;
}
