import React from "react";
import { SNELLEN_LINES, VisualLine } from "../lib/snellen";

export default function SnellenChart({
  line,
  highlightIndex = 0,
  distanceMeters = 3
}: {
  line: number;
  highlightIndex?: number;
  distanceMeters?: number;
}) {
  const current: VisualLine = SNELLEN_LINES[line];
  // compute px size from visual angle: standard Snellen uses 5 arcminutes per detail element —
  // approximate letter height H = 2 * distance * tan(theta/2). We convert an arcminute requirement:
  // theta = 5 arcminutes = 5/60 degrees = ~0.083333 deg; convert to radians.
  const thetaRad = (5 / 60) * (Math.PI / 180);
  const letterHeightMeters = 2 * distanceMeters * Math.tan(thetaRad / 2);
  // mapping: choose a baseline scaling to produce pixel sizes reasonable on screen; we calibrate using 96 DPI ~ 0.000264583 m per px
  const mPerPx = 0.000264583; // approx meter per px at 96dpi — heuristic
  const pxSize = Math.max(16, Math.round(letterHeightMeters / mPerPx));
  // use current.fontScale multiplier to increase larger lines
  const fontPx = current.fontScale ? Math.round(pxSize * current.fontScale) : Math.round(pxSize * (current.baseScale || 1));

  return (
    <div className="flex flex-col items-center">
      <div className="bg-white rounded-xl p-6">
        <div className="flex gap-4 justify-center">
          {current.letters.map((L, idx) => (
            <div
              key={idx}
              className={`px-4 py-2 ${idx === highlightIndex ? "letter-current" : ""}`}
              style={{ fontSize: idx === highlightIndex ? fontPx : Math.round(fontPx * 0.8), width: 72, textAlign: "center" }}
            >
              <span className={idx === highlightIndex ? "text-[--eyegreen] font-bold" : "text-slate-700"}>{L}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
