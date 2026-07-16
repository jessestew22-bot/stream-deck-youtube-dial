export type PlayerResult =
  | { ok: true; currentTime: number }
  | { ok: true; playbackRate: number }
  | { ok: false; error: string };

export const MIN_PLAYBACK_RATE = 0.25;
export const MAX_PLAYBACK_RATE = 4;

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

export function adjustPlaybackRate(delta: number): PlayerResult {
  const video = findVideo();
  if (!video) return { ok: false, error: "No video element found" };
  if (!Number.isFinite(delta)) return { ok: false, error: "Invalid playback-rate adjustment" };
  const currentRate = Number.isFinite(video.playbackRate) && video.playbackRate > 0 ? video.playbackRate : 1;
  const playbackRate = roundToHundredth(clamp(currentRate + delta, MIN_PLAYBACK_RATE, MAX_PLAYBACK_RATE));
  video.playbackRate = playbackRate;
  return { ok: true, playbackRate };
}

export function resetPlaybackRate(): PlayerResult {
  const video = findVideo();
  if (!video) return { ok: false, error: "No video element found" };
  video.playbackRate = 1;
  return { ok: true, playbackRate: video.playbackRate };
}

function findVideo(): HTMLVideoElement | null {
  return document.querySelector("video");
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundToHundredth(value: number): number {
  return Math.round(value * 100) / 100;
}
