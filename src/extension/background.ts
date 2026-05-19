import type { StatusMessage } from "../shared/protocol";
import { isCommandMessage } from "../shared/protocol";

const BRIDGE_URL = "ws://127.0.0.1:43871";
let socket: WebSocket | undefined;
let reconnectTimer: number | undefined;
let keepaliveTimer: number | undefined;

export type MinimalTab = { id?: number; audible?: boolean; url?: string };

export function chooseAudibleYouTubeTab(tabs: MinimalTab[]): MinimalTab | undefined {
  return tabs.find((tab) => Boolean(tab.id && tab.audible && tab.url && isRegularYouTubeUrl(tab.url)));
}

export function connectBridge(): void {
  clearExistingTimers();
  socket = new WebSocket(BRIDGE_URL);
  socket.addEventListener("open", () => {
    socket?.send(JSON.stringify({ type: "hello", role: "extension" }));
    sendStatus("ok", "Connected");
    keepaliveTimer = globalThis.setInterval(() => {
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "ping" }));
    }, 20000) as unknown as number;
  });
  socket.addEventListener("message", (event) => void handleBridgeMessage(event.data));
  socket.addEventListener("close", () => scheduleReconnect());
  socket.addEventListener("error", () => scheduleReconnect());
}

async function handleBridgeMessage(raw: unknown): Promise<void> {
  const message = parseMessage(raw);
  if (!isCommandMessage(message)) return;
  const tabs = await chrome.tabs.query({ audible: true });
  const target = chooseAudibleYouTubeTab(tabs);
  if (!target?.id) {
    sendStatus("no_target", "No YouTube audio");
    return;
  }

  try {
    const result = await chrome.tabs.sendMessage(target.id, message);
    if (result?.ok === false) {
      sendStatus("player_error", "YouTube player unavailable");
      return;
    }
    sendStatus("ok", "Connected");
  } catch {
    sendStatus("player_error", "YouTube player unavailable");
  }
}

function sendStatus(state: StatusMessage["state"], message: string): void {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "status", state, message }));
}

function scheduleReconnect(): void {
  clearExistingTimers();
  reconnectTimer = globalThis.setTimeout(connectBridge, 2000) as unknown as number;
}

function clearExistingTimers(): void {
  if (reconnectTimer !== undefined) globalThis.clearTimeout(reconnectTimer);
  if (keepaliveTimer !== undefined) globalThis.clearInterval(keepaliveTimer);
  reconnectTimer = undefined;
  keepaliveTimer = undefined;
}

function isRegularYouTubeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === "www.youtube.com" || parsed.hostname === "youtube.com";
  } catch {
    return false;
  }
}

function parseMessage(raw: unknown): unknown {
  try {
    return JSON.parse(String(raw));
  } catch {
    return undefined;
  }
}

if (typeof chrome !== "undefined" && chrome.tabs) {
  connectBridge();
}
