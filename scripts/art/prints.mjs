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
import {
  bus,
  car,
  facade,
  flags,
  kiosk,
  palette,
  sky,
  tree,
} from "./streets.mjs";

const coin =
  dot(0, 0, 22, umber) +
  dot(0, -3, 22, gold) +
  dot(0, -3, 17, paper) +
  at(0, -3, star, 0.75);
const person = (i) =>
  dot(0, -39, 8, i % 2 ? "#a15236" : "#f2ac73") +
  path("M-8 -38Q-11 -51 1 -49Q11 -48 8 -38L3 -42Z", i % 3 === 0 ? umber : ink) +
  line("M-4 -13L-6 0M4 -13L7 0", ink, 5) +
  rect(-9, -33, 18, 23, colors[i % 5], 6);
const lamp =
  rect(-3, -84, 6, 84, ink) +
  path("M-12 -93H12L7 -72H-7Z", gold) +
  line("M-15 -94L0 -106L15 -94", ink, 5) +
  rect(-6, -7, 12, 7, ink);
const houseRow = repeat(6, (i) =>
  at(
    57 * i - 4,
    95 + (i % 2) * 6,
    facade([gold, mint, paper, pink, white, blue][i]),
    0.3,
  ),
);
const crowd = repeat(12, (i) =>
  at(i * 29, 159 + (i % 3) * 9, person(i), 0.97 + (i % 2) * 0.14),
);
const fire =
  repeat(4, (i) => at(i * 18, 0, rect(-8, -4, 20, 9, umber, 4))) +
  path(
    "M2 0Q-10 -17 9 -36Q13 -24 18 -31Q13 -51 37 -79Q34 -57 51 -47Q68 -28 58 0Z",
    clay,
  ) +
  path("M12 0Q7 -9 28 -47Q29 -32 39 -27Q52 -19 50 0Z", gold) +
  path("M22 0L32 -21L42 0Z", paper);
const ribbon =
  path("M-8 108Q146 145 314 91L328 110Q170 172 -8 133Z", clay) +
  at(
    149,
    132,
    repeat(2, (i) =>
      at(0, 0, path("M0 0Q-73 -55 -55 2Q-42 29 0 0", pink), 1, i * 180),
    ) + dot(0, 0, 12, clay),
  );
const shears =
  repeat(2, (i) =>
    at(
      0,
      0,
      oval(0, -45, 14, 20, ink) +
        oval(0, -45, 8, 13, paper) +
        path("M-4 -26L4 -26L7 54L0 72Z", white),
      1,
      i === 0 ? 28 : -28,
    ),
  ) + dot(0, 0, 5, ink);
const wheel =
  dot(0, 0, 62, teal) +
  dot(0, 0, 57, paper) +
  repeat(10, (i) =>
    at(
      0,
      0,
      line("M0 0V-60", clay) + dot(0, -60, 11, colors[i % 5]),
      1,
      36 * i,
    ),
  ) +
  line("M-43 95L0 0L43 95", ink, 7) +
  dot(0, 0, 15, clay) +
  at(0, 0, star, 0.67);
const building = at(60, 8, facade(paper, clay, "", "tower"));
const plants = tree(26, 184, 1.6) + tree(285, 174, 1.5, mint);
const paperSheet =
  rect(-55, -65, 110, 130, paper, 4) +
  rect(-43, -52, 86, 9, ink) +
  rect(-43, -36, 42, 36, blue) +
  repeat(5, (i) => rect(7, -35 + i * 8, 36, 4, ink)) +
  repeat(5, (i) => rect(-43, 11 + i * 9, 85, 4, ink));
