# YouTube Stream Deck Dial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Windows-only Stream Deck Plus dial plugin that seeks the currently audible Chrome YouTube tab by 2 seconds per tick and restarts it on dial press.

**Architecture:** Use a TypeScript workspace with three runtime pieces: Stream Deck plugin, local WebSocket helper, and Chrome MV3 extension. The Stream Deck plugin starts/connects to the helper; the helper relays commands to the Chrome extension; the extension finds the audible YouTube tab and asks a content script to control the page video element.

**Tech Stack:** TypeScript, Node.js, `@elgato/streamdeck`, `ws`, Chrome Manifest V3, Vitest, esbuild.

---

## File Structure

- Create `package.json`: npm scripts, dependencies, and build/test commands.
- Create `tsconfig.json`: shared TypeScript settings.
- Create `vitest.config.ts`: unit test config for Node-oriented tests.
- Create `src/shared/protocol.ts`: shared command/status message types and validators.
- Create `src/shared/protocol.test.ts`: protocol validation tests.
- Create `src/helper/server.ts`: localhost WebSocket relay used by plugin and extension.
- Create `src/helper/server.test.ts`: helper routing tests with simulated clients.
- Create `src/helper/main.ts`: starts the helper server as a process.
- Create `src/extension/manifest.json`: Chrome MV3 extension manifest.
- Create `src/extension/background.ts`: extension service worker WebSocket client and audible YouTube tab routing.
- Create `src/extension/background.test.ts`: target-selection tests with mocked Chrome tabs.
- Create `src/extension/content.ts`: YouTube content script message listener.
- Create `src/extension/player/youtube.ts`: YouTube video element adapter.
- Create `src/extension/player/youtube.test.ts`: mocked video adapter tests.
- Create `src/plugin/actions/youtube-dial-scrub.ts`: Stream Deck encoder action.
- Create `src/plugin/helper-client.ts`: plugin-side WebSocket client and helper process launcher.
- Create `src/plugin/plugin.ts`: Stream Deck plugin entry point.
- Create `com.jesses.youtubedial.sdPlugin/manifest.json`: Stream Deck plugin manifest.
- Create `com.jesses.youtubedial.sdPlugin/assets/action-icon.svg`: simple action icon.
- Create `scripts/build.mjs`: builds plugin, helper, and extension artifacts.
- Create `scripts/smoke-helper.mjs`: local smoke test for helper routing.
- Create `README.md`: setup instructions for the user.

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.gitignore`

- [ ] **Step 1: Write the initial package manifest**

```json
{
  "name": "stream-deck-youtube-dial",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "node scripts/build.mjs",
    "test": "vitest run",
    "test:watch": "vitest",
    "smoke:helper": "node scripts/smoke-helper.mjs"
  },
  "dependencies": {
    "@elgato/streamdeck": "^2.0.0",
    "ws": "^8.18.0"
  },
  "devDependencies": {
    "@types/chrome": "^0.0.268",
    "@types/node": "^22.0.0",
    "@types/ws": "^8.5.12",
    "esbuild": "^0.23.0",
    "jsdom": "^24.1.0",
    "typescript": "^5.5.0",
    "vitest": "^2.0.0"
  }
}
```

- [ ] **Step 2: Add TypeScript config**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "types": ["node", "chrome"]
  },
  "include": ["src/**/*.ts", "scripts/**/*.mjs", "vitest.config.ts"]
}
```

- [ ] **Step 3: Add Vitest config**

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"]
  }
});
```

- [ ] **Step 4: Add gitignore**

```gitignore
node_modules/
dist/
*.log
```

- [ ] **Step 5: Install dependencies**

Run: `npm install`

Expected: `package-lock.json` is created and npm exits successfully.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json tsconfig.json vitest.config.ts .gitignore
git commit -m "chore: scaffold TypeScript project"
```

## Task 2: Shared Protocol

**Files:**
- Create: `src/shared/protocol.ts`
- Create: `src/shared/protocol.test.ts`

- [ ] **Step 1: Write failing protocol tests**

