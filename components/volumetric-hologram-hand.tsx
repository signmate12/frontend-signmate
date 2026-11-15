"use client";

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import datasetLandmarksRaw from "@/lib/dataset_landmarks.json";
import { useTheme } from "@/components/theme-provider";
import {
  RotateCcw,
  ZoomIn,
  Play,
  Pause,
  Zap,
  Layers,
  Eye,
  Compass,
  Sparkles,
} from "lucide-react";

// MediaPipe 21 hand landmark connections — 5 finger chains
const FINGER_CHAINS: number[][] = [
  [0, 1, 2, 3, 4], // Thumb
  [0, 5, 6, 7, 8], // Index
  [0, 9, 10, 11, 12], // Middle
  [0, 13, 14, 15, 16], // Ring
  [0, 17, 18, 19, 20], // Pinky
];

// Subdivided 3D palm triangles for true 3D surface normal shading & depth sorting
const PALM_TRIANGLES: [number, number, number][] = [
  [0, 1, 5],
  [1, 2, 5],
  [0, 5, 9],
  [0, 9, 13],
  [0, 13, 17],
];

// Outer palm perimeter for subtle rim outline
const PALM_PERIMETER = [0, 1, 2, 5, 9, 13, 17, 0];

// Anatomical MediaPipe 21 landmark names for interactive HUD inspection
const LANDMARK_NAMES: Record<number, { name: string; khmer: string; group: string }> = {
  0: { name: "WRIST", khmer: "កដៃ", group: "Wrist Base" },
  1: { name: "THUMB_CMC", khmer: "គល់មេដៃ", group: "Thumb" },
  2: { name: "THUMB_MCP", khmer: "សន្លាក់មេដៃកណ្តាល", group: "Thumb" },
  3: { name: "THUMB_IP", khmer: "សន្លាក់ចុងមេដៃ", group: "Thumb" },
  4: { name: "THUMB_TIP", khmer: "ចុងមេដៃ", group: "Fingertip Sensor" },
  5: { name: "INDEX_MCP", khmer: "គល់ចង្អុលដៃ", group: "Index Finger" },
  6: { name: "INDEX_PIP", khmer: "សន្លាក់ចង្អុលដៃកណ្តាល", group: "Index Finger" },
  7: { name: "INDEX_DIP", khmer: "សន្លាក់ចុងចង្អុលដៃ", group: "Index Finger" },
  8: { name: "INDEX_TIP", khmer: "ចុងចង្អុលដៃ", group: "Fingertip Sensor" },
  9: { name: "MIDDLE_MCP", khmer: "គល់ម្រាមកណ្តាល", group: "Middle Finger" },
  10: { name: "MIDDLE_PIP", khmer: "សន្លាក់ម្រាមកណ្តាល", group: "Middle Finger" },
  11: { name: "MIDDLE_DIP", khmer: "សន្លាក់ចុងម្រាមកណ្តាល", group: "Middle Finger" },
  12: { name: "MIDDLE_TIP", khmer: "ចុងម្រាមកណ្តាល", group: "Fingertip Sensor" },
  13: { name: "RING_MCP", khmer: "គល់ម្រាមនាង", group: "Ring Finger" },
  14: { name: "RING_PIP", khmer: "សន្លាក់ម្រាមនាង", group: "Ring Finger" },
  15: { name: "RING_DIP", khmer: "សន្លាក់ចុងម្រាមនាង", group: "Ring Finger" },
  16: { name: "RING_TIP", khmer: "ចុងម្រាមនាង", group: "Fingertip Sensor" },
  17: { name: "PINKY_MCP", khmer: "គល់កូនដៃ", group: "Pinky Finger" },
  18: { name: "PINKY_PIP", khmer: "សន្លាក់កូនដៃ", group: "Pinky Finger" },
  19: { name: "PINKY_DIP", khmer: "សន្លាក់ចុងកូនដៃ", group: "Pinky Finger" },
  20: { name: "PINKY_TIP", khmer: "ចុងកូនដៃ", group: "Fingertip Sensor" },
};

// Segment thickness profile (radius in px, scaled by zoom & perspective)
const SEGMENT_RADIUS: number[][] = [
  [12.5, 9.5, 7.5, 5.5], // Thumb
  [13.5, 10.5, 8.0, 6.0], // Index
  [14.0, 11.0, 8.2, 6.2], // Middle
  [13.0, 10.0, 7.5, 5.8], // Ring
  [11.5, 8.8, 6.5, 5.0], // Pinky
];

const getJointRadius = (idx: number): number => {
  if (idx === 0) return 14.5; // Wrist
  if ([4, 8, 12, 16, 20].includes(idx)) return 5.8; // Fingertips
  if ([1, 5, 9, 13, 17].includes(idx)) return 11.8; // MCP
  if ([2, 6, 10, 14, 18].includes(idx)) return 9.0; // PIP
  if ([3, 7, 11, 15, 19].includes(idx)) return 7.2; // DIP
  return 8.0;
};

export interface Landmark {
  x: number;
  y: number;
  z: number;
}

export type HologramRenderMode = "volumetric" | "wireframe" | "xray";
export type HologramTheme = "emerald" | "cyan" | "amber" | "violet";

export interface VolumetricHologramHandProps {
  signKey: string;
  signKhmer?: string;
  signEnglish?: string;
  className?: string;
  initialMode?: HologramRenderMode;
}

