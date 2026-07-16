// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { adjustPlaybackRate, resetPlaybackRate, restartVideo, seekVideoBy } from "./youtube";

function installVideo(currentTime: number, duration = 100, playbackRate = 1): HTMLVideoElement {
  const video = document.createElement("video");
  Object.defineProperty(video, "currentTime", { value: currentTime, writable: true });
  Object.defineProperty(video, "duration", { value: duration, writable: true });
  Object.defineProperty(video, "playbackRate", { value: playbackRate, writable: true });
  document.body.innerHTML = "";
  document.body.append(video);
  return video;
}

describe("youtube player adapter", () => {
  it("seeks forward and clamps to duration", () => {
    const video = installVideo(99, 100);
    expect(seekVideoBy(2)).toEqual({ ok: true, currentTime: 100 });
    expect(video.currentTime).toBe(100);
  });

  it("seeks backward and clamps to zero", () => {
    const video = installVideo(1, 100);
    expect(seekVideoBy(-2)).toEqual({ ok: true, currentTime: 0 });
    expect(video.currentTime).toBe(0);
  });

  it("restarts video", () => {
    const video = installVideo(42, 100);
    expect(restartVideo()).toEqual({ ok: true, currentTime: 0 });
    expect(video.currentTime).toBe(0);
  });

  it("adjusts playback speed in 0.05 steps without floating-point drift", () => {
    const video = installVideo(42, 100, 1.1);
    expect(adjustPlaybackRate(0.05)).toEqual({ ok: true, playbackRate: 1.15 });
    expect(video.playbackRate).toBe(1.15);
  });

  it("clamps playback speed to the supported range", () => {
    const video = installVideo(42, 100, 3.98);
    expect(adjustPlaybackRate(0.05)).toEqual({ ok: true, playbackRate: 4 });
    expect(adjustPlaybackRate(-10)).toEqual({ ok: true, playbackRate: 0.25 });
    expect(video.playbackRate).toBe(0.25);
  });

  it("resets playback speed to normal", () => {
    const video = installVideo(42, 100, 1.75);
    expect(resetPlaybackRate()).toEqual({ ok: true, playbackRate: 1 });
    expect(video.playbackRate).toBe(1);
  });

  it("reports missing player", () => {
    document.body.innerHTML = "";
    expect(seekVideoBy(2)).toEqual({ ok: false, error: "No video element found" });
    expect(adjustPlaybackRate(0.05)).toEqual({ ok: false, error: "No video element found" });
    expect(resetPlaybackRate()).toEqual({ ok: false, error: "No video element found" });
  });
});
