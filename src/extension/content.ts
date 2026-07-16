import type { CommandMessage } from "../shared/protocol";
import { isCommandMessage } from "../shared/protocol";
import { adjustPlaybackRate, resetPlaybackRate, restartVideo, seekVideoBy } from "./player/youtube";

const contentScriptState = globalThis as typeof globalThis & { __youtubeDialContentScriptInstalled?: boolean };

if (!contentScriptState.__youtubeDialContentScriptInstalled) {
  contentScriptState.__youtubeDialContentScriptInstalled = true;
  chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    if (!isCommandMessage(message)) return false;
    const result = runCommand(message);
    sendResponse(result);
    return false;
  });
}

function runCommand(message: CommandMessage) {
  if (message.command === "seekBy") return seekVideoBy(message.seconds);
  if (message.command === "restart") return restartVideo();
  if (message.command === "adjustPlaybackRate") return adjustPlaybackRate(message.delta);
  return resetPlaybackRate();
}
