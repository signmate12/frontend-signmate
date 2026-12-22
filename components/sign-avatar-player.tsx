"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HAND_CONNECTIONS } from "@/lib/camera";
import {
  buildFingerspellAvatarSequence,
  interpolateSignSequences,
  type LandmarkFrame,
} from "@/lib/avatar-interpolator";

export interface AvatarSegment {
  label: string;
  textEn: string;
  textKh: string;
  frames?: LandmarkFrame[];
  isFingerspelled?: boolean;
}

export interface SignAvatarPlayerProps {
  segments: AvatarSegment[];
  transitionFrames?: number;
  fps?: number;
}

export function SignAvatarPlayer({
  segments,
  transitionFrames = 6,
  fps = 24,
}: SignAvatarPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [frameIdx, setFrameIdx] = useState(0);

  const timeline = useMemo(() => {
    const sequences = segments.map((seg) =>
      seg.frames && seg.frames.length > 0 ? seg.frames : buildFingerspellAvatarSequence(seg.label),
    );
    return interpolateSignSequences(sequences, transitionFrames);
  }, [segments, transitionFrames]);

  useEffect(() => {
    setFrameIdx(0);
  }, [timeline]);

  useEffect(() => {
    if (!playing || timeline.length <= 1) return;
    const interval = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % timeline.length);
    }, Math.max(16, Math.round(1000 / fps)));
    return () => window.clearInterval(interval);
  }, [playing, timeline.length, fps]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const frame = timeline[frameIdx];
    if (!frame || frame.length < 42) return;

    const drawHand = (offset: number, color: string) => {
      const hasPoints = frame
        .slice(offset, offset + 21)
        .some((pt) => Math.abs(pt[0]) + Math.abs(pt[1]) > 1e-3);
      if (!hasPoints) return;

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (const [a, b] of HAND_CONNECTIONS) {
        const p1 = frame[offset + a];
        const p2 = frame[offset + b];
        if (!p1 || !p2) continue;
        ctx.beginPath();
        ctx.moveTo(p1[0] * canvas.width, p1[1] * canvas.height);
        ctx.lineTo(p2[0] * canvas.width, p2[1] * canvas.height);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      for (let j = 0; j < 21; j++) {
        const pt = frame[offset + j];
        if (!pt) continue;
        ctx.beginPath();
        ctx.arc(pt[0] * canvas.width, pt[1] * canvas.height, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    drawHand(0, "#38bdf8");
    drawHand(21, "#34d399");
  }, [timeline, frameIdx]);

  return (
    <div
      data-testid="sign-avatar-player"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Smooth KSL Skeleton Avatar ({timeline.length} interpolated frames)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setPlaying((p) => !p)}
            className="h-7 px-2 text-xs gap-1 cursor-pointer"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {playing ? "Pause" : "Play"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setFrameIdx(0)}
            className="h-7 px-2 text-xs cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </Button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={360}
        height={220}
        className="w-full h-48 rounded-xl bg-slate-900 border border-slate-800"
      />

      <div className="flex flex-wrap gap-1.5">
        {segments.map((seg, idx) => (
          <Badge
            key={`${seg.label}-${idx}`}
            variant="outline"
            className={
              seg.isFingerspelled
                ? "border-amber-500/40 text-amber-300 text-[10px]"
                : "border-emerald-500/40 text-emerald-300 text-[10px]"
            }
          >
            {seg.textKh} ({seg.textEn}){seg.isFingerspelled ? " · Fingerspelled" : ""}
          </Badge>
        ))}
      </div>
    </div>
  );
}
