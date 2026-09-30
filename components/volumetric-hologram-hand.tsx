"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import datasetLandmarksRaw from "@/lib/dataset_landmarks.json";
import { useTheme } from "@/components/theme-provider";
import { RotateCcw, ZoomIn, Play, Pause } from "lucide-react";

// MediaPipe 21 hand landmark connections — finger chains
const FINGER_CHAINS: number[][] = [
  [0, 1, 2, 3, 4],       // Thumb
  [0, 5, 6, 7, 8],       // Index
  [0, 9, 10, 11, 12],    // Middle
  [0, 13, 14, 15, 16],   // Ring
  [0, 17, 18, 19, 20],   // Pinky
];

// Palm polygon for filled palm shape (wrist → thumb base → finger MCPs → pinky base)
const PALM_POLYGON = [0, 1, 2, 5, 9, 13, 17, 0];

// Segment thickness profile (radius in px, scaled by zoom) — tapers from palm to fingertip
// Index = position in finger chain (0=wrist→MCP, 1=MCP→PIP, 2=PIP→DIP, 3=DIP→Tip)
const SEGMENT_RADIUS: number[][] = [
  [12, 9, 7, 5],    // Thumb (slightly thinner)
  [14, 11, 8, 6],   // Index
  [14, 11, 8, 6],   // Middle
  [13, 10, 7, 5.5], // Ring
  [12, 9, 6.5, 5],  // Pinky (thinnest)
];

