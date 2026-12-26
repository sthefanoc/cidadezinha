import { catalogFor } from "@cidadezinha/content/catalog";
import type { Locale } from "@cidadezinha/content";
import {
  healthResponse,
  type GameView,
  type RoomView,
  type Action,
} from "@cidadezinha/protocol";
import type { TFunction } from "i18next";
import { useState, useSyncExternalStore } from "react";
import type { Socket } from "socket.io-client";
import { useGame } from "./use-game.js";
import { Chat } from "./chat.js";
import "./table.css";

const catalog = catalogFor("v1");
function categoryIcon(id: string) {
  return <img className="badge" src={`/art/categories/${id}.svg`} alt="" />;
}
const role = (id: string | null) => catalog.roles.find((r) => r.id === id);
const design = (id: string) =>
  catalog.designs.find((d) => d.id === id.split(":")[0]);
const event = (id: string | null) => catalog.events.find((e) => e.id === id);
type Props = {
  room: RoomView;
  matchId: string;
  socket: Socket;
  online: boolean;
  t: TFunction;
  rematch: () => Promise<unknown>;
};
type Context = { game: GameView; room: RoomView; t: TFunction; lang: Locale };
function labels({ game, room, lang, t }: Context) {
  const player = (id: string | null) =>
    room.members.find((m) => m.guestId === id)?.nickname ?? "—";
  function target(id: string) {
    const category = catalog.categories.find((c) => c.id === id);
    if (category) return category.name[lang];
    const owner = game.players.find((p) =>
      p.buildings.some((b) => b.cardId === id),
    );
    return owner
      ? `${player(owner.guestId)} · ${design(id)?.name[lang]}`
      : player(id);
  }
  function describe(e: GameView["history"][number]) {
    const actor = "actor" in e ? player(e.actor) : "";
    const name = "role" in e ? role(e.role)?.name[lang] : "";
    switch (e.kind) {
      case "morning":
        return event(e.headline)?.name[lang];
      case "turn":
        return t("logTurn", { actor, role: name });
      case "pass":
        return t("logPass", { actor });
      case "build":
        return t("opened", {
          actor,
          building: design(e.designId)?.phrase[lang],
          cost: t("coins", { count: e.cost }),
        });
      case "power":
        return (
          t("logPower", { actor, role: name }) +
          (e.target ? ` → ${target(e.target)}` : "")
        );
      case "council":
        return t("logVote", {
          outcome: t(e.passed ? "passed" : "failed"),
          names:
            [
              ...e.contributors.map(player),
              ...(e.bankVote ? [t("bank")] : []),
            ].join(", ") || t("nobody"),
        });
      case "night":
        return t("logNight", {
          actor,
          coins: t("coins", {
            count: e.income + e.eventBonus + e.bankerBonus + e.mayorBonus,
          }),
          scandals: e.scandals,
        });
    }
  }
  return { player, target, describe };
}

