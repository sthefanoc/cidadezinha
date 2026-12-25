import { registerChat } from "./chat.js";
import { Pool } from "pg";
import { access } from "./access.js";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import sirv from "sirv";
import { probeRequest, type ProbeResponse } from "@cidadezinha/protocol";

export function createService(origin: string, pool = new Pool()) {
  const parsed = new URL(origin);
  if (
    parsed.origin !== origin ||
    !(
      parsed.protocol === "https:" ||
      (parsed.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(parsed.hostname))
    )
  )
    throw new Error("Invalid PUBLIC_ORIGIN");
  const assets = sirv(
    fileURLToPath(new URL("../../web/dist/", import.meta.url)),
  );
  const http = createServer((req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.url?.startsWith("/api/")) {
      void api(req, res);
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405).end();
      return;
    }
    if (req.url === "/health") {
      res
        .writeHead(200, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        })
        .end(JSON.stringify({ status: "ok" }));
      return;
    }
    assets(req, res);
  });
  const io = new Server(http, {
    serveClient: false,
    transports: ["websocket"],
    maxHttpBufferSize: 16384,
    allowRequest: (req, done) => done(null, req.headers.origin === origin),
  });
  const api = access(pool, origin, io);
  registerChat(pool, io);
  io.on("connection", (socket) => {
    socket.on(
      "probe",
      (input: unknown, ack?: (reply: ProbeResponse) => void) => {
        if (typeof ack === "function")
          ack(
            probeRequest.safeParse(input).success
              ? { status: "ok" }
              : { error: "INVALID_REQUEST" },
          );
      },
    );
  });
  return { http, io };
}
