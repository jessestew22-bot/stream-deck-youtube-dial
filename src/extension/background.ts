import type { CommandMessage, StatusMessage } from "../shared/protocol";
import { isCommandMessage } from "../shared/protocol";

const BRIDGE_URL = "ws://127.0.0.1:43871";
const RECONNECT_ALARM = "youtube-dial-bridge-reconnect";
const INITIAL_CONNECT_DELAY_MS = 5000;
const RECONNECT_DELAY_MS = 10000;
let socket: WebSocket | undefined;
let reconnectTimer: number | undefined;
let keepaliveTimer: number | undefined;

export type MinimalTab = { id?: number; audible?: boolean; url?: string };

export function chooseAudibleYouTubeTab(tabs: MinimalTab[]): MinimalTab | undefined {
  return tabs.find((tab) => Boolean(tab.id && tab.audible && tab.url && isRegularYouTubeUrl(tab.url)));
}

type CommandResult = { ok: boolean; currentTime?: number; playbackRate?: number; error?: string };

type TabCommandDependencies = {
  sendMessage: (tabId: number, message: CommandMessage) => Promise<CommandResult>;
  injectContentScript: (tabId: number) => Promise<void>;
};

export async function sendCommandToTab(
  tabId: number,
  message: CommandMessage,
  dependencies: TabCommandDependencies = chromeTabCommandDependencies
): Promise<CommandResult> {
  try {
    return await dependencies.sendMessage(tabId, message);
  } catch {
    await dependencies.injectContentScript(tabId);
    return dependencies.sendMessage(tabId, message);
  }
}

export function ensureBridgeConnected(): void {
  if (socket?.readyState === WebSocket.OPEN || socket?.readyState === WebSocket.CONNECTING) return;
  connectBridge();
}

export function connectBridge(): void {
  clearExistingTimers();
  const nextSocket = new WebSocket(BRIDGE_URL);
  socket = nextSocket;
  nextSocket.addEventListener("open", () => {
    nextSocket.send(JSON.stringify({ type: "hello", role: "extension" }));
    sendStatus("ok", "Connected");
    keepaliveTimer = globalThis.setInterval(() => {
      if (nextSocket.readyState === WebSocket.OPEN) nextSocket.send(JSON.stringify({ type: "ping" }));
    }, 20000) as unknown as number;
  });
  nextSocket.addEventListener("message", (event) => void handleBridgeMessage(event.data));
  nextSocket.addEventListener("close", () => {
    if (socket === nextSocket) socket = undefined;
    scheduleReconnect();
  });
  nextSocket.addEventListener("error", () => {
    if (nextSocket.readyState !== WebSocket.CLOSED) nextSocket.close();
  });
}

async function handleBridgeMessage(raw: unknown): Promise<void> {
  const message = parseMessage(raw);
  if (!isCommandMessage(message)) return;
  const tabs = await chrome.tabs.query({ audible: true });
  const target = chooseAudibleYouTubeTab(tabs);
  if (!target?.id) {
    sendStatus("no_target", "No YouTube audio", message.requestId);
    return;
  }

  try {
    const result = await sendCommandToTab(target.id, message);
    if (result?.ok === false) {
      sendStatus("player_error", "YouTube player unavailable", message.requestId);
      return;
    }
    const statusMessage =
      typeof result.playbackRate === "number" ? `${result.playbackRate.toFixed(2)}x` : "Connected";
    sendStatus("ok", statusMessage, message.requestId);
  } catch {
    sendStatus("player_error", "YouTube player unavailable", message.requestId);
  }
}

function sendStatus(state: StatusMessage["state"], message: string, requestId?: string): void {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: "status", state, message, ...(requestId ? { requestId } : {}) }));
  }
}

function scheduleReconnect(): void {
  clearExistingTimers();
  reconnectTimer = globalThis.setTimeout(ensureBridgeConnected, RECONNECT_DELAY_MS) as unknown as number;
}

function scheduleInitialConnect(): void {
  if (reconnectTimer !== undefined) globalThis.clearTimeout(reconnectTimer);
  reconnectTimer = globalThis.setTimeout(ensureBridgeConnected, INITIAL_CONNECT_DELAY_MS) as unknown as number;
}

function clearExistingTimers(): void {
  if (reconnectTimer !== undefined) globalThis.clearTimeout(reconnectTimer);
  if (keepaliveTimer !== undefined) globalThis.clearInterval(keepaliveTimer);
  reconnectTimer = undefined;
  keepaliveTimer = undefined;
}

const chromeTabCommandDependencies: TabCommandDependencies = {
  sendMessage: (tabId, message) => chrome.tabs.sendMessage(tabId, message),
  injectContentScript: async (tabId) => {
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
  }
};

async function ensureReconnectAlarm(): Promise<void> {
  const alarm = await chrome.alarms.get(RECONNECT_ALARM);
  if (!alarm) chrome.alarms.create(RECONNECT_ALARM, { periodInMinutes: 1 });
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

if (typeof chrome !== "undefined" && chrome.tabs && chrome.alarms && chrome.scripting) {
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === RECONNECT_ALARM) ensureBridgeConnected();
  });
  chrome.runtime.onStartup.addListener(scheduleInitialConnect);
  chrome.runtime.onInstalled.addListener(() => {
    void ensureReconnectAlarm();
    scheduleInitialConnect();
  });
  void ensureReconnectAlarm();
  scheduleInitialConnect();
}
