// Basic utilities to estimate distance from IPD (using heuristic focal length), and compute pixel letter height
export function estimateDistanceFromIPD(ipdPx: number) {
  const focalPx = 700; // heuristic focal length in pixels
  const realIpdM = 0.063; // 63mm
  if (!ipdPx || ipdPx < 2) return 3.0;
  const d = (focalPx * realIpdM) / ipdPx;
  return Math.max(0.3, Math.min(10, d));
}

export function computeLetterPixelHeight(letterHeightMeters: number, pxPerMeter: number) {
  return Math.max(10, Math.round(letterHeightMeters * pxPerMeter));
}