// ── Anatomically Normalized 3D Sign Templates Anchored at Wrist (0.50, 0.84, 0.00) ──
export const SIGN_TEMPLATES: Record<string, Landmark[]> = {
  hello: [
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.42, y: 0.76, z: -0.04 }, // 1: thumb cmc
    { x: 0.36, y: 0.68, z: -0.07 }, // 2: thumb mcp
    { x: 0.31, y: 0.60, z: -0.09 }, // 3: thumb ip
    { x: 0.26, y: 0.53, z: -0.11 }, // 4: thumb tip
    { x: 0.42, y: 0.56, z: -0.03 }, // 5: index mcp
    { x: 0.40, y: 0.44, z: -0.06 }, // 6: index pip
    { x: 0.39, y: 0.34, z: -0.08 }, // 7: index dip
    { x: 0.38, y: 0.24, z: -0.10 }, // 8: index tip
    { x: 0.48, y: 0.54, z: -0.03 }, // 9: middle mcp
    { x: 0.48, y: 0.41, z: -0.06 }, // 10: middle pip
    { x: 0.48, y: 0.30, z: -0.08 }, // 11: middle dip
    { x: 0.48, y: 0.20, z: -0.10 }, // 12: middle tip
    { x: 0.55, y: 0.56, z: -0.03 }, // 13: ring mcp
    { x: 0.56, y: 0.44, z: -0.06 }, // 14: ring pip
    { x: 0.57, y: 0.34, z: -0.08 }, // 15: ring dip
    { x: 0.58, y: 0.25, z: -0.10 }, // 16: ring tip
    { x: 0.61, y: 0.60, z: -0.02 }, // 17: pinky mcp
    { x: 0.64, y: 0.50, z: -0.05 }, // 18: pinky pip
    { x: 0.66, y: 0.41, z: -0.07 }, // 19: pinky dip
    { x: 0.68, y: 0.33, z: -0.09 }, // 20: pinky tip
  ],
  thank_you: [
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.44, y: 0.75, z: -0.03 }, // 1: thumb cmc
    { x: 0.40, y: 0.66, z: -0.05 }, // 2: thumb mcp
    { x: 0.38, y: 0.58, z: -0.07 }, // 3: thumb ip
    { x: 0.37, y: 0.50, z: -0.08 }, // 4: thumb tip
    { x: 0.45, y: 0.56, z: -0.04 }, // 5: index mcp
    { x: 0.45, y: 0.44, z: -0.08 }, // 6: index pip
    { x: 0.45, y: 0.34, z: -0.11 }, // 7: index dip
    { x: 0.45, y: 0.25, z: -0.14 }, // 8: index tip
    { x: 0.49, y: 0.55, z: -0.04 }, // 9: middle mcp
    { x: 0.49, y: 0.43, z: -0.08 }, // 10: middle pip
    { x: 0.49, y: 0.32, z: -0.11 }, // 11: middle dip
    { x: 0.49, y: 0.22, z: -0.14 }, // 12: middle tip
    { x: 0.53, y: 0.56, z: -0.04 }, // 13: ring mcp
    { x: 0.53, y: 0.44, z: -0.08 }, // 14: ring pip
    { x: 0.53, y: 0.34, z: -0.11 }, // 15: ring dip
    { x: 0.53, y: 0.25, z: -0.13 }, // 16: ring tip
    { x: 0.57, y: 0.59, z: -0.03 }, // 17: pinky mcp
    { x: 0.57, y: 0.49, z: -0.07 }, // 18: pinky pip
    { x: 0.57, y: 0.40, z: -0.09 }, // 19: pinky dip
    { x: 0.57, y: 0.32, z: -0.11 }, // 20: pinky tip
  ],
  perfect: [
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.42, y: 0.76, z: -0.04 }, // 1: thumb cmc
    { x: 0.37, y: 0.67, z: -0.08 }, // 2: thumb mcp
    { x: 0.36, y: 0.58, z: -0.11 }, // 3: thumb ip
    { x: 0.39, y: 0.51, z: -0.13 }, // 4: thumb tip (pinching index tip)
    { x: 0.44, y: 0.57, z: -0.03 }, // 5: index mcp
    { x: 0.40, y: 0.47, z: -0.08 }, // 6: index pip
    { x: 0.39, y: 0.48, z: -0.12 }, // 7: index dip
    { x: 0.40, y: 0.51, z: -0.13 }, // 8: index tip (meets thumb tip)
    { x: 0.49, y: 0.56, z: -0.03 }, // 9: middle mcp
    { x: 0.49, y: 0.43, z: -0.06 }, // 10: middle pip
    { x: 0.49, y: 0.32, z: -0.08 }, // 11: middle dip
    { x: 0.49, y: 0.22, z: -0.10 }, // 12: middle tip
    { x: 0.55, y: 0.57, z: -0.03 }, // 13: ring mcp
    { x: 0.56, y: 0.45, z: -0.06 }, // 14: ring pip
    { x: 0.57, y: 0.35, z: -0.08 }, // 15: ring dip
    { x: 0.58, y: 0.25, z: -0.10 }, // 16: ring tip
    { x: 0.60, y: 0.60, z: -0.02 }, // 17: pinky mcp
    { x: 0.63, y: 0.50, z: -0.05 }, // 18: pinky pip
    { x: 0.65, y: 0.41, z: -0.07 }, // 19: pinky dip
    { x: 0.67, y: 0.33, z: -0.09 }, // 20: pinky tip
  ],
  yes: [
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.41, y: 0.76, z: -0.05 }, // 1: thumb cmc
    { x: 0.39, y: 0.67, z: -0.10 }, // 2: thumb mcp
    { x: 0.43, y: 0.61, z: -0.14 }, // 3: thumb ip
    { x: 0.48, y: 0.60, z: -0.15 }, // 4: thumb tip (across curled fingers)
    { x: 0.43, y: 0.58, z: -0.03 }, // 5: index mcp
    { x: 0.43, y: 0.50, z: -0.09 }, // 6: index pip
    { x: 0.44, y: 0.56, z: -0.12 }, // 7: index dip
    { x: 0.44, y: 0.62, z: -0.10 }, // 8: index tip
    { x: 0.48, y: 0.57, z: -0.03 }, // 9: middle mcp
    { x: 0.48, y: 0.49, z: -0.09 }, // 10: middle pip
    { x: 0.49, y: 0.55, z: -0.12 }, // 11: middle dip
    { x: 0.49, y: 0.62, z: -0.10 }, // 12: middle tip
    { x: 0.54, y: 0.58, z: -0.03 }, // 13: ring mcp
    { x: 0.54, y: 0.51, z: -0.09 }, // 14: ring pip
    { x: 0.54, y: 0.57, z: -0.12 }, // 15: ring dip
    { x: 0.54, y: 0.63, z: -0.10 }, // 16: ring tip
    { x: 0.59, y: 0.61, z: -0.02 }, // 17: pinky mcp
    { x: 0.59, y: 0.54, z: -0.08 }, // 18: pinky pip
    { x: 0.59, y: 0.59, z: -0.11 }, // 19: pinky dip
    { x: 0.58, y: 0.65, z: -0.09 }, // 20: pinky tip
  ],
  no: [
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.42, y: 0.75, z: -0.05 }, // 1: thumb cmc
    { x: 0.38, y: 0.65, z: -0.09 }, // 2: thumb mcp
    { x: 0.40, y: 0.56, z: -0.13 }, // 3: thumb ip
    { x: 0.44, y: 0.49, z: -0.16 }, // 4: thumb tip (extending forward to meet index/middle)
    { x: 0.44, y: 0.57, z: -0.03 }, // 5: index mcp
    { x: 0.43, y: 0.45, z: -0.09 }, // 6: index pip
    { x: 0.43, y: 0.43, z: -0.14 }, // 7: index dip
    { x: 0.44, y: 0.45, z: -0.17 }, // 8: index tip
    { x: 0.49, y: 0.56, z: -0.03 }, // 9: middle mcp
    { x: 0.49, y: 0.45, z: -0.09 }, // 10: middle pip
    { x: 0.48, y: 0.44, z: -0.14 }, // 11: middle dip
    { x: 0.47, y: 0.46, z: -0.17 }, // 12: middle tip
    { x: 0.55, y: 0.58, z: -0.03 }, // 13: ring mcp
    { x: 0.55, y: 0.53, z: -0.08 }, // 14: ring pip (curled)
    { x: 0.54, y: 0.59, z: -0.10 }, // 15: ring dip
    { x: 0.53, y: 0.64, z: -0.08 }, // 16: ring tip
    { x: 0.60, y: 0.61, z: -0.02 }, // 17: pinky mcp
    { x: 0.59, y: 0.56, z: -0.07 }, // 18: pinky pip (curled)
    { x: 0.58, y: 0.61, z: -0.09 }, // 19: pinky dip
    { x: 0.57, y: 0.66, z: -0.07 }, // 20: pinky tip
  ],
  bye: [
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.41, y: 0.76, z: -0.03 }, // 1: thumb cmc
    { x: 0.35, y: 0.68, z: -0.06 }, // 2: thumb mcp
    { x: 0.30, y: 0.61, z: -0.08 }, // 3: thumb ip
    { x: 0.25, y: 0.54, z: -0.10 }, // 4: thumb tip
    { x: 0.43, y: 0.56, z: -0.03 }, // 5: index mcp
    { x: 0.42, y: 0.44, z: -0.06 }, // 6: index pip
    { x: 0.42, y: 0.33, z: -0.08 }, // 7: index dip
    { x: 0.43, y: 0.23, z: -0.10 }, // 8: index tip
    { x: 0.49, y: 0.55, z: -0.03 }, // 9: middle mcp
    { x: 0.51, y: 0.42, z: -0.06 }, // 10: middle pip
    { x: 0.53, y: 0.31, z: -0.08 }, // 11: middle dip
    { x: 0.55, y: 0.21, z: -0.10 }, // 12: middle tip
    { x: 0.55, y: 0.56, z: -0.03 }, // 13: ring mcp
    { x: 0.58, y: 0.44, z: -0.06 }, // 14: ring pip
    { x: 0.61, y: 0.34, z: -0.08 }, // 15: ring dip
    { x: 0.64, y: 0.25, z: -0.10 }, // 16: ring tip
    { x: 0.61, y: 0.60, z: -0.02 }, // 17: pinky mcp
    { x: 0.65, y: 0.50, z: -0.05 }, // 18: pinky pip
    { x: 0.69, y: 0.41, z: -0.07 }, // 19: pinky dip
    { x: 0.72, y: 0.33, z: -0.09 }, // 20: pinky tip
  ],
  love: [
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.38, y: 0.74, z: -0.04 }, // 1: thumb cmc
    { x: 0.30, y: 0.65, z: -0.07 }, // 2: thumb mcp
    { x: 0.23, y: 0.57, z: -0.09 }, // 3: thumb ip
    { x: 0.17, y: 0.49, z: -0.11 }, // 4: thumb tip (extended out)
    { x: 0.43, y: 0.56, z: -0.03 }, // 5: index mcp
    { x: 0.42, y: 0.43, z: -0.06 }, // 6: index pip
    { x: 0.41, y: 0.31, z: -0.09 }, // 7: index dip
    { x: 0.41, y: 0.20, z: -0.11 }, // 8: index tip (extended up)
    { x: 0.49, y: 0.56, z: -0.03 }, // 9: middle mcp
    { x: 0.49, y: 0.51, z: -0.09 }, // 10: middle pip (curled)
    { x: 0.49, y: 0.58, z: -0.12 }, // 11: middle dip (curled)
    { x: 0.48, y: 0.64, z: -0.10 }, // 12: middle tip (curled)
    { x: 0.55, y: 0.57, z: -0.03 }, // 13: ring mcp
    { x: 0.55, y: 0.52, z: -0.09 }, // 14: ring pip (curled)
    { x: 0.54, y: 0.59, z: -0.12 }, // 15: ring dip (curled)
    { x: 0.53, y: 0.65, z: -0.10 }, // 16: ring tip (curled)
    { x: 0.61, y: 0.60, z: -0.02 }, // 17: pinky mcp
    { x: 0.64, y: 0.48, z: -0.05 }, // 18: pinky pip (extended)
    { x: 0.66, y: 0.37, z: -0.08 }, // 19: pinky dip
    { x: 0.68, y: 0.26, z: -0.10 }, // 20: pinky tip (extended up)
  ],
  sorry: [
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.42, y: 0.75, z: -0.05 }, // 1: thumb cmc
    { x: 0.39, y: 0.65, z: -0.10 }, // 2: thumb mcp
    { x: 0.41, y: 0.57, z: -0.13 }, // 3: thumb ip
    { x: 0.45, y: 0.53, z: -0.15 }, // 4: thumb tip (S-hand fist)
    { x: 0.44, y: 0.57, z: -0.04 }, // 5: index mcp
    { x: 0.44, y: 0.50, z: -0.10 }, // 6: index pip
    { x: 0.45, y: 0.56, z: -0.12 }, // 7: index dip
    { x: 0.45, y: 0.62, z: -0.10 }, // 8: index tip
    { x: 0.49, y: 0.56, z: -0.04 }, // 9: middle mcp
    { x: 0.49, y: 0.49, z: -0.10 }, // 10: middle pip
    { x: 0.49, y: 0.55, z: -0.12 }, // 11: middle dip
    { x: 0.49, y: 0.61, z: -0.10 }, // 12: middle tip
    { x: 0.54, y: 0.57, z: -0.04 }, // 13: ring mcp
    { x: 0.54, y: 0.51, z: -0.10 }, // 14: ring pip
    { x: 0.54, y: 0.57, z: -0.12 }, // 15: ring dip
    { x: 0.54, y: 0.63, z: -0.10 }, // 16: ring tip
    { x: 0.59, y: 0.60, z: -0.03 }, // 17: pinky mcp
    { x: 0.59, y: 0.54, z: -0.09 }, // 18: pinky pip
    { x: 0.58, y: 0.59, z: -0.11 }, // 19: pinky dip
    { x: 0.58, y: 0.64, z: -0.09 }, // 20: pinky tip
  ],
  help: [
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.42, y: 0.74, z: -0.05 }, // 1: thumb cmc
    { x: 0.40, y: 0.62, z: -0.08 }, // 2: thumb mcp
    { x: 0.40, y: 0.50, z: -0.10 }, // 3: thumb ip
    { x: 0.40, y: 0.39, z: -0.12 }, // 4: thumb tip (thumbs-up A-hand lift)
    { x: 0.45, y: 0.58, z: -0.04 }, // 5: index mcp
    { x: 0.46, y: 0.52, z: -0.10 }, // 6: index pip
    { x: 0.47, y: 0.57, z: -0.12 }, // 7: index dip
    { x: 0.47, y: 0.63, z: -0.10 }, // 8: index tip
    { x: 0.50, y: 0.58, z: -0.04 }, // 9: middle mcp
    { x: 0.51, y: 0.52, z: -0.10 }, // 10: middle pip
    { x: 0.51, y: 0.58, z: -0.12 }, // 11: middle dip
    { x: 0.51, y: 0.64, z: -0.10 }, // 12: middle tip
    { x: 0.55, y: 0.59, z: -0.04 }, // 13: ring mcp
    { x: 0.55, y: 0.54, z: -0.10 }, // 14: ring pip
    { x: 0.55, y: 0.59, z: -0.12 }, // 15: ring dip
    { x: 0.55, y: 0.65, z: -0.10 }, // 16: ring tip
    { x: 0.59, y: 0.62, z: -0.03 }, // 17: pinky mcp
    { x: 0.59, y: 0.56, z: -0.09 }, // 18: pinky pip
    { x: 0.59, y: 0.61, z: -0.11 }, // 19: pinky dip
    { x: 0.58, y: 0.66, z: -0.09 }, // 20: pinky tip
  ],
  stop: [
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.43, y: 0.76, z: -0.02 }, // 1: thumb cmc
    { x: 0.39, y: 0.67, z: -0.04 }, // 2: thumb mcp
    { x: 0.37, y: 0.58, z: -0.05 }, // 3: thumb ip
    { x: 0.37, y: 0.50, z: -0.06 }, // 4: thumb tip
    { x: 0.45, y: 0.55, z: -0.03 }, // 5: index mcp
    { x: 0.45, y: 0.41, z: -0.06 }, // 6: index pip
    { x: 0.45, y: 0.29, z: -0.08 }, // 7: index dip
    { x: 0.45, y: 0.19, z: -0.10 }, // 8: index tip
    { x: 0.49, y: 0.54, z: -0.03 }, // 9: middle mcp
    { x: 0.49, y: 0.40, z: -0.06 }, // 10: middle pip
    { x: 0.49, y: 0.27, z: -0.08 }, // 11: middle dip
    { x: 0.49, y: 0.17, z: -0.10 }, // 12: middle tip
    { x: 0.53, y: 0.55, z: -0.03 }, // 13: ring mcp
    { x: 0.53, y: 0.41, z: -0.06 }, // 14: ring pip
    { x: 0.53, y: 0.29, z: -0.08 }, // 15: ring dip
    { x: 0.53, y: 0.19, z: -0.10 }, // 16: ring tip
    { x: 0.57, y: 0.58, z: -0.02 }, // 17: pinky mcp
    { x: 0.57, y: 0.46, z: -0.05 }, // 18: pinky pip
    { x: 0.57, y: 0.35, z: -0.07 }, // 19: pinky dip
    { x: 0.57, y: 0.26, z: -0.09 }, // 20: pinky tip
  ],
  water: [
    // W-handshape (Index, Middle, Ring extended; Thumb & Pinky tucked)
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.43, y: 0.76, z: -0.04 }, // 1: thumb cmc
    { x: 0.42, y: 0.67, z: -0.08 }, // 2: thumb mcp
    { x: 0.46, y: 0.61, z: -0.11 }, // 3: thumb ip
    { x: 0.51, y: 0.58, z: -0.13 }, // 4: thumb tip
    { x: 0.43, y: 0.56, z: -0.03 }, // 5: index mcp
    { x: 0.41, y: 0.43, z: -0.06 }, // 6: index pip
    { x: 0.39, y: 0.31, z: -0.08 }, // 7: index dip
    { x: 0.38, y: 0.21, z: -0.10 }, // 8: index tip
    { x: 0.49, y: 0.55, z: -0.03 }, // 9: middle mcp
    { x: 0.49, y: 0.41, z: -0.06 }, // 10: middle pip
    { x: 0.49, y: 0.29, z: -0.08 }, // 11: middle dip
    { x: 0.49, y: 0.19, z: -0.10 }, // 12: middle tip
    { x: 0.55, y: 0.56, z: -0.03 }, // 13: ring mcp
    { x: 0.57, y: 0.43, z: -0.06 }, // 14: ring pip
    { x: 0.59, y: 0.31, z: -0.08 }, // 15: ring dip
    { x: 0.60, y: 0.21, z: -0.10 }, // 16: ring tip
    { x: 0.60, y: 0.60, z: -0.02 }, // 17: pinky mcp
    { x: 0.58, y: 0.56, z: -0.08 }, // 18: pinky pip (curled)
    { x: 0.55, y: 0.59, z: -0.11 }, // 19: pinky dip
    { x: 0.53, y: 0.62, z: -0.11 }, // 20: pinky tip
  ],
  food: [
    // Bunched O-handshape (all fingertips bunched together toward thumb)
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.43, y: 0.75, z: -0.05 }, // 1: thumb cmc
    { x: 0.41, y: 0.64, z: -0.10 }, // 2: thumb mcp
    { x: 0.44, y: 0.53, z: -0.14 }, // 3: thumb ip
    { x: 0.47, y: 0.44, z: -0.17 }, // 4: thumb tip
    { x: 0.44, y: 0.57, z: -0.03 }, // 5: index mcp
    { x: 0.44, y: 0.44, z: -0.09 }, // 6: index pip
    { x: 0.45, y: 0.41, z: -0.14 }, // 7: index dip
    { x: 0.46, y: 0.43, z: -0.17 }, // 8: index tip
    { x: 0.49, y: 0.56, z: -0.03 }, // 9: middle mcp
    { x: 0.49, y: 0.43, z: -0.09 }, // 10: middle pip
    { x: 0.48, y: 0.40, z: -0.14 }, // 11: middle dip
    { x: 0.48, y: 0.43, z: -0.17 }, // 12: middle tip
    { x: 0.54, y: 0.57, z: -0.03 }, // 13: ring mcp
    { x: 0.53, y: 0.45, z: -0.09 }, // 14: ring pip
    { x: 0.51, y: 0.42, z: -0.14 }, // 15: ring dip
    { x: 0.50, y: 0.44, z: -0.17 }, // 16: ring tip
    { x: 0.59, y: 0.60, z: -0.02 }, // 17: pinky mcp
    { x: 0.57, y: 0.49, z: -0.08 }, // 18: pinky pip
    { x: 0.54, y: 0.45, z: -0.13 }, // 19: pinky dip
    { x: 0.51, y: 0.46, z: -0.16 }, // 20: pinky tip
  ],
  understand: [
    // Index finger flicking upward (1-handshape)
    { x: 0.50, y: 0.84, z: 0.00 }, // 0: wrist
    { x: 0.42, y: 0.75, z: -0.05 }, // 1: thumb cmc
    { x: 0.40, y: 0.66, z: -0.10 }, // 2: thumb mcp
    { x: 0.44, y: 0.59, z: -0.13 }, // 3: thumb ip
    { x: 0.48, y: 0.57, z: -0.14 }, // 4: thumb tip
    { x: 0.44, y: 0.56, z: -0.04 }, // 5: index mcp
    { x: 0.43, y: 0.42, z: -0.07 }, // 6: index pip
    { x: 0.43, y: 0.30, z: -0.10 }, // 7: index dip
    { x: 0.43, y: 0.19, z: -0.12 }, // 8: index tip (extended straight up)
    { x: 0.49, y: 0.57, z: -0.03 }, // 9: middle mcp
    { x: 0.49, y: 0.51, z: -0.09 }, // 10: middle pip (curled)
    { x: 0.49, y: 0.57, z: -0.12 }, // 11: middle dip
    { x: 0.49, y: 0.63, z: -0.10 }, // 12: middle tip
    { x: 0.54, y: 0.58, z: -0.03 }, // 13: ring mcp
    { x: 0.54, y: 0.52, z: -0.09 }, // 14: ring pip (curled)
    { x: 0.54, y: 0.58, z: -0.12 }, // 15: ring dip
    { x: 0.54, y: 0.64, z: -0.10 }, // 16: ring tip
    { x: 0.59, y: 0.61, z: -0.02 }, // 17: pinky mcp
    { x: 0.59, y: 0.55, z: -0.08 }, // 18: pinky pip (curled)
    { x: 0.58, y: 0.60, z: -0.11 }, // 19: pinky dip
    { x: 0.58, y: 0.65, z: -0.09 }, // 20: pinky tip
  ],
};

