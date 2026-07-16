import { describe, expect, it } from "vitest";
import type { CommandMessage } from "../../shared/protocol";
import { isPlaybackRateStatusMessage, secondsForDialTicks, YouTubeDialScrub } from "./youtube-dial-scrub";

describe("YouTube dial scrub action", () => {
  it("maps dial ticks to two-second seek increments", () => {
    expect(secondsForDialTicks(1)).toBe(2);
    expect(secondsForDialTicks(-3)).toBe(-6);
    expect(secondsForDialTicks(0)).toBe(0);
  });

  it("sends seek and restart commands, never playback-rate commands", () => {
    const sent: CommandMessage[] = [];
    const action = new YouTubeDialScrub({
      send: (command) => sent.push(command),
      onStatus: () => () => undefined
    });

    action.onDialRotate({ payload: { ticks: 2 } } as never);
    action.onDialUp({} as never);

    expect(sent[0]).toMatchObject({ command: "seekBy", seconds: 4 });
    expect(sent[1]).toMatchObject({ command: "restart" });
  });

  it("recognizes legacy unscoped speed feedback so the scrub display can ignore it", () => {
    expect(isPlaybackRateStatusMessage("1.30x")).toBe(true);
    expect(isPlaybackRateStatusMessage("Connected")).toBe(false);
  });
});
