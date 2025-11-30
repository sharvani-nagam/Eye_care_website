// lightweight wrapper that loads MediaPipe Holistic and runs detection on video frames.
// exports: initHolistic(video, onResult) -> Promise<holisticInstance>
export type HolisticResult = {
  faceLandmarks?: any;
  ipdPx?: number | null;
  noseY?: number | null;
  handIndex?: {x:number,y:number} | null;
};

export async function initHolistic(video: HTMLVideoElement, callback: (res: HolisticResult)=>void) {
  // dynamic load of holistic + camera utils
  if (!(window as any).Holistic) {
    await new Promise<void>((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/holistic/holistic.js';
      s.onload = () => resolve();
      document.head.appendChild(s);
    });
  }
  if (!(window as any).Camera) {
    await new Promise<void>((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js';
      s.onload = () => resolve();
      document.head.appendChild(s);
    });
  }

  const Holistic = (window as any).Holistic;
  const cameraUtils = (window as any).Camera;

  const holistic = new Holistic.Holistic({
    locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`
  });
  holistic.setOptions({
    modelComplexity: 1,
    smoothLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });

  holistic.onResults((results: any) => {
    const face = results.faceLandmarks && results.faceLandmarks.length ? results.faceLandmarks : null;
    const leftHand = results.leftHandLandmarks && results.leftHandLandmarks.length ? results.leftHandLandmarks : null;
    const rightHand = results.rightHandLandmarks && results.rightHandLandmarks.length ? results.rightHandLandmarks : null;
    let ipdPx = null;
    let noseY = null;
    if (face) {
      const leftEye = face[33];
      const rightEye = face[263];
      const nose = face[1] || face[4] || face[0];
      ipdPx = Math.hypot((leftEye.x - rightEye.x) * (video.videoWidth), (leftEye.y - rightEye.y) * (video.videoHeight));
      noseY = (nose.y * video.videoHeight);
    }
    let handIndex = null;
    if (leftHand && leftHand.length) {
      const idx = leftHand[8]; handIndex = { x: idx.x * video.videoWidth, y: idx.y * video.videoHeight };
    } else if (rightHand && rightHand.length) {
      const idx = rightHand[8]; handIndex = { x: idx.x * video.videoWidth, y: idx.y * video.videoHeight };
    }
    callback({ faceLandmarks: face, ipdPx, noseY, handIndex });
  });

  const camera = new cameraUtils.Camera(video, {
    onFrame: async () => {
      await holistic.send({ image: video });
    },
    width: 1280,
    height: 720
  });
  camera.start();
  return holistic;
}
