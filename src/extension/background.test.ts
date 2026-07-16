import { describe, expect, it } from "vitest";
import { chooseAudibleYouTubeTab, sendCommandToTab } from "./background";

describe("chooseAudibleYouTubeTab", () => {
  it("chooses an audible regular YouTube tab", () => {
    const tab = chooseAudibleYouTubeTab([
      { id: 1, audible: false, url: "https://www.youtube.com/watch?v=a" },
      { id: 2, audible: true, url: "https://www.youtube.com/watch?v=b" }
    ]);
    expect(tab?.id).toBe(2);
  });

  it("ignores YouTube Music for v1", () => {
    const tab = chooseAudibleYouTubeTab([{ id: 3, audible: true, url: "https://music.youtube.com/watch?v=a" }]);
    expect(tab).toBeUndefined();
  });
});

describe("sendCommandToTab", () => {
  it("injects the current content script and retries when no receiver exists", async () => {
    const calls: string[] = [];

    const result = await sendCommandToTab(
      123,
      { type: "command", command: "seekBy", seconds: 2, requestId: "req-test" },
      {
        sendMessage: async () => {
          calls.push("send");
          if (calls.length === 1) throw new Error("Receiving end does not exist");
          return { ok: true, currentTime: 12 };
        },
        injectContentScript: async () => {
          calls.push("inject");
        }
      }
    );

    expect(result).toEqual({ ok: true, currentTime: 12 });
    expect(calls).toEqual(["send", "inject", "send"]);
  });
});