// Resolve arbitrary sign keys, English labels, or Khmer words to a canonical template key
export function resolveHologramSignKey(
  rawKey?: string,
  english?: string,
  khmer?: string
): string {
  const k = (rawKey || "").toLowerCase().trim().replace(/^sign-/, "");
  if (k && SIGN_TEMPLATES[k]) return k;

  const combined = `${k} ${(english || "").toLowerCase()} ${khmer || ""}`;
  if (combined.includes("thank") || combined.includes("អរគុណ")) return "thank_you";
  if (combined.includes("how are you") || combined.includes("howareyou") || combined.includes("perfect") || combined.includes("សុខសប្បាយ") || combined.includes("ល្អឥតខ្ចោះ")) return "perfect";
  if (combined.includes("help") || combined.includes("ជួយ")) return "help";
  if (combined.includes("yes") || combined.includes("បាទ") || combined.includes("ចាស")) return "yes";
  if (combined.includes("no") || combined.includes("ទេ")) return "no";
  if (combined.includes("bye") || combined.includes("goodbye") || combined.includes("លាហើយ")) return "bye";
  if (combined.includes("love") || combined.includes("ស្រឡាញ់") || combined.includes("អាណិត")) return "love";
  if (combined.includes("sorry") || combined.includes("excuse") || combined.includes("សុំទោស")) return "sorry";
  if (combined.includes("water") || combined.includes("ទឹក")) return "water";
  if (combined.includes("food") || combined.includes("eat") || combined.includes("បាយ") || combined.includes("ម្ហូប")) return "food";
  if (combined.includes("understand") || combined.includes("where") || combined.includes("យល់") || combined.includes("កន្លែងណា")) return "understand";
  if (combined.includes("stop") || combined.includes("ឈប់")) return "stop";
  return "hello";
}

