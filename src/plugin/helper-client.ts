import { type ChildProcess, spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import type { CommandMessage, StatusMessage } from "../shared/protocol";
import { isStatusMessage } from "../shared/protocol";

const BRIDGE_URL = "ws://127.0.0.1:43871";

export class HelperClient {
  private socket?: WebSocket;
  private helper?: ChildProcess;
  private reconnectTimer?: NodeJS.Timeout;
  private statusListeners = new Set<(status: StatusMessage) => void>();

  start(): void {
    this.startHelperProcess();
    this.connect();
  }

  send(command: CommandMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(command));
      return;
    }

    this.emit({ type: "status", state: "helper_offline", message: "Helper offline", requestId: command.requestId });
    this.startHelperProcess();
    this.connect();
  }

  onStatus(listener: (status: StatusMessage) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  private startHelperProcess(): void {
    if (this.helper) return;
    this.helper = spawn(process.execPath, [resolveHelperPath()], { stdio: "ignore", windowsHide: true });
    this.helper.once("error", () => {
      this.helper = undefined;
    });
    this.helper.once("exit", () => {
      this.helper = undefined;
      if (this.socket?.readyState !== WebSocket.OPEN) this.scheduleReconnect();
    });
  }

  private connect(): void {
    if (this.socket?.readyState === WebSocket.OPEN || this.socket?.readyState === WebSocket.CONNECTING) return;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);

    this.socket = new WebSocket(BRIDGE_URL);
    this.socket.on("open", () => {
      this.socket?.send(JSON.stringify({ type: "hello", role: "plugin" }));
    });
    this.socket.on("message", (raw) => {
      const parsed = parseMessage(raw.toString());
      if (isStatusMessage(parsed)) this.emit(parsed);
    });
    this.socket.on("close", () => this.scheduleReconnect());
    this.socket.on("error", () => this.emit({ type: "status", state: "helper_offline", message: "Helper offline" }));
  }

  private scheduleReconnect(): void {
    this.startHelperProcess();
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => this.connect(), 2000);
  }

  private emit(status: StatusMessage): void {
    for (const listener of this.statusListeners) listener(status);
  }
}

export function resolveHelperPath(): string {
  return path.join(path.dirname(fileURLToPath(import.meta.url)), "helper.js");
}

function parseMessage(raw: string): unknown | undefined {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
