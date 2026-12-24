const entryEn = {
  game: "3–8 friends · 30–60 min",
  intro:
    "Build a neighborhood, make deals and keep scandals out of the morning paper.",
  nickname: "Nickname",
  example: "Your name in town",
  start: "Create a private room",
  join: "Join the room",
  invited: "You’ve been invited",
  welcome: "Play with friends",
  hint: "Already invited? Open the link your host sent you.",
  warning:
    "Your seat is saved in this browser. Clearing cookies loses your seat. A name or invite can’t restore it.",
  busy: "One moment…",
  unavailable: "This room is unavailable. Ask the host for a new link.",
  invalid: "Enter a nickname of 1–32 characters.",
  limited: "Too many attempts. Please wait and try again.",
  network: "Couldn’t reach the town. Check your connection and try again.",
  retry: "Retry",
  back: "Back to town",
  host: "Host",
  you: "You",
  roster: "Private room",
  reconnecting: "Reconnecting…",
  invite: "Invite friends",
  inviteHint:
    "Anyone with this link can join while seats are open. Share it privately.",
  copy: "Copy link",
  copied: "Link copied",
  manual: "Select the link and copy it manually.",
  rotate: "Create new link",
  revoke: "Revoke link",
  revoked: "Invite revoked.",
  confirmRotate: "Replace the link? The old one will stop working.",
  confirmRevoke:
    "Revoke this link? Anyone who has not joined yet will need a new one.",
  confirm: "Confirm",
  cancel: "Cancel",
  refresh: "Refresh room",
};
const entryPt = {
  game: "3–8 amigos · 30–60 min",
  intro:
    "Construa seu bairro, faça acordos e mantenha os escândalos longe das manchetes.",
  nickname: "Apelido",
  example: "Seu nome na cidade",
  start: "Criar sala privada",
  join: "Entrar na sala",
  invited: "Você recebeu um convite",
  welcome: "Jogue com amigos",
  hint: "Já tem convite? Abra o link que o anfitrião enviou.",
  warning:
    "Seu lugar fica salvo neste navegador. Se apagar os cookies, você perde o lugar. Nem o apelido nem o convite dão acesso de volta.",
  busy: "Só um instante…",
  unavailable: "Sala indisponível. Peça outro link ao anfitrião.",
  invalid: "Use um apelido de 1 a 32 caracteres.",
  limited: "Muitas tentativas. Aguarde e tente novamente.",
  network:
    "Não foi possível acessar a cidade. Confira sua conexão e tente novamente.",
  retry: "Tentar novamente",
  back: "Voltar à cidade",
  host: "Anfitrião",
  you: "Você",
  roster: "Sala privada",
  reconnecting: "Reconectando…",
  invite: "Convide amigos",
  inviteHint:
    "Qualquer pessoa com o link pode entrar enquanto houver vagas. Compartilhe em particular.",
  copy: "Copiar link",
  copied: "Link copiado",
  manual: "Selecione o link e copie manualmente.",
  rotate: "Criar novo link",
  revoke: "Revogar link",
  revoked: "Convite revogado.",
  confirmRotate: "Substituir o link? O anterior vai deixar de funcionar.",
  confirmRevoke:
    "Revogar este link? Quem ainda não entrou vai precisar de outro convite.",
  confirm: "Confirmar",
  cancel: "Cancelar",
  refresh: "Atualizar sala",
};
export const bakery = {
  id: "bakery",
  category: "commerce",
  cost: 3,
  prestige: 2,
  income: 1,
} as const;

export const locales = {
  en: {
    label: "English",
    translation: {
      language: "Language",
      ...entryEn,
      sample: "Development preview",
      commerce: "Commerce",
      bakery: "Bakery",
      bakeryPhrase: "a bakery",
      tagline: "A little city. Big ambitions.",
      opened: "{{actor}} built {{building}} for {{cost}}.",
      coins_one: "{{count}} coin",
      coins_other: "{{count}} coins",
      income_one: "Earn {{count}} coin each night while operating.",
      income_other: "Earn {{count}} coins each night while operating.",
      prestige: "Prestige",
      cost: "Cost",
    },
  },
  "pt-BR": {
    label: "Português",
    translation: {
      language: "Idioma",
      ...entryPt,
      sample: "Prévia de construção",
      commerce: "Comércio",
      bakery: "Padaria",
      bakeryPhrase: "uma padaria",
      tagline: "Uma cidade pequena. Grandes ambições.",
      opened: "{{actor}} construiu {{building}} por {{cost}}.",
      coins_one: "{{count}} moeda",
      coins_many: "{{count}} moedas",
      coins_other: "{{count}} moedas",
      income_one: "Receba {{count}} moeda por noite em funcionamento.",
      income_many: "Receba {{count}} moedas por noite em funcionamento.",
      income_other: "Receba {{count}} moedas por noite em funcionamento.",
      prestige: "Prestígio",
      cost: "Custo",
    },
  },
} as const;

export type Locale = keyof typeof locales;
export const supported = Object.keys(locales) as Locale[];
export function chooseLocale(
  saved: string | null,
  preferences: readonly string[],
): Locale {
  for (const tag of [saved, ...preferences]) {
    if (!tag) continue;
    const language = tag.toLowerCase().split("-")[0];
    const match =
      supported.find((code) => code.toLowerCase() === tag.toLowerCase()) ??
      supported.find((code) => code.split("-")[0] === language);
    if (match) return match;
  }
  return "en";
}
