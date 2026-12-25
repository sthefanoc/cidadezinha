import {
  gameView,
  gameAck,
  gameCommand,
  gameSyncResponse,
  type GameCommand,
  type GameView,
  type Action,
} from "@cidadezinha/protocol";
import type { Socket } from "socket.io-client";
import { useEffect, useState, useRef } from "react";

export function useGame(
  socket: Socket,
  matchId: string,
  online: boolean,
  guestId: string,
  roomId: string,
) {
  const [view, setView] = useState<GameView>();
  const key = `pending:${roomId}:${guestId}:${matchId}`;
  const [pending, setPending] = useState<GameCommand | undefined>(() => {
    try {
      const saved = gameCommand.safeParse(
        JSON.parse(sessionStorage.getItem(key) ?? "null"),
      );
      if (saved.success && saved.data.matchId === matchId) return saved.data;
    } catch {
      /* Storage may be disabled. Keep retries in memory. */
    }
    return undefined;
  });
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const current = useRef<GameView | undefined>(undefined);
  useEffect(() => {
    if (!online) return;
    let active = true;
    let syncing = false;
    function apply(next: GameView) {
      if (
        !active ||
        next.matchId !== matchId ||
        (current.current && next.revision <= current.current.revision)
      )
        return;
      current.current = next;
      setView(next);
    }
    async function sync() {
      if (syncing || !active || !socket.connected) return;
      syncing = true;
      try {
        const response = gameSyncResponse.parse(
          await socket.timeout(6000).emitWithAck("game:sync", {}),
        );
        if ("error" in response || !response.view) throw Error();
        apply(response.view);
        if (active) setError((old) => (old === "syncError" ? "" : old));
      } catch {
        if (active) setError("syncError");
      } finally {
        syncing = false;
      }
    }
    function receive(raw: unknown) {
      const next = gameView.safeParse(raw);
      if (!next.success) {
        void sync();
        return;
      }
      if (current.current && next.data.revision > current.current.revision + 1)
        void sync();
      apply(next.data);
    }
    socket.on("game:view", receive);
    void sync();
    const timer = setInterval(sync, 15000);
    async function send(command: GameCommand) {
      try {
        const ack = gameAck.parse(
          await socket.timeout(6000).emitWithAck("game:command", command),
        );
        if (!active) return;
        if ("error" in ack)
          setError(ack.error === "STALE" ? "stale" : "reject");
        else if (ack.commandId !== command.commandId) throw Error();
        try {
          sessionStorage.removeItem(key);
        } catch {
          /* Storage unavailable. */
        }
        setPending(undefined);
      } catch {
        if (active) {
          void sync();
          setError("syncError");
          timeout = setTimeout(
            () => setRetry((n) => n + 1),
            Math.min(3000 * (retry + 1), 15000),
          );
        }
      }
    }
    let timeout: ReturnType<typeof setTimeout> | undefined;
    if (pending) void send(pending);
    return () => {
      active = false;
      clearTimeout(timeout);
      clearInterval(timer);
      socket.off("game:view", receive);
    };
  }, [socket, matchId, online, pending, retry, key]);
  function submit(action: Action) {
    if (!view || pending || !online) return;
    setError("");
    const command: GameCommand = {
      matchId,
      commandId: crypto.randomUUID(),
      action,
      ...(action.type === "rank" || action.type === "pledge"
        ? { phaseId: view.phaseId }
        : { expectedRevision: view.revision }),
    };
    try {
      sessionStorage.setItem(key, JSON.stringify(command));
    } catch {
      /* Memory-only retry. */
    }
    setPending(command);
  }
  return {
    view,
    error,
    pending,
    submit,
    refresh: () => {
      setError("");
      setRetry((n) => n + 1);
    },
  };
}
