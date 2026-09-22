"use client";

import React, { useEffect, useRef, useState } from "react";
import datasetLandmarksRaw from "@/lib/dataset_landmarks.json";

// MediaPipe 21 hand landmark connections
const HAND_CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index finger
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle finger
  [0, 9], [9, 10], [10, 11], [11, 12],
  // Ring finger
  [0, 13], [13, 14], [14, 15], [15, 16],
  // Pinky finger
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm base cross-links
  [5, 9], [9, 13], [13, 17],
];

interface Landmark {
  x: number;
  y: number;
  z: number;
}

interface DynamicHologramHandProps {
  signKey: string; // e.g. "hello", "thank_you", "yes", "no", "perfect", "bye"
  signKhmer?: string;
  signEnglish?: string;
  className?: string;
}

export function DynamicHologramHand({
  signKey,
  signKhmer = "ជំរាបសួរ",
  signEnglish = "Hello",
  className = "",
}: DynamicHologramHandProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pulsePhase, setPulsePhase] = useState(0);

  // Normalize signKey fallback
  const normalizedKey =
    signKey in datasetLandmarksRaw
      ? (signKey as keyof typeof datasetLandmarksRaw)
      : "hello";

  const targetLandmarks = (datasetLandmarksRaw[normalizedKey] ||
    datasetLandmarksRaw.hello) as Landmark[];

  // Keep animated interpolated landmark points
  const currentPointsRef = useRef<Landmark[]>(targetLandmarks);

  useEffect(() => {
    let animId: number;
    let t = 0;

    const render = () => {
      t += 0.035;
      setPulsePhase(t);

      const canvas = canvasRef.current;
      if (!canvas) {
        animId = requestAnimationFrame(render);
        return;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        animId = requestAnimationFrame(render);
        return;
      }

      const width = canvas.width;
      const height = canvas.height;

      // 1. Clear with transparent base
      ctx.clearRect(0, 0, width, height);

      // 2. Draw cybernetic radar grid & emitter circles
      const centerX = width / 2;
      const centerY = height / 2;

      // Concentric hologram emitter rings
      ctx.save();
      for (let r = 40; r <= 180; r += 45) {
        const pulseR = r + Math.sin(t * 1.5 + r) * 3;
        ctx.beginPath();
        ctx.arc(centerX, centerY + 20, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(16, 185, 129, ${0.08 + Math.sin(t + r) * 0.04})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
      }
      ctx.restore();

      // Vertical scanning laser beam
      const scanY = ((Math.sin(t * 1.2) + 1) / 2) * height;
      const scanGrad = ctx.createLinearGradient(0, scanY - 20, 0, scanY + 20);
      scanGrad.addColorStop(0, "rgba(16, 185, 129, 0)");
      scanGrad.addColorStop(0.5, "rgba(52, 211, 153, 0.25)");
      scanGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 20, width, 40);

      // 3. Smoothly interpolate landmarks towards targetLandmarks
      const curr = currentPointsRef.current;
      if (curr.length !== targetLandmarks.length) {
        currentPointsRef.current = targetLandmarks.map((p) => ({ ...p }));
      } else {
        for (let i = 0; i < curr.length; i++) {
          const target = targetLandmarks[i];
          // Gentle floating sine motion unique to each point
          const floatX = Math.sin(t * 2 + i * 0.4) * 0.008;
          const floatY = Math.cos(t * 1.8 + i * 0.5) * 0.008;

          curr[i].x += (target.x + floatX - curr[i].x) * 0.12;
          curr[i].y += (target.y + floatY - curr[i].y) * 0.12;
          curr[i].z += (target.z - curr[i].z) * 0.12;
        }
      }

      // Transform normalized points (0..1) to canvas coords with 3D perspective projection
      // Center and scale hand so it looks prominent and majestic
      const scale = Math.min(width, height) * 0.88;
      const screenPoints = curr.map((p) => {
        // Perspective factor based on z depth
        const perspective = 1 + (p.z || 0) * 0.4;
        const px = (p.x - 0.5) * scale * perspective + centerX;
        const py = (p.y - 0.5) * scale * perspective + centerY - 10;
        return { x: px, y: py, z: p.z };
      });

      // 4. Draw skeletal connection bones with glowing holographic neon
      ctx.save();
      for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
        const p1 = screenPoints[startIdx];
        const p2 = screenPoints[endIdx];
        if (!p1 || !p2) continue;

        // Outer glow
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = "rgba(16, 185, 129, 0.4)";
        ctx.lineWidth = 4.5;
        ctx.shadowColor = "#10b981";
        ctx.shadowBlur = 12;
        ctx.stroke();

        // Inner sharp cyan/emerald core
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = "rgba(167, 243, 208, 0.95)";
        ctx.lineWidth = 1.8;
        ctx.shadowBlur = 0;
        ctx.stroke();
      }
      ctx.restore();

      // 5. Draw landmark node joints (21 points)
      ctx.save();
      screenPoints.forEach((p, idx) => {
        const isFingertip = [4, 8, 12, 16, 20].includes(idx);
        const isWrist = idx === 0;
        const radius = isFingertip ? 5.5 : isWrist ? 6 : 3.8;

        // Joint outer ring
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius + 2, 0, Math.PI * 2);
        ctx.fillStyle = isFingertip
          ? "rgba(52, 211, 153, 0.4)"
          : "rgba(16, 185, 129, 0.3)";
        ctx.fill();

        // Joint solid glowing core
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isFingertip ? "#34d399" : isWrist ? "#6ee7b7" : "#a7f3d0";
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = isFingertip ? 16 : 8;
        ctx.fill();

        // Pulsing rings around fingertips
        if (isFingertip) {
          const pulseTip = (Math.sin(t * 3 + idx) + 1) * 3 + radius;
          ctx.beginPath();
          ctx.arc(p.x, p.y, pulseTip, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(52, 211, 153, 0.5)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [targetLandmarks]);

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center bg-black overflow-hidden select-none ${className}`}
    >
      {/* Dynamic 3D Wireframe Canvas */}
      <canvas
        ref={canvasRef}
        width={640}
        height={400}
        className="relative z-10 w-full h-full object-contain"
      />

      {/* Cyber Grid background matrix */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#05966912_1px,transparent_1px),linear-gradient(to_bottom,#05966912_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      {/* Radial green bloom depth behind hologram */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.22)_0%,rgba(6,78,59,0.1)_45%,transparent_75%)] pointer-events-none" />

      {/* Cyber scanlines overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-25 bg-[linear-gradient(rgba(16,185,129,0.3)_1px,transparent_1px)] bg-[size:100%_4px]" />

      {/* Holographic HUD Overlay Telemetry */}
      <div className="absolute top-2.5 right-2.5 z-20 pointer-events-none font-mono text-[9px] text-emerald-400/80 bg-black/60 px-2 py-1 rounded border border-emerald-500/20 backdrop-blur-sm hidden sm:block">
        <div>TRACK: MEDIAPIPE-21</div>
        <div>CONF: 99.4% [ONLINE]</div>
        <div className="text-emerald-300 font-bold">GESTURE: {signEnglish.toUpperCase()}</div>
      </div>

      {/* Live Coordinate Crosshairs HUD in corners */}
      <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-emerald-500/60 pointer-events-none" />
      <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-emerald-500/60 pointer-events-none" />
      <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-emerald-500/60 pointer-events-none" />
    </div>
  );
}
