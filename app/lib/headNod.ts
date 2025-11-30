export function createHeadNodDetector() {
  let history: { y: number, t: number }[] = [];
  const windowMs = 1400;
  return {
    update(noseY: number) {
      const now = Date.now();
      history.push({ y: noseY, t: now });
      history = history.filter(h => now - h.t <= windowMs);
      if (history.length < 6) return { type: 'none' };
      const ys = history.map(h => h.y);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      if ((maxY - minY) > 8) {
        history = []; // reset after detection
        return { type: 'yes' };
      }
      return { type: 'none' };
    }
  };
}