```ts
import { describe, expect, it } from "vitest";
import { isCommandMessage, isStatusMessage, makeRequestId } from "./protocol";

describe("protocol", () => {
  it("recognizes seek commands", () => {
    expect(isCommandMessage({ type: "command", command: "seekBy", seconds: 2, requestId: "abc" })).toBe(true);
    expect(isCommandMessage({ type: "command", command: "seekBy", seconds: "2", requestId: "abc" })).toBe(false);
  });

  it("recognizes restart commands", () => {
    expect(isCommandMessage({ type: "command", command: "restart", requestId: "abc" })).toBe(true);
    expect(isCommandMessage({ type: "command", command: "restart", seconds: 2, requestId: "abc" })).toBe(false);
  });

  it("recognizes status messages", () => {
    expect(isStatusMessage({ type: "status", state: "ok", message: "Connected" })).toBe(true);
    expect(isStatusMessage({ type: "status", state: "nope", message: "Connected" })).toBe(false);
  });

  it("creates non-empty request ids", () => {
    expect(makeRequestId()).toMatch(/^req-/);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm test -- src/shared/protocol.test.ts`

Expected: FAIL because `src/shared/protocol.ts` does not exist.

- [ ] **Step 3: Implement protocol module**

```ts
export type CommandMessage =
  | { type: "command"; command: "seekBy"; seconds: number; requestId: string }
  | { type: "command"; command: "restart"; requestId: string };

export type StatusState = "ok" | "no_target" | "helper_offline" | "extension_offline" | "player_error";

export type StatusMessage = {
  type: "status";
  state: StatusState;
  message: string;
};

export type BridgeMessage = CommandMessage | StatusMessage | { type: "hello"; role: "plugin" | "extension" };

export function makeRequestId(): string {
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function isCommandMessage(value: unknown): value is CommandMessage {
  if (!isRecord(value) || value.type !== "command" || typeof value.requestId !== "string") return false;
  if (value.command === "seekBy") return typeof value.seconds === "number";
  if (value.command === "restart") return !("seconds" in value);
  return false;
}

export function isStatusMessage(value: unknown): value is StatusMessage {
  if (!isRecord(value) || value.type !== "status") return false;
  return isStatusState(value.state) && typeof value.message === "string";
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStatusState(value: unknown): value is StatusState {
  return value === "ok" || value === "no_target" || value === "helper_offline" || value === "extension_offline" || value === "player_error";
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- src/shared/protocol.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/shared/protocol.ts src/shared/protocol.test.ts
git commit -m "feat: add bridge protocol"
```

## Task 3: Local Helper Relay

**Files:**
- Create: `src/helper/server.ts`
- Create: `src/helper/server.test.ts`
- Create: `src/helper/main.ts`

- [ ] **Step 1: Write helper routing tests**

