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

// ── Anatomically Normalized Sign Templates Anchored at (0.50, 0.86, 0.00) ──
const SIGN_TEMPLATES: Record<string, Landmark[]> = {
  hello: [
    { x: 0.50, y: 0.86, z: 0.00 }, // 0: wrist
    { x: 0.43, y: 0.78, z: -0.03 }, // 1: thumb cmc
    { x: 0.38, y: 0.70, z: -0.05 }, // 2: thumb mcp
    { x: 0.33, y: 0.63, z: -0.07 }, // 3: thumb ip
    { x: 0.28, y: 0.56, z: -0.09 }, // 4: thumb tip
    { x: 0.42, y: 0.58, z: -0.03 }, // 5: index mcp
    { x: 0.40, y: 0.46, z: -0.06 }, // 6: index pip
    { x: 0.39, y: 0.36, z: -0.08 }, // 7: index dip
    { x: 0.38, y: 0.26, z: -0.10 }, // 8: index tip
    { x: 0.48, y: 0.56, z: -0.03 }, // 9: middle mcp
    { x: 0.48, y: 0.43, z: -0.06 }, // 10: middle pip
    { x: 0.48, y: 0.32, z: -0.08 }, // 11: middle dip
    { x: 0.48, y: 0.22, z: -0.10 }, // 12: middle tip
    { x: 0.55, y: 0.58, z: -0.03 }, // 13: ring mcp
    { x: 0.56, y: 0.46, z: -0.06 }, // 14: ring pip
    { x: 0.57, y: 0.36, z: -0.08 }, // 15: ring dip
    { x: 0.58, y: 0.27, z: -0.10 }, // 16: ring tip
    { x: 0.62, y: 0.62, z: -0.02 }, // 17: pinky mcp
    { x: 0.64, y: 0.52, z: -0.05 }, // 18: pinky pip
    { x: 0.65, y: 0.43, z: -0.07 }, // 19: pinky dip
    { x: 0.66, y: 0.35, z: -0.09 }, // 20: pinky tip
  ],
  thank_you: [
    { x: 0.50, y: 0.86, z: 0.00 }, // 0: wrist
    { x: 0.44, y: 0.76, z: -0.02 }, // 1: thumb cmc
    { x: 0.41, y: 0.67, z: -0.04 }, // 2: thumb mcp
    { x: 0.39, y: 0.59, z: -0.05 }, // 3: thumb ip
    { x: 0.38, y: 0.51, z: -0.06 }, // 4: thumb tip
    { x: 0.45, y: 0.58, z: -0.04 }, // 5: index mcp
    { x: 0.45, y: 0.46, z: -0.07 }, // 6: index pip
    { x: 0.45, y: 0.36, z: -0.09 }, // 7: index dip
    { x: 0.45, y: 0.26, z: -0.11 }, // 8: index tip
    { x: 0.49, y: 0.57, z: -0.04 }, // 9: middle mcp
    { x: 0.49, y: 0.45, z: -0.07 }, // 10: middle pip
    { x: 0.49, y: 0.34, z: -0.09 }, // 11: middle dip
    { x: 0.49, y: 0.24, z: -0.11 }, // 12: middle tip
    { x: 0.53, y: 0.58, z: -0.03 }, // 13: ring mcp
    { x: 0.53, y: 0.46, z: -0.06 }, // 14: ring pip
    { x: 0.53, y: 0.36, z: -0.08 }, // 15: ring dip
    { x: 0.53, y: 0.27, z: -0.10 }, // 16: ring tip
    { x: 0.57, y: 0.61, z: -0.02 }, // 17: pinky mcp
    { x: 0.57, y: 0.51, z: -0.05 }, // 18: pinky pip
    { x: 0.57, y: 0.42, z: -0.07 }, // 19: pinky dip
    { x: 0.57, y: 0.34, z: -0.09 }, // 20: pinky tip
  ],
  perfect: [
    { x: 0.50, y: 0.86, z: 0.00 }, // 0: wrist
    { x: 0.42, y: 0.77, z: -0.04 }, // 1: thumb cmc
    { x: 0.36, y: 0.68, z: -0.07 }, // 2: thumb mcp
    { x: 0.32, y: 0.60, z: -0.09 }, // 3: thumb ip
    { x: 0.30, y: 0.52, z: -0.11 }, // 4: thumb tip
    { x: 0.43, y: 0.59, z: -0.03 }, // 5: index mcp
    { x: 0.42, y: 0.49, z: -0.07 }, // 6: index pip
    { x: 0.42, y: 0.41, z: -0.09 }, // 7: index dip
    { x: 0.43, y: 0.33, z: -0.10 }, // 8: index tip
    { x: 0.49, y: 0.58, z: -0.03 }, // 9: middle mcp
    { x: 0.49, y: 0.47, z: -0.07 }, // 10: middle pip
    { x: 0.49, y: 0.38, z: -0.09 }, // 11: middle dip
    { x: 0.49, y: 0.31, z: -0.10 }, // 12: middle tip
    { x: 0.55, y: 0.59, z: -0.03 }, // 13: ring mcp
    { x: 0.55, y: 0.49, z: -0.06 }, // 14: ring pip
    { x: 0.55, y: 0.41, z: -0.08 }, // 15: ring dip
    { x: 0.55, y: 0.34, z: -0.09 }, // 16: ring tip
    { x: 0.61, y: 0.62, z: -0.02 }, // 17: pinky mcp
    { x: 0.62, y: 0.53, z: -0.05 }, // 18: pinky pip
    { x: 0.62, y: 0.45, z: -0.07 }, // 19: pinky dip
    { x: 0.63, y: 0.39, z: -0.08 }, // 20: pinky tip
  ],
  yes: [
    { x: 0.50, y: 0.86, z: 0.00 }, // 0: wrist
    { x: 0.42, y: 0.79, z: -0.04 }, // 1: thumb cmc
    { x: 0.36, y: 0.72, z: -0.07 }, // 2: thumb mcp
    { x: 0.32, y: 0.66, z: -0.09 }, // 3: thumb ip
    { x: 0.30, y: 0.60, z: -0.10 }, // 4: thumb tip
    { x: 0.44, y: 0.62, z: -0.05 }, // 5: index mcp
    { x: 0.43, y: 0.52, z: -0.10 }, // 6: index pip
    { x: 0.43, y: 0.45, z: -0.13 }, // 7: index dip
    { x: 0.44, y: 0.39, z: -0.14 }, // 8: index tip
    { x: 0.49, y: 0.61, z: -0.05 }, // 9: middle mcp
    { x: 0.49, y: 0.50, z: -0.11 }, // 10: middle pip
    { x: 0.49, y: 0.43, z: -0.14 }, // 11: middle dip
    { x: 0.49, y: 0.37, z: -0.15 }, // 12: middle tip
    { x: 0.54, y: 0.62, z: -0.05 }, // 13: ring mcp
    { x: 0.54, y: 0.52, z: -0.10 }, // 14: ring pip
    { x: 0.54, y: 0.45, z: -0.13 }, // 15: ring dip
    { x: 0.54, y: 0.39, z: -0.14 }, // 16: ring tip
    { x: 0.59, y: 0.65, z: -0.04 }, // 17: pinky mcp
    { x: 0.60, y: 0.56, z: -0.08 }, // 18: pinky pip
    { x: 0.60, y: 0.49, z: -0.11 }, // 19: pinky dip
    { x: 0.61, y: 0.44, z: -0.12 }, // 20: pinky tip
  ],
  bye: [
    { x: 0.50, y: 0.86, z: 0.00 }, // 0: wrist
    { x: 0.42, y: 0.77, z: -0.03 }, // 1: thumb cmc
    { x: 0.36, y: 0.69, z: -0.06 }, // 2: thumb mcp
    { x: 0.31, y: 0.62, z: -0.08 }, // 3: thumb ip
    { x: 0.27, y: 0.55, z: -0.10 }, // 4: thumb tip
    { x: 0.44, y: 0.57, z: -0.03 }, // 5: index mcp
    { x: 0.43, y: 0.45, z: -0.06 }, // 6: index pip
    { x: 0.44, y: 0.35, z: -0.08 }, // 7: index dip
    { x: 0.45, y: 0.25, z: -0.10 }, // 8: index tip
    { x: 0.50, y: 0.56, z: -0.03 }, // 9: middle mcp
    { x: 0.52, y: 0.43, z: -0.06 }, // 10: middle pip
    { x: 0.54, y: 0.32, z: -0.08 }, // 11: middle dip
    { x: 0.56, y: 0.22, z: -0.10 }, // 12: middle tip
    { x: 0.56, y: 0.57, z: -0.03 }, // 13: ring mcp
    { x: 0.59, y: 0.45, z: -0.06 }, // 14: ring pip
    { x: 0.62, y: 0.35, z: -0.08 }, // 15: ring dip
    { x: 0.65, y: 0.26, z: -0.10 }, // 16: ring tip
    { x: 0.62, y: 0.61, z: -0.02 }, // 17: pinky mcp
    { x: 0.66, y: 0.51, z: -0.05 }, // 18: pinky pip
    { x: 0.70, y: 0.42, z: -0.07 }, // 19: pinky dip
    { x: 0.73, y: 0.34, z: -0.09 }, // 20: pinky tip
  ],
};

