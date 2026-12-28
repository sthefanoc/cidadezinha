import {
  at,
  blue,
  clay,
  colors,
  dark,
  dot,
  gold,
  group,
  icons,
  ink,
  line,
  mint,
  oval,
  paper,
  path,
  pink,
  rect,
  repeat,
  shine,
  star,
  teal,
  umber,
  white,
} from "./draw.mjs";
export const sky = (night = false) =>
  `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${night ? "#232145" : "#76c9d4"}"/><stop offset="1" stop-color="${night ? "#ba6376" : "#ffe6a8"}"/></linearGradient></defs>` +
  rect(0, 0, 320, 210, "url(#sky)") +
  dot(252, 50, 32, night ? white : "#fff1b8") +
  (night
    ? dot(264, 41, 27, "#453051") +
      repeat(12, (i) => at(i * 28, 10 + ((i * 31) % 70), shine, 0.28))
    : path(
        "M-10 51Q14 38 33 42Q64 8 95 41Q114 39 137 51ZM196 63Q224 47 239 55Q280 30 304 52Q317 52 337 63",
        white,
      )) +
  path(
    "M0 102Q48 61 104 94T203 96Q276 59 320 76V170H0Z",
    night ? "#563550" : blue,
  ) +
  path("M0 80Q83 93 147 121Q228 77 320 97V188H0Z", night ? ink : teal) +
  rect(0, 156, 320, 54, night ? ink : "#e5ac77") +
  repeat(4, (i) =>
    repeat(8, (j) =>
      rect(((j * 51 + i * 22) % 359) - 26, 164 + i * 13, 46, 7, "#fff5da30", 4),
    ),
  );
export const tree = (x, y, s = 1, c = teal) =>
  at(
    x,
    y,
    oval(0, -1, 31, 6, "#36294742") +
      dot(0, -53, 25, c) +
      dot(-12, -38, 19, c) +
      dot(16, -45, 18, c) +
      dot(-8, -58, 18, "#fff1a83b") +
      path("M-4 0L-2 -27L-19 -44L-2 -33L0 -59L3 -39L19 -52L3 -32L5 0Z", umber),
    s,
  );
export const flags =
  path("M0 0Q160 57 320 0Q160 63 0 0", ink) +
  repeat(15, (i) =>
    at(
      10 + i * 21,
      1 + 28 * Math.sin((i * Math.PI) / 14),
      path("M-9 0H9V21L0 15L-9 21Z", colors[i % 5]),
      1,
      20 - i * 3,
    ),
  );
const windowPane =
  rect(0, 0, 28, 45, paper, 2) +
  rect(4, 4, 20, 37, ink) +
  path("M6 6H22L6 27", blue) +
  line("M14 6V39M5 22H23", paper, 2) +
  rect(-3, 43, 34, 5, white);
const tileRoof = (c = clay) =>
  path("M-10 81L15 48H189L212 81Z", umber) +
  path("M-10 75L15 45H189L212 75Z", c) +
  repeat(20, (i) =>
    line(`M${20 + 8.6 * i} 48l${1.75 * i - 17} 25`, `${paper}55`, 3),
  );
