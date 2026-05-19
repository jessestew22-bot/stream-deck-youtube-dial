import { spawn } from "node:child_process";
import { WebSocket } from "ws";

const helper = spawn(process.execPath, ["com.jesses.youtubedial.sdPlugin/helper.js"], {
  stdio: "ignore",
  windowsHide: true
});

try {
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
  console.log("helper smoke test passed");
} finally {
  helper.kill();
}
