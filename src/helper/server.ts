import { WebSocket, WebSocketServer } from "ws";
import { isCommandMessage, isRecord, isStatusMessage } from "../shared/protocol";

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

      if (isStatusMessage(message) && clients.get(socket) === "extension") {
        const plugin = findClient(clients, "plugin");
        if (plugin) plugin.send(JSON.stringify(message));
      }
    });

    socket.on("close", () => clients.delete(socket));
    socket.on("error", () => clients.delete(socket));
  });

  await new Promise<void>((resolve) => wss.once("listening", resolve));
  const address = wss.address();
  const port = typeof address === "object" && address ? address.port : options.port;

  return {
    port,
    close: () =>
      new Promise((resolve, reject) => {
        for (const client of wss.clients) client.close();
        wss.close((error) => (error ? reject(error) : resolve()));
      })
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