interface ThemeConfig {
  label: string;
  rgb: [number, number, number];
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
    rgb: [16, 185, 129],
    dotColor: (dark, a) =>
      dark ? `rgba(52, 211, 153, ${a.toFixed(3)})` : `rgba(5, 150, 105, ${Math.min(1, a * 1.3).toFixed(3)})`,
    beamColor: (dark, a) =>
      dark ? `rgba(110, 231, 183, ${a.toFixed(3)})` : `rgba(5, 150, 105, ${Math.min(1, a * 1.2).toFixed(3)})`,
    ambientGrad: (dark) =>
      dark
        ? ["rgba(6, 78, 59, 0.52)", "rgba(5, 46, 36, 0.22)", "rgba(3, 7, 18, 0)"]
        : ["rgba(16, 185, 129, 0.18)", "rgba(5, 150, 105, 0.06)", "rgba(248, 250, 252, 0)"],
    boneColor: (dark) => (dark ? "rgba(167, 243, 208, 0.9)" : "rgba(5, 150, 105, 0.95)"),
    boneGlow: (dark) => (dark ? "#34d399" : "#059669"),
    jointCore: (dark, isTip) => (dark ? (isTip ? "#ecfdf5" : "#6ee7b7") : isTip ? "#047857" : "#059669"),
    laserStroke: (dark) => (dark ? "rgba(110, 231, 183, 0.7)" : "rgba(16, 185, 129, 0.55)"),
    badgeBorder: "border-emerald-500/30",
    badgeText: "text-emerald-600 dark:text-emerald-400",
    accentDot: "bg-emerald-500",
  },
  cyan: {
    label: "CYAN",
    rgb: [6, 182, 212],
    dotColor: (dark, a) =>
      dark ? `rgba(56, 189, 248, ${a.toFixed(3)})` : `rgba(2, 132, 199, ${Math.min(1, a * 1.3).toFixed(3)})`,
    beamColor: (dark, a) =>
      dark ? `rgba(125, 211, 252, ${a.toFixed(3)})` : `rgba(2, 132, 199, ${Math.min(1, a * 1.2).toFixed(3)})`,
    ambientGrad: (dark) =>
      dark
        ? ["rgba(8, 51, 68, 0.55)", "rgba(12, 74, 110, 0.22)", "rgba(3, 7, 18, 0)"]
        : ["rgba(6, 182, 212, 0.18)", "rgba(2, 132, 199, 0.06)", "rgba(248, 250, 252, 0)"],
    boneColor: (dark) => (dark ? "rgba(186, 230, 253, 0.9)" : "rgba(2, 132, 199, 0.95)"),
    boneGlow: (dark) => (dark ? "#38bdf8" : "#0284c7"),
    jointCore: (dark, isTip) => (dark ? (isTip ? "#f0f9ff" : "#7dd3fc") : isTip ? "#0369a1" : "#0284c7"),
    laserStroke: (dark) => (dark ? "rgba(125, 211, 252, 0.7)" : "rgba(6, 182, 212, 0.55)"),
    badgeBorder: "border-cyan-500/30",
    badgeText: "text-cyan-600 dark:text-cyan-400",
    accentDot: "bg-cyan-500",
  },
  amber: {
    label: "AMBER",
    rgb: [245, 158, 11],
    dotColor: (dark, a) =>
      dark ? `rgba(251, 191, 36, ${a.toFixed(3)})` : `rgba(217, 119, 6, ${Math.min(1, a * 1.3).toFixed(3)})`,
    beamColor: (dark, a) =>
      dark ? `rgba(253, 230, 138, ${a.toFixed(3)})` : `rgba(217, 119, 6, ${Math.min(1, a * 1.2).toFixed(3)})`,
    ambientGrad: (dark) =>
      dark
        ? ["rgba(69, 26, 3, 0.55)", "rgba(120, 53, 15, 0.22)", "rgba(3, 7, 18, 0)"]
        : ["rgba(245, 158, 11, 0.18)", "rgba(217, 119, 6, 0.06)", "rgba(248, 250, 252, 0)"],
    boneColor: (dark) => (dark ? "rgba(254, 243, 199, 0.9)" : "rgba(217, 119, 6, 0.95)"),
    boneGlow: (dark) => (dark ? "#fbbf24" : "#d97706"),
    jointCore: (dark, isTip) => (dark ? (isTip ? "#fffbeb" : "#fde68a") : isTip ? "#b45309" : "#d97706"),
    laserStroke: (dark) => (dark ? "rgba(253, 230, 138, 0.7)" : "rgba(245, 158, 11, 0.55)"),
    badgeBorder: "border-amber-500/30",
    badgeText: "text-amber-600 dark:text-amber-400",
    accentDot: "bg-amber-500",
  },
  violet: {
    label: "VIOLET",
    rgb: [168, 85, 247],
    dotColor: (dark, a) =>
      dark ? `rgba(192, 132, 252, ${a.toFixed(3)})` : `rgba(147, 51, 234, ${Math.min(1, a * 1.3).toFixed(3)})`,
    beamColor: (dark, a) =>
      dark ? `rgba(233, 213, 255, ${a.toFixed(3)})` : `rgba(147, 51, 234, ${Math.min(1, a * 1.2).toFixed(3)})`,
    ambientGrad: (dark) =>
      dark
        ? ["rgba(59, 7, 100, 0.55)", "rgba(88, 28, 135, 0.22)", "rgba(3, 7, 18, 0)"]
        : ["rgba(168, 85, 247, 0.18)", "rgba(147, 51, 234, 0.06)", "rgba(248, 250, 252, 0)"],
    boneColor: (dark) => (dark ? "rgba(243, 232, 255, 0.9)" : "rgba(147, 51, 234, 0.95)"),
    boneGlow: (dark) => (dark ? "#c084fc" : "#9333ea"),
    jointCore: (dark, isTip) => (dark ? (isTip ? "#faf5ff" : "#e9d5ff") : isTip ? "#7e22ce" : "#9333ea"),
    laserStroke: (dark) => (dark ? "rgba(233, 213, 255, 0.7)" : "rgba(168, 85, 247, 0.55)"),
    badgeBorder: "border-violet-500/30",
    badgeText: "text-violet-600 dark:text-violet-400",
    accentDot: "bg-violet-500",
  },
};

interface ScreenPoint {
  x: number;
  y: number;
  z: number;
  perspective: number;
  rawX: number;
  rawY: number;
  rawZ: number;
}

