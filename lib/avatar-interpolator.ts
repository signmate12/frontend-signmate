/**
 * Smooth landmark transition interpolator for Text-to-Sign Avatar playback (Phase 7).
 * Eliminates hard cuts between consecutive 30-frame sign sequences using cubic smoothstep
 * interpolation across `transitionFrames` (default 6) frames.
 */

export type LandmarkFrame = number[][]; // (42, 3)

function smoothstep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * Interpolate linearly/cubically between two (42, 3) landmark frames.
 */
export function interpolateFrame(
  fromFrame: LandmarkFrame,
  toFrame: LandmarkFrame,
  alpha: number,
): LandmarkFrame {
  const s = smoothstep(alpha);
  const numJoints = Math.max(fromFrame.length, toFrame.length);
  const out: LandmarkFrame = new Array(numJoints);
  for (let j = 0; j < numJoints; j++) {
    const a = fromFrame[j] || [0, 0, 0];
    const b = toFrame[j] || [0, 0, 0];
    out[j] = [
      a[0] + (b[0] - a[0]) * s,
      a[1] + (b[1] - a[1]) * s,
      a[2] + (b[2] - a[2]) * s,
    ];
  }
  return out;
}

/**
 * Stitch multiple sign landmark clips together with smooth cubic transition bridges.
 */
export function interpolateSignSequences(
  sequences: LandmarkFrame[][],
  transitionFrames = 6,
): LandmarkFrame[] {
  const valid = sequences.filter((seq) => Array.isArray(seq) && seq.length > 0);
  if (valid.length === 0) return [];
  const bridgeLen = Math.max(0, Math.min(12, Math.round(transitionFrames)));

  const timeline: LandmarkFrame[] = [];
  for (let s = 0; s < valid.length; s++) {
    const current = valid[s];
    if (s > 0 && bridgeLen > 0) {
      const prevEnd = timeline[timeline.length - 1];
      const nextStart = current[0];
      for (let step = 1; step <= bridgeLen; step++) {
        const alpha = step / (bridgeLen + 1);
        timeline.push(interpolateFrame(prevEnd, nextStart, alpha));
      }
    }
    for (let f = 0; f < current.length; f++) {
      timeline.push(current[f]);
    }
  }
  return timeline;
}

/**
 * Build a deterministic procedural (30, 42, 3) hand pose preview for a fingerspelled character
 * when no recorded video clip exists for an unseen name or proper noun.
 */
export function buildFingerspellAvatarSequence(label: string): LandmarkFrame[] {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash * 31 + label.charCodeAt(i)) % 997;
  }
  const frames: LandmarkFrame[] = [];
  for (let t = 0; t < 30; t++) {
    const wave = Math.sin((t / 29) * Math.PI) * 0.025;
    const frame: LandmarkFrame = [];
    for (let j = 0; j < 21; j++) {
      frame.push([0, 0, 0]);
    }
    for (let j = 0; j < 21; j++) {
      const angle = ((hash + j * 17) % 360) * (Math.PI / 180);
      const radius = j === 0 ? 0 : 0.04 + (j % 4) * 0.035;
      const x = 0.5 + Math.cos(angle) * radius * 0.6;
      const y = 0.62 - radius + wave;
      frame.push([Number(x.toFixed(4)), Number(y.toFixed(4)), 0]);
    }
    frames.push(frame);
  }
  return frames;
}