export const facade = (wall, c = clay, mark = "", style = "shop") => {
  const pediment =
    path("M-5 72L100 19L205 72Z", c) +
    path("M10 67L100 27L190 67Z", paper) +
    path("M31 63L100 34L169 63Z", wall);
  const top = {
    shop: tileRoof(c),
    tower:
      tileRoof(c) +
      rect(67, 28, 66, 57, wall) +
      at(24, 0, tileRoof(c), 0.76) +
      dot(100, 54, 20, paper),
    temple: pediment,
    modern: rect(-5, 51, 210, 24, c) + rect(14, 37, 173, 17, wall),
    stage:
      rect(-5, 66, 210, 15, c) +
      path("M12 68L20 40H60L71 20H129L140 40H180L188 68Z", wall) +
      repeat(4, (i) => line(`M${22 + i * 43} 46v17`, paper, 4)),
  };
  const bottom = {
    shop: repeat(10, (i) =>
      at(i * 20, 78, path("M0 0H20V20Q11 31 0 20Z", i % 2 ? paper : c)),
    ),
    temple: repeat(4, (i) =>
      at(
        5 + i * 60,
        74,
        rect(0, 0, 10, 85, paper) +
          rect(-4, 0, 18, 7, white) +
          rect(-4, 79, 18, 7, white),
      ),
    ),
    stage:
      path("M56 79H145L137 159H62Z", dark) +
      path(
        "M56 79H89L64 126L92 158H55ZM145 79H111L137 126L108 158H145Z",
        clay,
      ) +
      line(
        "M58 82L82 85L62 126L84 156M143 82L118 85L139 126L115 156",
        gold,
        3,
      ) +
      at(100, 120, shine, 1.1),
  };
  return (
    rect(0, 65, 200, 96, wall) +
    rect(0, 76, 200, 15, "#42293433") +
    rect(0, 150, 200, 11, c) +
    rect(73, 94, 54, 67, paper) +
    rect(78, 99, 44, 62, ink) +
    rect(82, 103, 36, 58, c) +
    line("M100 104V160", ink, 2) +
    dot(94, 133, 2, gold) +
    at(24, 98, windowPane) +
    at(147, 98, windowPane) +
    top[style] +
    (bottom[style] ?? "") +
    rect(-4, 159, 208, 6, paper) +
    rect(-10, 165, 220, 5, umber) +
    at(100, 57, mark)
  );
};
const instrument = at(
  -22,
  -24,
  icons.entertainment.replaceAll(teal, paper),
  0.48,
);
const bike =
  repeat(
    2,
    (i) => dot(-19 + 38 * i, 5, 14, ink) + dot(-19 + 38 * i, 5, 10, paper),
  ) + line("M-19 5L-9 -9H13L0 5H-19M19 5L12 -16H19M0 5L-12 -16H-19", clay, 4);
const loaf = at(
  0,
  0,
  oval(0, 0, 24, 12, umber) +
    oval(0, -2, 24, 11, gold) +
    line("M-10 -10l5 8M0 -11l5 8M10 -10l5 8", paper),
  1,
  -22,
);
const ball =
  dot(0, 0, 18, white) +
  path(
    "M-8 -2L0 -8L8 -2L5 7H-5Z M-12 -13L-5 -17L-8 -10ZM16 7L8 11L11 14ZM-12 12L-16 6L-8 9ZM12 -13L5 -17L8 -10Z",
    ink,
  );
const brew =
  rect(-15, -11, 24, 31, gold, 4) +
  line("M10 -6Q30 -6 11 9", paper, 5) +
  repeat(3, (i) => dot(-12 + i * 9, -11, 7, white)) +
  line("M-8 -2V11", paper);
const dice = at(
  0,
  0,
  rect(-15, -15, 30, 30, white, 5) +
    dot(0, 0, 3, ink) +
    dot(-8, 8, 3, ink) +
    dot(8, -8, 3, ink),
  1,
  -15,
);
export const palette =
  oval(0, 0, 24, 18, paper) +
  dot(-14, 0, 5, clay) +
  dot(-5, -9, 5, gold) +
  dot(7, -7, 5, teal) +
  line("M-4 15L22 -12", ink, 4);
const mailbox =
  rect(-23, -14, 46, 28, white, 3) + line("M-21 -12L0 3L21 -12", clay);
const clock = dot(0, 0, 17, white) + line("M0 -12V0L8 6", ink);
const awning =
  path("M4 55H180L197 91H-12Z", paper) +
  repeat(5, (i) => path(`M${4 + 35 * i} 55h19l${i * 7 - 11} 36h-22Z`, clay)) +
  repeat(10, (i) => oval(-2 + i * 21, 91, 10, 6, i % 2 ? paper : clay));
const fruits =
  repeat(3, (i) =>
    repeat(7, (j) =>
      dot(i * 58 + j * 8, 0 - (j % 3) * 6, 8, [gold, clay, mint][i]),
    ),
  ) +
  rect(-11, 4, 186, 27, umber) +
  repeat(
    3,
    (i) =>
      rect(-8 + i * 62, 7, 56, 19, "#ce7846") +
      rect(9 + i * 62, 10, 22, 5, umber, 2),
  );
