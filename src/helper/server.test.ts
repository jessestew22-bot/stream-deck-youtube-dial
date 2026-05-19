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

    await expect(onceMessage(extension)).resolves.toEqual({
      type: "command",
      command: "seekBy",
      seconds: 2,
      requestId: "req-1"
    });

    extension.close();
    plugin.close();
  });

  it("reports extension offline when plugin sends a command before extension connects", async () => {
    const server = await createHelperServer({ port: 0 });
    servers.push(server);
    const plugin = new WebSocket(`ws://127.0.0.1:${server.port}`);
    await new Promise((r) => plugin.once("open", r));

    plugin.send(JSON.stringify({ type: "hello", role: "plugin" }));
    plugin.send(JSON.stringify({ type: "command", command: "restart", requestId: "req-2" }));

    await expect(onceMessage(plugin)).resolves.toEqual({
      type: "status",
      state: "extension_offline",
      message: "Chrome extension offline"
    });

    plugin.close();
  });
});
