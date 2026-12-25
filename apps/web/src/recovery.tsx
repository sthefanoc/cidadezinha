import { healthResponse, type RoomView } from "@cidadezinha/protocol";
import type { TFunction } from "i18next";
import { useState } from "react";

type Props = {
  view: RoomView;
  t: TFunction;
  online: boolean;
  post: (path: string, body: unknown) => Promise<unknown>;
};
export function Recovery({ view, t, online, post }: Props) {
  const [choice, setChoice] = useState<"pause" | "abandon" | "rematch">();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const { match, members } = view;
  if (!match || match.status === "finished") return null;
  const everyone = members.every((m) => m.connected);
  const host = view.hostId === view.guestId;
  const date = new Intl.DateTimeFormat(document.documentElement.lang, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(view.expiresAt));
  const disabled = !online || pending;
  async function act(path: "pause" | "resume" | "abandon" | "rematch") {
    if (!match || disabled) return;
    setChoice(undefined);
    setPending(true);
    setFailed(false);
    try {
      healthResponse.parse(
        await post(
          path,
          path === "rematch"
            ? { preset: match.preset }
            : {
                matchId: match.id,
                ...(path === "pause" ? {} : { pauseId: match.pauseId }),
                ...(path === "abandon" ? { confirmed: true } : {}),
              },
        ),
      );
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }
  function action(path: "pause" | "abandon" | "rematch") {
    return (
      <button
        type="button"
        className="action"
        disabled={disabled}
        onClick={() => setChoice(path)}
      >
        {t(path === "rematch" ? "again" : path)}
      </button>
    );
  }
  return (
    <section className="grid gap-2 mt-2">
      {match.status === "active" && (
        <div className="flex flex-wrap items-center gap-3">
          {action("pause")}
          <small>{t("expires", { date })}</small>
        </div>
      )}
      {match.status === "paused" && (
        <div className="panel grid gap-3 p-4">
          <p>{t("resumeHint")}</p>
          <ul className="flex gap-3 flex-wrap">
            {members.map((m) => (
              <li key={m.guestId}>
                <bdi className="font-bold wrap-anywhere">{m.nickname}</bdi> ·{" "}
                {t(
                  !m.connected
                    ? "offline"
                    : match.confirmed.includes(m.guestId)
                      ? "confirmed"
                      : "waiting",
                )}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="action primary"
              disabled={
                disabled || !everyone || match.confirmed.includes(view.guestId)
              }
              onClick={() => act("resume")}
            >
              {t("resume")}
            </button>
            {host && action("abandon")}
          </div>
          <small>{t("expires", { date })}</small>
        </div>
      )}
      {match.status === "abandoned" && (
        <div className="panel p-4 grid gap-3">
          <p>{t("abandonedHint")}</p>
          {host ? action("rematch") : <p>{t("waitHost")}</p>}
          <small>{t("expires", { date })}</small>
        </div>
      )}
      {choice && (
        <div role="alert" className="panel grid gap-2 p-4">
          <strong>
            {t(
              choice === "pause"
                ? "pauseHint"
                : choice === "abandon"
                  ? "abandonHint"
                  : "againHint",
            )}
          </strong>
          <div className="flex gap-3">
            <button
              type="button"
              className="action"
              onClick={() => setChoice(undefined)}
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              className="action primary"
              disabled={disabled}
              onClick={() => act(choice)}
            >
              {t("confirm")}
            </button>
          </div>
        </div>
      )}
      {pending && <p role="status">{t("busy")}</p>}
      {failed && <p role="alert">{t("actionError")}</p>}
    </section>
  );
}
