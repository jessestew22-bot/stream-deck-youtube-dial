import { describe, expect, it } from "vitest";
import { isCommandMessage, isStatusMessage, makeRequestId } from "./protocol";

describe("protocol", () => {
  it("recognizes seek commands", () => {
    expect(isCommandMessage({ type: "command", command: "seekBy", seconds: 2, requestId: "abc" })).toBe(true);
    expect(isCommandMessage({ type: "command", command: "seekBy", seconds: "2", requestId: "abc" })).toBe(false);
  });

  it("recognizes restart commands", () => {
    expect(isCommandMessage({ type: "command", command: "restart", requestId: "abc" })).toBe(true);
    expect(isCommandMessage({ type: "command", command: "restart", seconds: 2, requestId: "abc" })).toBe(false);
  });

  it("recognizes playback-rate commands", () => {
    expect(
      isCommandMessage({ type: "command", command: "adjustPlaybackRate", delta: 0.05, requestId: "abc" })
    ).toBe(true);
    expect(
      isCommandMessage({ type: "command", command: "adjustPlaybackRate", delta: "0.05", requestId: "abc" })
    ).toBe(false);
    expect(isCommandMessage({ type: "command", command: "resetPlaybackRate", requestId: "abc" })).toBe(true);
    expect(
      isCommandMessage({ type: "command", command: "resetPlaybackRate", delta: 0.05, requestId: "abc" })
    ).toBe(false);
  });

  it("recognizes status messages", () => {
    expect(isStatusMessage({ type: "status", state: "ok", message: "Connected" })).toBe(true);
    expect(isStatusMessage({ type: "status", state: "ok", message: "Connected", requestId: "req-1" })).toBe(true);
    expect(isStatusMessage({ type: "status", state: "ok", message: "Connected", requestId: 1 })).toBe(false);
    expect(isStatusMessage({ type: "status", state: "nope", message: "Connected" })).toBe(false);
  });

  it("creates non-empty request ids", () => {
    expect(makeRequestId()).toMatch(/^req-/);
  });
});
