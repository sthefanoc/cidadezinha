import type { Locale } from "@cidadezinha/content";
import type { CategoryId } from "@cidadezinha/content/catalog";
import type { TFunction } from "i18next";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  CategoryBadge,
  DevelopmentCard,
  HeadlineCard,
  RoleCard,
  v1Catalog,
} from "./catalog-cards.js";
import "./landing.css";

type PhaseIndex = 0 | 1 | 2 | 3 | 4;
type DeckId = "developments" | "roles" | "headlines";

const STEP_DURATION_MS = 4500;

function getPrefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(getPrefersReducedMotion);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

const LEDGER_BY_PHASE = [
  {
    coins: 6,
    prestige: 0,
    cards: 3,
    evidence: 0,
    coinsChanged: false,
    prestigeChanged: false,
  },
  {
    coins: 6,
    prestige: 0,
    cards: 3,
    evidence: 0,
    coinsChanged: false,
    prestigeChanged: false,
  },
  {
    coins: 6,
    prestige: 3,
    cards: 3,
    evidence: 0,
    coinsChanged: true,
    prestigeChanged: true,
  },
  {
    coins: 6,
    prestige: 5,
    cards: 3,
    evidence: 0,
    coinsChanged: true,
    prestigeChanged: true,
  },
  {
    coins: 8,
    prestige: 5,
    cards: 3,
    evidence: 0,
    coinsChanged: true,
    prestigeChanged: false,
  },
] as const;

function mustFind<T extends { id: string }>(
  items: readonly T[],
  id: string,
): T {
  const found = items.find((item) => item.id === id);
  if (!found) throw new Error(`Missing v1 catalog subject: ${id}`);
  return found;
}

const festaJunina = mustFind(v1Catalog.events, "festaJunina");
const bandstand = mustFind(v1Catalog.designs, "bandstand");
const bakeryDesign = mustFind(v1Catalog.designs, "bakery");
const speakeasy = mustFind(v1Catalog.designs, "speakeasy");
const mayor = mustFind(v1Catalog.roles, "mayor");
const councilor = mustFind(v1Catalog.roles, "councilor");
const barOwner = mustFind(v1Catalog.roles, "barOwner");

function HowItWorks({ locale, t }: { locale: Locale; t: TFunction }) {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="landing-section"
    >
      <div className="landing-header">
        <span className="landing-kicker">{t("howKicker")}</span>
        <h2 id="how-heading" className="landing-title">
          {t("howTitle")}
        </h2>
        <p className="landing-lead">{t("howLead")}</p>
      </div>

      <div className="pillars-grid">
        <article className="pillar-card">
          <span className="pillar-badge">{t("pillarGoalBadge")}</span>
          <h3>{t("pillarGoalTitle")}</h3>
          <p className="text-sm leading-relaxed">{t("pillarGoalBody")}</p>
          <ul className="pillar-list">
            <li>
              <span className="pillar-bullet" aria-hidden="true">
                ★
              </span>
              <span>{t("pillarGoalBuildings")}</span>
            </li>
            <li>
              <span className="pillar-bullet" aria-hidden="true">
                +2
              </span>
              <span>{t("pillarGoalCouncil")}</span>
            </li>
            <li>
              <span className="pillar-bullet" aria-hidden="true">
                +1
              </span>
              <span>{t("pillarGoalDiversity")}</span>
            </li>
            <li>
              <span className="pillar-bullet" aria-hidden="true">
                +1
              </span>
              <span>{t("pillarGoalJournalist")}</span>
            </li>
          </ul>
        </article>

        <article className="pillar-card">
          <span className="pillar-badge">{t("pillarFlowBadge")}</span>
          <h3>{t("pillarFlowTitle")}</h3>
          <p className="text-sm leading-relaxed">{t("pillarFlowBody")}</p>
          <ol className="pillar-list">
            {(
              [
                "pillarFlowStep1",
                "pillarFlowStep2",
                "pillarFlowStep3",
                "pillarFlowStep4",
                "pillarFlowStep5",
              ] as const
            ).map((key, idx) => (
              <li key={key}>
                <span className="pillar-bullet" aria-hidden="true">
                  {idx + 1}
                </span>
                <span>{t(key)}</span>
              </li>
            ))}
          </ol>
        </article>

        <article className="pillar-card">
          <span className="pillar-badge">{t("pillarRiskBadge")}</span>
          <h3>{t("pillarRiskTitle")}</h3>
          <p className="text-sm leading-relaxed">{t("pillarRiskBody")}</p>
          <div className="economy-compare">
            <div className="economy-row">
              <CategoryBadge categoryId="commerce" locale={locale} />
              <p>{t("pillarRiskClean")}</p>
            </div>
            <div className="economy-row">
              <CategoryBadge categoryId="underworld" locale={locale} />
              <p>{t("pillarRiskShady")}</p>
            </div>
            <p className="economy-scandal-callout">{t("pillarRiskScandal")}</p>
          </div>
        </article>
      </div>
    </section>
  );
}

