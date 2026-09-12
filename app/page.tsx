"use client";

import { useEffect, useState } from "react";

import { predictLandmarks, type Prediction } from "../lib/api";
import { useAuth } from "./auth-provider";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function Home() {
  const { isReady, isAuthenticated, user, login, logout, token } = useAuth();
  const [status, setStatus] = useState("Checking API…");
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [predictionStatus, setPredictionStatus] = useState("Sign in to test a live backend prediction.");
  const [isPredicting, setIsPredicting] = useState(false);

  useEffect(() => {
    fetch(`${apiUrl}/api/v1/health`).then((response) => { if (!response.ok) throw new Error(); return response.json(); }).then(() => setStatus("API connected")).catch(() => setStatus("API offline"));
  }, []);

  async function handlePrediction() {
    if (!token) return;
    setIsPredicting(true); setPredictionStatus("Sending authenticated landmarks to SignMate…");
    try {
      const landmarks = [Array.from({ length: 21 }, () => [0.1, 0.2, 0.3])];
      const result = await predictLandmarks(apiUrl, landmarks, fetch, token);
      setPrediction(result); setPredictionStatus("Authenticated response from the prediction service.");
    } catch (error) { setPrediction(null); setPredictionStatus(error instanceof Error ? error.message : "Prediction request failed"); }
    finally { setIsPredicting(false); }
  }

  return <main className="shell">
    <nav className="nav"><span className="brand">signmate</span><span className="status">{status} · {!isReady ? "Auth loading…" : isAuthenticated ? `Signed in as ${user?.preferred_username ?? user?.email ?? "user"}` : "Not signed in"}</span><button onClick={isAuthenticated ? logout : login}>{isAuthenticated ? "Sign out" : "Sign in"}</button></nav>
    <section className="hero">
      <p className="eyebrow">Khmer Sign Language · New foundation</p><h1>Communication should feel natural.</h1><p className="intro">Signmate is a fresh, privacy-minded workspace for translating Khmer Sign Language with a camera.</p>
      <div className="workspace"><div className="camera-card"><div className="camera-placeholder">Camera preview<br /><span>Camera streaming will be added next</span></div><button onClick={handlePrediction} disabled={!isAuthenticated || isPredicting}>{isPredicting ? "Connecting…" : "Test authenticated prediction"}</button></div><div className="translation-card"><p className="label">Translation</p><p className="translation">{prediction?.text ?? "—"}</p><p className="muted">{predictionStatus}</p>{prediction && <p className="model">Confidence {Math.round(prediction.confidence * 100)}% · {prediction.model}</p>}</div></div>
    </section>
  </main>;
}
