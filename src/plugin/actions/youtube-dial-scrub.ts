import { type DialRotateEvent, type DialUpEvent, SingletonAction, type WillAppearEvent } from "@elgato/streamdeck";
import type { CommandMessage, StatusMessage } from "../../shared/protocol";
import { makeRequestId } from "../../shared/protocol";

export type DialCommandSender = {
  send(command: CommandMessage): void;
  onStatus(listener: (status: StatusMessage) => void): () => void;
};

export class YouTubeDialScrub extends SingletonAction {
  override readonly manifestId = "com.jesses.youtubedial.scrub";
  private readonly pendingRequestIds = new Set<string>();

  constructor(private readonly helper: DialCommandSender) {
    super();
  }

  override onWillAppear(ev: WillAppearEvent): void {
    if (!ev.action.isDial()) return;
    void ev.action.setFeedback({ title: "YouTube", value: "Ready" });
    this.helper.onStatus((status) => {
      if (status.requestId && !this.pendingRequestIds.delete(status.requestId)) return;
      if (!status.requestId && isPlaybackRateStatusMessage(status.message)) return;
      if (ev.action.isDial()) void ev.action.setFeedback({ title: "YouTube", value: status.message });
    });
  }

  override onDialRotate(ev: DialRotateEvent): void {
    const seconds = secondsForDialTicks(ev.payload.ticks);
    if (!seconds) return;
    const requestId = makeRequestId();
    this.pendingRequestIds.add(requestId);
    this.helper.send({ type: "command", command: "seekBy", seconds, requestId });
  }

  override onDialUp(_ev: DialUpEvent): void {
    const requestId = makeRequestId();
    this.pendingRequestIds.add(requestId);
    this.helper.send({ type: "command", command: "restart", requestId });
  }
}

export function secondsForDialTicks(ticks: number): number {
  return ticks * 2;
}

export function isPlaybackRateStatusMessage(message: string): boolean {
  return /^\d+(?:\.\d+)?x$/.test(message);
}
