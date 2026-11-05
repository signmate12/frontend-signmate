"use client";

import React, { useEffect, useRef, useState } from "react";
import datasetLandmarksRaw from "@/lib/dataset_landmarks.json";
import { SIGN_TEMPLATES, resolveHologramSignKey, type Landmark } from "@/components/volumetric-hologram-hand";

// Standard MediaPipe 21 Hand Landmark Skeletal Connections
const HAND_CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index Finger
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle Finger
  [9, 10], [10, 11], [11, 12],
  // Ring Finger
  [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm Knuckles
  [5, 9], [9, 13], [13, 17],
];

interface DynamicHologramHandProps {
  signKey: string;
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
  const [rotationDeg, setRotationDeg] = useState("+0.0°");

  const resolvedKey = resolveHologramSignKey(signKey, signEnglish, signKhmer);
  const targetLandmarks: Landmark[] =
    SIGN_TEMPLATES[resolvedKey] ||
    (datasetLandmarksRaw[resolvedKey as keyof typeof datasetLandmarksRaw] as Landmark[]) ||
    SIGN_TEMPLATES.hello;

  // Store current animated landmarks for smooth interpolation between sign switches
  const currentPointsRef = useRef<Landmark[]>(
    targetLandmarks.map((p) => ({ ...p }))
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let animationFrameId: number;
    let t = 0;
    let frameCount = 0;

    const render = () => {
      t += 0.035;
      frameCount++;

      // Throttle HUD readout updates to avoid 60Hz React state re-renders
      if (frameCount % 12 === 0) {
        setRotationDeg(`${(Math.sin(t * 0.5) * 14).toFixed(1)}°`);
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      // 1. Dark Hologram Projector Backdrop with Radial Energy Field
      const bgGrad = ctx.createRadialGradient(
        width / 2,
        height / 2 + 20,
        20,
        width / 2,
        height / 2,
        width * 0.65
      );
      bgGrad.addColorStop(0, "rgba(16, 185, 129, 0.16)");
      bgGrad.addColorStop(0.5, "rgba(6, 78, 59, 0.08)");
      bgGrad.addColorStop(1, "rgba(3, 7, 18, 0.0)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Holographic Base Emitter Rings (Bottom Perspective Grid)
      ctx.save();
      ctx.translate(width / 2, height - 38);
      ctx.scale(1, 0.28);
      for (let r = 1; r <= 3; r++) {
        ctx.beginPath();
        const radius = r * 55 + ((t * 18) % 55);
        const alpha = Math.max(0, 0.45 - radius / 240);
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(52, 211, 153, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();

      // 3. Smoothly interpolate current landmarks toward target sign landmarks
      const curr = currentPointsRef.current;
      if (curr.length === targetLandmarks.length) {
        for (let i = 0; i < curr.length; i++) {
          const isTip = [4, 8, 12, 16, 20].includes(i);
          const waveX = Math.sin(t * 1.8 + i * 0.4) * (isTip ? 0.012 : 0.005);
          const waveY = Math.cos(t * 1.5 + i * 0.3) * (isTip ? 0.012 : 0.005);

          curr[i].x += (targetLandmarks[i].x + waveX - curr[i].x) * 0.12;
          curr[i].y += (targetLandmarks[i].y + waveY - curr[i].y) * 0.12;
          curr[i].z += (targetLandmarks[i].z - curr[i].z) * 0.12;
        }
      }

      // Compute bounding box of current points to center and scale hand nicely
      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity;
      for (const p of curr) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }

      const handW = Math.max(maxX - minX, 0.05);
      const handH = Math.max(maxY - minY, 0.05);
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;

      const targetBoxSize = Math.min(width, height) * 0.58;
      const scale = targetBoxSize / Math.max(handW, handH);

      // Subtle 3D Y-axis oscillation for volumetric feel
      const rotY = Math.sin(t * 0.7) * 0.24;

      const project = (p: Landmark) => {
        const dx = p.x - centerX;
        const dy = p.y - centerY;
        const dz = p.z || 0;

        const rx = dx * Math.cos(rotY) - dz * Math.sin(rotY);
        const rz = dx * Math.sin(rotY) + dz * Math.cos(rotY);
        const perspective = 2.6 / Math.max(0.8, 2.6 + rz);

        return {
          x: width / 2 + rx * scale * perspective,
          y: height / 2 - 12 + dy * scale * perspective,
          z: rz,
        };
      };

      const screenPts = curr.map(project);

      // 4. Draw Depth-Sorted Volumetric Hologram Bones
      const sortedConnections = [...HAND_CONNECTIONS].sort((a, b) => {
        const za = (screenPts[a[0]].z + screenPts[a[1]].z) * 0.5;
        const zb = (screenPts[b[0]].z + screenPts[b[1]].z) * 0.5;
        return zb - za;
      });

      ctx.save();
      for (const [startIdx, endIdx] of sortedConnections) {
        const p1 = screenPts[startIdx];
        const p2 = screenPts[endIdx];
        if (!p1 || !p2) continue;

        // Outer neon aura
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = "rgba(16, 185, 129, 0.35)";
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        ctx.shadowColor = "#10b981";
        ctx.shadowBlur = 14;
        ctx.stroke();

        // Inner bright laser core
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = "#6ee7b7";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.shadowBlur = 6;
        ctx.stroke();
      }
      ctx.restore();

      // 5. Draw 21 Landmark Nodes & Fingertip Reticles
      ctx.save();
      screenPts.forEach((pt, idx) => {
        const isTip = [4, 8, 12, 16, 20].includes(idx);
        const isWrist = idx === 0;

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isTip ? 7.5 : isWrist ? 8.5 : 5, 0, Math.PI * 2);
        ctx.fillStyle = isTip ? "rgba(52, 211, 153, 0.3)" : "rgba(16, 185, 129, 0.25)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isTip ? 4 : 3, 0, Math.PI * 2);
        ctx.fillStyle = isTip ? "#ecfdf5" : "#34d399";
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 10;
        ctx.fill();

        if (isTip) {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 11 + Math.sin(t * 3 + idx) * 2, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(110, 231, 183, 0.45)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });
      ctx.restore();

      // 6. Vertical Hologram Scanline Laser
      const scanY = ((t * 45) % (height - 40)) + 20;
      const scanGrad = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
      scanGrad.addColorStop(0, "rgba(52, 211, 153, 0)");
      scanGrad.addColorStop(0.5, "rgba(52, 211, 153, 0.22)");
      scanGrad.addColorStop(1, "rgba(52, 211, 153, 0)");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(40, scanY - 12, width - 80, 24);

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [targetLandmarks]);

  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-[#030712] ${className}`}>
      <canvas
        ref={canvasRef}
        width={640}
        height={400}
        className="w-full h-full object-contain"
      />

      {/* Top-Right Hologram Telemetry HUD */}
      <div className="absolute top-3 right-3 z-20 font-mono text-[10px] text-emerald-400/80 bg-black/50 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-emerald-500/20 pointer-events-none leading-tight">
        <div>HOLO-MESH: 21 NODES</div>
        <div>POSE: {signEnglish.toUpperCase()}</div>
        <div>ROT-Y: {rotationDeg}</div>
      </div>

      {/* Top-Left Sign Label */}
      <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-semibold backdrop-blur-md pointer-events-none">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span>3D DATASET SKELETON · {signKhmer}</span>
      </div>
    </div>
  );
}
