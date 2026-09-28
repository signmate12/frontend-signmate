"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import datasetLandmarksRaw from "@/lib/dataset_landmarks.json";

// MediaPipe 21 hand landmark connections
const FINGER_CHAINS: number[][] = [
  [0, 1, 2, 3, 4],       // Thumb
  [0, 5, 6, 7, 8],       // Index
  [0, 9, 10, 11, 12],    // Middle
  [0, 13, 14, 15, 16],   // Ring
  [0, 17, 18, 19, 20],   // Pinky
];

const PALM_POLYGON = [0, 1, 2, 5, 9, 13, 17, 0];

interface Landmark {
  x: number;
  y: number;
  z: number;
}

interface VolumetricHologramHandProps {
  signKey: string;
  signKhmer?: string;
  signEnglish?: string;
  className?: string;
}

interface Particle {
  angle: number;
  radius: number;
  baseRadius: number;
  speed: number;
  alpha: number;
  size: number;
  pulseOffset: number;
}

export function VolumetricHologramHand({
  signKey,
  signKhmer = "ជំរាបសួរ",
  signEnglish = "Hello",
  className = "",
}: VolumetricHologramHandProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });

  // Target landmarks from dataset
  const normalizedKey =
    signKey in datasetLandmarksRaw
      ? (signKey as keyof typeof datasetLandmarksRaw)
      : "hello";

  const targetLandmarks = (datasetLandmarksRaw[normalizedKey] ||
    datasetLandmarksRaw.hello) as Landmark[];

  // Animated interpolated points
  const currentPointsRef = useRef<Landmark[]>(
    targetLandmarks.map((p) => ({ ...p }))
  );

  // Mouse tilt tracking
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setMouseOffset({ x: nx, y: ny });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setMouseOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animId: number;
    let t = 0;

    // Pre-generate background dot-matrix circular particle field (resembling pasted-image-40.png)
    const DOT_COUNT = 520;
    const dotMatrix: { x: number; y: number; baseAlpha: number; size: number; phase: number }[] = [];
    const maxR = 190;

    for (let i = 0; i < DOT_COUNT; i++) {
      // Golden spiral distribution for uniform circular disk packing
      const radius = Math.sqrt(i / DOT_COUNT) * maxR;
      const angle = i * 2.3999632; // Golden angle in radians
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius * 0.95; // Slightly oval

      // Distance factor: denser and brighter towards center, dissipating towards edges
      const distRatio = radius / maxR;
      const baseAlpha = (1 - distRatio * 0.82) * 0.45;

      dotMatrix.push({
        x: px,
        y: py,
        baseAlpha: Math.max(0.04, baseAlpha),
        size: Math.random() > 0.85 ? 1.6 : 1.1,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Dynamic rising hologram photons
    const RISING_PARTICLES_COUNT = 45;
    const risingParticles: Particle[] = [];
    for (let i = 0; i < RISING_PARTICLES_COUNT; i++) {
      risingParticles.push({
        angle: Math.random() * Math.PI * 2,
        radius: Math.random() * 80 + 10,
        baseRadius: Math.random() * 80 + 10,
        speed: Math.random() * 0.8 + 0.4,
        alpha: Math.random() * 0.6 + 0.2,
        size: Math.random() * 2 + 1,
        pulseOffset: Math.random() * 10,
      });
    }

    const render = () => {
      t += 0.03;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        animId = requestAnimationFrame(render);
        return;
      }

      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2 - 10;

      ctx.clearRect(0, 0, width, height);

      // ── 1. Cybernetic Deep Ambient Glow ──
      const bgRadial = ctx.createRadialGradient(
        centerX,
        centerY + 20,
        30,
        centerX,
        centerY + 20,
        280
      );
      bgRadial.addColorStop(0, "rgba(6, 78, 59, 0.35)");
      bgRadial.addColorStop(0.5, "rgba(5, 46, 36, 0.15)");
      bgRadial.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = bgRadial;
      ctx.fillRect(0, 0, width, height);

      // ── 2. Background Shimmering Dot-Matrix Halo Disk (Matching reference) ──
      ctx.save();
      ctx.translate(centerX, centerY - 15);
      dotMatrix.forEach((dot) => {
        const shimmer = Math.sin(t * 2 + dot.phase) * 0.2;
        const currentAlpha = Math.max(0, dot.baseAlpha + shimmer);
        ctx.fillStyle = `rgba(52, 211, 153, ${currentAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // ── 3. Smooth Landmark Physics & 3D Tilt ──
      const curr = currentPointsRef.current;
      if (curr.length !== targetLandmarks.length) {
        currentPointsRef.current = targetLandmarks.map((p) => ({ ...p }));
      } else {
        for (let i = 0; i < curr.length; i++) {
          const target = targetLandmarks[i];
          // Organic breathing floating motion
          const floatX = Math.sin(t * 1.8 + i * 0.35) * 0.007;
          const floatY = Math.cos(t * 1.5 + i * 0.4) * 0.007;

          curr[i].x += (target.x + floatX - curr[i].x) * 0.12;
          curr[i].y += (target.y + floatY - curr[i].y) * 0.12;
          curr[i].z += (target.z - curr[i].z) * 0.12;
        }
      }

      // 3D Perspective Projection with Interactive Mouse Tilt
      const tiltAngleY = mouseOffset.x * 0.35; // Yaw
      const tiltAngleX = -mouseOffset.y * 0.35; // Pitch
      const scale = Math.min(width, height) * 0.86;

      const screenPoints = curr.map((p) => {
        // Center around (0.5, 0.5, 0)
        let x = p.x - 0.5;
        let y = p.y - 0.5;
        let z = p.z || 0;

        // Rotate Y (Yaw)
        const cosY = Math.cos(tiltAngleY);
        const sinY = Math.sin(tiltAngleY);
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;

        // Rotate X (Pitch)
        const cosX = Math.cos(tiltAngleX);
        const sinX = Math.sin(tiltAngleX);
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        // Perspective depth divisor
        const focalLength = 3.0;
        const perspective = focalLength / (focalLength + z2);

        const px = x1 * scale * perspective + centerX;
        const py = y2 * scale * perspective + centerY + 10;

        return { x: px, y: py, z: z2, perspective };
      });

      // ── 4. Wrist Projector Emitter Cylinder (Cylindrical Collar at Bottom) ──
      const wristPoint = screenPoints[0];
      const emitterX = wristPoint ? wristPoint.x : centerX;
      const emitterY = wristPoint ? Math.min(wristPoint.y + 40, height - 45) : height - 55;
      const cylinderRadiusX = 54;
      const cylinderRadiusY = 16;
      const cylinderHeight = 65;

      ctx.save();
      // Lower cylinder base
      const cylGrad = ctx.createLinearGradient(
        emitterX - cylinderRadiusX,
        emitterY,
        emitterX + cylinderRadiusX,
        emitterY
      );
      cylGrad.addColorStop(0, "rgba(5, 150, 105, 0.08)");
      cylGrad.addColorStop(0.2, "rgba(16, 185, 129, 0.3)");
      cylGrad.addColorStop(0.5, "rgba(52, 211, 153, 0.45)");
      cylGrad.addColorStop(0.8, "rgba(16, 185, 129, 0.3)");
      cylGrad.addColorStop(1, "rgba(5, 150, 105, 0.08)");

      // Cylinder side walls
      ctx.beginPath();
      ctx.moveTo(emitterX - cylinderRadiusX, emitterY);
      ctx.lineTo(emitterX - cylinderRadiusX, emitterY + cylinderHeight);
      ctx.ellipse(
        emitterX,
        emitterY + cylinderHeight,
        cylinderRadiusX,
        cylinderRadiusY,
        0,
        Math.PI,
        0,
        true
      );
      ctx.lineTo(emitterX + cylinderRadiusX, emitterY);
      ctx.ellipse(
        emitterX,
        emitterY,
        cylinderRadiusX,
        cylinderRadiusY,
        0,
        0,
        Math.PI,
        false
      );
      ctx.fillStyle = cylGrad;
      ctx.fill();

      // Horizontal emitter rings / metallic scan bands
      ctx.strokeStyle = "rgba(110, 231, 183, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(emitterX, emitterY, cylinderRadiusX, cylinderRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(52, 211, 153, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(emitterX, emitterY + 18, cylinderRadiusX * 0.98, cylinderRadiusY * 0.98, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(emitterX, emitterY + cylinderHeight - 10, cylinderRadiusX * 0.95, cylinderRadiusY * 0.95, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Pulsing energy beam ring expanding upward from emitter
      const pulseRingProgress = (t * 0.8) % 1;
      const pulseRingY = emitterY - pulseRingProgress * 60;
      const pulseRingAlpha = (1 - pulseRingProgress) * 0.55;
      const pulseRingRX = cylinderRadiusX * (1 - pulseRingProgress * 0.25);
      const pulseRingRY = cylinderRadiusY * (1 - pulseRingProgress * 0.25);
      ctx.strokeStyle = `rgba(52, 211, 153, ${pulseRingAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(emitterX, pulseRingY, pulseRingRX, pulseRingRY, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // ── 5. Rising Holographic Photons Beam ──
      ctx.save();
      risingParticles.forEach((p, idx) => {
        const py = emitterY - ((t * 40 * p.speed + idx * 8) % 240);
        const px = emitterX + Math.sin(t * p.speed + p.pulseOffset) * p.baseRadius * 0.8;
        const progress = Math.max(0, 1 - (emitterY - py) / 240);

        ctx.fillStyle = `rgba(167, 243, 208, ${(p.alpha * progress).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // ── 6. Volumetric Hand Flesh & Capsule Mesh (3D Volume Shading) ──
      ctx.save();

      // A. Draw Semi-Transparent Volumetric Palm Base
      if (screenPoints.length >= 18) {
        ctx.beginPath();
        PALM_POLYGON.forEach((ptIdx, i) => {
          const pt = screenPoints[ptIdx];
          if (!pt) return;
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();

        const palmGrad = ctx.createRadialGradient(
          centerX,
          centerY + 30,
          10,
          centerX,
          centerY + 30,
          95
        );
        palmGrad.addColorStop(0, "rgba(52, 211, 153, 0.42)");
        palmGrad.addColorStop(0.6, "rgba(16, 185, 129, 0.28)");
        palmGrad.addColorStop(1, "rgba(5, 150, 105, 0.08)");
        ctx.fillStyle = palmGrad;
        ctx.fill();

        ctx.strokeStyle = "rgba(110, 231, 183, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // B. Draw Volumetric Articulated Finger Capsules (Rounded Cylindrical Segments)
      FINGER_CHAINS.forEach((chain) => {
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = screenPoints[chain[i]];
          const p2 = screenPoints[chain[i + 1]];
          if (!p1 || !p2) continue;

          // Capsule thickness tapers towards fingertips
          const taper1 = (chain.length - i) * 3.8 + 4;
          const taper2 = (chain.length - (i + 1)) * 3.8 + 3.5;

          // Compute perpendicular normals for capsule volume envelope
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;

          // Outer volumetric flesh envelope
          ctx.beginPath();
          ctx.moveTo(p1.x + nx * taper1, p1.y + ny * taper1);
          ctx.lineTo(p2.x + nx * taper2, p2.y + ny * taper2);
          ctx.arc(p2.x, p2.y, taper2, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
          ctx.lineTo(p1.x - nx * taper1, p1.y - ny * taper1);
          ctx.arc(p1.x, p1.y, taper1, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
          ctx.closePath();

          // Translucent cyber-volume fill
          ctx.fillStyle = "rgba(16, 185, 129, 0.20)";
          ctx.fill();

          // Luminous edge contour (Fresnel rim lighting)
          ctx.strokeStyle = "rgba(52, 211, 153, 0.45)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      });
      ctx.restore();

      // ── 7. Glowing Skeletal Core & Knuckle Nodes ──
      ctx.save();
      // Internal bone neon cores
      FINGER_CHAINS.forEach((chain) => {
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = screenPoints[chain[i]];
          const p2 = screenPoints[chain[i + 1]];
          if (!p1 || !p2) continue;

          // Neon glow line
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = "rgba(167, 243, 208, 0.85)";
          ctx.lineWidth = 2.0;
          ctx.shadowColor = "#34d399";
          ctx.shadowBlur = 10;
          ctx.stroke();
        }
      });

      // Knuckle and Joint Node Spheres
      screenPoints.forEach((p, idx) => {
        const isFingertip = [4, 8, 12, 16, 20].includes(idx);
        const isWrist = idx === 0;
        const radius = isFingertip ? 5.2 : isWrist ? 6.5 : 3.5;

        // Outer joint glow ring
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius + 2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(52, 211, 153, 0.35)";
        ctx.fill();

        // Inner solid core node
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isFingertip ? "#a7f3d0" : "#6ee7b7";
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 12;
        ctx.fill();

        // Fingertip pulsing halos
        if (isFingertip) {
          const tipPulse = (Math.sin(t * 3.2 + idx) + 1) * 3 + radius;
          ctx.beginPath();
          ctx.arc(p.x, p.y, tipPulse, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(167, 243, 208, 0.7)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      });
      ctx.restore();

      // ── 8. Vertical Scanning Laser Wave ──
      ctx.save();
      const laserY = centerY - 140 + ((t * 80) % 300);
      const laserGrad = ctx.createLinearGradient(0, laserY - 15, 0, laserY + 15);
      laserGrad.addColorStop(0, "rgba(52, 211, 153, 0)");
      laserGrad.addColorStop(0.5, "rgba(52, 211, 153, 0.22)");
      laserGrad.addColorStop(1, "rgba(52, 211, 153, 0)");
      ctx.fillStyle = laserGrad;
      ctx.fillRect(centerX - 170, laserY - 15, 340, 30);
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [targetLandmarks, mouseOffset]);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full h-full flex items-center justify-center bg-black overflow-hidden select-none cursor-crosshair ${className}`}
    >
      {/* 60 FPS Procedural Volumetric 3D Hologram Canvas */}
      <canvas
        ref={canvasRef}
        width={680}
        height={440}
        className="relative z-10 w-full h-full object-contain pointer-events-none"
      />

      {/* Cyber Grid background matrix */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#05966910_1px,transparent_1px),linear-gradient(to_bottom,#05966910_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      {/* Cyber Scanlines Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(52,211,153,0.3)_1px,transparent_1px)] bg-[size:100%_4px]" />

      {/* Top-Left Cyber Status Badge (Matching pasted-image-40.png) */}
      <div className="absolute top-3 left-3 z-20 pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 border border-emerald-500/30 backdrop-blur-md">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="font-mono text-[9px] text-emerald-400 font-bold tracking-widest uppercase">
          HOLO-PROJECTION 3D
        </span>
      </div>

      {/* Top-Right Telemetry Data */}
      <div className="absolute top-3 right-3 z-20 pointer-events-none font-mono text-[9px] text-emerald-400/80 bg-black/60 px-2.5 py-1.5 rounded-md border border-emerald-500/20 backdrop-blur-sm hidden sm:block leading-tight">
        <div>TRACK: VOLUMETRIC-3D</div>
        <div>EMITTER: CYLINDER-BASE</div>
        <div className="text-emerald-300 font-semibold">SIGN: {signEnglish.toUpperCase()}</div>
      </div>

      {/* Corner HUD Crosshairs */}
      <div className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 border-emerald-500/60 pointer-events-none" />
      <div className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 border-emerald-500/60 pointer-events-none" />
      <div className="absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-2 border-l-2 border-emerald-500/60 pointer-events-none" />
      <div className="absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-2 border-r-2 border-emerald-500/60 pointer-events-none" />
    </div>
  );
}
