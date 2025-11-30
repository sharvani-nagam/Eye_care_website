"use client";
import { useEffect, useRef, useState } from "react";
import WebcamBox from "../../components/WebcamBox";
import SnellenChart from "../../components/SnellenChart";
import GestureSelector from "../../components/GestureSelector";
import { estimateIPDpx, HEAD_IPD_M } from "../../lib/detection";
import { SNELLEN_LINES, visualAngleToLetterSizePx } from "../../lib/snellen";

export default function ThreeMeterTest() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [phase, setPhase] = useState<"calibrate"|"practice"|"testing"|"result">("calibrate");
  const [distance, setDistance] = useState<number | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [currentLetterIndex, setCurrentLetterIndex] = useState(0);
  const [highlightedLetterIndex, setHighlightedLetterIndex] = useState(0);
  const [responses, setResponses] = useState<any[]>([]);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    if (phase === "testing") startLine();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, lineIndex]);

  async function onStreamReady(videoEl: HTMLVideoElement | null) {
    videoRef.current = videoEl;
    if (!videoEl) return;
    // perform calibration loop: capture IPD & compute distance reliably for 2s of stable frames
    let stableCount = 0; const target = 3.0;
    const tol = 0.3;
    const maxAttempts = 600;
    let attempts = 0;
    while (attempts < maxAttempts && stableCount < 40) {
      attempts++;
      // compute distance using library (uses face landmarks from MediaPipe inside component)
      const d = await (window as any).__detection?.estimateDistance?.();
      if (d && Math.abs(d - target) <= tol) { stableCount++; }
      else stableCount = 0;
      if (stableCount >= 40) { setDistance(d); setPhase("practice"); break; }
      await new Promise(res => setTimeout(res, 100));
    }
    if (stableCount < 40) {
      // fallback: allow user to continue with approximate distance
      setDistance(2.8);
      setPhase("practice");
    }
  }

  async function startLine() {
    setCurrentLetterIndex(0);
    setHighlightedLetterIndex(0);
  }

  function onNodDetected() {
    setPhase("testing");
  }

  function onGestureSelect(letter: string) {
    const line = SNELLEN_LINES[lineIndex];
    const correct = line.letters[currentLetterIndex] === letter;
    setResponses(prev => [...prev, {
      line: lineIndex, shown: line.letters[currentLetterIndex], selected: letter, correct
    }]);
    if (!correct) {
      finishTest();
      return;
    }
    // advance to next letter in same line
    if (currentLetterIndex < SNELLEN_LINES[lineIndex].letters.length - 1) {
      setCurrentLetterIndex(i => i + 1);
      setHighlightedLetterIndex(i => i + 1);
    } else {
      // next line
      if (lineIndex < SNELLEN_LINES.length - 1) {
        setLineIndex(i => i + 1);
      } else {
        finishTest();
      }
    }
  }

  function finishTest() {
    // compute approximate acuity: deepest full correct line
    let deepest = -1;
    const correctByLine = new Map<number, number>();
    responses.forEach(r => {
      if (r.correct) correctByLine.set(r.line, (correctByLine.get(r.line) || 0) + 1);
    });
    for (let i=0;i<SNELLEN_LINES.length;i++){
      const need = SNELLEN_LINES[i].letters.length;
      if ((correctByLine.get(i) || 0) === need) deepest = i;
    }
    const acuity = deepest >= 0 ? SNELLEN_LINES[deepest].acuity : "Below measurable";
    setResult(`Approx. visual acuity: ${acuity}`);
    setPhase("result");
  }

  return (
    <main className="min-h-screen p-6">
      <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 card p-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-[--eyegreen]">3m Gesture Test</h2>
            <div className="text-sm text-slate-600">Distance: {distance ? distance.toFixed(2)+" m" : "—"}</div>
          </div>

          <div className="mt-6">
            <SnellenChart
              line={lineIndex}
              highlightIndex={currentLetterIndex}
              distanceMeters={distance || 3}
            />
          </div>
          
          <div className="mt-6">
            {phase === "practice" && (
              <>
                <p className="text-slate-600">Practice: Nod if you can see the highlighted letter</p>
                <div className="mt-3"><button onClick={onNodDetected} className="green-btn">I can see (simulate nod)</button></div>
              </>
            )}
            {phase === "testing" && (
              <p className="text-slate-600">Point and hover over the highlighted letter in the line to answer.</p>
            )}
            {phase === "result" && result && (
              <div className="mt-6 text-lg font-semibold text-emerald-700">{result}</div>
            )}
          </div>
        </div>

        <aside className="card p-4">
          <h4 className="font-semibold">Live Preview</h4>
          <div className="mt-3">
            <WebcamBox onStreamReady={onStreamReady} />
          </div>
          <div className="mt-4">
            <GestureSelector videoRef={videoRef} onSelect={onGestureSelect} />
          </div>
        </aside>
      </div>
    </main>
  );
}
