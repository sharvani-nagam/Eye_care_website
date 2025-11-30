export async function startSpeechRecognition(): Promise<string | null> {
  return new Promise((resolve) => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { resolve(null); return; }
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    const timer = setTimeout(() => { try { rec.abort(); } catch {} resolve(null); }, 6000);
    rec.onresult = (e: any) => {
      clearTimeout(timer);
      resolve(e.results[0][0].transcript);
    };
    rec.onerror = () => { clearTimeout(timer); resolve(null); };
    try { rec.start(); } catch { clearTimeout(timer); resolve(null); }
  });
}
