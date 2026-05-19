import { describe, expect, it } from "vitest";
import { chooseAudibleYouTubeTab } from "./background";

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
