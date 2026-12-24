import type {
  CardId,
  RoleId,
  DesignId,
  EventId,
} from "@cidadezinha/content/catalog";
export type Action =
  | { type: "rank"; roles: string[] }
  | { type: "power"; target: string | null }
  | { type: "build"; cardId: string }
  | { type: "pass" }
  | { type: "pledge"; coins: 0 | 1 };

export type Score = {
  buildings: number;
  council: number;
  roles: number;
  diversity: number;
  penalties: number;
  total: number;
};
export type History = { round: number } & (
  | { kind: "morning"; headline: EventId }
  | { kind: "turn"; actor: string; role: RoleId }
  | { kind: "power"; actor: string; role: RoleId; target: string | null }
  | { kind: "build"; actor: string; designId: DesignId; cost: number }
  | { kind: "pass"; actor: string }
  | {
      kind: "council";
      contributors: string[];
      bankVote: boolean;
      passed: boolean;
    }
  | {
      kind: "night";
      actor: string;
      income: number;
      eventBonus: number;
      mayorBonus: number;
      bankerBonus: number;
      scandals: number;
    }
);
export type Legal = {
  rank: boolean;
  powerTargets: (string | null)[];
  builds: { cardId: CardId; cost: number }[];
  pass: boolean;
  pledges: (0 | 1)[];
};
export type GameView = {
  phase: "ranking" | "business" | "council" | "finished";
  phaseId: string;
  round: number;
  firstId: string;
  activeId: string | null;
  headline: EventId;
  players: {
    guestId: string;
    coins: number;
    evidence: number;
    score: Score;
    role: RoleId | null;
    submitted: boolean;
    buildings: { cardId: CardId; suspended: boolean }[];
  }[];
  hand: CardId[];
  role: RoleId | null;
  preview: EventId | null;
  legal: Legal;
  history: History[];
  winners: string[];
};
export type Player = {
  guestId: string;
  coins: number;
  evidence: number;
  scandals: number;
  council: number;
  roles: number;
  buildings: CardId[];
  hand: CardId[];
  built: CardId | null;
  role: RoleId | null;
  ranking: RoleId[] | null;
  pledge: 0 | 1 | null;
  power: { target: string | null } | null;
};
export type Game = {
  version: "v1";
  players: Player[];
  deck: CardId[];
  events: EventId[];
  fallback: RoleId[][];
  round: number;
  phase:
    | { kind: "ranking" }
    | { kind: "business"; turn: number }
    | { kind: "council" }
    | { kind: "finished" };
  suspended: CardId | null;
  history: History[];
};
