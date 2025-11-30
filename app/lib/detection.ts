// utility detection helpers used by WebcamBox and pages
export function estimateIPDpx(faceLandmarks: any[], videoEl: HTMLVideoElement) {
  // FaceMesh landmarks indexes: left eye outer ~33, right eye outer ~263
  const left = faceLandmarks[33];
  const right = faceLandmarks[263];
  const w = videoEl.videoWidth || videoEl.clientWidth || 640;
  const h = videoEl.videoHeight || videoEl.clientHeight || 480;
  const lx = left.x * w, ly = left.y * h;
  const rx = right.x * w, ry = right.y * h;
  const ipd = Math.hypot(lx - rx, ly - ry);
  return ipd;
}

export const HEAD_IPD_M = 0.063;