export type HologramTheme = "emerald" | "cyan" | "amber" | "violet";

interface ThemeConfig {
  label: string;
  dotColor: (isDark: boolean, alpha: number) => string;
  beamColor: (isDark: boolean, alpha: number) => string;
  ambientGrad: (isDark: boolean) => [string, string, string];
  boneColor: (isDark: boolean) => string;
  boneGlow: (isDark: boolean) => string;
  jointCore: (isDark: boolean, isTip: boolean) => string;
  laserStroke: (isDark: boolean) => string;
  badgeBorder: string;
  badgeText: string;
  accentDot: string;
}

const THEME_CONFIGS: Record<HologramTheme, ThemeConfig> = {
  emerald: {
    label: "EMERALD",
    dotColor: (dark, a) => dark ? `rgba(52, 211, 153, ${a.toFixed(3)})` : `rgba(5, 150, 105, ${(a * 1.3).toFixed(3)})`,
    beamColor: (dark, a) => dark ? `rgba(167, 243, 208, ${a.toFixed(3)})` : `rgba(5, 150, 105, ${(a * 1.2).toFixed(3)})`,
    ambientGrad: (dark) => dark
      ? ["rgba(6, 78, 59, 0.45)", "rgba(5, 46, 36, 0.2)", "rgba(3, 7, 18, 0)"]
      : ["rgba(16, 185, 129, 0.18)", "rgba(5, 150, 105, 0.06)", "rgba(248, 250, 252, 0)"],
    boneColor: (dark) => dark ? "rgba(167, 243, 208, 0.85)" : "rgba(5, 150, 105, 0.95)",
    boneGlow: (dark) => dark ? "#34d399" : "#059669",
    jointCore: (dark, isTip) => dark ? (isTip ? "#a7f3d0" : "#6ee7b7") : (isTip ? "#047857" : "#059669"),
    laserStroke: (dark) => dark ? "rgba(110, 231, 183, 0.65)" : "rgba(16, 185, 129, 0.5)",
    badgeBorder: "border-emerald-500/30",
    badgeText: "text-emerald-500 dark:text-emerald-400",
    accentDot: "bg-emerald-500",
  },
  cyan: {
    label: "CYAN",
    dotColor: (dark, a) => dark ? `rgba(56, 189, 248, ${a.toFixed(3)})` : `rgba(2, 132, 199, ${(a * 1.3).toFixed(3)})`,
    beamColor: (dark, a) => dark ? `rgba(186, 230, 253, ${a.toFixed(3)})` : `rgba(2, 132, 199, ${(a * 1.2).toFixed(3)})`,
    ambientGrad: (dark) => dark
      ? ["rgba(8, 51, 68, 0.5)", "rgba(12, 74, 110, 0.2)", "rgba(3, 7, 18, 0)"]
      : ["rgba(6, 182, 212, 0.18)", "rgba(2, 132, 199, 0.06)", "rgba(248, 250, 252, 0)"],
    boneColor: (dark) => dark ? "rgba(186, 230, 253, 0.85)" : "rgba(2, 132, 199, 0.95)",
    boneGlow: (dark) => dark ? "#38bdf8" : "#0284c7",
    jointCore: (dark, isTip) => dark ? (isTip ? "#bae6fd" : "#7dd3fc") : (isTip ? "#0369a1" : "#0284c7"),
    laserStroke: (dark) => dark ? "rgba(125, 211, 252, 0.65)" : "rgba(6, 182, 212, 0.5)",
    badgeBorder: "border-cyan-500/30",
    badgeText: "text-cyan-600 dark:text-cyan-400",
    accentDot: "bg-cyan-500",
  },
  amber: {
    label: "AMBER",
    dotColor: (dark, a) => dark ? `rgba(251, 191, 36, ${a.toFixed(3)})` : `rgba(217, 119, 6, ${(a * 1.3).toFixed(3)})`,
    beamColor: (dark, a) => dark ? `rgba(254, 243, 199, ${a.toFixed(3)})` : `rgba(217, 119, 6, ${(a * 1.2).toFixed(3)})`,
    ambientGrad: (dark) => dark
      ? ["rgba(69, 26, 3, 0.5)", "rgba(120, 53, 15, 0.2)", "rgba(3, 7, 18, 0)"]
      : ["rgba(245, 158, 11, 0.18)", "rgba(217, 119, 6, 0.06)", "rgba(248, 250, 252, 0)"],
    boneColor: (dark) => dark ? "rgba(254, 243, 199, 0.85)" : "rgba(217, 119, 6, 0.95)",
    boneGlow: (dark) => dark ? "#fbbf24" : "#d97706",
    jointCore: (dark, isTip) => dark ? (isTip ? "#fef3c7" : "#fde68a") : (isTip ? "#b45309" : "#d97706"),
    laserStroke: (dark) => dark ? "rgba(253, 230, 138, 0.65)" : "rgba(245, 158, 11, 0.5)",
    badgeBorder: "border-amber-500/30",
    badgeText: "text-amber-600 dark:text-amber-400",
    accentDot: "bg-amber-500",
  },
  violet: {
    label: "VIOLET",
    dotColor: (dark, a) => dark ? `rgba(192, 132, 252, ${a.toFixed(3)})` : `rgba(147, 51, 234, ${(a * 1.3).toFixed(3)})`,
    beamColor: (dark, a) => dark ? `rgba(243, 232, 255, ${a.toFixed(3)})` : `rgba(147, 51, 234, ${(a * 1.2).toFixed(3)})`,
    ambientGrad: (dark) => dark
      ? ["rgba(59, 7, 100, 0.5)", "rgba(88, 28, 135, 0.2)", "rgba(3, 7, 18, 0)"]
      : ["rgba(168, 85, 247, 0.18)", "rgba(147, 51, 234, 0.06)", "rgba(248, 250, 252, 0)"],
    boneColor: (dark) => dark ? "rgba(243, 232, 255, 0.85)" : "rgba(147, 51, 234, 0.95)",
    boneGlow: (dark) => dark ? "#c084fc" : "#9333ea",
    jointCore: (dark, isTip) => dark ? (isTip ? "#f3e8ff" : "#e9d5ff") : (isTip ? "#7e22ce" : "#9333ea"),
    laserStroke: (dark) => dark ? "rgba(233, 213, 255, 0.65)" : "rgba(168, 85, 247, 0.5)",
    badgeBorder: "border-violet-500/30",
    badgeText: "text-violet-600 dark:text-violet-400",
    accentDot: "bg-violet-500",
  },
};

