export type VisualLine = { letters: string[], baseScale?: number, fontScale?: number, acuity: string };

export const SNELLEN_LINES: VisualLine[] = [
  { letters: ["E"], baseScale: 6.5, fontScale: 4.2, acuity: "6/60" },
  { letters: ["F","P"], baseScale: 4.2, fontScale: 2.8, acuity: "6/36" },
  { letters: ["T","O","Z"], baseScale: 3.0, fontScale: 2.0, acuity: "6/24" },
  { letters: ["L","P","E","D"], baseScale: 2.2, fontScale: 1.5, acuity: "6/18" },
  { letters: ["C","F","D","E"], baseScale: 1.6, fontScale: 1.1, acuity: "6/12" },
  { letters: ["F","E","L","O","P"], baseScale: 1.2, fontScale: 0.9, acuity: "6/9" },
  { letters: ["D","E","F","P","O","T"], baseScale: 0.95, fontScale: 0.7, acuity: "6/6" },
  { letters: ["A","B","C","D","E","F","G"], baseScale: 0.7, fontScale: 0.5, acuity: "6/4.8" },
];

// convert visual angle (approx) to px size for a given screen / distance: we used an approach inside SnellenChart.
// Helper retained in case needed.
export function visualAngleToLetterSizePx(distanceMeters: number, arcminutes = 5, pxPerMeter = 3780) {
  // pxPerMeter is screens' pixels per meter; 3780 ~ 96 DPI, adjust in SnellenChart via calibration.
  const thetaDeg = arcminutes / 60;
  const thetaRad = thetaDeg * Math.PI / 180;
  const heightMeters = 2 * distanceMeters * Math.tan(thetaRad / 2);
  return Math.round(heightMeters * pxPerMeter);
}
