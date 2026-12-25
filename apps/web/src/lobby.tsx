import type { TFunction } from "i18next";
import { useState } from "react";
import { type RoomView, healthResponse } from "@cidadezinha/protocol";

export function Lobby({
  view,
  t,
  online,
  post,
}: {
  view: RoomView;
  t: TFunction;
  online: boolean;
  post: (path: string, body: unknown) => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [choice, setChoice] = useState("standard");
  const { match, members } = view;
  const preset = match?.preset ?? choice;
  const host = view.hostId === view.guestId;
  const me = members.find((m) => m.guestId === view.guestId);
  const eligible =
    members.length >= 3 &&
    members.length <= 8 &&
    members.every((m) => m.connected && m.ready);
  async function act(path: string, body: unknown) {
    setBusy(true);
    setError(false);
    setConfirm(false);
    try {
      healthResponse.parse(await post(path, body));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  const disabled = busy || !online;
  const date = new Intl.DateTimeFormat(document.documentElement.lang, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(view.expiresAt));
  return (
    <section className="grid gap-3">
      <details>
        <summary className="font-bold cursor-pointer py-3">
          {t("rules")}
        </summary>
        <p>{t("ruleText")}</p>
      </details>
      {match && match.status !== "lobby" ? (
        <h3 role="status" className="font-bold text-xl">
          {t(match.status === "active" ? "started" : "paused")}
        </h3>
      ) : (
        <>
          {host ? (
            <label>
              {t("preset")}
              <select
                className="field mt-1"
                value={preset}
                disabled={disabled}
                onChange={(e) => {
                  const next = e.target.value;
                  setChoice(next);
                  setConfirm(false);
                  if (match) void act("preset", { preset: next });
                }}
              >
                <option value="standard">{t("standard")}</option>
                <option value="tutorial">{t("tutorial")}</option>
              </select>
            </label>
          ) : match ? (
            <strong>{t(preset)}</strong>
          ) : (
            <p>{t("waitHost")}</p>
          )}
          {(match || host) && (
            <p>{t(preset === "standard" ? "standardHint" : "tutorialHint")}</p>
          )}
          {!match && host && (
            <button
              className="action primary"
              type="button"
              disabled={disabled}
              onClick={() => act("match", { preset })}
            >
              {t("createMatch")}
            </button>
          )}
          {match && (
            <>
              <p className="text-sm">{t("need")}</p>
              <button
                className="action"
                type="button"
                disabled={disabled}
                onClick={() => act("ready", { ready: !me?.ready })}
              >
                {t(me?.ready ? "unready" : "markReady")}
              </button>
              {host &&
                (confirm && eligible ? (
                  <>
                    <p role="alert">{t("lock")}</p>
                    <button
                      type="button"
                      className="action primary"
                      disabled={disabled}
                      onClick={() => act("start", {})}
                    >
                      {t("confirm")}
                    </button>
                    <button
                      className="action"
                      type="button"
                      onClick={() => setConfirm(false)}
                    >
                      {t("cancel")}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="action primary"
                    disabled={disabled || !eligible}
                    onClick={() => setConfirm(true)}
                  >
                    {t("begin")}
                  </button>
                ))}
            </>
          )}
        </>
      )}
      {error && <p role="alert">{t("actionError")}</p>}
      <p className="text-sm">{t("expires", { date })}</p>
    </section>
  );
}