export function VolumetricHologramHand({
  signKey,
  signKhmer = "ជំរាបសួរ",
  signEnglish = "Hello",
  className = "",
  initialMode = "volumetric",
}: VolumetricHologramHandProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { isDark } = useTheme();

  // Hologram Color Theme & Render Mode State
  const [holoTheme, setHoloTheme] = useState<HologramTheme>("emerald");
  const [renderMode, setRenderMode] = useState<HologramRenderMode>(initialMode);
  const activeTheme = THEME_CONFIGS[holoTheme];

  // Auto-Orbit, Bloom, and Hovered Joint State
  const [isAutoOrbiting, setIsAutoOrbiting] = useState(true);
  const [isBloomEnabled, setIsBloomEnabled] = useState(true);
  const [hoveredJoint, setHoveredJoint] = useState<{
    idx: number;
    name: string;
    khmer: string;
    group: string;
    x: number;
    y: number;
    coords: string;
  } | null>(null);

  const transitionProgressRef = useRef(1.0);
  const resolvedKey = useMemo(
    () => resolveHologramSignKey(signKey, signEnglish, signKhmer),
    [signKey, signEnglish, signKhmer]
  );
  const lastSignKeyRef = useRef(resolvedKey);

  // Trigger pulse ripple on sign transition
  if (lastSignKeyRef.current !== resolvedKey) {
    lastSignKeyRef.current = resolvedKey;
    transitionProgressRef.current = 0.0;
  }

  // 3D Ambient Hologram Cyber Dust Particles
  const particlesRef = useRef(
    Array.from({ length: 34 }, () => ({
      x: 0.14 + Math.random() * 0.72,
      y: 0.08 + Math.random() * 0.82,
      z: (Math.random() - 0.5) * 0.25,
      speed: 0.001 + Math.random() * 0.0022,
      size: 1.0 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      driftX: Math.random() * 0.0008 - 0.0004,
    }))
  );

  // Fingertip motion trails history for tips [4, 8, 12, 16, 20]
  const tipTrailsRef = useRef<Record<number, Array<{ x: number; y: number }>>>({
    4: [],
    8: [],
    12: [],
    16: [],
    20: [],
  });

  // Target landmarks from normalized sign templates or dataset fallback
  const targetLandmarks = useMemo(() => {
    return (
      SIGN_TEMPLATES[resolvedKey] ||
      (datasetLandmarksRaw[resolvedKey as keyof typeof datasetLandmarksRaw] as Landmark[]) ||
      SIGN_TEMPLATES.hello
    );
  }, [resolvedKey]);

  // Animated interpolated skeletal points
  const currentPointsRef = useRef<Landmark[]>(
    targetLandmarks.map((p) => ({ ...p }))
  );

  // Latest projected screen points for mouse hover hit-testing
  const latestScreenPointsRef = useRef<ScreenPoint[]>([]);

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

  // Drag & Touch orbit tracking
  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const pinchDistRef = useRef<number | null>(null);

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

  // Quick camera angle preset
  const setCameraPreset = useCallback((yawDeg: number, pitchDeg: number) => {
    setIsAutoOrbiting(false);
    targetYawRef.current = (yawDeg * Math.PI) / 180;
    targetPitchRef.current = (pitchDeg * Math.PI) / 180;
  }, []);

  // Theme Cycling
  const cycleTheme = useCallback(() => {
    const themes: HologramTheme[] = ["emerald", "cyan", "amber", "violet"];
    setHoloTheme((prev) => {
      const idx = themes.indexOf(prev);
      return themes[(idx + 1) % themes.length];
    });
  }, []);

  // Render Mode Cycling (Volumetric -> Wireframe -> X-Ray)
  const cycleRenderMode = useCallback(() => {
    const modes: HologramRenderMode[] = ["volumetric", "wireframe", "xray"];
    setRenderMode((prev) => {
      const idx = modes.indexOf(prev);
      return modes[(idx + 1) % modes.length];
    });
  }, []);

  // Bloom toggle
  const toggleBloom = useCallback(() => setIsBloomEnabled((prev) => !prev), []);

  // Mouse wheel interaction: Smooth Spring Zoom & Spin
  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const zoomDelta = e.deltaY * -0.0012;
    targetZoomRef.current = Math.min(1.48, Math.max(0.68, targetZoomRef.current + zoomDelta));
    targetYawRef.current += e.deltaY * 0.001;
  }, []);

  // Mouse drag orbit & hover joint hit-test handlers
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || !canvasRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();

    if (isDraggingRef.current) {
      const dx = e.clientX - lastMousePosRef.current.x;
      const dy = e.clientY - lastMousePosRef.current.y;
      targetYawRef.current += dx * 0.009;
      targetPitchRef.current = Math.min(0.65, Math.max(-0.65, targetPitchRef.current + dy * 0.008));
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
      setHoveredJoint(null);
      return;
    }

    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseTiltRef.current = { x: nx, y: ny };

    // Hit-test nearest 3D landmark in canvas coordinates
    const canvas = canvasRef.current;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;

    const pts = latestScreenPointsRef.current;
    let bestIdx = -1;
    let bestDist = 22; // Hit radius in canvas px

    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      const d = Math.hypot(pt.x - cx, pt.y - cy);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }

    if (bestIdx !== -1 && pts[bestIdx]) {
      const meta = LANDMARK_NAMES[bestIdx] || {
        name: `JOINT_${bestIdx}`,
        khmer: `សន្លាក់ទី ${bestIdx}`,
        group: "Hand Joint",
      };
      const pt = pts[bestIdx];
      setHoveredJoint({
        idx: bestIdx,
        name: meta.name,
        khmer: meta.khmer,
        group: meta.group,
        x: pt.x / canvas.width,
        y: pt.y / canvas.height,
        coords: `(${pt.rawX.toFixed(2)}, ${pt.rawY.toFixed(2)}, ${pt.rawZ.toFixed(2)})`,
      });
    } else {
      setHoveredJoint((prev) => (prev !== null ? null : prev));
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
  }, []);

  const handleMouseLeave = useCallback(() => {
    isDraggingRef.current = false;
    mouseTiltRef.current = { x: 0, y: 0 };
    setHoveredJoint(null);
  }, []);

  // Touch support (1-finger orbit, 2-finger pinch zoom)
  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      isDraggingRef.current = true;
      lastMousePosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    } else if (e.touches.length === 2) {
      isDraggingRef.current = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchDistRef.current = Math.hypot(dx, dy);
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1 && isDraggingRef.current) {
      const dx = e.touches[0].clientX - lastMousePosRef.current.x;
      const dy = e.touches[0].clientY - lastMousePosRef.current.y;
      targetYawRef.current += dx * 0.009;
      targetPitchRef.current = Math.min(0.65, Math.max(-0.65, targetPitchRef.current + dy * 0.008));
      lastMousePosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    } else if (e.touches.length === 2 && pinchDistRef.current !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const delta = (dist - pinchDistRef.current) * 0.004;
      targetZoomRef.current = Math.min(1.48, Math.max(0.68, targetZoomRef.current + delta));
      pinchDistRef.current = dist;
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    isDraggingRef.current = false;
    pinchDistRef.current = null;
  }, []);

  // Page Scroll Parallax
  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const viewportCenter = window.innerHeight / 2;
      const elementCenter = rect.top + rect.height / 2;
      const dist = (elementCenter - viewportCenter) / window.innerHeight;
      targetParallaxRef.current = Math.max(-0.32, Math.min(0.32, dist * 0.4));
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // ── Main 60 FPS Depth-Sorted 3D Hologram Render Loop ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animId: number;
    let t = 0;
    let frameCount = 0;

    // Clear fingertip trails when sign changes
    tipTrailsRef.current = { 4: [], 8: [], 12: [], 16: [], 20: [] };

    const render = () => {
      t += 0.025;
      frameCount++;

      // Spring LERP physics with Auto-Orbit
      if (isAutoOrbiting && !isDraggingRef.current) {
        const autoSwayYaw = Math.sin(t * 0.65) * 0.28;
        const autoSwayPitch = Math.cos(t * 0.48) * 0.06;
        currentYawRef.current += (targetYawRef.current + autoSwayYaw - currentYawRef.current) * 0.06;
        currentPitchRef.current += (targetPitchRef.current + autoSwayPitch - currentPitchRef.current) * 0.06;
      } else {
        currentYawRef.current += (targetYawRef.current - currentYawRef.current) * 0.12;
        currentPitchRef.current += (targetPitchRef.current - currentPitchRef.current) * 0.12;
      }

      currentZoomRef.current += (targetZoomRef.current - currentZoomRef.current) * 0.1;
      scrollParallaxRef.current += (targetParallaxRef.current - scrollParallaxRef.current) * 0.08;

      // Update HUD stats once every 8 frames
      if (frameCount % 8 === 0) {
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
      const centerY = height / 2 - 22;
      const zoom = currentZoomRef.current;

      // ── 1. Clean Background & Ambient Radial Field ──
      const [c1, c2, c3] = activeTheme.ambientGrad(isDark);
      ctx.fillStyle = isDark ? "#030712" : "#f8fafc";
      ctx.fillRect(0, 0, width, height);

      const bgRadial = ctx.createRadialGradient(
        centerX,
        centerY + 15,
        15,
        centerX,
        centerY + 15,
        340 * zoom
      );
      bgRadial.addColorStop(0, c1);
      bgRadial.addColorStop(0.42, c2);
      bgRadial.addColorStop(1, c3);
      ctx.fillStyle = bgRadial;
      ctx.fillRect(0, 0, width, height);

      // Subtle holographic coordinate grid in background
      ctx.save();
      ctx.strokeStyle = activeTheme.dotColor(isDark, isDark ? 0.045 : 0.06);
      ctx.lineWidth = 1;
      const gridStep = 44;
      for (let gx = (centerX % gridStep); gx < width; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = (centerY % gridStep); gy < height; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }
      ctx.restore();

      // ── 2. 3D Holographic Emitter Base Pedestal & Volumetric Light Cone ──
      const emitterY = centerY + 178 * zoom;
      const emitterRx = 115 * zoom;
      const emitterRy = 22 * zoom;

      ctx.save();
      // Upward volumetric frustum cone from emitter dish to hand
      const coneGrad = ctx.createLinearGradient(centerX, emitterY, centerX, centerY - 140 * zoom);
      coneGrad.addColorStop(0, activeTheme.dotColor(isDark, isDark ? 0.22 : 0.16));
      coneGrad.addColorStop(0.45, activeTheme.dotColor(isDark, isDark ? 0.07 : 0.05));
      coneGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.beginPath();
      ctx.moveTo(centerX - emitterRx * 0.72, emitterY);
      ctx.lineTo(centerX - emitterRx * 1.45, centerY - 135 * zoom);
      ctx.lineTo(centerX + emitterRx * 1.45, centerY - 135 * zoom);
      ctx.lineTo(centerX + emitterRx * 0.72, emitterY);
      ctx.closePath();
      ctx.fillStyle = coneGrad;
      ctx.fill();

      // Concentric 3D perspective emitter rings
      [1.0, 0.72, 0.44].forEach((ringScale, rIdx) => {
        ctx.beginPath();
        ctx.ellipse(
          centerX,
          emitterY,
          emitterRx * ringScale,
          emitterRy * ringScale,
          0,
          0,
          Math.PI * 2
        );
        ctx.strokeStyle = activeTheme.dotColor(isDark, (0.42 - rIdx * 0.1) * (isDark ? 1 : 0.85));
        ctx.lineWidth = rIdx === 0 ? 1.6 : 1.0;
        if (rIdx === 1) {
          ctx.setLineDash([6, 6]);
          ctx.lineDashOffset = -t * 18;
        } else {
          ctx.setLineDash([]);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();

      // ── 3. Floating 3D Cyber Dust Particles ──
      ctx.save();
      const pScale = Math.min(width, height) * 0.88 * zoom;
      for (let pIdx = 0; pIdx < particlesRef.current.length; pIdx++) {
        const p = particlesRef.current[pIdx];
        p.y -= p.speed;
        p.x += Math.sin(t * 1.4 + p.phase) * 0.0006 + p.driftX;
        if (p.y < 0.06) {
          p.y = 0.94;
          p.x = 0.15 + Math.random() * 0.7;
        }
        const px = (p.x - 0.5) * pScale + centerX;
        const py = (p.y - 0.5) * pScale + centerY;
        const pAlpha = Math.sin(t * 2.1 + p.phase) * 0.2 + 0.32;
        ctx.fillStyle = activeTheme.dotColor(isDark, Math.max(0.06, pAlpha));
        ctx.beginPath();
        ctx.arc(px, py, p.size * zoom, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // ── 4. Smooth Landmark Physics & Multi-Axis 3D Gesture Choreography ──
      const curr = currentPointsRef.current;
      if (curr.length !== targetLandmarks.length) {
        currentPointsRef.current = targetLandmarks.map((p) => ({ ...p }));
      } else {
        for (let i = 0; i < curr.length; i++) {
          const target = targetLandmarks[i];

          let gestureX = 0;
          let gestureY = 0;
          let gestureZ = 0;

          if (resolvedKey === "hello") {
            const wave = Math.sin(t * 2.6);
            if (i === 0) {
              gestureX = wave * -0.01;
            } else if (i >= 1 && i <= 4) {
              gestureX = wave * 0.02 + Math.sin(t * 3.0) * 0.008;
              gestureZ = Math.cos(t * 2.6) * 0.015;
            } else if (i >= 5) {
              const fingerIdx = Math.floor((i - 5) / 4);
              const jointInFinger = (i - 5) % 4;
              const fingerPhase = fingerIdx * 0.22 + jointInFinger * 0.14;
              gestureX = Math.sin(t * 2.6 - fingerPhase) * (0.028 + jointInFinger * 0.009);
              gestureY = Math.cos(t * 2.6) * 0.009;
              gestureZ = Math.sin(t * 1.8 + fingerPhase) * 0.018;
            }
          } else if (resolvedKey === "thank_you") {
            const bowCycle = Math.sin(t * 2.1);
            gestureY = bowCycle * 0.026;
            gestureZ = Math.cos(t * 2.1) * -0.032;
            if (i >= 5) {
              const jointInFinger = (i - 5) % 4;
              gestureY += bowCycle * 0.011 * jointInFinger;
              gestureZ -= Math.max(0, bowCycle) * 0.012 * jointInFinger;
            }
          } else if (resolvedKey === "perfect") {
            const inquire = Math.sin(t * 2.3);
            gestureX = Math.cos(t * 1.8) * 0.015;
            gestureY = inquire * 0.015;
            if (i === 4 || i === 8) {
              // Subtle pinch pulse between thumb tip & index tip
              const pinch = Math.sin(t * 3.2) * 0.008;
              gestureY += i === 4 ? -pinch : pinch;
            }
          } else if (resolvedKey === "yes") {
            // Nodding fist flexion
            const nod = Math.sin(t * 2.8);
            if (i > 0) {
              const distFromWrist = Math.max(0.1, 0.84 - target.y);
              gestureY = nod * 0.09 * distFromWrist;
              gestureZ = Math.cos(t * 2.8) * -0.05 * distFromWrist;
            }
          } else if (resolvedKey === "no") {
            // Index (5..8) and Middle (9..12) snapping shut against Thumb (4)
            const snap = Math.abs(Math.sin(t * 3.6));
            if (i === 7 || i === 8 || i === 11 || i === 12) {
              gestureY = snap * 0.042;
              gestureZ = -snap * 0.02;
            } else if (i === 3 || i === 4) {
              gestureY = -snap * 0.025;
            }
          } else if (resolvedKey === "bye") {
            const waveFast = Math.sin(t * 3.8);
            if (i === 0) {
              gestureX = waveFast * -0.012;
            } else if (i >= 5) {
              const fingerIdx = Math.floor((i - 5) / 4);
              const jointInFinger = (i - 5) % 4;
              gestureX = waveFast * (0.042 + jointInFinger * 0.011 + fingerIdx * 0.004);
              gestureY = Math.abs(Math.sin(t * 3.8)) * 0.012;
            }
          } else if (resolvedKey === "love") {
            const pulse = Math.sin(t * 2.4) * 0.016;
            if (i >= 5 && i <= 8) {
              gestureY = pulse;
              gestureZ = Math.cos(t * 2.4) * 0.014;
            }
            if (i >= 17 && i <= 20) {
              gestureY = pulse * 0.75;
            }
            if (i >= 1 && i <= 4) {
              gestureX = Math.sin(t * 2.4) * -0.014;
            }
          } else if (resolvedKey === "sorry") {
            // Circular chest rub motion
            const circleX = Math.cos(t * 2.4) * 0.032;
            const circleY = Math.sin(t * 2.4) * 0.028;
            gestureX = circleX;
            gestureY = circleY;
            gestureZ = Math.sin(t * 2.4) * 0.015;
          } else if (resolvedKey === "help") {
            // Upward supportive lift
            const lift = Math.abs(Math.sin(t * 2.2));
            gestureY = -lift * 0.042;
            gestureZ = Math.cos(t * 2.2) * 0.016;
          } else if (resolvedKey === "water") {
            // Double tap of W-handshape
            const tap = Math.sin(t * 4.2);
            gestureZ = -Math.abs(tap) * 0.035;
            gestureY = Math.abs(tap) * 0.014;
          } else if (resolvedKey === "food") {
            // Double tap of bunched fingertips toward mouth
            const tap = Math.sin(t * 3.8);
            gestureZ = -Math.abs(tap) * 0.038;
            gestureY = -Math.abs(tap) * 0.018;
          } else if (resolvedKey === "understand") {
            // Index finger flicking upward
            const flick = Math.max(0, Math.sin(t * 2.6));
            if (i >= 6 && i <= 8) {
              gestureY = (1 - flick) * 0.065 * ((i - 5) / 3);
              gestureZ = -(1 - flick) * 0.03;
            }
          } else if (resolvedKey === "stop") {
            const firm = Math.sin(t * 1.8) * 0.01;
            gestureZ = -Math.abs(firm) * 0.025;
          }

          // Subtle organic micro-drift
          const microFloatX = Math.sin(t * 1.4 + i * 0.35) * 0.003;
          const microFloatY = Math.cos(t * 1.2 + i * 0.4) * 0.003;

          curr[i].x += (target.x + gestureX + microFloatX - curr[i].x) * 0.14;
          curr[i].y += (target.y + gestureY + microFloatY - curr[i].y) * 0.14;
          curr[i].z += (target.z + gestureZ - curr[i].z) * 0.14;
        }
      }

      // Combine cursor tilt, orbit rotation, page parallax, and zoom scale
      const totalYaw = currentYawRef.current + mouseTiltRef.current.x * 0.32;
      const totalPitch =
        currentPitchRef.current - mouseTiltRef.current.y * 0.32 + scrollParallaxRef.current;
      const scale = Math.min(width, height) * 0.9 * zoom;

      const cosY = Math.cos(totalYaw);
      const sinY = Math.sin(totalYaw);
      const cosX = Math.cos(totalPitch);
      const sinX = Math.sin(totalPitch);
      const focalLength = 2.8;

      const project3DPoint = (rx: number, ry: number, rz: number): ScreenPoint => {
        const x = rx - 0.5;
        const y = ry - 0.5;
        const z = rz || 0;

        // Rotate Y (Yaw)
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;

        // Rotate X (Pitch)
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        const perspective = focalLength / Math.max(0.8, focalLength + z2);
        return {
          x: x1 * scale * perspective + centerX,
          y: y2 * scale * perspective + centerY,
          z: z2,
          perspective,
          rawX: rx,
          rawY: ry,
          rawZ: rz,
        };
      };

      const screenPoints: ScreenPoint[] = curr.map((p) => project3DPoint(p.x, p.y, p.z));
      latestScreenPointsRef.current = screenPoints;

      // Record fingertip trail history (tips: 4, 8, 12, 16, 20)
      if (frameCount % 2 === 0 && screenPoints.length >= 21) {
        [4, 8, 12, 16, 20].forEach((tipIdx) => {
          const pt = screenPoints[tipIdx];
          if (!pt) return;
          const trail = tipTrailsRef.current[tipIdx] || [];
          trail.push({ x: pt.x, y: pt.y });
          if (trail.length > 12) trail.shift();
          tipTrailsRef.current[tipIdx] = trail;
        });
      }

      // ── 5. Anatomical 3D Cybernetic Wrist Cuff (Anchors Point 0 to Projector Field) ──
      if (screenPoints.length >= 21) {
        const wrist = screenPoints[0];
        const middleMcp = screenPoints[9];
        const dx = wrist.x - middleMcp.x;
        const dy = wrist.y - middleMcp.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;

        ctx.save();
        // Draw 3 cybernetic forearm cuff rings below wrist landmark 0
        [0.18, 0.38, 0.58].forEach((offsetFrac, cIdx) => {
          const cx = wrist.x + ux * (38 * zoom * offsetFrac);
          const cy = wrist.y + uy * (38 * zoom * offsetFrac);
          const cuffRadius = (22 - cIdx * 3.5) * zoom * wrist.perspective;

          ctx.beginPath();
          ctx.ellipse(
            cx,
            cy,
            cuffRadius,
            cuffRadius * 0.34,
            Math.atan2(ny, nx),
            0,
            Math.PI * 2
          );
          ctx.strokeStyle = activeTheme.dotColor(isDark, (0.45 - cIdx * 0.12));
          ctx.lineWidth = 1.4 - cIdx * 0.25;
          ctx.stroke();
        });
        ctx.restore();
      }

      // ── 6. 3D Subdivided Palm Mesh with Normal Shading ──
      if (screenPoints.length >= 21 && renderMode !== "wireframe") {
        ctx.save();
        for (const [i0, i1, i2] of PALM_TRIANGLES) {
          const p0 = screenPoints[i0];
          const p1 = screenPoints[i1];
          const p2 = screenPoints[i2];
          if (!p0 || !p1 || !p2) continue;

          // Compute 2D screen cross-product / normal Z component for directional 3D lighting
          const ax = p1.x - p0.x;
          const ay = p1.y - p0.y;
          const az = (p1.z - p0.z) * 260;
          const bx = p2.x - p0.x;
          const by = p2.y - p0.y;
          const bz = (p2.z - p0.z) * 260;

          const nz = ax * by - ay * bx;
          const nx = ay * bz - az * by;
          const ny = az * bx - ax * bz;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const lightIntensity = Math.abs(nz / nLen);

          const baseAlpha = renderMode === "xray" ? 0.08 : 0.16 + lightIntensity * 0.16;

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();

          ctx.fillStyle = activeTheme.beamColor(isDark, baseAlpha);
          ctx.fill();

          ctx.strokeStyle = activeTheme.dotColor(isDark, renderMode === "xray" ? 0.18 : 0.22);
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }

        // Palm perimeter glow
        ctx.beginPath();
        const firstPalm = screenPoints[PALM_PERIMETER[0]];
        ctx.moveTo(firstPalm.x, firstPalm.y);
        for (let i = 1; i < PALM_PERIMETER.length; i++) {
          const pt = screenPoints[PALM_PERIMETER[i]];
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.strokeStyle = activeTheme.boneColor(isDark);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      } else if (screenPoints.length >= 21 && renderMode === "wireframe") {
        // Wireframe palm triangulated lattice
        ctx.save();
        ctx.strokeStyle = activeTheme.boneColor(isDark);
        ctx.lineWidth = 1.1;
        for (const [i0, i1, i2] of PALM_TRIANGLES) {
          const p0 = screenPoints[i0];
          const p1 = screenPoints[i1];
          const p2 = screenPoints[i2];
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      }

      // ── 7. Fingertip Motion Ribbon Trails ──
      ctx.save();
      [4, 8, 12, 16, 20].forEach((tipIdx) => {
        const trail = tipTrailsRef.current[tipIdx];
        if (!trail || trail.length < 2) return;
        for (let i = 1; i < trail.length; i++) {
          const frac = i / trail.length;
          ctx.beginPath();
          ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
          ctx.lineTo(trail[i].x, trail[i].y);
          ctx.strokeStyle = activeTheme.dotColor(isDark, frac * 0.35);
          ctx.lineWidth = frac * 2.4 * zoom;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      });
      ctx.restore();

      // ── 8. True 3D Z-Depth Sorted Render Queue (Painter's Algorithm: Back-to-Front) ──
      // Collect all 20 bone segments and 21 joint spheres into a unified depth-sorted array
      type RenderPrimitive =
        | {
            kind: "segment";
            zDepth: number;
            chainIdx: number;
            segIdx: number;
            p1: ScreenPoint;
            p2: ScreenPoint;
          }
        | {
            kind: "joint";
            zDepth: number;
            jointIdx: number;
            pt: ScreenPoint;
          };

      const primitives: RenderPrimitive[] = [];

      FINGER_CHAINS.forEach((chain, chainIdx) => {
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = screenPoints[chain[i]];
          const p2 = screenPoints[chain[i + 1]];
          if (!p1 || !p2) continue;
          primitives.push({
            kind: "segment",
            zDepth: (p1.z + p2.z) * 0.5,
            chainIdx,
            segIdx: i,
            p1,
            p2,
          });
        }
      });

      screenPoints.forEach((pt, jointIdx) => {
        primitives.push({
          kind: "joint",
          // Slight bias (-0.004) so joints at the exact same Z sit neatly at capsule caps
          zDepth: pt.z - 0.004,
          jointIdx,
          pt,
        });
      });

      // Sort back-to-front: larger z2 is farther from camera, smaller (more negative) z2 is closer
      primitives.sort((a, b) => b.zDepth - a.zDepth);

      ctx.save();
      for (const item of primitives) {
        if (item.kind === "segment") {
          const { p1, p2, chainIdx, segIdx, zDepth } = item;
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy);
          if (len < 0.5) continue;

          // Depth atmospheric factor (closer = brighter, farther = slightly dimmed)
          const depthFactor = Math.max(0.55, Math.min(1.25, 1.0 - zDepth * 1.4));

          const nx = -dy / len;
          const ny = dx / len;

          const r1 = SEGMENT_RADIUS[chainIdx][segIdx] * zoom * p1.perspective;
          const r2 =
            (SEGMENT_RADIUS[chainIdx][segIdx + 1] !== undefined
              ? SEGMENT_RADIUS[chainIdx][segIdx + 1]
              : SEGMENT_RADIUS[chainIdx][segIdx] * 0.72) *
            zoom *
            p2.perspective;

          if (renderMode !== "wireframe") {
            // Draw tapered 3D capsule
            ctx.beginPath();
            ctx.moveTo(p1.x + nx * r1, p1.y + ny * r1);
            ctx.lineTo(p2.x + nx * r2, p2.y + ny * r2);
            ctx.arc(p2.x, p2.y, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
            ctx.lineTo(p1.x - nx * r1, p1.y - ny * r1);
            ctx.arc(p1.x, p1.y, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
            ctx.closePath();

            const midX = (p1.x + p2.x) * 0.5;
            const midY = (p1.y + p2.y) * 0.5;
            const gradR = Math.max(r1, r2);
            const segGrad = ctx.createLinearGradient(
              midX - nx * gradR,
              midY - ny * gradR,
              midX + nx * gradR,
              midY + ny * gradR
            );

            const alphaScale = (renderMode === "xray" ? 0.42 : 1.0) * depthFactor;
            segGrad.addColorStop(0, activeTheme.beamColor(isDark, 0.07 * alphaScale));
            segGrad.addColorStop(0.28, activeTheme.beamColor(isDark, 0.32 * alphaScale));
            segGrad.addColorStop(0.5, activeTheme.beamColor(isDark, 0.46 * alphaScale));
            segGrad.addColorStop(0.75, activeTheme.beamColor(isDark, 0.28 * alphaScale));
            segGrad.addColorStop(1, activeTheme.beamColor(isDark, 0.06 * alphaScale));

            ctx.fillStyle = segGrad;
            ctx.fill();

            // Rim outline
            ctx.strokeStyle = activeTheme.dotColor(isDark, 0.65 * depthFactor);
            ctx.lineWidth = isDark ? 1.0 : 1.15;
            ctx.stroke();

            // Anatomical phalanx contour ring at midpoint
            if (segIdx > 0) {
              const midR = (r1 + r2) * 0.48;
              ctx.beginPath();
              ctx.moveTo(midX - nx * midR * 0.7, midY - ny * midR * 0.7);
              ctx.lineTo(midX + nx * midR * 0.7, midY + ny * midR * 0.7);
              ctx.strokeStyle = activeTheme.dotColor(isDark, 0.28 * depthFactor);
              ctx.lineWidth = 0.9;
              ctx.stroke();
            }
          }

          // Internal neural bone filament + traveling synaptic pulse
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle =
            renderMode === "volumetric"
              ? activeTheme.dotColor(isDark, 0.45 * depthFactor)
              : activeTheme.boneColor(isDark);
          ctx.lineWidth = renderMode === "volumetric" ? 1.4 : 2.0;
          ctx.stroke();

          // Travelling neural impulse along the finger chain (0 -> 4)
          const pulsePos = ((t * 1.6 + chainIdx * 0.35) % 4.0) - segIdx;
          if (pulsePos >= 0 && pulsePos <= 1) {
            const px = p1.x + dx * pulsePos;
            const py = p1.y + dy * pulsePos;
            ctx.beginPath();
            ctx.arc(px, py, 2.8 * zoom * p1.perspective, 0, Math.PI * 2);
            ctx.fillStyle = activeTheme.jointCore(isDark, true);
            ctx.fill();
          }
        } else {
          // Render 3D Spherical Knuckle / Fingertip Joint
          const { pt, jointIdx, zDepth } = item;
          const isFingertip = [4, 8, 12, 16, 20].includes(jointIdx);
          const isHovered = hoveredJoint?.idx === jointIdx;
          const depthFactor = Math.max(0.55, Math.min(1.25, 1.0 - zDepth * 1.4));
          const radius = getJointRadius(jointIdx) * zoom * pt.perspective;

          if (renderMode !== "wireframe") {
            const jointGrad = ctx.createRadialGradient(
              pt.x - radius * 0.22,
              pt.y - radius * 0.22,
              0,
              pt.x,
              pt.y,
              radius
            );
            const alphaMult = (renderMode === "xray" ? 0.55 : 1.0) * depthFactor;
            jointGrad.addColorStop(0, activeTheme.beamColor(isDark, 0.56 * alphaMult));
            jointGrad.addColorStop(0.55, activeTheme.beamColor(isDark, 0.32 * alphaMult));
            jointGrad.addColorStop(1, activeTheme.beamColor(isDark, 0.08 * alphaMult));

            ctx.beginPath();
            ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
            ctx.fillStyle = jointGrad;
            ctx.fill();
          }

          // Joint ring outline
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, renderMode === "wireframe" ? radius * 0.65 : radius, 0, Math.PI * 2);
          ctx.strokeStyle = activeTheme.dotColor(isDark, 0.78 * depthFactor);
          ctx.lineWidth = isHovered ? 2.0 : 0.9;
          ctx.stroke();

          // Inner core node
          if (isFingertip || renderMode !== "volumetric" || isHovered) {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, radius * (isFingertip ? 0.42 : 0.28), 0, Math.PI * 2);
            ctx.fillStyle = activeTheme.jointCore(isDark, isFingertip || isHovered);
            ctx.fill();
          }

          // Fingertip sensor halo
          if (isFingertip) {
            ctx.beginPath();
            ctx.arc(
              pt.x,
              pt.y,
              radius * (0.78 + Math.sin(t * 3 + jointIdx) * 0.12),
              0,
              Math.PI * 2
            );
            ctx.strokeStyle = activeTheme.jointCore(isDark, true);
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }

          // Wireframe / X-Ray joint number labels or hovered joint reticle
          if (renderMode === "wireframe" || isHovered) {
            ctx.font = `bold ${Math.round(9 * zoom)}px monospace`;
            ctx.fillStyle = activeTheme.jointCore(isDark, true);
            ctx.fillText(`#${jointIdx}`, pt.x + radius + 3, pt.y + 3);
          }

          if (isHovered) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, radius + 7 * zoom, t * 2, t * 2 + Math.PI * 1.35);
            ctx.strokeStyle = activeTheme.jointCore(isDark, true);
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      ctx.restore();

      // ── 9. Sci-Fi Vertical Laser Scanline Sweep & Intersecting Flares ──
      ctx.save();
      const laserY = centerY + Math.sin(t * 1.25) * (155 * zoom);
      const laserHalfW = 240 * zoom;
      const laserGrad = ctx.createLinearGradient(
        centerX - laserHalfW,
        laserY,
        centerX + laserHalfW,
        laserY
      );
      laserGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
      laserGrad.addColorStop(0.15, activeTheme.dotColor(isDark, 0.16));
      laserGrad.addColorStop(0.5, activeTheme.dotColor(isDark, 0.88));
      laserGrad.addColorStop(0.85, activeTheme.dotColor(isDark, 0.16));
      laserGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.beginPath();
      ctx.moveTo(centerX - laserHalfW, laserY);
      ctx.lineTo(centerX + laserHalfW, laserY);
      ctx.strokeStyle = laserGrad;
      ctx.lineWidth = isDark ? 1.8 : 2.1;
      ctx.shadowColor = activeTheme.boneGlow(isDark);
      ctx.shadowBlur = isDark ? 12 : 6;
      ctx.stroke();

      screenPoints.forEach((pt) => {
        const dist = Math.abs(pt.y - laserY);
        if (dist < 15) {
          const intensity = 1 - dist / 15;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 10.5 * zoom * intensity, 0, Math.PI * 2);
          ctx.strokeStyle = activeTheme.jointCore(isDark, true);
          ctx.lineWidth = 1.5 * intensity;
          ctx.stroke();
        }
      });
      ctx.restore();

      // ── 10. Sign Transition Pulse Ripple ──
      if (transitionProgressRef.current < 1.0) {
        transitionProgressRef.current += 0.04;
        const rippleR = transitionProgressRef.current * 210 * zoom;
        const rippleAlpha = Math.max(0, (1.0 - transitionProgressRef.current) * 0.55);
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, rippleR, 0, Math.PI * 2);
        ctx.strokeStyle = activeTheme.dotColor(isDark, rippleAlpha);
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      }

      // ── 11. Bloom Overlay ──
      if (isBloomEnabled && isDark) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const bloomGrad = ctx.createRadialGradient(
          centerX,
          centerY - 25,
          5,
          centerX,
          centerY - 25,
          125 * zoom
        );
        bloomGrad.addColorStop(0, activeTheme.dotColor(true, 0.16));
        bloomGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = bloomGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY - 25, 125 * zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [
    targetLandmarks,
    isDark,
    holoTheme,
    activeTheme,
    resolvedKey,
    isAutoOrbiting,
    isBloomEnabled,
    renderMode,
    hoveredJoint?.idx,
  ]);

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onDoubleClick={handleReset}
      className={`relative w-full h-full flex items-center justify-center overflow-hidden select-none cursor-grab active:cursor-grabbing transition-colors duration-300 ${
        isDark ? "bg-[#030712]" : "bg-[#f8fafc]"
      } ${className}`}
      title="Drag / Touch: Rotate 360° | Scroll / Pinch: Zoom | Hover Joint: Inspect Landmark | Double-Click: Reset"
    >
      {/* Bloom Outer Glow Ring */}
      {isBloomEnabled && isDark && (
        <div
          className={`absolute inset-0 z-0 pointer-events-none rounded-2xl blur-[24px] opacity-40 animate-hologram-pulse ${
            holoTheme === "emerald"
              ? "bg-emerald-500/20"
              : holoTheme === "cyan"
              ? "bg-cyan-500/20"
              : holoTheme === "amber"
              ? "bg-amber-500/20"
              : "bg-violet-500/20"
          }`}
        />
      )}

      {/* 60 FPS Depth-Sorted 3D Hologram Canvas */}
      <canvas
        ref={canvasRef}
        width={680}
        height={440}
        className="relative z-10 w-full h-full object-contain pointer-events-none"
      />

      {/* Depth fog overlay */}
      <div className="absolute inset-0 z-11 pointer-events-none hand-depth-fog" />

      {/* Interactive Landmark Hover Tooltip */}
      {hoveredJoint && (
        <div
          style={{
            left: `${Math.min(82, Math.max(12, hoveredJoint.x * 100))}%`,
            top: `${Math.min(78, Math.max(14, hoveredJoint.y * 100 - 10))}%`,
          }}
          className="absolute z-30 -translate-x-1/2 -translate-y-full pointer-events-none px-2.5 py-1.5 rounded-lg border border-emerald-500/40 bg-slate-950/90 text-white backdrop-blur-md shadow-xl text-[10px] font-mono whitespace-nowrap"
        >
          <div className="flex items-center gap-1.5 font-bold text-emerald-400">
            <span>#{hoveredJoint.idx}</span>
            <span>{hoveredJoint.name}</span>
          </div>
          <div className="text-[10px] text-slate-200 font-sans font-semibold">
            {hoveredJoint.khmer} · <span className="text-slate-400">{hoveredJoint.group}</span>
          </div>
          <div className="text-[9px] text-slate-400">XYZ: {hoveredJoint.coords}</div>
        </div>
      )}

      {/* Top HUD Bar — bilingual status badge & telemetry controls without overlap */}
      <div className="absolute top-3 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div
          className={`pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-md transition-colors max-w-full ${
            isDark
              ? `bg-black/70 ${activeTheme.badgeBorder} ${activeTheme.badgeText}`
              : `bg-white/90 ${activeTheme.badgeBorder} ${activeTheme.badgeText} shadow-md`
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${activeTheme.accentDot} animate-pulse`}
          />
          <span className="font-mono text-[9px] sm:text-[10px] font-bold tracking-wider uppercase truncate">
            {signKhmer ? `${signKhmer} · ` : ""}
            {signEnglish.toUpperCase()}
          </span>
        </div>

        {/* Top-Right Telemetry & Control Strip */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 ml-auto">
        {/* Auto Orbit Toggle */}
        <button
          type="button"
          onClick={() => setIsAutoOrbiting((prev) => !prev)}
          className={`p-1.5 rounded-md border flex items-center gap-1 transition-all cursor-pointer ${
            isAutoOrbiting
              ? isDark
                ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/40"
                : "bg-emerald-50 border-emerald-300 text-emerald-700 shadow-xs hover:bg-emerald-100"
              : isDark
              ? "bg-black/60 hover:bg-black/80 border-slate-700 text-slate-400 hover:text-white"
              : "bg-white/85 hover:bg-white border-slate-200 text-slate-500 hover:text-slate-900 shadow-xs"
          }`}
          title={isAutoOrbiting ? "Pause 3D Auto-Orbit" : "Resume 3D Auto-Orbit"}
        >
          {isAutoOrbiting ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
        </button>

        {/* Render Mode Switcher (Volumetric / Wireframe / X-Ray) */}
        <button
          type="button"
          onClick={cycleRenderMode}
          className={`px-2 py-1.5 rounded-md border flex items-center gap-1 transition-all cursor-pointer ${
            isDark
              ? "bg-black/60 hover:bg-black/80 border-slate-700 text-slate-200 hover:text-white"
              : "bg-white/85 hover:bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-xs"
          }`}
          title="Switch 3D Render Mode (Volumetric / Wireframe / X-Ray)"
        >
          {renderMode === "volumetric" ? (
            <Layers className="w-3 h-3 text-emerald-400" />
          ) : renderMode === "wireframe" ? (
            <Compass className="w-3 h-3 text-cyan-400" />
          ) : (
            <Eye className="w-3 h-3 text-violet-400" />
          )}
          <span className="font-mono text-[9px] font-bold uppercase hidden md:inline">
            {renderMode}
          </span>
        </button>

        {/* Bloom Toggle */}
        <button
          type="button"
          onClick={toggleBloom}
          className={`p-1.5 rounded-md border flex items-center gap-1 transition-all cursor-pointer ${
            isBloomEnabled
              ? isDark
                ? "bg-violet-500/20 border-violet-500/50 text-violet-300 hover:bg-violet-500/40"
                : "bg-violet-50 border-violet-300 text-violet-700 shadow-xs hover:bg-violet-100"
              : isDark
              ? "bg-black/60 hover:bg-black/80 border-slate-700 text-slate-400 hover:text-white"
              : "bg-white/85 hover:bg-white border-slate-200 text-slate-500 hover:text-slate-900 shadow-xs"
          }`}
          title={isBloomEnabled ? "Disable Bloom Glow" : "Enable Bloom Glow"}
        >
          <Zap
            className={`w-3 h-3 ${
              isBloomEnabled ? "text-yellow-400 animate-pulse" : "text-slate-400"
            }`}
          />
        </button>

        {/* Hologram Color Theme Switcher */}
        <button
          type="button"
          onClick={cycleTheme}
          className={`px-2 py-1.5 rounded-md border flex items-center gap-1.5 transition-all cursor-pointer ${
            isDark
              ? "bg-black/60 hover:bg-black/80 border-slate-700 text-slate-200 hover:text-white"
              : "bg-white/85 hover:bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-xs"
          }`}
          title="Switch Hologram Color (Emerald / Cyan / Amber / Violet)"
        >
          <span className={`w-2 h-2 rounded-full ${activeTheme.accentDot} shadow-sm`} />
          <span className="font-mono text-[9px] font-bold uppercase hidden sm:inline">
            {activeTheme.label}
          </span>
        </button>

        {/* Camera Angle Presets (Front / Side) */}
        <div className="hidden lg:flex items-center rounded-md border overflow-hidden border-slate-700/70 bg-black/50 text-[9px] font-mono">
          <button
            type="button"
            onClick={() => setCameraPreset(0, 0)}
            className="px-1.5 py-1 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Front View (0°)"
          >
            FRONT
          </button>
          <button
            type="button"
            onClick={() => setCameraPreset(55, 10)}
            className="px-1.5 py-1 text-slate-300 hover:text-white hover:bg-white/10 border-l border-slate-700/70 transition-colors cursor-pointer"
            title="3D Side Depth View (55°)"
          >
            SIDE
          </button>
        </div>

        {/* Telemetry Readout */}
        <div
          className={`font-mono text-[9px] px-2.5 py-1.5 rounded-md border backdrop-blur-sm pointer-events-none leading-tight transition-colors hidden sm:block ${
            isDark
              ? "bg-black/60 border-emerald-500/20 text-emerald-400/80"
              : "bg-white/85 border-slate-200/90 text-emerald-800 shadow-xs"
          }`}
        >
          <div className="flex items-center gap-1">
            <ZoomIn className="w-2.5 h-2.5" />
            <span>{hudStats.zoom}</span>
            <span className="opacity-50">|</span>
            <span>{hudStats.angle}</span>
          </div>
          <div
            className={
              isDark ? "text-emerald-300 font-semibold" : "text-emerald-700 font-semibold"
            }
          >
            21-PT DEPTH
          </div>
        </div>

        {/* Quick Reset Recenter Button */}
        <button
          type="button"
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
      </div>

      {/* Corner HUD Crosshairs */}
      <div
        className={`absolute top-2.5 left-2.5 w-4 h-4 border-t-2 border-l-2 pointer-events-none ${
          isDark ? "border-emerald-500/60" : "border-emerald-600/70"
        }`}
      />
      <div
        className={`absolute top-2.5 right-2.5 w-4 h-4 border-t-2 border-r-2 pointer-events-none ${
          isDark ? "border-emerald-500/60" : "border-emerald-600/70"
        }`}
      />
      <div
        className={`absolute bottom-2.5 left-2.5 w-4 h-4 border-b-2 border-l-2 pointer-events-none ${
          isDark ? "border-emerald-500/60" : "border-emerald-600/70"
        }`}
      />
      <div
        className={`absolute bottom-2.5 right-2.5 w-4 h-4 border-b-2 border-r-2 pointer-events-none ${
          isDark ? "border-emerald-500/60" : "border-emerald-600/70"
        }`}
      />
    </div>
  );
}
