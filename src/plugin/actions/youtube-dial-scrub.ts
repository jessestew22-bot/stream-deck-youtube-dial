import { type DialRotateEvent, type DialUpEvent, SingletonAction, type WillAppearEvent } from "@elgato/streamdeck";
import type { CommandMessage, StatusMessage } from "../../shared/protocol";
import { makeRequestId } from "../../shared/protocol";

export type DialCommandSender = {
  send(command: CommandMessage): void;
  onStatus(listener: (status: StatusMessage) => void): () => void;
};

export class YouTubeDialScrub extends SingletonAction {
  override readonly manifestId = "com.jesses.youtubedial.scrub";

  constructor(private readonly helper: DialCommandSender) {
    super();
  }

  override onWillAppear(ev: WillAppearEvent): void {
    if (!ev.action.isDial()) return;
    void ev.action.setFeedback({ title: "YouTube", value: "Ready" });
    this.helper.onStatus((status) => {
      if (ev.action.isDial()) void ev.action.setFeedback({ title: "YouTube", value: status.message });
    });
  }

  override onDialRotate(ev: DialRotateEvent): void {
    const seconds = secondsForDialTicks(ev.payload.ticks);
    if (!seconds) return;
    this.helper.send({ type: "command", command: "seekBy", seconds, requestId: makeRequestId() });
  }

  override onDialUp(_ev: DialUpEvent): void {
    this.helper.send({ type: "command", command: "restart", requestId: makeRequestId() });
  }
}

export function secondsForDialTicks(ticks: number): number {
  return ticks * 2;
}
