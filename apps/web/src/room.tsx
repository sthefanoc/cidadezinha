import type { TFunction } from "i18next";
import { useEffect, useLayoutEffect, useState } from "react";
import { Recovery } from "./recovery.js";
import { Table } from "./table.js";
import { Lobby } from "./lobby.js";
import { Chat } from "./chat.js";
import { io, type Socket } from "socket.io-client";
import {
  roomCreated,
  roomJoined,
  inviteRotated,
  roomView,
  healthResponse,
  type RoomView,
} from "@cidadezinha/protocol";

const initialId = new URLSearchParams(location.hash.slice(1)).has("invite")
  ? null
  : new URLSearchParams(location.search).get("room");

class RequestFailure extends Error {}
async function request(path: string, body?: unknown): Promise<unknown> {
  const response = await fetch(`/api/${path}`, {
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw new RequestFailure(
      response.status === 429
        ? "limited"
        : response.status === 400
          ? "invalid"
          : response.status === 403
            ? "unavailable"
            : "network",
    );
  return await response.json();
}
const failure = (e: unknown) =>
  e instanceof RequestFailure ? e.message : "network";
function roomPath(id: string) {
  return `rooms/${encodeURIComponent(id)}`;
}
function InviteControls({
  t,
  id,
  token,
  setToken,
}: {
  t: TFunction;
  id: string;
  token: string | null;
  setToken: (value: string | null) => void;
}) {
  const [action, setAction] = useState<"invite" | "revoke" | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const url = token
    ? new URL(`/#invite=${encodeURIComponent(token)}`, location.origin).href
    : "";
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("copied");
    } catch {
      setMessage("manual");
    }
  }
  async function confirm() {
    if (!action || busy) return;
    setBusy(true);
    try {
      const result = await request(`${roomPath(id)}/${action}`, {});
      if (action === "invite") {
        setToken(inviteRotated.parse(result).inviteToken);
        setMessage("");
      } else {
        healthResponse.parse(result);
        setToken(null);
        setMessage("revoked");
      }
    } catch (e) {
      setMessage(failure(e));
    } finally {
      setAction(null);
      setBusy(false);
    }
  }
  return (
    <section className="grid gap-3 min-w-0 border-t border-ink/25 pt-5">
      <h3 className="font-bold">{t("invite")}</h3>
      {url && (
        <>
          <p className="text-sm">{t("inviteHint")}</p>
          <input
            className="field"
            type="text"
            aria-label={t("invite")}
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
          />
        </>
      )}
      {action ? (
        <>
          <p role="alert">
            {t(action === "invite" ? "confirmRotate" : "confirmRevoke")}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className="action primary"
              type="button"
              disabled={busy}
              onClick={confirm}
            >
              {t(busy ? "busy" : "confirm")}
            </button>
            <button
              className="action"
              type="button"
              disabled={busy}
              onClick={() => setAction(null)}
            >
              {t("cancel")}
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          {url && (
            <button className="action primary" type="button" onClick={copy}>
              {t("copy")}
            </button>
          )}
          <button
            type="button"
            className="action"
            onClick={() => {
              setAction("invite");
              setMessage("");
            }}
          >
            {t("rotate")}
          </button>
          <button
            type="button"
            className="action text-clay"
            onClick={() => {
              setAction("revoke");
              setMessage("");
            }}
          >
            {t("revoke")}
          </button>
        </div>
      )}
      <p role="status">{message && t(message)}</p>
    </section>
  );
}

