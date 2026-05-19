import type { CommandMessage } from "../shared/protocol";
import { isCommandMessage } from "../shared/protocol";
import { restartVideo, seekVideoBy } from "./player/youtube";

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (!isCommandMessage(message)) return false;
  const result = runCommand(message);
  sendResponse(result);
  return false;
});

function runCommand(message: CommandMessage) {
  if (message.command === "seekBy") return seekVideoBy(message.seconds);
  return restartVideo();
}