function Town(ctx: Context) {
  const { game, room, t, lang } = ctx;
  const { player } = labels(ctx);
  return (
    <section className="districts" aria-label={t("town")}>
      {game.players.map((p) => {
        const id = p.guestId;
        const member = room.members.find((m) => m.guestId === id);
        return (
          <article
            key={id}
            className={game.activeId === id ? "active-seat" : ""}
          >
            <div className="flex flex-wrap justify-between gap-1">
              <strong>
                <bdi>{player(id)}</bdi> {room.guestId === id && `(${t("you")})`}
              </strong>
              <b>★ {p.score.total}</b>
            </div>
            <div className="flex gap-2 flex-wrap text-sm text-clay font-bold">
              {id === game.firstId && <span>{t("first")}</span>}
              {!member?.connected && <span>{t("offline")}</span>}
              {p.submitted && <span>✓ {t("submitted")}</span>}
              {p.role && <span>{role(p.role)?.name[lang]}</span>}
            </div>
            <p>
              {t("coins", { count: p.coins })} · {t("evidence")} {p.evidence}
            </p>
            {game.phase === "finished" && (
              <dl>
                {Object.entries(p.score).map(([k, n]) => (
                  <div
                    key={k}
                    className="flex justify-between border-t border-ink/25"
                  >
                    <dt>{t(k)}</dt>
                    <dd>
                      {k === "penalties" ? "−" : ""}
                      {n}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <ul className="mt-2 grid gap-1">
              {p.buildings.map((b) => {
                const d = design(b.cardId);
                return (
                  d && (
                    <li key={b.cardId} className={`lot ${d.category}`}>
                      {categoryIcon(d.category)} {d.name[lang]} ·{" "}
                      {
                        catalog.categories.find((c) => c.id === d.category)
                          ?.name[lang]
                      }{" "}
                      {b.suspended && <strong>{t("suspended")}</strong>}
                    </li>
                  )
                );
              })}
            </ul>
            {!p.buildings.length && <small>{t("empty")}</small>}
          </article>
        );
      })}
    </section>
  );
}

type Choice = { action: Action; label: string };
function Decisions({
  ctx,
  chatOnly,
  closeChat,
  submit,
  busy,
}: {
  ctx: Context;
  chatOnly: boolean;
  closeChat: () => void;
  submit: (a: Action) => void;
  busy: boolean;
}) {
  const { t, lang, game } = ctx;
  const [rank, setRank] = useState<string[]>([]);
  const { target } = labels(ctx);
  const { legal } = game;
  const [choice, setChoice] = useState<Choice>();
  const [hand, setHand] = useState(legal.pass);
  const mine = role(game.role);
  const me = game.players.find((p) => p.guestId === ctx.room.guestId);
  const peek = event(game.preview);
  function pick(action: Action, label: string) {
    return (
      <button
        className="action primary"
        type="button"
        disabled={busy}
        onClick={() => setChoice({ action, label })}
      >
        {label}
      </button>
    );
  }
  return (
    <>
      <div className="tray-tabs">
        <button
          type="button"
          className="action"
          aria-pressed={!chatOnly && !hand}
          onClick={() => {
            closeChat();
            setHand(false);
          }}
        >
          {t("town")}
        </button>
        <button
          type="button"
          className="action"
          aria-pressed={!chatOnly && hand}
          onClick={() => {
            closeChat();
            setHand(true);
          }}
        >
          {t("hand")} ({game.hand.length})
        </button>
      </div>
      {choice && !busy && (
        <dialog
          aria-label={t("confirm")}
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onCancel={() => setChoice(undefined)}
        >
          <strong>{choice.label}</strong>
          <p>{t("finalChoice")}</p>
          <div className="flex flex-wrap gap-2 mt-4">
            <button
              type="button"
              className="action"
              onClick={() => setChoice(undefined)}
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              disabled={busy}
              className="action primary"
              onClick={() => {
                submit(choice.action);
                setChoice(undefined);
              }}
            >
              {t("confirm")}
            </button>
          </div>
        </dialog>
      )}
      {hand ? (
        <section className="grid gap-3">
          <h3>{t("private")}</h3>
          {me && (
            <strong>
              {t("coins", { count: me.coins })} · {t("evidence")} {me.evidence}{" "}
              · ★ {me.score.total}
            </strong>
          )}
          {mine && (
            <article className="role-note">
              <img
                className="portrait"
                alt=""
                src={`/art/roles/${mine.id}.svg`}
              />
              <h3>{mine.name[lang]}</h3>
              <p>{mine.power[lang]}</p>
              <div className="flex gap-2 flex-wrap mt-2">
                {legal.powerTargets.map((id) => (
                  <div key={id ?? "self"}>
                    {pick(
                      { type: "power", target: id },
                      id ? t("target", { name: target(id) }) : t("power"),
                    )}
                  </div>
                ))}
              </div>
              {peek && (
                <p>
                  <b>{t("tomorrow")}</b> · {peek.name[lang]} ·{" "}
                  {peek.description[lang]}
                </p>
              )}
            </article>
          )}
          {legal.pass && pick({ type: "pass" }, t("pass"))}
          <div className="cards">
            {game.hand.map((cardId) => {
              const d = design(cardId);
              if (!d) return null;
              const build = legal.builds.find((b) => b.cardId === cardId);
              return (
                <article key={cardId} className={d.category}>
                  <span className="category">
                    {categoryIcon(d.category)}{" "}
                    {
                      catalog.categories.find((c) => c.id === d.category)?.name[
                        lang
                      ]
                    }
                  </span>
                  <img
                    className="building"
                    alt=""
                    src={`/art/designs/${d.id}.svg`}
                  />
                  <h3>{d.name[lang]}</h3>
                  <p>
                    {t("coins", { count: d.cost })} · ★ {d.prestige}
                  </p>
                  {d.income > 0 && (
                    <small>
                      {t("income", { count: d.income })}{" "}
                      {d.evidence ? t("risk") : ""}
                    </small>
                  )}
                  {build &&
                    pick(
                      { type: "build", cardId },
                      t("build", {
                        name: d.name[lang],
                        cost: t("coins", { count: build.cost }),
                      }),
                    )}
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <>
          {legal.rank && (
            <section className="grid gap-3">
              <p>{t("rankHint")}</p>
              <div className="roles">
                {catalog.roles.map((r) => {
                  const index = rank.indexOf(r.id);
                  return (
                    <button
                      type="button"
                      key={r.id}
                      aria-pressed={index >= 0}
                      disabled={busy || (rank.length === 3 && index < 0)}
                      onClick={() =>
                        setRank(
                          index < 0
                            ? [...rank, r.id]
                            : rank.filter((id) => id !== r.id),
                        )
                      }
                    >
                      <img
                        className="portrait"
                        alt=""
                        src={`/art/roles/${r.id}.svg`}
                      />
                      <strong>
                        {index >= 0 && `${index + 1}. `}
                        {r.name[lang]}
                      </strong>
                      <br />
                      <small>{r.power[lang]}</small>
                    </button>
                  );
                })}
              </div>
              {rank.length === 3 && (
                <button
                  className="action primary"
                  disabled={busy}
                  type="button"
                  onClick={() =>
                    setChoice({
                      action: { type: "rank", roles: rank },
                      label: rank.map((id) => role(id)?.name[lang]).join(" → "),
                    })
                  }
                >
                  {t("rank")}
                </button>
              )}
            </section>
          )}
          {legal.pledges.length > 0 && (
            <section className="grid gap-3">
              <p>{t("voteHint")}</p>
              {legal.pledges.map((coins) => (
                <div key={coins}>
                  {pick(
                    { type: "pledge", coins },
                    t(coins ? "pledge" : "keep"),
                  )}
                </div>
              ))}
            </section>
          )}
          <Town {...ctx} />
        </>
      )}
    </>
  );
}

const phone = matchMedia("(max-width: 879px)");
function subscribePhone(update: () => void) {
  phone.addEventListener("change", update);
  return () => phone.removeEventListener("change", update);
}

export function Table({ room, socket, matchId, online, t, rematch }: Props) {
  const {
    view: game,
    error,
    pending,
    refresh,
    submit,
  } = useGame(socket, matchId, online, room.guestId, room.roomId);
  const narrow = useSyncExternalStore(subscribePhone, () => phone.matches);
  const [chat, setChat] = useState(false);
  const [again, setAgain] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const lang = document.documentElement.lang as Locale;
  const warning = error && (
    <p role="alert">
      {t(error)}{" "}
      <button type="button" className="action" onClick={refresh}>
        {t("retry")}
      </button>
    </p>
  );
  if (!game)
    return (
      warning || <p role="status">{t(online ? "busy" : "reconnecting")}</p>
    );
  const ctx = { room, game, t, lang };
  const { player, describe } = labels(ctx);
  const news = event(game.headline);
  const finished = game.phase === "finished";
  const paused = room.match?.status === "paused";
  const busy = paused || !online || !!pending || saving;
  async function reset() {
    setSaving(true);
    setFailed(false);
    try {
      healthResponse.parse(await rematch());
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
      setAgain(false);
    }
  }
  return (
    <div className="tabletop">
      <header className="gazette">
        <div className="edition">
          <b>{t("today")}</b>
          <span>{t("round", { n: game.round })}</span>
        </div>
        {news && (
          <img className="cover" alt="" src={`/art/events/${news.id}.svg`} />
        )}
        <h2>{news?.name[lang]}</h2>
        <p>{news?.description[lang]}</p>
      </header>
      <section className="decision" aria-live="polite">
        <h3>{t(game.phase)}</h3>
        {finished ? (
          <strong>
            {t("winners", { names: game.winners.map(player).join(", ") })}
          </strong>
        ) : !online ? (
          t("reconnecting")
        ) : paused ? (
          t("paused")
        ) : pending ? (
          t("sent")
        ) : game.activeId ? (
          game.legal.pass ? (
            t("myTurn")
          ) : (
            t("acting", { name: player(game.activeId) })
          )
        ) : game.legal.rank || game.legal.pledges.length ? null : (
          t("waitSub")
        )}
      </section>
      {warning}
      <div
        className={`table-layout ${chat ? "chatting" : ""} ${finished ? "ended" : ""}`}
      >
        <aside>
          <Chat
            control={{ open: chat, toggle: setChat }}
            t={t}
            online={online}
            socket={socket}
            guest={room.guestId}
          />
          <details>
            <summary>{t("rules")}</summary>
            {[
              room.match?.preset === "tutorial"
                ? "tutorialHint"
                : "standardHint",
              "ruleText",
              "detailRules",
              "economy",
              "voteHint",
              "scoring",
            ].map((k) => (
              <p className="mb-3" key={k}>
                {t(k)}
              </p>
            ))}
          </details>
          <details>
            <summary>{t("history")}</summary>
            <ol className="max-h-72 overflow-y-auto">
              {game.history
                .map((e, index) => (
                  <li
                    className="border-t border-ink/20 py-2"
                    key={String(index) + e.kind}
                  >
                    {e.round} · {describe(e)}
                  </li>
                ))
                .reverse()}
            </ol>
          </details>
        </aside>
        <div className="board grid gap-4 content-start min-w-0">
          {finished ? (
            <>
              {room.guestId === room.hostId &&
                (again ? (
                  <div>
                    <p>{t("againHint")}</p>
                    <button
                      type="button"
                      className="action"
                      onClick={() => setAgain(false)}
                    >
                      {t("cancel")}
                    </button>{" "}
                    <button
                      className="action primary"
                      disabled={busy}
                      type="button"
                      onClick={reset}
                    >
                      {t("confirm")}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="action primary"
                    disabled={busy}
                    onClick={() => setAgain(true)}
                  >
                    {t("again")}
                  </button>
                ))}
              {failed && <p role="alert">{t("actionError")}</p>}
              <Town {...ctx} />
            </>
          ) : (
            <Decisions
              key={game.phaseId}
              chatOnly={chat && narrow}
              closeChat={() => {
                if (narrow) setChat(false);
              }}
              ctx={ctx}
              busy={busy}
              submit={submit}
            />
          )}
        </div>
      </div>
    </div>
  );
}
