import {
  chatSend,
  chatSendResponse,
  chatMessage,
  chatHistoryResponse,
  type ChatMessage,
} from "@cidadezinha/protocol";
import type { TFunction } from "i18next";
import type { Socket } from "socket.io-client";
import { useEffect, useState, useRef } from "react";

function combine(old: ChatMessage[], batch: ChatMessage[]) {
  const seen = new Map(old.map((m) => [m.sequence, m]));
  for (const m of batch) seen.set(m.sequence, m);
  return [...seen.values()].sort((a, b) =>
    Number(BigInt(a.sequence) - BigInt(b.sequence)),
  );
}

export function Chat({
  control,
  socket,
  t,
  guest,
  online,
}: {
  control?: { open: boolean; toggle: (value: boolean) => void };
  socket: Socket;
  t: TFunction;
  guest: string;
  online: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const open = control?.open ?? expanded;
  const setOpen = control?.toggle ?? setExpanded;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unread, setUnread] = useState(0);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cursor, setCursor] = useState<string>();
  const [older, setOlder] = useState<string>();
  const [retry, setRetry] = useState(0);
  const pending = useRef<{ clientMessageId: string; body: string } | null>(
    null,
  );
  const bottom = useRef<HTMLDivElement>(null);
  const latest = messages.at(-1)?.sequence;
  useEffect(() => {
    if (open && latest)
      bottom.current?.scrollTo(0, bottom.current.scrollHeight);
  }, [open, latest]);
  useEffect(() => {
    function receive(data: unknown) {
      const message = chatMessage.safeParse(data);
      if (!message.success) return;
      setMessages((old) => combine(old, [message.data]));
      if (!open && message.data.guestId !== guest) setUnread((n) => n + 1);
    }
    socket.on("chat:message", receive);
    return () => {
      socket.off("chat:message", receive);
    };
  }, [socket, guest, open]);
  useEffect(() => {
    if (!online) return;
    if (retry > 0) setError("");
    let alive = true;
    socket
      .timeout(7000)
      .emitWithAck("chat:history", older ? { before: older } : {})
      .then((raw: unknown) => {
        if (!alive) return;
        const result = chatHistoryResponse.parse(raw);
        if ("error" in result) throw Error();
        setMessages((old) => combine(old, result.messages));
        // A cached message may predate a gap across reconnects. Page from the server batch only.
        setCursor(result.hasMore ? result.messages[0]?.sequence : undefined);
      })
      .catch(() => {
        if (alive) setError("historyError");
      });
    return () => {
      alive = false;
    };
  }, [socket, online, older, retry]);
  useEffect(() => {
    function reconnect() {
      setCursor(undefined);
      setOlder(undefined);
    }
    socket.on("connect", reconnect);
    return () => {
      socket.off("connect", reconnect);
    };
  }, [socket]);
  async function send() {
    if (!online || busy) return;
    const request =
      pending.current?.body === body
        ? pending.current
        : { body, clientMessageId: crypto.randomUUID() };
    if (!chatSend.safeParse(request).success) {
      setError("invalidMessage");
      return;
    }
    pending.current = request;
    setBusy(true);
    setError("");
    try {
      const result = chatSendResponse.parse(
        await socket.timeout(7000).emitWithAck("chat:send", request),
      );
      if ("error" in result) {
        setError(result.error === "RATE_LIMITED" ? "chatLimit" : "chatError");
        return;
      }
      setMessages((old) => combine(old, [result.message]));
      setBody("");
      pending.current = null;
    } catch {
      setError("chatError");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="chat-panel grid gap-2 min-w-0">
      <button
        type="button"
        className="action flex justify-between gap-2"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setUnread(0);
        }}
      >
        {t("chat")}
        <span aria-live="polite">
          {unread > 0 && t("unread", { count: unread })}
        </span>
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="chat-feed grid min-w-0 gap-2">
          {cursor && (
            <button
              className="action"
              type="button"
              disabled={!online}
              onClick={() => setOlder(cursor)}
            >
              {t("older")}
            </button>
          )}
          <div
            role="log"
            ref={bottom}
            aria-label={t("chat")}
            className="max-h-64 overflow-auto grid gap-3 min-w-0"
          >
            {!messages.length && <p>{t("emptyChat")}</p>}
            {messages.map((m) => (
              <div key={m.sequence} className="wrap-anywhere">
                <bdi className="text-sm font-bold">{m.nickname}</bdi>
                <p dir="auto" className="whitespace-pre-wrap">
                  {m.body}
                </p>
              </div>
            ))}
          </div>
          <form
            className="grid gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <input
              className="field"
              aria-label={t("message")}
              placeholder={t("message")}
              value={body}
              disabled={busy}
              onChange={(e) => setBody(e.target.value)}
            />
            <div className="flex justify-between items-center">
              <small>{[...body].length}/500</small>
              <button
                className="action primary"
                type="submit"
                disabled={!online || busy || !body.trim()}
              >
                {t("send")}
              </button>
            </div>
          </form>
          {error && (
            <div role="alert">
              {t(error)}{" "}
              {error === "historyError" && (
                <button
                  className="action"
                  type="button"
                  onClick={() => setRetry((v) => v + 1)}
                >
                  {t("retry")}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
