export type CommandMessage =
  | { type: "command"; command: "seekBy"; seconds: number; requestId: string }
  | { type: "command"; command: "restart"; requestId: string }
  | { type: "command"; command: "adjustPlaybackRate"; delta: number; requestId: string }
  | { type: "command"; command: "resetPlaybackRate"; requestId: string };

export type StatusState = "ok" | "no_target" | "helper_offline" | "extension_offline" | "player_error";

export type StatusMessage = {
  type: "status";
  state: StatusState;
  message: string;
  requestId?: string;
};

export type BridgeMessage = CommandMessage | StatusMessage | { type: "hello"; role: "plugin" | "extension" };

export function makeRequestId(): string {
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function isCommandMessage(value: unknown): value is CommandMessage {
  if (!isRecord(value) || value.type !== "command" || typeof value.requestId !== "string") return false;
  if (value.command === "seekBy") return typeof value.seconds === "number";
  if (value.command === "restart") return !("seconds" in value);
  if (value.command === "adjustPlaybackRate") return typeof value.delta === "number" && Number.isFinite(value.delta);
  if (value.command === "resetPlaybackRate") return !("delta" in value);
  return false;
}

export function isStatusMessage(value: unknown): value is StatusMessage {
  if (!isRecord(value) || value.type !== "status") return false;
  return (
    isStatusState(value.state) &&
    typeof value.message === "string" &&
    (value.requestId === undefined || typeof value.requestId === "string")
  );
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStatusState(value: unknown): value is StatusState {
  return (
    value === "ok" ||
    value === "no_target" ||
    value === "helper_offline" ||
    value === "extension_offline" ||
    value === "player_error"
  );
}
