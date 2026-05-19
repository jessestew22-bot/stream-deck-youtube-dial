export type PlayerResult = { ok: true; currentTime: number } | { ok: false; error: string };

export function seekVideoBy(seconds: number): PlayerResult {
  const video = findVideo();
  if (!video) return { ok: false, error: "No video element found" };
  const duration = Number.isFinite(video.duration) ? video.duration : Number.POSITIVE_INFINITY;
  video.currentTime = clamp(video.currentTime + seconds, 0, duration);
  return { ok: true, currentTime: video.currentTime };
}

export function restartVideo(): PlayerResult {
  const video = findVideo();
  if (!video) return { ok: false, error: "No video element found" };
  video.currentTime = 0;
  return { ok: true, currentTime: video.currentTime };
}

function findVideo(): HTMLVideoElement | null {
  return document.querySelector("video");
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