export const bus = (c = gold) =>
  rect(0, 0, 120, 52, c, 10) +
  rect(5, 8, 110, 23, ink, 4) +
  repeat(5, (i) => rect(9 + 21 * i, 11, 16, 17, blue, 2)) +
  rect(0, 36, 120, 5, paper) +
  dot(115, 43, 4, gold) +
  repeat(
    2,
    (i) => dot(22 + i * 76, 51, 11, dark) + dot(22 + i * 76, 51, 5, white),
  );
export const car = (c) =>
  rect(0, 13, 78, 21, c, 8) +
  path("M13 17L25 1H54L68 17Z", c) +
  path("M20 14L28 4H50L60 14Z", ink) +
  repeat(
    2,
    (i) => dot(16 + i * 46, 34, 8, dark) + dot(16 + i * 46, 34, 3, white),
  );
const water =
  rect(0, 140, 320, 70, blue) +
  repeat(13, (i) =>
    rect((280 * i) % 299, 148 + ((i * 31) % 59), 42, 3, `${paper}aa`, 1),
  );
const railing =
  rect(0, 88, 320, 7, ink) +
  repeat(17, (i) => rect(i * 20, 92, 4, 22, ink)) +
  rect(0, 109, 320, 8, paper);
export const kiosk =
  rect(0, 84, 153, 9, paper) +
  repeat(
    5,
    (i) =>
      rect(4 + i * 35, 87, 6, 70, white) +
      path(`M${4 + i * 35} 93h26q-20 0 -26 27Z`, teal),
  ) +
  rect(-6, 152, 163, 14, clay) +
  rect(-1, 145, 155, 7, white) +
  rect(-12, 166, 178, 6, paper) +
  line("M76 65V18", ink, 4) +
  path("M76 18L108 26L76 35Z", clay) +
  path("M-12 84L76 31L163 84Z", teal) +
  path("M31 84L76 31L120 84Z", mint) +
  path("M61 84L76 31L90 84Z", teal);
const pitch =
  path("M17 182L66 88H256L307 182Z", mint) +
  line("M33 174L76 96H247L288 174ZM160 97V173", white) +
  oval(160, 133, 30, 16, white) +
  oval(160, 133, 26, 13, mint);
const post =
  line("M6 128L12 52H46M11 69H46", ink, 4) +
  rect(28, 33, 27, 39, paper) +
  rect(32, 38, 19, 29, clay) +
  line("M44 56q0 22 23 4", paper);