// Joint radius lookup: maps landmark index to appropriate knuckle size
const getJointRadius = (idx: number): number => {
  if (idx === 0) return 14;  // Wrist
  if ([4, 8, 12, 16, 20].includes(idx)) return 5; // Fingertips
  if ([1, 5, 9, 13, 17].includes(idx)) return 12; // MCP (knuckle base)
  if ([2, 6, 10, 14, 18].includes(idx)) return 9;  // PIP
  if ([3, 7, 11, 15, 19].includes(idx)) return 7;  // DIP
  return 8;
};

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

  // Hologram Color Theme State
  const [holoTheme, setHoloTheme] = useState<HologramTheme>("emerald");
  const activeTheme = THEME_CONFIGS[holoTheme];

  // Auto-Orbit and Gesture Motion State
  const [isAutoOrbiting, setIsAutoOrbiting] = useState(true);
  const transitionProgressRef = useRef(1.0);
  const lastSignKeyRef = useRef(signKey);

  // Trigger pulse ripple on sign transition
  if (lastSignKeyRef.current !== signKey) {
    lastSignKeyRef.current = signKey;
    transitionProgressRef.current = 0.0;
  }

  // 3D Ambient Hologram Cyber Dust Particles
  const particlesRef = useRef(
    Array.from({ length: 22 }, () => ({
      x: 0.2 + Math.random() * 0.6,
      y: 0.15 + Math.random() * 0.75,
      speed: 0.0012 + Math.random() * 0.002,
      size: 1.1 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
    }))
  );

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
    setIsAutoOrbiting(true);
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

  // ── Main 60 FPS Clean Canvas Render Loop ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animId: number;
    let t = 0;
    let frameCount = 0;

    const render = () => {
      t += 0.024;
      frameCount++;

      // Spring LERP physics with Auto-Orbit and Anti-Edge-Lock guard
      if (isAutoOrbiting && !isDraggingRef.current) {
        const autoSwayYaw = Math.sin(t * 0.7) * 0.22;
        const autoSwayPitch = Math.cos(t * 0.5) * 0.05;
        currentYawRef.current += (targetYawRef.current + autoSwayYaw - currentYawRef.current) * 0.06;
        currentPitchRef.current += (targetPitchRef.current + autoSwayPitch - currentPitchRef.current) * 0.06;
      } else {
        currentYawRef.current += (targetYawRef.current - currentYawRef.current) * 0.1;
        currentPitchRef.current += (targetPitchRef.current - currentPitchRef.current) * 0.1;
      }

      // Safeguard: Smoothly spring back if dragged to extreme side edge (preventing flat angle -89°)
      if (!isDraggingRef.current) {
        if (targetYawRef.current > 1.15) {
          targetYawRef.current += (0.3 - targetYawRef.current) * 0.04;
        } else if (targetYawRef.current < -1.15) {
          targetYawRef.current += (-0.3 - targetYawRef.current) * 0.04;
        }
      }

      currentZoomRef.current += (targetZoomRef.current - currentZoomRef.current) * 0.09;
      scrollParallaxRef.current += (targetParallaxRef.current - scrollParallaxRef.current) * 0.08;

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
      const centerY = height / 2 - 28;

      // ── 1. Clean Background with Subtle Radial Glow ──
      const [c1, c2, c3] = activeTheme.ambientGrad(isDark);
      if (isDark) {
        ctx.fillStyle = "#030712";
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, 0, width, height);
      }

      const bgRadial = ctx.createRadialGradient(
        centerX,
        centerY + 20,
        20,
        centerX,
        centerY + 20,
        280
      );
      bgRadial.addColorStop(0, c1);
      bgRadial.addColorStop(0.5, c2);
      bgRadial.addColorStop(1, c3);
      ctx.fillStyle = bgRadial;
      ctx.fillRect(0, 0, width, height);

      // ── 2. Floating 3D Cyber Dust Particles ──
      ctx.save();
      const pScale = Math.min(width, height) * 0.86 * currentZoomRef.current;
      for (let pIdx = 0; pIdx < particlesRef.current.length; pIdx++) {
        const p = particlesRef.current[pIdx];
        p.y -= p.speed;
        p.x += Math.sin(t * 1.5 + p.phase) * 0.0008;
        if (p.y < 0.08) {
          p.y = 0.92;
          p.x = 0.2 + Math.random() * 0.6;
        }
        const px = (p.x - 0.5) * pScale + centerX;
        const py = (p.y - 0.5) * pScale + centerY;
        const pAlpha = Math.sin(t * 2.2 + p.phase) * 0.2 + 0.35;
        ctx.fillStyle = activeTheme.dotColor(isDark, Math.max(0.08, pAlpha));
        ctx.beginPath();
        ctx.arc(px, py, p.size * currentZoomRef.current, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // ── 3. Smooth Landmark Physics & Articulated Gesture Choreography ──
      const curr = currentPointsRef.current;
      if (curr.length !== targetLandmarks.length) {
        currentPointsRef.current = targetLandmarks.map((p) => ({ ...p }));
      } else {
        for (let i = 0; i < curr.length; i++) {
          const target = targetLandmarks[i];

          // Dynamic gesture choreography per sign
          let gestureX = 0;
          let gestureY = 0;
          let gestureZ = 0;

          if (signKey === "hello") {
            // Welcoming greeting wave: wrist rocks gently, fingers flex warmly in wave sequence
            const wave = Math.sin(t * 2.6);
            if (i === 0) {
              gestureX = wave * -0.012;
            } else if (i >= 1 && i <= 4) {
              gestureX = wave * 0.018 + Math.sin(t * 3.0) * 0.01;
              gestureZ = Math.cos(t * 2.6) * 0.015;
            } else if (i >= 5) {
              const fingerIdx = Math.floor((i - 5) / 4);
              const jointInFinger = (i - 5) % 4;
              const fingerPhase = fingerIdx * 0.22 + jointInFinger * 0.14;
              gestureX = Math.sin(t * 2.6 - fingerPhase) * (0.026 + jointInFinger * 0.009);
              gestureY = Math.cos(t * 2.6) * 0.01;
              gestureZ = Math.sin(t * 1.8 + fingerPhase) * 0.018;
            }
          } else if (signKey === "thank_you") {
            // Respectful bow / chest-to-forward motion
            const bowCycle = Math.sin(t * 2.0);
            const bowZ = Math.cos(t * 2.0);
            gestureY = bowCycle * 0.025;
            gestureZ = bowZ * -0.03;
            if (i >= 5) {
              const jointInFinger = (i - 5) % 4;
              gestureY += bowCycle * 0.012 * jointInFinger;
            }
          } else if (signKey === "perfect") {
            // Conversational inquiry ("How are you?"): gentle palm tilt and finger breathing
            const inquire = Math.sin(t * 2.2);
            gestureX = Math.cos(t * 1.8) * 0.016;
            gestureY = inquire * 0.016;
            if (i >= 5 && i <= 8) {
              gestureZ = Math.sin(t * 2.2) * 0.022;
            }
            if (i >= 9 && i <= 12) {
              gestureZ = Math.sin(t * 2.2 + 0.3) * 0.018;
            }
          } else if (signKey === "yes") {
            // "Please help me": upward expressive reaching motion
            const reach = Math.sin(t * 1.9);
            gestureY = -Math.abs(reach) * 0.032;
            gestureZ = reach * -0.022;
            if (i >= 5) {
              const jointInFinger = (i - 5) % 4;
              gestureY -= (jointInFinger * 0.009) * Math.abs(reach);
            }
          } else if (signKey === "bye") {
            // Continuous energetic goodbye wave
            const waveFast = Math.sin(t * 3.8);
            if (i === 0) {
              gestureX = waveFast * -0.014;
            } else if (i >= 5) {
              const fingerIdx = Math.floor((i - 5) / 4);
              const jointInFinger = (i - 5) % 4;
              gestureX = waveFast * (0.042 + jointInFinger * 0.011 + fingerIdx * 0.004);
              gestureY = Math.abs(Math.sin(t * 3.8)) * 0.012;
            }
          }

          // Subtle organic micro-drift
          const microFloatX = Math.sin(t * 1.4 + i * 0.35) * 0.004;
          const microFloatY = Math.cos(t * 1.2 + i * 0.4) * 0.004;

          curr[i].x += (target.x + gestureX + microFloatX - curr[i].x) * 0.13;
          curr[i].y += (target.y + gestureY + microFloatY - curr[i].y) * 0.13;
          curr[i].z += (target.z + gestureZ - curr[i].z) * 0.13;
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
        const py = y2 * scale * perspective + centerY;

        return { x: px, y: py, z: z2, perspective };
      });

      // ── 3. Filled Palm Shape ──
      ctx.save();
      if (screenPoints.length >= 21) {
        ctx.beginPath();
        const firstPt = screenPoints[PALM_POLYGON[0]];
        if (firstPt) ctx.moveTo(firstPt.x, firstPt.y);
        for (let i = 1; i < PALM_POLYGON.length; i++) {
          const pt = screenPoints[PALM_POLYGON[i]];
          if (pt) ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();

        // Radial gradient fill for 3D depth on palm
        const palmGrad = ctx.createRadialGradient(
          centerX, centerY, 10,
          centerX, centerY, 140 * currentZoomRef.current
        );
        palmGrad.addColorStop(0, activeTheme.beamColor(isDark, 0.32));
        palmGrad.addColorStop(0.6, activeTheme.beamColor(isDark, 0.18));
        palmGrad.addColorStop(1, activeTheme.beamColor(isDark, 0.08));
        ctx.fillStyle = palmGrad;
        ctx.fill();

        // Subtle palm edge outline
        ctx.strokeStyle = activeTheme.boneColor(isDark);
        ctx.lineWidth = 1;
        ctx.shadowColor = activeTheme.boneGlow(isDark);
        ctx.shadowBlur = isDark ? 4 : 2;
        ctx.stroke();
      }
      ctx.restore();

      // ── 4. Thick Tapered Finger Capsule Segments ──
      ctx.save();
      const zoom = currentZoomRef.current;
      FINGER_CHAINS.forEach((chain, chainIdx) => {
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = screenPoints[chain[i]];
          const p2 = screenPoints[chain[i + 1]];
          if (!p1 || !p2) continue;

          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy);
          if (len === 0) continue;

          // Perpendicular normal for capsule shape
          const nx = -dy / len;
          const ny = dx / len;

          // Tapered radius from thickness profile
          const r1 = SEGMENT_RADIUS[chainIdx][i] * zoom;
          const r2 = (SEGMENT_RADIUS[chainIdx][i + 1] !== undefined
            ? SEGMENT_RADIUS[chainIdx][i + 1]
            : SEGMENT_RADIUS[chainIdx][i] * 0.7) * zoom;

          // Draw tapered capsule (pill shape)
          ctx.beginPath();
          ctx.moveTo(p1.x + nx * r1, p1.y + ny * r1);
          ctx.lineTo(p2.x + nx * r2, p2.y + ny * r2);
          ctx.arc(p2.x, p2.y, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
          ctx.lineTo(p1.x - nx * r1, p1.y - ny * r1);
          ctx.arc(p1.x, p1.y, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
          ctx.closePath();

          // 3D cylindrical gradient — perpendicular to bone direction
          const midX = (p1.x + p2.x) / 2;
          const midY = (p1.y + p2.y) / 2;
          const gradR = Math.max(r1, r2);
          const segGrad = ctx.createLinearGradient(
            midX - nx * gradR, midY - ny * gradR,
            midX + nx * gradR, midY + ny * gradR
          );
          segGrad.addColorStop(0, activeTheme.beamColor(isDark, 0.08));
          segGrad.addColorStop(0.3, activeTheme.beamColor(isDark, 0.28));
          segGrad.addColorStop(0.5, activeTheme.beamColor(isDark, 0.35));
          segGrad.addColorStop(0.7, activeTheme.beamColor(isDark, 0.28));
          segGrad.addColorStop(1, activeTheme.beamColor(isDark, 0.08));
          ctx.fillStyle = segGrad;
          ctx.fill();

          // Subtle edge glow outline
          ctx.strokeStyle = activeTheme.boneColor(isDark);
          ctx.lineWidth = isDark ? 1.0 : 1.2;
          ctx.shadowColor = activeTheme.boneGlow(isDark);
          ctx.shadowBlur = isDark ? 5 : 3;
          ctx.stroke();
        }
      });
      ctx.restore();

      // ── 5. Smooth Knuckle Joint Circles ──
      ctx.save();
      screenPoints.forEach((p, idx) => {
        const isFingertip = [4, 8, 12, 16, 20].includes(idx);
        const radius = getJointRadius(idx) * zoom;

        // Radial gradient for spherical 3D look
        const jointGrad = ctx.createRadialGradient(
          p.x - radius * 0.15, p.y - radius * 0.15, 0,
          p.x, p.y, radius
        );
        jointGrad.addColorStop(0, activeTheme.beamColor(isDark, 0.45));
        jointGrad.addColorStop(0.5, activeTheme.beamColor(isDark, 0.28));
        jointGrad.addColorStop(1, activeTheme.beamColor(isDark, 0.1));

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = jointGrad;
        ctx.fill();

        // Joint edge ring
        ctx.strokeStyle = activeTheme.boneColor(isDark);
        ctx.lineWidth = 0.8;
        ctx.shadowColor = activeTheme.boneGlow(isDark);
        ctx.shadowBlur = isDark ? 4 : 2;
        ctx.stroke();

        // Bright highlight dot on fingertips
        if (isFingertip) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 0.35, 0, Math.PI * 2);
          ctx.fillStyle = activeTheme.jointCore(isDark, true);
          ctx.shadowBlur = isDark ? 8 : 4;
          ctx.fill();
        }
      });
      ctx.restore();

      // ── 6. Sci-Fi Vertical Laser Scanline Sweep & Flares ──
      ctx.save();
      const laserY = centerY + Math.sin(t * 1.3) * (145 * currentZoomRef.current);
      const laserHalfW = 220 * currentZoomRef.current;
      const laserGrad = ctx.createLinearGradient(
        centerX - laserHalfW, laserY,
        centerX + laserHalfW, laserY
      );
      laserGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
      laserGrad.addColorStop(0.2, activeTheme.dotColor(isDark, 0.2));
      laserGrad.addColorStop(0.5, activeTheme.dotColor(isDark, 0.85));
      laserGrad.addColorStop(0.8, activeTheme.dotColor(isDark, 0.2));
      laserGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.beginPath();
      ctx.moveTo(centerX - laserHalfW, laserY);
      ctx.lineTo(centerX + laserHalfW, laserY);
      ctx.strokeStyle = laserGrad;
      ctx.lineWidth = isDark ? 1.6 : 2.0;
      ctx.shadowColor = activeTheme.boneGlow(isDark);
      ctx.shadowBlur = isDark ? 10 : 5;
      ctx.stroke();

      // Intersecting flare rings on joints near scanline
      screenPoints.forEach((pt) => {
        const dist = Math.abs(pt.y - laserY);
        if (dist < 14) {
          const intensity = 1 - dist / 14;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 10 * currentZoomRef.current, 0, Math.PI * 2);
          ctx.strokeStyle = activeTheme.jointCore(isDark, true);
          ctx.lineWidth = 1.4 * intensity;
          ctx.shadowBlur = 12 * intensity;
          ctx.stroke();
        }
      });
      ctx.restore();

      // ── 7. Sign Transition Pulse Ripple ──
      if (transitionProgressRef.current < 1.0) {
        transitionProgressRef.current += 0.035;
        const rippleR = transitionProgressRef.current * 180 * currentZoomRef.current;
        const rippleAlpha = (1.0 - transitionProgressRef.current) * 0.45;
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, rippleR, 0, Math.PI * 2);
        ctx.strokeStyle = activeTheme.dotColor(isDark, rippleAlpha);
        ctx.lineWidth = 2.0;
        ctx.shadowColor = activeTheme.boneGlow(isDark);
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [targetLandmarks, isDark, holoTheme, activeTheme, signKey, isAutoOrbiting]);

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
      {/* Clean 60 FPS Procedural 3D Canvas */}
      <canvas
        ref={canvasRef}
        width={680}
        height={440}
        className="relative z-10 w-full h-full object-contain pointer-events-none"
      />

      {/* Top-Left Status Badge — shows current sign */}
      <div
        className={`absolute top-3 left-3 z-20 pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-full border backdrop-blur-md transition-colors ${
          isDark
            ? `bg-black/70 ${activeTheme.badgeBorder} ${activeTheme.badgeText}`
            : `bg-white/85 ${activeTheme.badgeBorder} ${activeTheme.badgeText} shadow-xs`
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${activeTheme.accentDot} animate-pulse`} />
        <span className="font-mono text-[9px] font-bold tracking-widest uppercase">
          SIGN: {signEnglish.toUpperCase()}
        </span>
      </div>

      {/* Top-Right Telemetry Data with Theme Switcher, Auto-Motion & Recenter */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        {/* Auto Orbit & Motion Toggle */}
        <button
          onClick={() => setIsAutoOrbiting((prev) => !prev)}
          className={`p-1.5 rounded-md border flex items-center gap-1 transition-all cursor-pointer ${
            isAutoOrbiting
              ? isDark
                ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                : "bg-emerald-50 border-emerald-300 text-emerald-700 shadow-xs"
              : isDark
              ? "bg-black/60 hover:bg-black/80 border-slate-700 text-slate-400 hover:text-white"
              : "bg-white/85 hover:bg-white border-slate-200 text-slate-500 hover:text-slate-900 shadow-xs"
          }`}
          title={isAutoOrbiting ? "Pause Auto-Motion" : "Resume Auto-Motion"}
        >
          {isAutoOrbiting ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
        </button>

        {/* Hologram Color Theme Switcher */}
        <button
          onClick={cycleTheme}
          className={`px-2 py-1 rounded-md border flex items-center gap-1.5 transition-all cursor-pointer ${
            isDark
              ? "bg-black/60 hover:bg-black/80 border-slate-700 text-slate-200 hover:text-white"
              : "bg-white/85 hover:bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-xs"
          }`}
          title="Switch Hologram Color (Emerald / Cyan / Amber / Violet)"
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
