import { type DialRotateEvent, type DialUpEvent, SingletonAction, type WillAppearEvent } from "@elgato/streamdeck";
import type { CommandMessage, StatusMessage } from "../../shared/protocol";
import { makeRequestId } from "../../shared/protocol";

export type SpeedDialCommandSender = {
  send(command: CommandMessage): void;
  onStatus(listener: (status: StatusMessage) => void): () => void;
};

export class YouTubeDialSpeed extends SingletonAction {
  override readonly manifestId = "com.jesses.youtubedial.speed";
  private readonly pendingRequestIds = new Set<string>();

  constructor(private readonly helper: SpeedDialCommandSender) {
    super();
  }

  override onWillAppear(ev: WillAppearEvent): void {
    if (!ev.action.isDial()) return;
    void ev.action.setFeedback({ title: "YouTube Speed", value: "0.05x steps" });
    this.helper.onStatus((status) => {
      if (status.requestId && !this.pendingRequestIds.delete(status.requestId)) return;
      if (ev.action.isDial()) void ev.action.setFeedback({ title: "YouTube Speed", value: status.message });
    });
  }

  override onDialRotate(ev: DialRotateEvent): void {
    const delta = playbackRateDeltaForDialTicks(ev.payload.ticks);
    if (!delta) return;
    const requestId = makeRequestId();
    this.pendingRequestIds.add(requestId);
    this.helper.send({ type: "command", command: "adjustPlaybackRate", delta, requestId });
  }

  override onDialUp(_ev: DialUpEvent): void {
    const requestId = makeRequestId();
    this.pendingRequestIds.add(requestId);
    this.helper.send({ type: "command", command: "resetPlaybackRate", requestId });
  }
}

export function playbackRateDeltaForDialTicks(ticks: number): number {
  return Math.round(ticks * 5) / 100;
}
