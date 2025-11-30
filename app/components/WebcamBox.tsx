"use client";
import React, { useEffect, useRef } from "react";
import { Holistic } from "@mediapipe/holistic"; // in runtime we load via CDN injection below
import { estimateIPDpx } from "../lib/detection";

export default function WebcamBox({ onStreamReady }: { onStreamReady: (v: HTMLVideoElement | null) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const holisticRef = useRef<any>(null);

  useEffect(() => {
    let mounted = true;
    async function setup() {
      try {
        // inject MediaPipe Holistic if not available
        if ((window as any).Holistic === undefined) {
          await new Promise<void>((resolve) => {
            const s = document.createElement("script");
            s.src = "https://cdn.jsdelivr.net/npm/@mediapipe/holistic/holistic.js";
            s.onload = () => resolve();
            document.head.appendChild(s);
          });
        }
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
        if (!mounted) return;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        // create holistic using the global
        const holistic = new (window as any).Holistic({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`
        });
        holistic.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });

        holistic.onResults((results: any) => {
          // publish detection helper on window for page logic (estimateDistance etc.)
          (window as any).__detection = (window as any).__detection || {};
          (window as any).__detection.latest = results;
          // compute IPD px if face present
          if (results.faceLandmarks && results.faceLandmarks.length) {
            const ipdPx = estimateIPDpx(results.faceLandmarks, videoRef.current!);
            (window as any).__detection.estimateDistance = () => {
              // formula uses real IPD and focal heuristic; return meters
              const focalPx = 700;
              const realIpd = 0.063;
              return (focalPx * realIpd) / (ipdPx || 1);
            };
          }
        });

        // camera frame loop: send frames to holistic
        async function feedLoop() {
          if (!mounted) return;
          try {
            if (videoRef.current && videoRef.current.readyState >= 2) {
              await holistic.send({ image: videoRef.current });
            }
          } catch (e) {
            // ignore frame errors
          }
          requestAnimationFrame(feedLoop);
        }
        holisticRef.current = holistic;
        feedLoop();
        onStreamReady(videoRef.current);
      } catch (e) {
        console.error("WebcamBox error", e);
        onStreamReady(null);
      }
    }
    setup();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="preview-box">
      <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
    </div>
  );
}
