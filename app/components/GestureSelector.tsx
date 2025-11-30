"use client";
import { useEffect, useRef, useState, RefObject } from "react";

type GestureSelectorProps = {
  videoRef?: RefObject<HTMLVideoElement | null>;
  onSelect: (letter: string) => void;
};

export default function GestureSelector({ videoRef, onSelect }: GestureSelectorProps) {
  const [hovering, setHovering] = useState(false);
  const timerRef = useRef<number | null>(null);
  const lastBoxRef = useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;
    function loop() {
      if (!mounted) return;
      try {
        const det = (window as any).__detection?.latest;
        if (det && det.rightHandLandmarks && det.rightHandLandmarks.length) {
          const idx = det.rightHandLandmarks[8];
          const video = videoRef?.current;
          if (video) {
            const vw = video.videoWidth || video.clientWidth;
            const vh = video.videoHeight || video.clientHeight;
            const x = idx.x * vw;
            const y = idx.y * vh;

            const containers = document.querySelectorAll("[data-snellen-box]");
            let hitIndex: number | null = null;
            containers.forEach((el, i) => {
              const r = el.getBoundingClientRect();
              if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) hitIndex = i;
            });

            if (hitIndex !== null) {
              if (lastBoxRef.current === hitIndex) {
                if (!timerRef.current) {
                  timerRef.current = window.setTimeout(() => {
                    const el = containers[hitIndex!] as HTMLElement;
                    const letter = el.dataset.letter || el.textContent || "";
                    onSelect(letter.trim());
                    clearHover();
                  }, 700);
                }
              } else {
                clearHover();
                lastBoxRef.current = hitIndex;
                timerRef.current = window.setTimeout(() => {
                  const el = containers[hitIndex!] as HTMLElement;
                  const letter = el.dataset.letter || el.textContent || "";
                  onSelect(letter.trim());
                  clearHover();
                }, 700);
              }
            } else {
              clearHover();
            }
          }
        } else {
          clearHover();
        }
      } catch (e) {
        // ignore
      }
      requestAnimationFrame(loop);
    }

    function clearHover() {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      lastBoxRef.current = null;
      setHovering(false);
    }

    loop();
    return () => {
      mounted = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [videoRef, onSelect]);

  return null;
}