const winding = path("M0 158Q84 92 225 128Q335 163 142 209", ink);
const events = {
  festaJunina:
    houseRow + at(90, 8, kiosk, 0.9) + flags + crowd + at(122, 198, fire, 1.25),
  payday:
    houseRow +
    crowd +
    repeat(6, (i) => at(36 + i * 47, 55 + (i % 2) * 19, coin, 0.92)),
  holiday:
    houseRow +
    rect(0, 116, 320, 68, ink) +
    line("M0 147H320", paper, 2) +
    at(80, 77, bus(clay)) +
    repeat(4, (i) => at(i * 88 - 7, 137, car(colors[i]))),
  blackout:
    houseRow +
    rect(0, 92, 320, 118, `${dark}aa`) +
    at(85, 186, lamp, 1.5) +
    at(226, 187, lamp) +
    at(145, 126, shine, 2),
  tourists:
    houseRow +
    at(52, 71, bus(), 1.7) +
    repeat(5, (i) => at(i * 32 + 155, 185, person(i), 1.26)),
  rush:
    building +
    repeat(12, (i) => at(i * 22 + 17, 189 - i * 2, person(i), 1.34 - i * 0.04)),
  fair: houseRow + at(158, 84, wheel) + flags + crowd,
  ribbons: building + plants + ribbon + at(229, 91, shears, 1, -32),
  detour:
    winding +
    at(71, 101, car(gold)) +
    at(
      202,
      116,
      rect(-4, 0, 8, 69, ink) +
        at(0, 0, rect(-34, -34, 68, 68, gold, 4), 1, 45) +
        line("M-25 0H22M9 -14L22 0L9 14", ink, 9),
    ),
  loophole:
    houseRow +
    at(135, 106, paperSheet, 1.18, -15) +
    at(
      183,
      100,
      dot(0, 0, 45, ink) +
        dot(0, 0, 37, paper) +
        dot(0, 0, 23, teal) +
        line("M31 31L82 82", ink, 15),
    ),
  grants:
    houseRow +
    at(133, 108, palette, 3.7) +
    at(202, 119, coin, 1.45) +
    at(245, 75, shine, 1.4),
  expansion:
    at(
      8,
      37,
      facade(white, teal, at(-20, -23, icons.services, 0.43), "modern"),
      0.8,
    ) +
    at(
      171,
      53,
      facade(paper, blue, at(-20, -23, icons.services, 0.43), "modern"),
      0.7,
    ) +
    repeat(4, (i) =>
      at(59 + (i % 2) * 132 + i * 12, 174 + (i % 2) * 10, person(i)),
    ),
  mutirao:
    houseRow +
    at(147, 185, tree(0, 0, 1.85, mint)) +
    repeat(4, (i) => at(70 + i * 57, 182, person(i), 1.45)) +
    line("M113 131L135 184", umber, 5) +
    path("M118 164L138 156L143 188L127 191Z", ink),
  award:
    houseRow +
    flags +
    at(
      156,
      86,
      path("M-37 18L-60 98L-21 81L-7 99L0 34L20 99L39 83L64 95L33 20Z", clay) +
        dot(0, 0, 56, gold) +
        dot(0, 0, 46, white) +
        at(0, 0, star, 2),
    ),
  quiet:
    houseRow +
    plants +
    at(111, 177, lamp) +
    line("M98 44q10 0 14 8q3 -9 14 -8M146 55q7 0 10 6q4 -8 13 -7", ink),
};
export function headline(id) {
  return sky(["festaJunina", "rush", "blackout"].includes(id)) + events[id];
}
export const town =
  group("scale(4 3.2)", sky()) +
  repeat(20, (i) =>
    at(i * 69 - 8, 301 + (i % 3) * 11, facade(colors[i % 5]), 0.36),
  ) +
  repeat(8, (i) =>
    tree(132 + i * 138, 479, 2.8 + (i % 4) * 0.4, i % 2 ? teal : mint),
  ) +
  at(
    572,
    183,
    rect(20, 0, 105, 207, paper) +
      rect(20, 34, 105, 6, gold) +
      path("M7 0L74 -85L139 0Z", clay) +
      line("M73 -109V-74M62 -98H84", ink, 5) +
      dot(73, 68, 23, ink) +
      dot(73, 68, 19, white) +
      line("M73 54V68L86 73", ink, 4) +
      rect(56, 108, 36, 63, teal, 18),
  ) +
  at(515, 239, facade(white, clay, star, "temple"), 1.3) +
  repeat(6, (i) =>
    at(
      [8, 166, 345, 750, 928, 1101][i],
      277 + (i % 3) * 14,
      facade(
        [paper, gold, mint, pink, white, blue][i],
        i % 3 ? clay : teal,
        "",
        i % 2 ? "shop" : "tower",
      ),
      1.07,
    ),
  ) +
  oval(639, 567, 489, 88, "#bf7555") +
  oval(639, 557, 476, 88, paper) +
  oval(639, 556, 457, 76, "#d8a378") +
  at(488, 243, kiosk, 2) +
  at(398, 563, lamp, 1.75) +
  at(886, 573, lamp, 1.75) +
  repeat(7, (i) =>
    at(
      [191, 250, 370, 420, 789, 948, 991][i],
      530 + (i % 3) * 34,
      person(i),
      1.45 + (i % 2) * 0.3,
    ),
  ) +
  tree(39, 589, 4.65) +
  tree(1184, 572, 4.06) +
  tree(1268, 627, 3.72, mint) +
  at(109, 499, car(clay), 2.2) +
  at(917, 534, bus(), 1.5) +
  at(0, 0, flags, 4);
export function back(c, icon) {
  return (
    rect(0, 0, 240, 336, c) +
    rect(9, 9, 222, 318, paper, 12) +
    rect(13, 13, 214, 310, c, 9) +
    repeat(14, (i) =>
      repeat(9, (j) =>
        at(
          24 + j * 24,
          24 + i * 22,
          (i + j) % 2 ? shine : path("M-6 0L0 -6L6 0L0 6Z", gold),
          0.55,
        ),
      ),
    ) +
    at(
      120,
      168,
      at(0, 0, rect(-68, -68, 136, 136, gold, 8), 1, 45) +
        dot(0, 0, 80, ink) +
        dot(0, 0, 74, paper) +
        icon,
    )
  );
}
