import { describe, expect, it } from "vitest";
import type { CommandMessage } from "../../shared/protocol";
import { playbackRateDeltaForDialTicks, YouTubeDialSpeed } from "./youtube-dial-speed";

describe("YouTube dial speed action", () => {
  it("maps dial ticks to five-hundredth playback-rate increments", () => {
    expect(playbackRateDeltaForDialTicks(1)).toBe(0.05);
    expect(playbackRateDeltaForDialTicks(-3)).toBe(-0.15);
    expect(playbackRateDeltaForDialTicks(0)).toBe(0);
  });

  it("sends playback-rate commands, never seek commands", () => {
    const sent: CommandMessage[] = [];
    const action = new YouTubeDialSpeed({
      send: (command) => sent.push(command),
      onStatus: () => () => undefined
    });

    action.onDialRotate({ payload: { ticks: 2 } } as never);
    action.onDialUp({} as never);

    expect(sent[0]).toMatchObject({ command: "adjustPlaybackRate", delta: 0.1 });
    expect(sent[1]).toMatchObject({ command: "resetPlaybackRate" });
  });
});