export function VolumetricHologramHand({
  signKey,
  signKhmer = "ជំរាបសួរ",
  signEnglish = "Hello",
  className = "",
}: VolumetricHologramHandProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { isDark } = useTheme();

  // Hologram Color Frequency State
  const [holoTheme, setHoloTheme] = useState<HologramTheme>("emerald");
  const activeTheme = THEME_CONFIGS[holoTheme];

  // Target landmarks from normalized sign templates or fallback
  const targetLandmarks =
    SIGN_TEMPLATES[signKey] ||
    (datasetLandmarksRaw[signKey as keyof typeof datasetLandmarksRaw] as Landmark[]) ||
    SIGN_TEMPLATES.hello;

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

  // Theme Cycling
  const cycleTheme = useCallback(() => {
    const themes: HologramTheme[] = ["emerald", "cyan", "amber", "violet"];
    setHoloTheme((prev) => {
      const idx = themes.indexOf(prev);
      return themes[(idx + 1) % themes.length];
    });
  }, []);

  // Mouse wheel interaction: Smooth Spring Zoom & Spin
  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const zoomDelta = e.deltaY * -0.0012;
    targetZoomRef.current = Math.min(1.45, Math.max(0.68, targetZoomRef.current + zoomDelta));
    targetYawRef.current += e.deltaY * 0.0012;
    scrollBurstVelocityRef.current += Math.min(3.0, Math.abs(e.deltaY) * 0.03);
  }, []);

  // Mouse drag orbit handlers
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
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
      const dist = (elementCenter - viewportCenter) / window.innerHeight;
      targetParallaxRef.current = Math.max(-0.35, Math.min(0.35, dist * 0.45));
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Procedural Particles (Fibonacci spiral dot matrix)
  const dotMatrix = useRef(
    Array.from({ length: 120 }, (_, i) => {
      const phi = (1 + Math.sqrt(5)) / 2;
      const theta = 2 * Math.PI * i * phi;
      const r = Math.sqrt((i + 1) / 120) * 220;
      return {
        x: Math.cos(theta) * r,
        y: Math.sin(theta) * r * 0.65,
        baseAlpha: 0.15 + (1 - r / 220) * 0.45,
        size: 1.2 + (1 - r / 220) * 1.5,
        phase: Math.random() * Math.PI * 2,
      };
    })
  ).current;

  // Rising photons
  const risingParticles = useRef<Particle[]>(
    Array.from({ length: 42 }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: Math.random() * 55,
      baseRadius: 20 + Math.random() * 45,
      speed: 0.6 + Math.random() * 0.8,
      alpha: 0.35 + Math.random() * 0.55,
      size: 1.5 + Math.random() * 2.2,
      pulseOffset: Math.random() * Math.PI * 2,
    }))
  ).current;

  // Main 60 FPS Procedural Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animId: number;
    let t = 0;
    let frameCount = 0;

    const render = () => {
      t += 0.024;
      frameCount++;

      // Spring LERP physics for orientation, zoom & parallax
      currentYawRef.current += (targetYawRef.current - currentYawRef.current) * 0.1;
      currentPitchRef.current += (targetPitchRef.current - currentPitchRef.current) * 0.1;
      currentZoomRef.current += (targetZoomRef.current - currentZoomRef.current) * 0.09;
      scrollParallaxRef.current += (targetParallaxRef.current - scrollParallaxRef.current) * 0.08;
      scrollBurstVelocityRef.current *= 0.92;

      // Update HUD stats once every 8 frames
      if (frameCount % 8 === 0) {
        const deg = Math.round((((currentYawRef.current * 180) / Math.PI) % 360));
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
      const [c1, c2, c3] = activeTheme.ambientGrad(isDark);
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
        bgRadial.addColorStop(0, c1);
        bgRadial.addColorStop(0.5, c2);
        bgRadial.addColorStop(1, c3);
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
        bgRadial.addColorStop(0, c1);
        bgRadial.addColorStop(0.5, c2);
        bgRadial.addColorStop(1, c3);
        ctx.fillStyle = bgRadial;
        ctx.fillRect(0, 0, width, height);
      }

      // ── 2. Shimmering Dot-Matrix Halo Disk ──
      ctx.save();
      ctx.translate(centerX, centerY - 15);
      dotMatrix.forEach((dot) => {
        const shimmer = Math.sin(t * 2 + dot.phase) * 0.2;
        const currentAlpha = Math.max(0, dot.baseAlpha + shimmer);
        ctx.fillStyle = activeTheme.dotColor(isDark, currentAlpha);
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
          let floatX = Math.sin(t * 1.8 + i * 0.35) * 0.007;
          let floatY = Math.cos(t * 1.5 + i * 0.4) * 0.007;

          // Living sign-specific choreography
          if (signKey === "bye" && i >= 5) {
            floatX += Math.sin(t * 3.6 + (i % 4) * 0.4) * 0.035;
          } else if (signKey === "hello" && i >= 5) {
            floatX += Math.sin(t * 2.2 + (i % 4) * 0.3) * 0.015;
          } else if (signKey === "thank_you") {
            floatY += Math.sin(t * 1.8) * 0.02;
          }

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
      ctx.strokeStyle = activeTheme.laserStroke(isDark);
      ctx.lineWidth = isDark ? 2 : 2.2;
      ctx.beginPath();
      ctx.ellipse(emitterX, emitterY, cylinderRadiusX, cylinderRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = activeTheme.laserStroke(isDark);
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
      ctx.strokeStyle = activeTheme.beamColor(isDark, pulseRingAlpha);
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

        ctx.fillStyle = activeTheme.beamColor(isDark, p.alpha * progress);
        ctx.beginPath();
        ctx.arc(px, py, p.size * (isDark ? 1 : 1.2), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // ── 6. Translucent Volumetric Hand Capsules ──
      ctx.save();
      // Palm Webbing Polygon
      if (screenPoints.length >= 21) {
        ctx.beginPath();
        const firstPt = screenPoints[PALM_POLYGON[0]];
        if (firstPt) ctx.moveTo(firstPt.x, firstPt.y);
        for (let i = 1; i < PALM_POLYGON.length; i++) {
          const pt = screenPoints[PALM_POLYGON[i]];
          if (pt) ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.fillStyle = isDark ? "rgba(16, 185, 129, 0.12)" : "rgba(5, 150, 105, 0.14)";
        ctx.fill();
        ctx.strokeStyle = isDark ? "rgba(52, 211, 153, 0.35)" : "rgba(4, 120, 87, 0.65)";
        ctx.lineWidth = isDark ? 1.2 : 1.5;
        ctx.stroke();
      }

      // Volumetric finger segments
      FINGER_CHAINS.forEach((chain) => {
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = screenPoints[chain[i]];
          const p2 = screenPoints[chain[i + 1]];
          if (!p1 || !p2) continue;

          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy);
          if (len === 0) continue;

          const nx = -dy / len;
          const ny = dx / len;
          const baseR = Math.max(4.5, 13 - i * 2.2) * currentZoomRef.current;
          const tipR = Math.max(3.2, 10 - i * 2.2) * currentZoomRef.current;

          ctx.beginPath();
          ctx.moveTo(p1.x + nx * baseR, p1.y + ny * baseR);
          ctx.lineTo(p2.x + nx * tipR, p2.y + ny * tipR);
          ctx.arc(p2.x, p2.y, tipR, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
          ctx.lineTo(p1.x - nx * baseR, p1.y - ny * baseR);
          ctx.arc(p1.x, p1.y, baseR, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
          ctx.closePath();

          const segGrad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
          if (isDark) {
            segGrad.addColorStop(0, "rgba(16, 185, 129, 0.22)");
            segGrad.addColorStop(0.5, "rgba(52, 211, 153, 0.32)");
            segGrad.addColorStop(1, "rgba(16, 185, 129, 0.18)");
          } else {
            segGrad.addColorStop(0, "rgba(5, 150, 105, 0.22)");
            segGrad.addColorStop(0.5, "rgba(16, 185, 129, 0.32)");
            segGrad.addColorStop(1, "rgba(4, 120, 87, 0.22)");
          }
          ctx.fillStyle = segGrad;
          ctx.fill();

          ctx.strokeStyle = activeTheme.boneColor(isDark);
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
          ctx.strokeStyle = activeTheme.boneColor(isDark);
          ctx.lineWidth = isDark ? 2.0 : 2.2;
          ctx.shadowColor = activeTheme.boneGlow(isDark);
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
        ctx.fillStyle = activeTheme.jointCore(isDark, isFingertip);
        ctx.shadowColor = activeTheme.boneGlow(isDark);
        ctx.shadowBlur = isDark ? 12 : 6;
        ctx.fill();

        if (isFingertip) {
          const tipPulse = (Math.sin(t * 3.2 + idx) + 1) * 3 + radius;
          ctx.beginPath();
          ctx.arc(p.x, p.y, tipPulse, 0, Math.PI * 2);
          ctx.strokeStyle = activeTheme.laserStroke(isDark);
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
      ctx.strokeStyle = activeTheme.laserStroke(isDark);
      ctx.lineWidth = 1.5;
      ctx.shadowColor = activeTheme.boneGlow(isDark);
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
  }, [targetLandmarks, isDark, holoTheme, activeTheme, signKey]);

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
            ? `bg-black/70 ${activeTheme.badgeBorder} ${activeTheme.badgeText}`
            : `bg-white/85 ${activeTheme.badgeBorder} ${activeTheme.badgeText} shadow-xs`
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${activeTheme.accentDot} animate-pulse`} />
        <span className="font-mono text-[9px] font-bold tracking-widest uppercase">
          HOLO-PROJECTION 3D
        </span>
      </div>

      {/* Top-Right Telemetry Data with Dynamic Scroll Readout & Recenter */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        {/* Hologram Frequency / Color Preset Switcher */}
        <button
          onClick={cycleTheme}
          className={`px-2 py-1 rounded-md border flex items-center gap-1.5 transition-all cursor-pointer ${
            isDark
              ? "bg-black/60 hover:bg-black/80 border-slate-700 text-slate-200 hover:text-white"
              : "bg-white/85 hover:bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-xs"
          }`}
          title="Switch Hologram Color Frequency (Emerald / Cyan / Amber / Violet)"
        >
          <span className={`w-2 h-2 rounded-full ${activeTheme.accentDot}`} />
          <span className="font-mono text-[9px] font-bold uppercase hidden sm:inline">
            {activeTheme.label}
          </span>
        </button>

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
          className={`p-1.5 rounded-md border transition-all cursor-pointer ${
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