function RoundWalkthrough({ locale, t }: { locale: Locale; t: TFunction }) {
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<PhaseIndex>(0);
  const [playing, setPlaying] = useState<boolean>(
    () => !getPrefersReducedMotion(),
  );
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (reducedMotion) setPlaying(false);
  }, [reducedMotion]);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const nextPhase = ((phase + 1) % 5) as PhaseIndex;
    const timer = window.setTimeout(() => {
      setPhase(nextPhase);
    }, STEP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [playing, reducedMotion, phase]);

  function choosePhase(next: PhaseIndex, focusTab = false) {
    setPlaying(false);
    setPhase(next);
    const el = tabRefs.current[next];
    if (el) {
      if (focusTab) el.focus();
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  function onTabKeyDown(
    e: KeyboardEvent<HTMLButtonElement>,
    index: PhaseIndex,
  ) {
    let next: PhaseIndex | null = null;
    if (e.key === "ArrowRight") next = ((index + 1) % 5) as PhaseIndex;
    else if (e.key === "ArrowLeft") next = ((index + 4) % 5) as PhaseIndex;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 4;
    if (next !== null) {
      e.preventDefault();
      choosePhase(next, true);
    }
  }

  const phaseTabKeys = [
    "walkTab1",
    "walkTab2",
    "walkTab3",
    "walkTab4",
    "walkTab5",
  ] as const;
  const ledger = LEDGER_BY_PHASE[phase];

  return (
    <section
      id="walkthrough"
      aria-labelledby="walkthrough-heading"
      className="landing-section"
    >
      <div className="landing-header">
        <span className="landing-kicker">{t("walkKicker")}</span>
        <h2 id="walkthrough-heading" className="landing-title">
          {t("walkTitle")}
        </h2>
        <p className="landing-lead">{t("walkLead")}</p>
      </div>

      <div className="walkthrough-shell">
        <div className="walkthrough-toolbar">
          <span className="text-sm font-extrabold uppercase tracking-wider">
            {t("walkStepCounter", { current: phase + 1 })}
          </span>
          <div className="walkthrough-controls">
            <button
              type="button"
              className="walkthrough-btn"
              aria-label={t("walkPrev")}
              onClick={() => choosePhase(((phase + 4) % 5) as PhaseIndex)}
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              type="button"
              className="walkthrough-btn play-toggle"
              onClick={() => setPlaying((prev) => !prev)}
            >
              <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
              <span>{t(playing ? "walkPause" : "walkPlay")}</span>
            </button>
            <button
              type="button"
              className="walkthrough-btn"
              aria-label={t("walkNext")}
              onClick={() => choosePhase(((phase + 1) % 5) as PhaseIndex)}
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label={t("walkTabsLabel")}
          className="tab-scroller"
        >
          {phaseTabKeys.map((labelKey, idx) => {
            const stepIndex = idx as PhaseIndex;
            const selected = phase === stepIndex;
            return (
              <button
                key={labelKey}
                ref={(node) => {
                  tabRefs.current[idx] = node;
                }}
                id={`walk-tab-${idx}`}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                className="phase-tab"
                onClick={() => choosePhase(stepIndex)}
                onKeyDown={(e) => onTabKeyDown(e, stepIndex)}
              >
                <span className="phase-step-num" aria-hidden="true">
                  {idx + 1}
                </span>
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </div>

        {playing && !reducedMotion && (
          <div className="walkthrough-progress" aria-hidden="true">
            <div
              key={`${phase}-running`}
              className="walkthrough-progress-bar running"
            />
          </div>
        )}

        <div className="ana-ledger">
          <div className="ana-ledger-seat">
            <span className="text-xs font-bold uppercase tracking-wider opacity-90">
              {t("walkLedgerLabel")}:
            </span>
            <strong className="text-base">Ana</strong>
            <span className="ana-seat-tag">{t("first")}</span>
            {phase >= 1 && (
              <span className="text-sm font-semibold text-honey">
                · {mayor.name[locale]}
              </span>
            )}
          </div>
          <div className="ana-stats">
            <span
              key={`coins-${phase}`}
              className={`ana-stat-pill ${ledger.coinsChanged ? "changed" : ""}`}
            >
              {t("coins", { count: ledger.coins })}
            </span>
            <span
              key={`prestige-${phase}`}
              className={`ana-stat-pill ${ledger.prestigeChanged ? "changed" : ""}`}
            >
              ★ {ledger.prestige} {t("prestige")}
            </span>
            <span className="ana-stat-pill">
              {t("walkHandCount", { count: ledger.cards })}
            </span>
            <span className="ana-stat-pill">
              {t("walkEvidenceMeter", { count: ledger.evidence })}
            </span>
          </div>
        </div>

        <div
          role="tabpanel"
          id={`walk-panel-${phase}`}
          aria-labelledby={`walk-tab-${phase}`}
        >
          <div key={phase} className="walkthrough-stage-inner">
            {phase === 0 && (
              <>
                <div className="walkthrough-narrative">
                  <h3>{t("walkP1Title")}</h3>
                  <p>{t("walkP1Body")}</p>
                </div>
                <div className="walkthrough-board-grid">
                  <div className="mini-gazette">
                    <div className="edition">
                      <b>{t("today")}</b>
                      <span>{t("round", { n: 1 })}</span>
                    </div>
                    <img
                      className="mini-art-wide"
                      src={`/art/events/${festaJunina.id}.svg`}
                      alt=""
                      width="320"
                      height="210"
                    />
                    <h4>{festaJunina.name[locale]}</h4>
                    <p className="text-sm">{festaJunina.description[locale]}</p>
                  </div>

                  <div className="mini-card">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-clay">
                      {t("walkP1PlanLabel")}
                    </span>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <strong className="font-display text-xl">
                        {bandstand.name[locale]}
                      </strong>
                      <CategoryBadge
                        categoryId={bandstand.category}
                        locale={locale}
                      />
                    </div>
                    <img
                      className="mini-art-wide"
                      src={`/art/designs/${bandstand.id}.svg`}
                      alt=""
                      width="320"
                      height="210"
                    />
                    <p className="text-sm font-bold">
                      {t("coins", { count: bandstand.cost })} · ★{" "}
                      {bandstand.prestige}
                    </p>
                    <p className="text-sm">{t("walkP1PlanText")}</p>
                  </div>
                </div>
              </>
            )}

            {phase === 1 && (
              <>
                <div className="walkthrough-narrative">
                  <h3>{t("walkP2Title")}</h3>
                  <p>{t("walkP2Body")}</p>
                </div>
                <div className="walkthrough-board-grid">
                  <div className="mini-card">
                    <strong className="text-sm uppercase tracking-wider">
                      Ana · {t("first")}
                    </strong>
                    <div className="mini-role-list">
                      {[mayor, councilor, barOwner].map((roleItem, idx) => (
                        <div
                          key={roleItem.id}
                          className={`mini-role-item ${idx === 0 ? "assigned" : ""}`}
                        >
                          <img
                            className="mini-role-avatar"
                            src={`/art/roles/${roleItem.id}.svg`}
                            alt=""
                            width="44"
                            height="44"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <strong>
                                {idx + 1}. {roleItem.name[locale]}
                              </strong>
                              <span className="text-xs font-extrabold uppercase">
                                {idx === 0
                                  ? `✓ ${t("walkP2Assigned")}`
                                  : t("walkP2Choice", { rank: idx + 1 })}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mini-card">
                    <strong className="text-sm uppercase tracking-wider">
                      {t("walkP2SecretRivals")}
                    </strong>
                    <div className="mini-rival-backs">
                      {["Beto", "Clara"].map((rival) => (
                        <div key={rival} className="mini-rival-seat">
                          <img
                            className="mini-card-back"
                            src="/art/roleBack.svg"
                            alt=""
                            width="40"
                            height="56"
                          />
                          <div>
                            <strong className="block">{rival}</strong>
                            <span className="text-xs font-bold text-clay">
                              ✓ {t("submitted")}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-sm">{t("walkP2TieNote")}</p>
                  </div>
                </div>
              </>
            )}

            {phase === 2 && (
              <>
                <div className="walkthrough-narrative">
                  <h3>{t("walkP3Title")}</h3>
                  <p>{t("walkP3Body")}</p>
                </div>
                <div className="walkthrough-board-grid">
                  <div className="mini-card">
                    <div className="turn-timeline">
                      <div className="turn-step">
                        <img
                          className="mini-card-back"
                          src="/art/developmentBack.svg"
                          alt=""
                          width="36"
                          height="50"
                        />
                        <div>
                          <strong className="block">
                            {t("walkP3StepAllowance")}
                          </strong>
                          <span className="text-sm">
                            {t("walkP3StepAllowanceNote")}
                          </span>
                        </div>
                      </div>
                      <div className="turn-step">
                        <img
                          className="mini-role-avatar"
                          src={`/art/roles/${mayor.id}.svg`}
                          alt=""
                          width="44"
                          height="44"
                        />
                        <div>
                          <strong className="block">
                            {t("walkP3StepPower")}
                          </strong>
                          <span className="text-sm">
                            {t("walkP3StepPowerNote")}
                          </span>
                        </div>
                      </div>
                      <div className="turn-step">
                        <img
                          className="catalog-category-icon"
                          src={`/art/categories/${bandstand.category}.svg`}
                          alt=""
                          width="28"
                          height="28"
                        />
                        <div>
                          <strong className="block">
                            {t("walkP3StepBuild")}
                          </strong>
                          <span className="text-sm">
                            {t("walkP3StepBuildNote")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mini-card">
                    <strong className="text-sm uppercase tracking-wider">
                      {t("walkP3Neighbors")}
                    </strong>
                    <div className="grid gap-2.5">
                      <div className="economy-row">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <strong>Beto · {bakeryDesign.name[locale]}</strong>
                          <CategoryBadge
                            categoryId="commerce"
                            locale={locale}
                          />
                        </div>
                        <p className="text-xs sm:text-sm">
                          {t("walkP3BetoTurn")} (
                          {t("coins", { count: bakeryDesign.cost })} · ★{" "}
                          {bakeryDesign.prestige})
                        </p>
                      </div>
                      <div className="economy-row">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <strong>Clara · {speakeasy.name[locale]}</strong>
                          <CategoryBadge
                            categoryId="underworld"
                            locale={locale}
                          />
                        </div>
                        <p className="text-xs sm:text-sm">
                          {t("walkP3ClaraTurn")} (
                          {t("coins", { count: speakeasy.cost })} · ★{" "}
                          {speakeasy.prestige})
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {phase === 3 && (
              <>
                <div className="walkthrough-narrative">
                  <h3>{t("walkP4Title")}</h3>
                  <p>{t("walkP4Body")}</p>
                </div>
                <div className="walkthrough-board-grid">
                  <div className="mini-card">
                    <strong className="text-sm uppercase tracking-wider">
                      {t("chat")}
                    </strong>
                    <div className="chat-bubble">
                      <strong>Ana:</strong> “{t("walkP4ChatAna")}”
                    </div>
                    <div className="chat-bubble reply">
                      <strong>Beto:</strong> “{t("walkP4ChatBeto")}”
                    </div>
                  </div>

                  <div className="mini-card">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <strong className="text-sm uppercase tracking-wider">
                        {t("walkP4BallotBox")}
                      </strong>
                      <span className="pillar-badge">{t("passed")}</span>
                    </div>
                    <div className="grid gap-2">
                      <div className="ballot-row yes">
                        <strong>✓ Ana · {t("pledge")}</strong>
                        <span className="font-bold">{t("walkP4VotedYes")}</span>
                      </div>
                      <div className="ballot-row yes">
                        <strong>✓ Beto · {t("pledge")}</strong>
                        <span className="font-bold">{t("walkP4VotedYes")}</span>
                      </div>
                      <div className="ballot-row">
                        <strong>Clara · {t("keep")}</strong>
                        <span className="font-bold">{t("walkP4VotedNo")}</span>
                      </div>
                    </div>
                    <p className="text-sm font-semibold">
                      {t("walkP4Outcome")}
                    </p>
                  </div>
                </div>
              </>
            )}

            {phase === 4 && (
              <>
                <div className="walkthrough-narrative">
                  <h3>{t("walkP5Title")}</h3>
                  <p>{t("walkP5Body")}</p>
                </div>
                <div className="walkthrough-board-grid">
                  <div className="mini-card">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <strong className="text-sm uppercase tracking-wider">
                        {t("walkP5AnaCardTitle")}
                      </strong>
                      <CategoryBadge
                        categoryId="entertainment"
                        locale={locale}
                      />
                    </div>
                    <p className="text-sm font-bold bg-paper border border-ink rounded-lg p-2.5">
                      {t("walkP5Formula")}
                    </p>
                    <p className="text-sm font-bold bg-honey/60 border border-ink rounded-lg p-2.5">
                      {t("walkP5PrestigeFormula")}
                    </p>
                  </div>

                  <div className="mini-card">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <strong className="text-sm uppercase tracking-wider text-clay">
                        {t("walkP5RivalTitle")}
                      </strong>
                      <CategoryBadge categoryId="underworld" locale={locale} />
                    </div>
                    <div className="flex items-center gap-3">
                      <img
                        className="w-24 aspect-[32/21] rounded-md border border-ink object-cover flex-none"
                        src={`/art/designs/${speakeasy.id}.svg`}
                        alt=""
                        width="120"
                        height="79"
                      />
                      <div className="grid gap-1.5 min-w-0">
                        <strong>{speakeasy.name[locale]}</strong>
                        <div className="scandal-pips">
                          <span
                            className="scandal-pip lit"
                            aria-hidden="true"
                          />
                          <span className="scandal-pip" aria-hidden="true" />
                          <span className="scandal-pip" aria-hidden="true" />
                          <span className="text-xs font-extrabold">
                            {t("walkEvidenceMeter", { count: 1 })} ·{" "}
                            {t("walkP5ScandalRule")}
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm">{t("walkP5RivalBody")}</p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function CatalogSampler({ locale, t }: { locale: Locale; t: TFunction }) {
  const [deck, setDeck] = useState<DeckId>("developments");
  const [category, setCategory] = useState<"all" | CategoryId>("all");
  const deckTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const decks: ReadonlyArray<{
    id: DeckId;
    back: string;
    label: string;
  }> = [
    {
      id: "developments",
      back: "/art/developmentBack.svg",
      label: t("catalogDeckDevelopments", { count: v1Catalog.designs.length }),
    },
    {
      id: "roles",
      back: "/art/roleBack.svg",
      label: t("catalogDeckRoles", { count: v1Catalog.roles.length }),
    },
    {
      id: "headlines",
      back: "/art/eventBack.svg",
      label: t("catalogDeckHeadlines", { count: v1Catalog.events.length }),
    },
  ];

  function selectDeck(next: DeckId, focusTab = false) {
    setDeck(next);
    const idx = decks.findIndex((d) => d.id === next);
    const el = deckTabRefs.current[idx];
    if (el) {
      if (focusTab) el.focus();
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  function onDeckKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (index + 1) % decks.length;
    else if (e.key === "ArrowLeft")
      nextIdx = (index + decks.length - 1) % decks.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = decks.length - 1;
    if (nextIdx !== null) {
      const nextDeck = decks[nextIdx];
      if (nextDeck) {
        e.preventDefault();
        selectDeck(nextDeck.id, true);
      }
    }
  }

  const visibleDesigns =
    category === "all"
      ? v1Catalog.designs
      : v1Catalog.designs.filter((d) => d.category === category);

  return (
    <section
      id="catalog"
      aria-labelledby="catalog-heading"
      className="landing-section"
    >
      <div className="landing-header">
        <span className="landing-kicker">{t("catalogKicker")}</span>
        <h2 id="catalog-heading" className="landing-title">
          {t("catalogTitle")}
        </h2>
        <p className="landing-lead">{t("catalogLead")}</p>
      </div>

      <div
        role="tablist"
        aria-label={t("catalogDecksLabel")}
        className="deck-tabs"
      >
        {decks.map((item, idx) => {
          const selected = deck === item.id;
          return (
            <button
              key={item.id}
              ref={(node) => {
                deckTabRefs.current[idx] = node;
              }}
              id={`catalog-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              className="deck-tab"
              onClick={() => selectDeck(item.id)}
              onKeyDown={(e) => onDeckKeyDown(e, idx)}
            >
              <img
                className="deck-tab-back"
                src={item.back}
                alt=""
                width="28"
                height="39"
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`catalog-panel-${deck}`}
        aria-labelledby={`catalog-tab-${deck}`}
      >
        {deck === "developments" && (
          <>
            <fieldset
              aria-label={t("catalogFilterLabel")}
              className="category-filter-bar"
            >
              <button
                type="button"
                className="category-filter-btn"
                aria-pressed={category === "all"}
                onClick={() => setCategory("all")}
              >
                <span>
                  {t("catalogAllCategories", {
                    count: v1Catalog.designs.length,
                  })}
                </span>
              </button>
              {v1Catalog.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`category-filter-btn ${cat.id}`}
                  aria-pressed={category === cat.id}
                  onClick={() => setCategory(cat.id)}
                >
                  <img
                    className="catalog-category-icon"
                    src={`/art/categories/${cat.id}.svg`}
                    alt=""
                    width="22"
                    height="22"
                  />
                  <span>{cat.name[locale]}</span>
                </button>
              ))}
            </fieldset>

            <div className="catalog-grid">
              {visibleDesigns.map((d) => (
                <DevelopmentCard key={d.id} design={d} locale={locale} t={t} />
              ))}
            </div>
          </>
        )}

        {deck === "roles" && (
          <div className="catalog-grid">
            {v1Catalog.roles.map((r) => (
              <RoleCard key={r.id} role={r} locale={locale} t={t} />
            ))}
          </div>
        )}

        {deck === "headlines" && (
          <div className="catalog-grid">
            {v1Catalog.events.map((ev) => (
              <HeadlineCard key={ev.id} event={ev} locale={locale} t={t} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function Landing({ locale, t }: { locale: Locale; t: TFunction }) {
  return (
    <div className="landing-flow">
      <HowItWorks locale={locale} t={t} />
      <RoundWalkthrough locale={locale} t={t} />
      <CatalogSampler locale={locale} t={t} />
    </div>
  );
}
