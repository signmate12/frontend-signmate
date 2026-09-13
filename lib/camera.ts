export type DetectedHand = {
  handedness: string;
  landmarks: Array<{ x: number; y: number; z: number }>;
};

const FRAME_WINDOW = 30;
const FEATURES_PER_HAND = 63;

function flattenHand(hand: DetectedHand | undefined): number[] {
  if (!hand) return Array(FEATURES_PER_HAND).fill(0);
  return hand.landmarks.flatMap(({ x, y, z }) => [x, y, z]);
}

export function buildPredictionSequence(hands: DetectedHand[]): number[][][] {
  const left = hands.find((hand) => hand.handedness.toLowerCase() === "left");
  const right = hands.find((hand) => hand.handedness.toLowerCase() === "right");
  const values = [...flattenHand(left), ...flattenHand(right)];
  const frame = Array.from({ length: values.length / 3 }, (_, index) => values.slice(index * 3, index * 3 + 3));
  return Array.from({ length: FRAME_WINDOW }, () => frame.map((point) => [...point]));
}
