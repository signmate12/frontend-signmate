"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import datasetLandmarksRaw from "@/lib/dataset_landmarks.json";
import { useTheme } from "@/components/theme-provider";
import { RotateCcw, ZoomIn } from "lucide-react";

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
  const { isDark } = useTheme();

  // Target landmarks from dataset
  const normalizedKey =
    signKey in datasetLandmarksRaw
      ? (signKey as keyof typeof datasetLandmarksRaw)
      : "hello";

  const targetLandmarks = (datasetLandmarksRaw[normalizedKey] ||
    datasetLandmarksRaw.hello) as Landmark[];

  // Animated interpolated skeletal points
  const currentPointsRef = useRef<Landmark[]>(
    targetLandmarks.map((p) => ({ ...p }))
  );

  // ── High Performance Physics Refs (Zero React Re-renders on Interaction) ──
  const mouseTiltRef = useRef({ x: 0, y: 0 });
  const targetYawRef = useRef(0);
  const currentYawRef = useRef(0);
  const targetPitchRef = useRef(0);
  const currentPitchRef = useRef(0);
  const targetZoomRef = useRef(1.0);
  const currentZoomRef = useRef(1.0);
  const scrollParallaxRef = useRef(0);
  const targetParallaxRef = useRef(0);
  const scrollBurstVelocityRef = useRef(0);

  // Drag orbit tracking
  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef({ x: 0, y: 0 });

  // Readout state for HUD (throttled)
  const [hudStats, setHudStats] = useState({ zoom: "1.00x", angle: "0°" });

  // Reset to default orientation & zoom
  const handleReset = useCallback(() => {
    targetZoomRef.current = 1.0;
    targetYawRef.current = 0;
    targetPitchRef.current = 0;
    mouseTiltRef.current = { x: 0, y: 0 };
    setHudStats({ zoom: "1.00x", angle: "0°" });
  }, []);

  // Mouse wheel interaction: Smooth Spring Zoom & Spin
  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    // Smooth zoom adjustment
    const zoomDelta = e.deltaY * -0.0012;
    targetZoomRef.current = Math.min(1.45, Math.max(0.68, targetZoomRef.current + zoomDelta));

    // Subtle simultaneous 3D orbit on scroll
    targetYawRef.current += e.deltaY * 0.0012;

    // Burst velocity for photons
    scrollBurstVelocityRef.current += Math.min(3.0, Math.abs(e.deltaY) * 0.03);
  }, []);

  // Mouse drag orbit handlers
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return; // Left click only
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();

    if (isDraggingRef.current) {
      const dx = e.clientX - lastMousePosRef.current.x;
      const dy = e.clientY - lastMousePosRef.current.y;
      targetYawRef.current += dx * 0.008;
      targetPitchRef.current = Math.min(0.6, Math.max(-0.6, targetPitchRef.current + dy * 0.008));
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
    } else {
      // Subtle parallax tilt from cursor position
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      mouseTiltRef.current = { x: nx, y: ny };
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
  }, []);

  const handleMouseLeave = useCallback(() => {
    isDraggingRef.current = false;
    mouseTiltRef.current = { x: 0, y: 0 };
  }, []);

  // Page Scroll Parallax
  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const viewportCenter = window.innerHeight / 2;
      const elementCenter = rect.top + rect.height / 2;
      // Normalised distance from viewport center (-1 to 1)
      const dist = (elementCenter - viewportCenter) / window.innerHeight;
      targetParallaxRef.current = Math.min(0.4, Math.max(-0.4, dist * 0.35));
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // 60 FPS Render Loop (Continues smoothly without restarting on interactions)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animId: number;
    let t = 0;
    let lastHudUpdate = 0;

    // Pre-generate background dot-matrix circular particle field
    const DOT_COUNT = 520;
    const dotMatrix: { x: number; y: number; baseAlpha: number; size: number; phase: number }[] = [];
    const maxR = 190;

    for (let i = 0; i < DOT_COUNT; i++) {
      const radius = Math.sqrt(i / DOT_COUNT) * maxR;
      const angle = i * 2.3999632; // Golden angle
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius * 0.95;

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

      // ── Spring-Physics LERP Interpolation (Butter-smooth 60 FPS) ──
      currentZoomRef.current += (targetZoomRef.current - currentZoomRef.current) * 0.09;
      currentYawRef.current += (targetYawRef.current - currentYawRef.current) * 0.08;
      currentPitchRef.current += (targetPitchRef.current - currentPitchRef.current) * 0.08;
      scrollParallaxRef.current += (targetParallaxRef.current - scrollParallaxRef.current) * 0.06;
      scrollBurstVelocityRef.current *= 0.92; // Decay burst

      // Update HUD stats every 150ms without React re-render thrashing
      if (Date.now() - lastHudUpdate > 150) {
        lastHudUpdate = Date.now();
        const deg = Math.round(((currentYawRef.current * 180) / Math.PI) % 360);
        setHudStats({
          zoom: `${currentZoomRef.current.toFixed(2)}x`,
          angle: `${deg >= 0 ? "+" : ""}${deg}°`,
        });
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        animId = requestAnimationFrame(render);
        return;
      }

      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2 - 10;

      // ── 1. Theme-Aware Solid Base & Ambient Lighting ──
      if (isDark) {
        ctx.fillStyle = "#030712";
        ctx.fillRect(0, 0, width, height);

        const bgRadial = ctx.createRadialGradient(
          centerX,
          centerY + 20,
          30,
          centerX,
          centerY + 20,
          320
        );
        bgRadial.addColorStop(0, "rgba(6, 78, 59, 0.45)");
        bgRadial.addColorStop(0.5, "rgba(5, 46, 36, 0.2)");
        bgRadial.addColorStop(1, "rgba(3, 7, 18, 0)");
        ctx.fillStyle = bgRadial;
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, 0, width, height);

        const bgRadial = ctx.createRadialGradient(
          centerX,
          centerY + 20,
          30,
          centerX,
          centerY + 20,
          320
        );
        bgRadial.addColorStop(0, "rgba(16, 185, 129, 0.18)");
        bgRadial.addColorStop(0.5, "rgba(5, 150, 105, 0.06)");
        bgRadial.addColorStop(1, "rgba(248, 250, 252, 0)");
        ctx.fillStyle = bgRadial;
        ctx.fillRect(0, 0, width, height);
      }

      // ── 2. Shimmering Dot-Matrix Halo Disk ──
      ctx.save();
      ctx.translate(centerX, centerY - 15);
      dotMatrix.forEach((dot) => {
        const shimmer = Math.sin(t * 2 + dot.phase) * 0.2;
        const currentAlpha = Math.max(0, dot.baseAlpha + shimmer);
        if (isDark) {
          ctx.fillStyle = `rgba(52, 211, 153, ${currentAlpha.toFixed(3)})`;
        } else {
          // Rich, crisp jade in Light Mode for sharp contrast
          ctx.fillStyle = `rgba(5, 150, 105, ${(currentAlpha * 1.3).toFixed(3)})`;
        }
        ctx.beginPath();
        ctx.arc(dot.x * currentZoomRef.current, dot.y * currentZoomRef.current, dot.size, 0, Math.PI * 2);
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
          const floatX = Math.sin(t * 1.8 + i * 0.35) * 0.007;
          const floatY = Math.cos(t * 1.5 + i * 0.4) * 0.007;

          curr[i].x += (target.x + floatX - curr[i].x) * 0.12;
          curr[i].y += (target.y + floatY - curr[i].y) * 0.12;
          curr[i].z += (target.z - curr[i].z) * 0.12;
        }
      }

      // Combine cursor tilt, orbit rotation, page parallax, and zoom scale
      const totalYaw = currentYawRef.current + mouseTiltRef.current.x * 0.3;
      const totalPitch = currentPitchRef.current - mouseTiltRef.current.y * 0.3 + scrollParallaxRef.current;
      const scale = Math.min(width, height) * 0.86 * currentZoomRef.current;

      const screenPoints = curr.map((p) => {
        let x = p.x - 0.5;
        let y = p.y - 0.5;
        let z = p.z || 0;

        // Rotate Y (Yaw)
        const cosY = Math.cos(totalYaw);
        const sinY = Math.sin(totalYaw);
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;

        // Rotate X (Pitch)
        const cosX = Math.cos(totalPitch);
        const sinX = Math.sin(totalPitch);
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        // Perspective depth
        const focalLength = 3.0;
        const perspective = focalLength / (focalLength + z2);

        const px = x1 * scale * perspective + centerX;
        const py = y2 * scale * perspective + centerY + 10;

        return { x: px, y: py, z: z2, perspective };
      });

      // ── 4. Wrist Projector Emitter Cylinder ──
      const wristPoint = screenPoints[0];
      const emitterX = wristPoint ? wristPoint.x : centerX;
      const emitterY = wristPoint ? Math.min(wristPoint.y + 40, height - 45) : height - 55;
      const cylinderRadiusX = 54 * currentZoomRef.current;
      const cylinderRadiusY = 16 * currentZoomRef.current;
      const cylinderHeight = 65 * currentZoomRef.current;

      ctx.save();
      const cylGrad = ctx.createLinearGradient(
        emitterX - cylinderRadiusX,
        emitterY,
        emitterX + cylinderRadiusX,
        emitterY
      );

      if (isDark) {
        cylGrad.addColorStop(0, "rgba(5, 150, 105, 0.08)");
        cylGrad.addColorStop(0.2, "rgba(16, 185, 129, 0.3)");
        cylGrad.addColorStop(0.5, "rgba(52, 211, 153, 0.45)");
        cylGrad.addColorStop(0.8, "rgba(16, 185, 129, 0.3)");
        cylGrad.addColorStop(1, "rgba(5, 150, 105, 0.08)");
      } else {
        // Frosted crystal glass in Light Mode
        cylGrad.addColorStop(0, "rgba(5, 150, 105, 0.05)");
        cylGrad.addColorStop(0.2, "rgba(16, 185, 129, 0.22)");
        cylGrad.addColorStop(0.5, "rgba(5, 150, 105, 0.35)");
        cylGrad.addColorStop(0.8, "rgba(16, 185, 129, 0.22)");
        cylGrad.addColorStop(1, "rgba(5, 150, 105, 0.05)");
      }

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

      // Rim rings
      ctx.strokeStyle = isDark ? "rgba(110, 231, 183, 0.75)" : "rgba(4, 120, 87, 0.85)";
      ctx.lineWidth = isDark ? 2 : 2.2;
      ctx.beginPath();
      ctx.ellipse(emitterX, emitterY, cylinderRadiusX, cylinderRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isDark ? "rgba(52, 211, 153, 0.5)" : "rgba(5, 150, 105, 0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(emitterX, emitterY + 18, cylinderRadiusX * 0.98, cylinderRadiusY * 0.98, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Pulsing energy beam ring
      const pulseRingProgress = (t * 0.8) % 1;
      const pulseRingY = emitterY - pulseRingProgress * 60;
      const pulseRingAlpha = (1 - pulseRingProgress) * 0.55;
      const pulseRingRX = cylinderRadiusX * (1 - pulseRingProgress * 0.25);
      const pulseRingRY = cylinderRadiusY * (1 - pulseRingProgress * 0.25);
      ctx.strokeStyle = isDark
        ? `rgba(52, 211, 153, ${pulseRingAlpha.toFixed(3)})`
        : `rgba(4, 120, 87, ${pulseRingAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(emitterX, pulseRingY, pulseRingRX, pulseRingRY, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // ── 5. Rising Photons Beam (Accelerates on scroll) ──
      ctx.save();
      const speedMultiplier = 1 + scrollBurstVelocityRef.current;
      risingParticles.forEach((p, idx) => {
        const py = emitterY - ((t * 40 * p.speed * speedMultiplier + idx * 8) % 240);
        const px = emitterX + Math.sin(t * p.speed + p.pulseOffset) * p.baseRadius * 0.8 * currentZoomRef.current;
        const progress = Math.max(0, 1 - (emitterY - py) / 240);

        ctx.fillStyle = isDark
          ? `rgba(167, 243, 208, ${(p.alpha * progress).toFixed(3)})`
          : `rgba(5, 150, 105, ${(p.alpha * progress * 1.2).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size * (isDark ? 1 : 1.2), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // ── 6. Volumetric Hand Flesh & Capsule Mesh ──
      ctx.save();

      // Palm base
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
          95 * currentZoomRef.current
        );

        if (isDark) {
          palmGrad.addColorStop(0, "rgba(52, 211, 153, 0.42)");
          palmGrad.addColorStop(0.6, "rgba(16, 185, 129, 0.28)");
          palmGrad.addColorStop(1, "rgba(5, 150, 105, 0.08)");
        } else {
          palmGrad.addColorStop(0, "rgba(16, 185, 129, 0.28)");
          palmGrad.addColorStop(0.6, "rgba(5, 150, 105, 0.18)");
          palmGrad.addColorStop(1, "rgba(4, 120, 87, 0.05)");
        }
        ctx.fillStyle = palmGrad;
        ctx.fill();

        ctx.strokeStyle = isDark ? "rgba(110, 231, 183, 0.55)" : "rgba(4, 120, 87, 0.85)";
        ctx.lineWidth = isDark ? 1.5 : 1.8;
        ctx.stroke();
      }

      // Articulated finger capsules
      FINGER_CHAINS.forEach((chain) => {
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = screenPoints[chain[i]];
          const p2 = screenPoints[chain[i + 1]];
          if (!p1 || !p2) continue;

          const taper1 = ((chain.length - i) * 3.8 + 4) * currentZoomRef.current;
          const taper2 = ((chain.length - (i + 1)) * 3.8 + 3.5) * currentZoomRef.current;

          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;

          ctx.beginPath();
          ctx.moveTo(p1.x + nx * taper1, p1.y + ny * taper1);
          ctx.lineTo(p2.x + nx * taper2, p2.y + ny * taper2);
          ctx.arc(p2.x, p2.y, taper2, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
          ctx.lineTo(p1.x - nx * taper1, p1.y - ny * taper1);
          ctx.arc(p1.x, p1.y, taper1, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
          ctx.closePath();

          ctx.fillStyle = isDark ? "rgba(16, 185, 129, 0.20)" : "rgba(16, 185, 129, 0.16)";
          ctx.fill();

          // Crisp, high-contrast contour in Light Mode
          ctx.strokeStyle = isDark ? "rgba(52, 211, 153, 0.45)" : "rgba(4, 120, 87, 0.80)";
          ctx.lineWidth = isDark ? 1.2 : 1.6;
          ctx.stroke();
        }
      });
      ctx.restore();

      // ── 7. Glowing Skeletal Core & Knuckle Nodes ──
      ctx.save();
      FINGER_CHAINS.forEach((chain) => {
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = screenPoints[chain[i]];
          const p2 = screenPoints[chain[i + 1]];
          if (!p1 || !p2) continue;

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = isDark ? "rgba(167, 243, 208, 0.85)" : "rgba(5, 150, 105, 0.95)";
          ctx.lineWidth = isDark ? 2.0 : 2.2;
          ctx.shadowColor = isDark ? "#34d399" : "#059669";
          ctx.shadowBlur = isDark ? 10 : 6;
          ctx.stroke();
        }
      });

      // Joint spheres
      screenPoints.forEach((p, idx) => {
        const isFingertip = [4, 8, 12, 16, 20].includes(idx);
        const isWrist = idx === 0;
        const radius = (isFingertip ? 5.2 : isWrist ? 6.5 : 3.5) * currentZoomRef.current;

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius + 2, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? "rgba(52, 211, 153, 0.35)" : "rgba(5, 150, 105, 0.25)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? (isFingertip ? "#a7f3d0" : "#6ee7b7") : (isFingertip ? "#047857" : "#059669");
        ctx.shadowColor = isDark ? "#34d399" : "#047857";
        ctx.shadowBlur = isDark ? 12 : 6;
        ctx.fill();

        if (isFingertip) {
          const tipPulse = (Math.sin(t * 3.2 + idx) + 1) * 3 + radius;
          ctx.beginPath();
          ctx.arc(p.x, p.y, tipPulse, 0, Math.PI * 2);
          ctx.strokeStyle = isDark ? "rgba(167, 243, 208, 0.7)" : "rgba(4, 120, 87, 0.75)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      });
      ctx.restore();

      // ── 8. Sleek Vertical Laser Scanwave ──
      ctx.save();
      const laserScanRange = 260;
      const laserY = centerY - 130 + ((t * 70) % laserScanRange);
      const scanWidth = 160 * currentZoomRef.current;

      // Laser beam line
      ctx.beginPath();
      ctx.moveTo(centerX - scanWidth, laserY);
      ctx.lineTo(centerX + scanWidth, laserY);
      ctx.strokeStyle = isDark ? "rgba(110, 231, 183, 0.65)" : "rgba(16, 185, 129, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.shadowColor = isDark ? "#34d399" : "#10b981";
      ctx.shadowBlur = isDark ? 8 : 4;
      ctx.stroke();

      // Soft micro-glow aura around the line
      const laserAura = ctx.createLinearGradient(0, laserY - 8, 0, laserY + 8);
      laserAura.addColorStop(0, "rgba(52, 211, 153, 0)");
      laserAura.addColorStop(0.5, isDark ? "rgba(52, 211, 153, 0.08)" : "rgba(16, 185, 129, 0.05)");
      laserAura.addColorStop(1, "rgba(52, 211, 153, 0)");
      ctx.fillStyle = laserAura;
      ctx.fillRect(centerX - scanWidth, laserY - 8, scanWidth * 2, 16);
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [targetLandmarks, isDark]);

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onDoubleClick={handleReset}
      className={`relative w-full h-full flex items-center justify-center overflow-hidden select-none cursor-grab active:cursor-grabbing transition-colors duration-300 ${
        isDark ? "bg-[#030712]" : "bg-[#f8fafc]"
      } ${className}`}
      title="Mouse Wheel: Zoom in/out | Click & Drag: Rotate 360° | Double Click: Reset"
    >
      {/* 60 FPS Procedural 3D Canvas */}
      <canvas
        ref={canvasRef}
        width={680}
        height={440}
        className="relative z-10 w-full h-full object-contain pointer-events-none"
      />

      {/* Cyber Grid background matrix */}
      <div
        className={`absolute inset-0 pointer-events-none ${
          isDark
            ? "bg-[linear-gradient(to_right,#05966910_1px,transparent_1px),linear-gradient(to_bottom,#05966910_1px,transparent_1px)]"
            : "bg-[linear-gradient(to_right,#0596690a_1px,transparent_1px),linear-gradient(to_bottom,#0596690a_1px,transparent_1px)]"
        } bg-[size:24px_24px]`}
      />

      {/* Cyber Scanlines Overlay */}
      <div
        className={`absolute inset-0 pointer-events-none ${
          isDark ? "opacity-20 bg-[linear-gradient(rgba(52,211,153,0.3)_1px,transparent_1px)]" : "opacity-10 bg-[linear-gradient(rgba(5,150,105,0.2)_1px,transparent_1px)]"
        } bg-[size:100%_4px]`}
      />

      {/* Top-Left Cyber Status Badge */}
      <div
        className={`absolute top-3 left-3 z-20 pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-full border backdrop-blur-md transition-colors ${
          isDark
            ? "bg-black/70 border-emerald-500/30 text-emerald-400"
            : "bg-white/85 border-emerald-600/30 text-emerald-800 shadow-xs"
        }`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="font-mono text-[9px] font-bold tracking-widest uppercase">
          HOLO-PROJECTION 3D
        </span>
      </div>

      {/* Top-Right Telemetry Data with Dynamic Scroll Readout & Recenter */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        <div
          className={`font-mono text-[9px] px-2.5 py-1.5 rounded-md border backdrop-blur-sm pointer-events-none leading-tight transition-colors hidden sm:block ${
            isDark
              ? "bg-black/60 border-emerald-500/20 text-emerald-400/80"
              : "bg-white/85 border-slate-200/90 text-emerald-800 shadow-xs"
          }`}
        >
          <div className="flex items-center gap-1">
            <ZoomIn className="w-2.5 h-2.5" />
            <span>ZOOM: {hudStats.zoom}</span>
            <span className="opacity-50">|</span>
            <span>ANGLE: {hudStats.angle}</span>
          </div>
          <div className={isDark ? "text-emerald-300 font-semibold" : "text-emerald-700 font-semibold"}>
            SIGN: {signEnglish.toUpperCase()}
          </div>
        </div>

        {/* Quick Reset Recenter Button */}
        <button
          onClick={handleReset}
          className={`p-1.5 rounded-md border transition-all ${
            isDark
              ? "bg-black/60 hover:bg-black/80 border-emerald-500/30 text-emerald-400 hover:text-white"
              : "bg-white/85 hover:bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-xs"
          }`}
          title="Reset View (Double-click canvas)"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>

      {/* Corner HUD Crosshairs */}
      <div
        className={`absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 pointer-events-none ${
          isDark ? "border-emerald-500/60" : "border-emerald-600/70"
        }`}
      />
      <div
        className={`absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 pointer-events-none ${
          isDark ? "border-emerald-500/60" : "border-emerald-600/70"
        }`}
      />
      <div
        className={`absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-2 border-l-2 pointer-events-none ${
          isDark ? "border-emerald-500/60" : "border-emerald-600/70"
        }`}
      />
      <div
        className={`absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-2 border-r-2 pointer-events-none ${
          isDark ? "border-emerald-500/60" : "border-emerald-600/70"
        }`}
      />
    </div>
  );
}
