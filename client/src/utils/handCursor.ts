export interface NormalizedPoint {
  x: number;
  y: number;
}

/** Map MediaPipe index tip to screen cursor (mirrored X). */
export function indexTipToCursor(tip: NormalizedPoint | undefined): NormalizedPoint | null {
  if (!tip) return null;
  return { x: 1 - tip.x, y: tip.y };
}

export function hasHand(landmarkCount: number): boolean {
  return landmarkCount > 0;
}
