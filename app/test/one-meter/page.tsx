"use client";
import { useState } from "react";
import SnellenChart from "../../components/SnellenChart";
import VoiceTest from "../../components/VoiceTest";
import { SNELLEN_LINES } from "../../lib/snellen";

export default function OneMeter() {
  const [lineIndex, setLineIndex] = useState(0);
  const [result, setResult] = useState<string | null>(null);

  async function onVoiceResult(text: string | null) {
    if (!text) { setResult("No response"); return; }
    const expected = SNELLEN_LINES[lineIndex].letters[0];
    const spoken = text.trim().toUpperCase()[0];
    const correct = spoken === expected[0];
    if (!correct) {
      setResult(`Vision up to line ${lineIndex + 1}`);
    } else {
      if (lineIndex < SNELLEN_LINES.length - 1) setLineIndex(i => i + 1);
      else setResult("Perfect Vision");
    }
  }

  return (
    <main className="min-h-screen p-6">
      <div className="max-w-4xl mx-auto card p-6">
        <h2 className="text-xl font-semibold text-[--eyegreen]">1m Voice Test</h2>
        <div className="mt-6">
          <SnellenChart line={lineIndex} distanceMeters={1} highlightIndex={0} />
        </div>
        <div className="mt-6">
          <VoiceTest onResult={onVoiceResult} />
        </div>
        {result && <div className="mt-6 text-lg font-semibold text-emerald-700">{result}</div>}
      </div>
    </main>
  );
}
