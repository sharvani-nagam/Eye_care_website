'use client';
import { useState } from 'react';

export default function VoiceTest({ expected, onResult }: any) {
  const [listening, setListening] = useState(false);
  const [text, setText] = useState('');

  async function listen() {
    setListening(true);
    setText('');
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) { alert('SpeechRecognition not supported in this browser'); setListening(false); return; }
    const rec = new SpeechRecognition();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    rec.onresult = (e: any) => {
      const t = e.results[0][0].transcript.trim();
      setText(t);
      setListening(false);
      onResult(t);
    };
    rec.onerror = ()=> { setListening(false); onResult(''); };
    try { rec.start(); } catch(e) { setListening(false); onResult(''); }
  }

  return (
    <div className="mt-6 text-center">
      <button className="px-6 py-2 bg-eyegreen rounded text-white" onClick={listen}>{listening ? 'Listening...' : 'Speak the Letter'}</button>
      {text && <div className="mt-3 text-lg">You said: <span className="font-semibold">{text}</span></div>}
      <div className="mt-2 text-sm text-slate-300">Expected: <strong>{expected}</strong></div>
    </div>
  );
}