```ts
import { afterEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { createHelperServer } from "./server";

function onceMessage(socket: WebSocket): Promise<unknown> {
  return new Promise((resolve) => socket.once("message", (data) => resolve(JSON.parse(data.toString()))));
}

describe("helper server", () => {
  const servers: Array<{ close: () => Promise<void> }> = [];

  afterEach(async () => {
    await Promise.all(servers.map((server) => server.close()));
    servers.length = 0;
  });

  it("forwards plugin commands to the extension", async () => {
    const server = await createHelperServer({ port: 0 });
    servers.push(server);
    const extension = new WebSocket(`ws://127.0.0.1:${server.port}`);
    const plugin = new WebSocket(`ws://127.0.0.1:${server.port}`);
    await Promise.all([new Promise((r) => extension.once("open", r)), new Promise((r) => plugin.once("open", r))]);

    extension.send(JSON.stringify({ type: "hello", role: "extension" }));
    plugin.send(JSON.stringify({ type: "hello", role: "plugin" }));
    plugin.send(JSON.stringify({ type: "command", command: "seekBy", seconds: 2, requestId: "req-1" }));

    await expect(onceMessage(extension)).resolves.toEqual({ type: "command", command: "seekBy", seconds: 2, requestId: "req-1" });
  });

  it("reports extension offline when plugin sends a command before extension connects", async () => {
    const server = await createHelperServer({ port: 0 });
    servers.push(server);
    const plugin = new WebSocket(`ws://127.0.0.1:${server.port}`);
    await new Promise((r) => plugin.once("open", r));

    plugin.send(JSON.stringify({ type: "hello", role: "plugin" }));
    plugin.send(JSON.stringify({ type: "command", command: "restart", requestId: "req-2" }));

    await expect(onceMessage(plugin)).resolves.toEqual({ type: "status", state: "extension_offline", message: "Chrome extension offline" });
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm test -- src/helper/server.test.ts`

Expected: FAIL because `createHelperServer` does not exist.

- [ ] **Step 3: Implement helper server**

```ts
import { WebSocketServer, WebSocket } from "ws";
import { isCommandMessage, isRecord } from "../shared/protocol";

type Role = "plugin" | "extension";

export type HelperServer = {
  port: number;
  close: () => Promise<void>;
};

export async function createHelperServer(options: { port: number }): Promise<HelperServer> {
  const wss = new WebSocketServer({ host: "127.0.0.1", port: options.port });
  const clients = new Map<WebSocket, Role>();

  wss.on("connection", (socket) => {
    socket.on("message", (raw) => {
      const message = parseMessage(raw.toString());
      if (!message) return;

      if (isRecord(message) && message.type === "hello" && (message.role === "plugin" || message.role === "extension")) {
        clients.set(socket, message.role);
        return;
      }

      if (isCommandMessage(message) && clients.get(socket) === "plugin") {
        const extension = findClient(clients, "extension");
        if (extension) {
          extension.send(JSON.stringify(message));
        } else {
          socket.send(JSON.stringify({ type: "status", state: "extension_offline", message: "Chrome extension offline" }));
        }
      }

      if (isRecord(message) && message.type === "status" && clients.get(socket) === "extension") {
        const plugin = findClient(clients, "plugin");
        if (plugin) plugin.send(JSON.stringify(message));
      }
    });

    socket.on("close", () => clients.delete(socket));
  });

  await new Promise<void>((resolve) => wss.once("listening", resolve));
  const address = wss.address();
  const port = typeof address === "object" && address ? address.port : options.port;

  return {
    port,
    close: () => new Promise((resolve, reject) => wss.close((error) => (error ? reject(error) : resolve())))
  };
}

function findClient(clients: Map<WebSocket, Role>, role: Role): WebSocket | undefined {
  for (const [socket, clientRole] of clients.entries()) {
    if (clientRole === role && socket.readyState === WebSocket.OPEN) return socket;
  }
  return undefined;
}

function parseMessage(raw: string): unknown | undefined {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
```

- [ ] **Step 4: Add helper process entry point**

```ts
import { createHelperServer } from "./server";

const port = Number(process.env.YOUTUBE_DIAL_BRIDGE_PORT ?? 43871);

createHelperServer({ port })
  .then((server) => {
    process.stdout.write(`youtube-dial-helper listening on ${server.port}\n`);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

- [ ] **Step 5: Run tests to verify pass**

Run: `npm test -- src/helper/server.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/helper/server.ts src/helper/server.test.ts src/helper/main.ts
git commit -m "feat: add local helper relay"
```

## Task 4: YouTube Player Adapter

**Files:**
- Create: `src/extension/player/youtube.ts`
- Create: `src/extension/player/youtube.test.ts`

- [ ] **Step 1: Write player adapter tests**

```ts
import { describe, expect, it } from "vitest";
import { restartVideo, seekVideoBy } from "./youtube";

function installVideo(currentTime: number, duration = 100): HTMLVideoElement {
  const video = document.createElement("video");
  Object.defineProperty(video, "currentTime", { value: currentTime, writable: true });
  Object.defineProperty(video, "duration", { value: duration, writable: true });
  document.body.innerHTML = "";
  document.body.append(video);
  return video;
}

describe("youtube player adapter", () => {
  it("seeks forward and clamps to duration", () => {
    const video = installVideo(99, 100);
    expect(seekVideoBy(2)).toEqual({ ok: true, currentTime: 100 });
    expect(video.currentTime).toBe(100);
  });

  it("seeks backward and clamps to zero", () => {
    const video = installVideo(1, 100);
    expect(seekVideoBy(-2)).toEqual({ ok: true, currentTime: 0 });
    expect(video.currentTime).toBe(0);
  });

  it("restarts video", () => {
    const video = installVideo(42, 100);
    expect(restartVideo()).toEqual({ ok: true, currentTime: 0 });
    expect(video.currentTime).toBe(0);
  });

  it("reports missing player", () => {
    document.body.innerHTML = "";
    expect(seekVideoBy(2)).toEqual({ ok: false, error: "No video element found" });
  });
});
```

- [ ] **Step 2: Use jsdom for player adapter tests**

Use `// @vitest-environment jsdom` at the top of `src/extension/player/youtube.test.ts`.

`jsdom` is already included in the Task 1 `devDependencies`.

Expected: Vitest runs DOM tests with a browser-like document.

- [ ] **Step 3: Run tests to verify failure**

Run: `npm test -- src/extension/player/youtube.test.ts`

Expected: FAIL because `youtube.ts` does not exist.

- [ ] **Step 4: Implement player adapter**

```ts
export type PlayerResult = { ok: true; currentTime: number } | { ok: false; error: string };

export function seekVideoBy(seconds: number): PlayerResult {
  const video = findVideo();
  if (!video) return { ok: false, error: "No video element found" };
  const duration = Number.isFinite(video.duration) ? video.duration : Number.POSITIVE_INFINITY;
  video.currentTime = clamp(video.currentTime + seconds, 0, duration);
  return { ok: true, currentTime: video.currentTime };
}

export function restartVideo(): PlayerResult {
  const video = findVideo();
  if (!video) return { ok: false, error: "No video element found" };
  video.currentTime = 0;
  return { ok: true, currentTime: video.currentTime };
}

function findVideo(): HTMLVideoElement | null {
  return document.querySelector("video");
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
```

- [ ] **Step 5: Run tests to verify pass**

Run: `npm test -- src/extension/player/youtube.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/extension/player/youtube.ts src/extension/player/youtube.test.ts vitest.config.ts
git commit -m "feat: add YouTube player adapter"
```

## Task 5: Chrome Extension Routing

**Files:**
- Create: `src/extension/content.ts`
- Create: `src/extension/background.ts`
- Create: `src/extension/background.test.ts`
- Create: `src/extension/manifest.json`

- [ ] **Step 1: Write target-selection tests**

```ts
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
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm test -- src/extension/background.test.ts`

Expected: FAIL because `background.ts` does not exist.

- [ ] **Step 3: Implement extension background**

```ts
import type { CommandMessage, StatusMessage } from "../shared/protocol";
import { isCommandMessage } from "../shared/protocol";

const BRIDGE_URL = "ws://127.0.0.1:43871";
let socket: WebSocket | undefined;

export type MinimalTab = { id?: number; audible?: boolean; url?: string };

export function chooseAudibleYouTubeTab(tabs: MinimalTab[]): MinimalTab | undefined {
  return tabs.find((tab) => Boolean(tab.id && tab.audible && tab.url && isRegularYouTubeUrl(tab.url)));
}

export function connectBridge(): void {
  socket = new WebSocket(BRIDGE_URL);
  socket.addEventListener("open", () => {
    socket?.send(JSON.stringify({ type: "hello", role: "extension" }));
    sendStatus("ok", "Connected");
  });
  socket.addEventListener("message", (event) => void handleBridgeMessage(event.data));
  socket.addEventListener("close", () => setTimeout(connectBridge, 2000));
  setInterval(() => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "ping" }));
  }, 20000);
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
    await chrome.tabs.sendMessage(target.id, message);
    sendStatus("ok", "Connected");
  } catch {
    sendStatus("player_error", "YouTube player unavailable");
  }
}

function sendStatus(state: StatusMessage["state"], message: string): void {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "status", state, message }));
}

function isRegularYouTubeUrl(url: string): boolean {
  const parsed = new URL(url);
  return parsed.hostname === "www.youtube.com" || parsed.hostname === "youtube.com";
}

function parseMessage(raw: unknown): unknown {
  try {
    return JSON.parse(String(raw));
  } catch {
    return undefined;
  }
}

connectBridge();
```

- [ ] **Step 4: Implement content script**

```ts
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
```

- [ ] **Step 5: Add Chrome extension manifest**

```json
{
  "manifest_version": 3,
  "name": "YouTube Stream Deck Dial Bridge",
  "version": "0.1.0",
  "minimum_chrome_version": "116",
  "permissions": ["tabs"],
  "host_permissions": ["https://www.youtube.com/*", "https://youtube.com/*"],
  "background": {
    "service_worker": "background.js",
    "type": "module"
  },
  "content_scripts": [
    {
      "matches": ["https://www.youtube.com/*", "https://youtube.com/*"],
      "js": ["content.js"],
      "run_at": "document_idle"
    }
  ]
}
```

- [ ] **Step 6: Run tests to verify pass**

Run: `npm test -- src/extension/background.test.ts src/extension/player/youtube.test.ts`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/extension/background.ts src/extension/background.test.ts src/extension/content.ts src/extension/manifest.json
git commit -m "feat: add Chrome extension bridge"
```

## Task 6: Stream Deck Plugin Action

**Files:**
- Create: `src/plugin/helper-client.ts`
- Create: `src/plugin/actions/youtube-dial-scrub.ts`
- Create: `src/plugin/plugin.ts`

- [ ] **Step 1: Implement plugin helper client**

```ts
import { ChildProcess, spawn } from "node:child_process";
import path from "node:path";
import WebSocket from "ws";
import { CommandMessage, StatusMessage } from "../shared/protocol";

const BRIDGE_URL = "ws://127.0.0.1:43871";

export class HelperClient {
  private socket?: WebSocket;
  private helper?: ChildProcess;
  private statusListeners = new Set<(status: StatusMessage) => void>();

  start(): void {
    this.startHelperProcess();
    this.connect();
  }

  send(command: CommandMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(command));
    } else {
      this.emit({ type: "status", state: "helper_offline", message: "Helper offline" });
      this.connect();
    }
  }

  onStatus(listener: (status: StatusMessage) => void): void {
    this.statusListeners.add(listener);
  }

  private startHelperProcess(): void {
    if (this.helper) return;
    const helperPath = path.join(process.cwd(), "helper.js");
    this.helper = spawn(process.execPath, [helperPath], { stdio: "ignore", windowsHide: true });
  }

  private connect(): void {
    this.socket = new WebSocket(BRIDGE_URL);
    this.socket.on("open", () => {
      this.socket?.send(JSON.stringify({ type: "hello", role: "plugin" }));
    });
    this.socket.on("message", (raw) => {
      const parsed = JSON.parse(raw.toString());
      if (parsed?.type === "status") this.emit(parsed);
    });
    this.socket.on("close", () => setTimeout(() => this.connect(), 2000));
    this.socket.on("error", () => this.emit({ type: "status", state: "helper_offline", message: "Helper offline" }));
  }

  private emit(status: StatusMessage): void {
    for (const listener of this.statusListeners) listener(status);
  }
}
```

- [ ] **Step 2: Implement encoder action**

```ts
import { action, DialRotateEvent, DialUpEvent, SingletonAction } from "@elgato/streamdeck";
import { HelperClient } from "../helper-client";
import { makeRequestId } from "../../shared/protocol";

const helper = new HelperClient();
helper.start();

@action({ UUID: "com.jesses.youtubedial.scrub" })
export class YouTubeDialScrub extends SingletonAction {
  override onWillAppear(ev: DialUpEvent): void {
    void ev.action.setFeedback({ title: "YouTube", value: "Ready" });
    helper.onStatus((status) => {
      void ev.action.setFeedback({ title: "YouTube", value: status.message });
    });
  }

  override onDialRotate(ev: DialRotateEvent): void {
    const ticks = ev.payload.ticks;
    if (!ticks) return;
    helper.send({ type: "command", command: "seekBy", seconds: ticks * 2, requestId: makeRequestId() });
  }

  override onDialUp(): void {
    helper.send({ type: "command", command: "restart", requestId: makeRequestId() });
  }
}
```

- [ ] **Step 3: Implement plugin entry point**

```ts
import streamDeck from "@elgato/streamdeck";
import { YouTubeDialScrub } from "./actions/youtube-dial-scrub";

streamDeck.actions.registerAction(new YouTubeDialScrub());
void streamDeck.connect();
```

- [ ] **Step 4: Commit**

```bash
git add src/plugin/helper-client.ts src/plugin/actions/youtube-dial-scrub.ts src/plugin/plugin.ts
git commit -m "feat: add Stream Deck dial action"
```

## Task 7: Build Outputs and Manifests

**Files:**
- Create: `com.jesses.youtubedial.sdPlugin/manifest.json`
- Create: `com.jesses.youtubedial.sdPlugin/assets/action-icon.svg`
- Create: `scripts/build.mjs`

- [ ] **Step 1: Add Stream Deck manifest**

```json
{
  "$schema": "https://schemas.elgato.com/streamdeck/plugins/manifest.json",
  "SDKVersion": 2,
  "Author": "Jesse",
  "Name": "YouTube Dial",
  "Description": "Control the currently audible YouTube tab with a Stream Deck Plus dial.",
  "Version": "0.1.0.0",
  "UUID": "com.jesses.youtubedial",
  "CodePath": "plugin.js",
  "Nodejs": {
    "Version": "20"
  },
  "OS": [
    {
      "Platform": "windows",
      "MinimumVersion": "10"
    }
  ],
  "Software": {
    "MinimumVersion": "6.6"
  },
  "Actions": [
    {
      "UUID": "com.jesses.youtubedial.scrub",
      "Name": "YouTube Dial Scrub",
      "Tooltip": "Seek the currently audible YouTube tab.",
      "Icon": "assets/action-icon",
      "Controllers": ["Encoder"],
      "Encoder": {
        "layout": "$B1",
        "TriggerDescriptions": {
          "Rotate": "Seek by 2 seconds",
          "Push": "Restart video"
        }
      },
      "States": [
        {
          "Image": "assets/action-icon"
        }
      ]
    }
  ]
}
```

- [ ] **Step 2: Add simple SVG icon**

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
  <rect width="144" height="144" rx="18" fill="#111827"/>
  <path d="M45 38h54a19 19 0 0 1 19 19v30a19 19 0 0 1-19 19H45a19 19 0 0 1-19-19V57a19 19 0 0 1 19-19Z" fill="#ff0033"/>
  <path d="M64 57v30l28-15-28-15Z" fill="#ffffff"/>
</svg>
```

- [ ] **Step 3: Add build script**

```js
import { build } from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const pluginDir = path.join(root, "com.jesses.youtubedial.sdPlugin");
const extensionDir = path.join(root, "dist", "chrome-extension");

await fs.mkdir(pluginDir, { recursive: true });
await fs.mkdir(extensionDir, { recursive: true });

await build({
  entryPoints: ["src/plugin/plugin.ts"],
  bundle: true,
  platform: "node",
  target: "node20",
  outfile: path.join(pluginDir, "plugin.js"),
  external: ["@elgato/streamdeck"]
});

await build({
  entryPoints: ["src/helper/main.ts"],
  bundle: true,
  platform: "node",
  target: "node20",
  outfile: path.join(pluginDir, "helper.js")
});

await build({
  entryPoints: ["src/extension/background.ts"],
  bundle: true,
  platform: "browser",
  target: "chrome116",
  outfile: path.join(extensionDir, "background.js"),
  format: "esm"
});

await build({
  entryPoints: ["src/extension/content.ts"],
  bundle: true,
  platform: "browser",
  target: "chrome116",
  outfile: path.join(extensionDir, "content.js")
});

await fs.copyFile("src/extension/manifest.json", path.join(extensionDir, "manifest.json"));
```

- [ ] **Step 4: Run build**

Run: `npm run build`

Expected: `com.jesses.youtubedial.sdPlugin/plugin.js`, `com.jesses.youtubedial.sdPlugin/helper.js`, and `dist/chrome-extension/manifest.json` exist.

- [ ] **Step 5: Commit**

```bash
git add com.jesses.youtubedial.sdPlugin scripts/build.mjs dist/chrome-extension/manifest.json
git commit -m "build: add plugin and extension outputs"
```

## Task 8: Smoke Test and User Setup Docs

**Files:**
- Create: `scripts/smoke-helper.mjs`
- Create: `README.md`

- [ ] **Step 1: Add helper smoke test**

```js
import { WebSocket } from "ws";
import { spawn } from "node:child_process";

const helper = spawn(process.execPath, ["com.jesses.youtubedial.sdPlugin/helper.js"], { stdio: "ignore", windowsHide: true });
await new Promise((resolve) => setTimeout(resolve, 500));

const extension = new WebSocket("ws://127.0.0.1:43871");
const plugin = new WebSocket("ws://127.0.0.1:43871");

await Promise.all([
  new Promise((resolve) => extension.once("open", resolve)),
  new Promise((resolve) => plugin.once("open", resolve))
]);

const received = new Promise((resolve) => extension.once("message", (data) => resolve(JSON.parse(data.toString()))));
extension.send(JSON.stringify({ type: "hello", role: "extension" }));
plugin.send(JSON.stringify({ type: "hello", role: "plugin" }));
plugin.send(JSON.stringify({ type: "command", command: "seekBy", seconds: 2, requestId: "smoke" }));

const message = await received;
if (message.command !== "seekBy" || message.seconds !== 2) {
  throw new Error(`Unexpected helper message: ${JSON.stringify(message)}`);
}

plugin.close();
extension.close();
helper.kill();
console.log("helper smoke test passed");
```

- [ ] **Step 2: Add user README**

```md
# YouTube Dial

This is a Windows-only Stream Deck Plus plugin for controlling the currently audible YouTube tab in Chrome.

## What It Does

- Rotate clockwise: seek forward 2 seconds per tick.
- Rotate counterclockwise: seek backward 2 seconds per tick.
- Press the dial: restart the current video.
- Touch strip: shows connection and YouTube target status.

## Build

```powershell
npm install
npm test
npm run build
```

## Load The Chrome Extension

1. Open Chrome.
2. Go to `chrome://extensions`.
3. Enable Developer mode.
4. Click Load unpacked.
5. Select `dist/chrome-extension`.

## Load The Stream Deck Plugin

1. Open the Stream Deck app.
2. Install or open `com.jesses.youtubedial.sdPlugin`.
3. Drag "YouTube Dial Scrub" onto a Stream Deck Plus dial.

## Use It

1. Start a YouTube video in Chrome.
2. Leave it playing so Chrome marks the tab as audible.
3. Use the dial to seek or press to restart.

If the touch strip shows "No YouTube audio", start playback in a YouTube tab. If it shows "Chrome extension offline", reload the Chrome extension.
```

- [ ] **Step 3: Run full verification**

Run:

```bash
npm test
npm run build
npm run smoke:helper
```

Expected: all commands pass.

- [ ] **Step 4: Commit**

```bash
git add scripts/smoke-helper.mjs README.md
git commit -m "docs: add setup and smoke test"
```

## Self-Review Checklist

- Spec coverage:
  - 2-second dial seek is implemented in Task 6.
  - Restart on press is implemented in Task 6.
  - Currently audible YouTube tab targeting is implemented in Task 5.
  - Background/minimized Chrome support is addressed by extension-tab control rather than keyboard focus.
  - YouTube Music is excluded in Task 5 while URL matching is isolated for future extension.
  - Touch strip status is implemented in Task 6.
  - Local helper bridge is implemented in Task 3.
- Placeholder scan: no `TBD`, no `TODO`, no missing file names.
- Type consistency: `CommandMessage`, `StatusMessage`, and status state names are shared through `src/shared/protocol.ts`.