const marker = (art) => dot(0, 0, 23, ink) + art;
const shops = {
  bakery: [gold, clay, marker(loaf)],
  bar: [mint, teal, marker(brew)],
  grocery: [pink, teal, marker(at(-20, -20, icons.commerce, 0.4))],
  market: [gold, clay, clock, "tower"],
  station: [paper, teal, clock, "modern"],
  danceHall: [pink, clay, marker(instrument), "stage"],
  cinema: [gold, teal, marker(star), "stage"],
  bettingDen: [blue, ink, dice],
  speakeasy: [umber, ink, brew, "modern"],
  bingo: [
    teal,
    ink,
    marker(dot(-5, 0, 10, white) + dot(10, -3, 8, gold) + dot(4, 10, 7, pink)),
    "stage",
  ],
  warehouse: [umber, ink, marker(at(0, 0, star, 0.55)), "temple"],
  casino: [clay, ink, dice, "stage"],
  studio: [mint, clay, marker(palette)],
  library: [gold, clay, at(-20, -22, icons.culture, 0.42), "temple"],
  theater: [pink, umber, marker(star), "stage"],
  museum: [blue, teal, clock, "temple"],
  repairShop: [pink, teal, marker(at(0, 0, bike, 0.65))],
  postOffice: [gold, blue, marker(mailbox), "modern"],
  clinic: [white, blue, marker(at(-20, -20, icons.services, 0.4))],
  school: [gold, clay, clock, "tower"],
  hospital: [white, teal, at(-20, -20, icons.services, 0.4), "modern"],
};
const details = {
  fruitStand: at(
    65,
    0,
    rect(0, 80, 7, 90, umber) +
      rect(175, 80, 7, 90, umber) +
      awning +
      at(13, 124, fruits) +
      rect(5, 154, 170, 17, teal),
  ),
  grocery: at(61, 156, fruits, 0.77),
  bar: at(
    19,
    0,
    rect(27, 137, 7, 39, umber) +
      oval(31, 137, 29, 6, gold) +
      at(31, 125, brew, 0.6),
  ),
  station: at(149, 119, bus()),
  busStop:
    rect(28, 71, 115, 8, teal) +
    rect(39, 77, 6, 92, paper) +
    rect(135, 77, 6, 92, paper) +
    rect(56, 132, 62, 8, gold) +
    line("M65 140V165M110 140V165", umber, 6) +
    at(156, 100, bus(clay), 1.15),
  footbridge:
    water +
    line("M0 52Q160 177 320 52", umber, 6) +
    repeat(15, (i) =>
      rect(i * 23, 116 - (7 - i) ** 2, 3, 7 + (7 - i) ** 2, umber),
    ) +
    rect(0, 119, 320, 10, ink) +
    line("M46 45V178M274 45V178", umber, 9),
  bridge:
    water +
    railing +
    path(
      "M0 115H320V170H305Q273 90 225 170H205Q160 90 115 170H95Q48 90 16 170H0Z",
      umber,
    ) +
    path(
      "M0 115H320V162H309Q273 83 222 162H208Q160 83 112 162H98Q48 83 13 162H0Z",
      gold,
    ) +
    at(112, 53, car(clay), 0.84),
  reservoir:
    water +
    railing +
    path("M0 117H320V163H0Z", paper) +
    repeat(6, (i) =>
      at(
        i * 53,
        118,
        rect(6, 0, 39, 33, ink) +
          path("M6 21H45L56 56H-3Z", mint) +
          line("M12 29L6 50M26 26V49", paper, 4) +
          oval(25, 56, 32, 9, white),
      ),
    ),
  bandstand: at(84, 0, kiosk) + flags,
  court:
    pitch +
    at(15, 3, post) +
    at(306, 0, group("scale(-1 1)", post)) +
    at(186, 148, ball, 0.87),
  stadium:
    oval(160, 125, 156, 60, paper) +
    oval(160, 116, 153, 52, clay) +
    repeat(40, (i) => dot(i * 7 + 24, 95 - (i % 4) * 4, 4, colors[i % 5])) +
    pitch +
    flags +
    at(194, 148, ball),
  warehouse: repeat(3, (i) =>
    at(
      183 + i * 29,
      146 - (i % 2) * 32,
      rect(0, 0, 41, 35, "#ae6134") + line("M3 3L37 32M3 32L37 3", gold, 4),
    ),
  ),
  casino: repeat(10, (i) => dot(71 + i * 20, 76, 4, gold)),
  cinema: repeat(9, (i) => dot(80 + i * 20, 76, 4, white)),
  mural:
    rect(42, 49, 236, 116, paper) +
    rect(48, 54, 224, 105, blue) +
    dot(135, 105, 45, gold) +
    path("M48 143L128 102L204 151L272 92V159H48", teal) +
    path("M121 87Q195 78 229 139L152 118Z", clay) +
    dot(150, 91, 17, ink) +
    dot(154, 89, 6, paper) +
    path("M146 81Q88 62 85 105L146 93Z", gold) +
    at(226, 155, palette),
  repairShop: at(90, 155, bike, 1.25),
  hospital: at(157, 140, car(white), 1.2) + at(190, 145, icons.services, 0.3),
  school: flags,
  danceHall: flags,
};
export function scene({ id, category }) {
  const night = category === "underworld";
  const c = night ? dark : mint;
  const base =
    sky(night) +
    tree(26, 162, 1.45, c) +
    tree(286, 161, 1.76, c) +
    oval(164, 173, 143, 10, "#29243c44");
  return (
    base +
    (shops[id] ? at(60, 7, facade(...shops[id])) : "") +
    (details[id] ?? "") +
    tree(6, 192, 0.75, teal) +
    tree(314, 196, 0.8, teal)
  );
}