export function RoomEntry({
  t,
  onInside,
}: {
  t: TFunction;
  onInside: (inside: boolean) => void;
}) {
  const [invitation, setInvitation] = useState<string | null>(null);
  const [roomId, setRoomId] = useState(initialId);
  const [view, setView] = useState<RoomView | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [channel, setChannel] = useState<Socket | null>(null);
  const [online, setOnline] = useState(false);
  useLayoutEffect(() => {
    // Same-document navigation does not reload the room entry module.
    function consumeInvite() {
      const next = new URLSearchParams(location.hash.slice(1)).get("invite");
      if (next === null) return;
      history.replaceState(null, "", location.pathname + location.search);
      setError("");
      setInvitation(next);
    }
    window.addEventListener("hashchange", consumeInvite);
    consumeInvite();
    return () => window.removeEventListener("hashchange", consumeInvite);
  }, []);
  useEffect(() => {
    if (!view) return;
    const prefix = `pending:${view.roomId}:`;
    const current =
      view.match && ["active", "paused"].includes(view.match.status)
        ? `${prefix}${view.guestId}:${view.match.id}`
        : null;
    try {
      for (const key of Object.keys(sessionStorage)) {
        if (key.startsWith(prefix) && key !== current)
          sessionStorage.removeItem(key);
      }
    } catch {
      /* Storage may be disabled. */
    }
  }, [view]);
  useEffect(() => {
    onInside(roomId !== null);
    if (roomId === null) return;
    let active = true;
    if (attempt > 0) setOnline(false);
    setError("");
    const socket = io({
      autoConnect: false,
      transports: ["websocket"],
      auth: { roomId },
    });
    socket.on("room:view", (data: unknown) => {
      const next = roomView.safeParse(data);
      if (next.success && next.data.roomId === roomId) {
        setView(next.data);
        setOnline(true);
        setError("");
      }
    });
    function unavailable() {
      if (!active) return;
      setView(null);
      setToken(null);
      setChannel(null);
      setOnline(false);
      setError("unavailable");
      socket.disconnect();
    }
    socket.on("disconnect", (reason) => {
      if (!active) return;
      setOnline(false);
      if (reason === "io server disconnect") unavailable();
    });
    socket.on("connect_error", (e) => {
      if (!active) return;
      setOnline(false);
      if (e.message === "UNAVAILABLE") unavailable();
    });
    let last = 0;
    function renew() {
      if (!active || !socket.connected || Date.now() - last < 300000) return;
      last = Date.now();
      void request(`${roomPath(String(roomId))}/activity`, {}).catch((e) => {
        last = 0;
        if (failure(e) === "unavailable") unavailable();
      });
    }
    window.addEventListener("pointerdown", renew);
    window.addEventListener("keydown", renew);

    request(roomPath(roomId))
      .then((data) => {
        if (!active) return;
        const current = roomView.parse(data);
        if (current.roomId !== roomId) throw new RequestFailure("unavailable");
        setView(current);
        setChannel(socket);
        socket.connect();
      })
      .catch((e) => {
        if (active) {
          setView(null);
          setError(failure(e));
        }
      });
    return () => {
      active = false;
      window.removeEventListener("pointerdown", renew);
      window.removeEventListener("keydown", renew);
      socket.disconnect();
    };
  }, [roomId, onInside, attempt]);
  async function submit() {
    if (busy) return;
    const name = nickname.trim();
    if (!name || name.length > 32) {
      setError("invalid");
      return;
    }
    setBusy(true);
    setError("");
    try {
      let id: string;
      if (invitation !== null) {
        if (!/^[A-Za-z0-9_-]{22}$/.test(invitation))
          throw new RequestFailure("unavailable");
        id = roomJoined.parse(
          await request("join", { nickname: name, inviteToken: invitation }),
        ).roomId;
      } else {
        const created = roomCreated.parse(
          await request("rooms", { nickname: name }),
        );
        setToken(created.inviteToken);
        id = created.roomId;
      }
      setInvitation(null);
      history.replaceState(null, "", `/?room=${encodeURIComponent(id)}`);
      setRoomId(id);
    } catch (e) {
      setError(failure(e));
    } finally {
      setBusy(false);
    }
  }
  if (view?.match && channel && view.match.status !== "lobby") {
    return (
      <section className="playing min-w-0">
        <p className="text-sm font-bold text-clay">
          {t(
            view.match.status === "abandoned"
              ? "abandoned"
              : view.match.status === "paused"
                ? "paused"
                : view.match.status === "finished"
                  ? "finished"
                  : "started",
          )}
        </p>
        {!online && (
          <button
            className="action"
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
          >
            {t("refresh")}
          </button>
        )}
        <Recovery
          key={view.match.id + view.match.status + view.match.pauseId}
          t={t}
          view={view}
          online={online}
          post={(path, body) =>
            request(`${roomPath(view.roomId)}/${path}`, body)
          }
        />
        {view.match.status === "abandoned" ? (
          <Chat socket={channel} online={online} guest={view.guestId} t={t} />
        ) : (
          <Table
            key={view.match.id}
            t={t}
            matchId={view.match.id}
            room={view}
            online={online}
            socket={channel}
            rematch={() =>
              request(`${roomPath(view.roomId)}/rematch`, {
                preset: view.match?.preset,
              })
            }
          />
        )}
      </section>
    );
  }
  return (
    <section className="panel w-full max-w-lg mx-auto grid gap-4 min-w-0 p-5 sm:p-8">
      <h2 className="font-display font-bold text-3xl">
        {t(
          roomId !== null
            ? "roster"
            : invitation === null
              ? "welcome"
              : "invited",
        )}
      </h2>
      {roomId === null ? (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label className="font-semibold">
            {t("nickname")}
            <input
              className="field mt-2 font-normal"
              value={nickname}
              autoComplete="nickname"
              maxLength={32}
              placeholder={t("example")}
              onChange={(e) => setNickname(e.target.value)}
              aria-describedby="cookie"
            />
          </label>
          <button className="action primary" type="submit" disabled={busy}>
            {t(busy ? "busy" : invitation === null ? "start" : "join")}
          </button>
          <div className="grid gap-2 border-t border-ink/15 pt-3 text-sm text-ink/80">
            {invitation === null ? (
              <p>{t("hint")}</p>
            ) : (
              <a
                className="underline py-2 inline-flex items-center min-h-11 font-semibold text-ink"
                href="/"
              >
                {t("back")}
              </a>
            )}
            <p id="cookie" className="text-xs sm:text-sm leading-snug">
              {t("warning")}
            </p>
          </div>
        </form>
      ) : view ? (
        <>
          <ul className="grid gap-2">
            {view.members.map((member) => (
              <li
                key={member.guestId}
                className="flex items-center gap-2 flex-wrap"
              >
                <span className="bg-honey rounded-full w-8 h-8 grid place-items-center">
                  {member.seat}
                </span>
                <bdi className="font-bold wrap-anywhere">{member.nickname}</bdi>
                <span className="text-sm">
                  {t(
                    !member.connected
                      ? "offline"
                      : member.ready
                        ? "ready"
                        : "online",
                  )}
                </span>
                {member.guestId === view.hostId && <span>{t("host")}</span>}
                {member.guestId === view.guestId && <span>({t("you")})</span>}
              </li>
            ))}
          </ul>
          {!online && (
            <div role="status">
              {t("reconnecting")}{" "}
              <button
                className="action"
                type="button"
                onClick={() => setAttempt((value) => value + 1)}
              >
                {t("refresh")}
              </button>
            </div>
          )}
          {channel && (
            <Chat socket={channel} guest={view.guestId} t={t} online={online} />
          )}
          <Lobby
            t={t}
            view={view}
            online={online}
            post={(path, body) => request(`${roomPath(roomId)}/${path}`, body)}
          />
          {view.hostId === view.guestId &&
            (!view.match || view.match.status === "lobby") && (
              <InviteControls
                t={t}
                id={roomId}
                token={token}
                setToken={setToken}
              />
            )}
        </>
      ) : error ? (
        <>
          <button
            type="button"
            className="action"
            onClick={() => setAttempt((value) => value + 1)}
          >
            {t("retry")}
          </button>
          <a className="underline py-2" href="/">
            {t("back")}
          </a>
        </>
      ) : (
        <p role="status">{t("busy")}</p>
      )}
      {error && (
        <p role="alert" className="text-clay font-bold">
          {t(error)}
        </p>
      )}
    </section>
  );
}
