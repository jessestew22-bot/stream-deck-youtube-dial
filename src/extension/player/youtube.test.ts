// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { restartVideo, seekVideoBy } from "./youtube";

function installVideo(currentTime: number, duration = 100): HTMLVideoElement {
  const video = document.createElement("video");
  Object.defineProperty(video, "currentTime", { value: currentTime, writable: true });
  Object.defineProperty(video, "duration", { value: duration, writable: true });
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

  it("reports missing player", () => {
    document.body.innerHTML = "";
    expect(seekVideoBy(2)).toEqual({ ok: false, error: "No video element found" });
  });
});
