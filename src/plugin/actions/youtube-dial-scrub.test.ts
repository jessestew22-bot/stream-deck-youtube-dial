import { describe, expect, it } from "vitest";
import { secondsForDialTicks } from "./youtube-dial-scrub";

describe("YouTube dial scrub action", () => {
  it("maps dial ticks to two-second seek increments", () => {
    expect(secondsForDialTicks(1)).toBe(2);
    expect(secondsForDialTicks(-3)).toBe(-6);
    expect(secondsForDialTicks(0)).toBe(0);
  });
});
