import {
  at,
  blue,
  clay,
  dark,
  dot,
  gold,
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

const gray = "#d6c6ac",
  auburn = "#8d3829",
  coffee = "#4a2b32",
  bronze = "#aa5638",
  honey = "#da854f",
  walnut = "#773b32",
  apricot = "#f9b77c";
// Tailoring, skin, hair and lighting for the ten fictional townspeople.
const people = {
  mayor: [teal, bronze, gray, ink],
  councilor: [gold, walnut, coffee, clay],
  policeChief: [pink, honey, dark, ink],
  judge: [blue, bronze, gray, dark],
  banker: [clay, apricot, coffee, teal],
  contractor: [mint, walnut, dark, blue],
  journalist: [teal, apricot, auburn, gold],
  barOwner: [pink, honey, coffee, white],
  crimeBoss: [gold, apricot, gray, clay],
  smuggler: [blue, bronze, dark, teal],
};
const glasses =
  repeat(2, (i) =>
    at(
      96 + 48 * i,
      114,
      line("M-19 0a19 15 0 1 0 38 0a19 15 0 1 0 -38 0", ink, 4) +
        oval(0, 0, 17, 13, "#fff7dc40") +
        line("M-12 -5l4 -3", paper, 2),
    ),
  ) + line("M116 112h8", dark, 4);
const pearl = dot(0, 0, 6, paper) + dot(-2, -2, 2, white);
const hat =
  path("M49 88Q68 69 82 35Q92 27 119 37Q152 26 164 34L181 76Z", dark) +
  path("M70 64L175 56L180 76L67 85Z", clay) +
  oval(123, 78, 97, 10, ink);
export function portrait(id) {
  const [bg, skin, hair, coat] = people[id];
  const is = (...ids) => ids.includes(id);
  const backdrop =
    rect(0, 0, 240, 240, bg) +
    dot(120, 125, 107, "#ffedbf50") +
    repeat(24, (i) =>
      at(120, 125, path("M-3 -119L2 -119L0 -95", paper), 1, i * 15),
    ) +
    at(31, 145, shine) +
    at(207, 104, shine, 0.7);
  const behind = {
    councilor:
      dot(120, 93, 75, hair) +
      repeat(13, (i) => at(120, 102, dot(0, -71, 21, hair), 1, i * 27)),
    judge: oval(116, 104, 74, 74, hair) + dot(163, 55, 33, hair),
    journalist:
      rect(47, 31, 142, 167, hair, 65) +
      path(
        "M46 100Q38 187 20 181Q76 212 120 157Q154 219 217 178Q197 178 189 94Z",
        hair,
      ),
    contractor: oval(120, 120, 70, 74, hair),
    crimeBoss: oval(116, 97, 73, 72, hair),
    smuggler: oval(120, 123, 71, 75, hair),
  };
  const shoulders =
    path("M10 245Q14 199 65 188L120 177L176 188Q226 197 230 245", coat) +
    path("M49 245L54 215L63 245M196 245L185 215L183 245", `${dark}55`) +
    path("M96 152H144V188Q121 232 96 188Z", skin) +
    path("M96 165L144 158V183Q129 197 96 187Z", "#512b3155");
  const suit =
    path("M93 181L120 204L147 181L138 242H100Z", paper) +
    path(
      "M91 181L78 191L88 203L74 209L100 241H113ZM149 181L162 191L152 203L166 209L140 241H127Z",
      `${dark}88`,
    ) +
    path("M109 202L120 196L131 202L125 212L133 241H107L115 212Z", clay);
  const tailoring = {
    mayor:
      suit +
      path("M60 192L146 250H186L83 184Z", gold) +
      path("M70 191L156 250H175L79 187Z", teal),
    councilor:
      repeat(9, (i) => at(120, 169, dot(0, 43, 4, white), 1, 56 - i * 14)) +
      at(172, 207, star, 0.7),
    policeChief:
      path(
        "M94 180L120 203L146 180L162 192L134 213L120 203L106 213L78 192Z",
        blue,
      ) + at(171, 219, star, 0.85),
    judge: repeat(7, (i) =>
      at(120, 184, rect(-6, 11, 12, 36, white, 4), 1, -45 + i * 15),
    ),
    banker: suit + line("M148 212Q171 241 188 213", gold, 3),
    contractor:
      line("M73 191L88 240M167 191L152 240", gold, 21) +
      line("M73 191L88 240M167 191L152 240", paper, 6),
    journalist:
      line("M81 192L115 242M159 192L125 242", dark, 6) +
      rect(92, 221, 56, 34, ink, 5) +
      dot(120, 239, 17, mint) +
      dot(120, 239, 12, dark),
    barOwner:
      path("M65 188H77L89 216H151L163 188H175L168 242H72Z", teal) +
      path("M92 191L120 201L148 191V213L120 203L92 213Z", clay),
    crimeBoss:
      suit +
      at(
        167,
        215,
        repeat(7, (i) => at(0, 0, dot(0, -8, 6, white), 1, 51 * i)) +
          dot(0, 0, 6, gold),
      ),
    smuggler: line("M86 192Q123 239 152 192", gold, 5) + dot(120, 218, 8, gold),
  };
  const head =
    oval(66, 121, 13, 17, skin) +
    oval(174, 121, 13, 17, skin) +
    path(
      is("mayor", "barOwner", "crimeBoss")
        ? "M61 103Q66 41 120 44Q179 44 178 102L181 148Q143 209 81 169Q60 153 61 103"
        : "M64 95Q65 39 120 42Q189 42 175 125Q174 164 124 181Q70 173 64 95",
      skin,
    ) +
    path("M153 64Q169 141 120 180Q182 172 177 93Z", "#4a24262d") +
    oval(88, 134, 11, 5, "#ff795e5c") +
    oval(149, 134, 10, 5, "#ff795e5c");
  const front = {
    mayor:
      path(
        "M62 117Q40 54 82 52Q106 17 174 38Q192 79 150 69Q76 50 62 117",
        hair,
      ) +
      path("M161 64Q186 53 177 116Z", hair) +
      line("M85 54Q119 30 163 48", paper),
    councilor:
      repeat(6, (i) =>
        dot(63 + i * 22, 74 - Math.sin(i * 0.63) * 17, 18, hair),
      ) +
      at(61, 140, pearl) +
      at(179, 139, pearl),
    policeChief:
      path("M55 84L36 58L120 23L204 58L185 84Z", dark) +
      rect(56, 69, 128, 15, blue) +
      oval(120, 85, 62, 10, ink) +
      at(120, 57, star, 0.9),
    judge:
      path(
        "M53 119Q43 27 127 42Q149 39 174 84Q143 79 123 56Q105 88 67 93Z",
        hair,
      ) +
      line("M58 87Q100 73 115 51", paper, 4) +
      at(60, 139, pearl) +
      at(179, 138, pearl),
    banker:
      path(
        "M62 107Q36 51 83 53Q92 9 173 45Q188 54 176 110L160 72Q96 99 80 65Z",
        hair,
      ) + line("M87 51Q121 36 159 48", umber, 5),
    contractor:
      path("M54 85Q55 29 120 29Q185 29 186 85Z", gold) +
      rect(109, 21, 22, 56, gold, 7) +
      line("M75 66Q81 43 98 39M114 32V64", paper, 5) +
      rect(43, 73, 154, 14, "#e48030", 7),
    journalist:
      path(
        "M54 97Q55 18 124 33Q184 25 182 96Q124 94 110 60Q95 99 54 97",
        hair,
      ) + at(156, 70, line("M0 0H19M0 6H19", gold, 3), 1, 25),
    barOwner: path(
      "M61 113Q46 45 78 51Q155 -8 194 67Q173 54 165 67L178 112L154 72Q117 85 82 67Z",
      hair,
    ),
    crimeBoss: at(120, 75, at(-120, -75, hat), 1, -7),
    smuggler:
      path("M54 90Q48 25 121 29Q196 34 185 87Z", clay) +
      repeat(7, (i) =>
        line(`M${76 + i * 15} 73l${(3 - i) * 5} -31`, umber, 4),
      ) +
      rect(49, 68, 142, 22, pink, 9) +
      at(60, 140, pearl),
  };
  const face =
    repeat(2, (i) =>
      at(
        96 + i * 48,
        114,
        dot(0, 0, 5, dark) +
          dot(1, -2, 1.5, white) +
          at(
            0,
            -14,
            line("M-11 0Q-4 -3 10 0", coffee, 5),
            1,
            (i ? 1 : -1) * (is("policeChief", "crimeBoss", "judge") ? -16 : 10),
          ),
      ),
    ) +
    path("M120 114L110 134Q118 140 128 134", `${umber}77`) +
    (is("mayor", "journalist", "banker", "judge") ? glasses : "") +
    (is("smuggler", "policeChief")
      ? path(
          "M70 106L117 108Q116 139 85 128ZM122 108L169 106L154 128Q125 139 122 108",
          dark,
        ) + line("M93 111L84 120M148 111L139 120", blue)
      : "") +
    (is("contractor", "barOwner", "journalist")
      ? path("M102 148Q119 155 139 145Q125 175 102 148", white)
      : line("M109 151Q119 156 134 149", coffee, 3)) +
    (is("mayor", "barOwner", "crimeBoss")
      ? path(
          "M120 143Q110 130 96 144L82 143Q90 160 120 147Q151 162 156 140Q146 148 139 141Q128 135 120 143",
          hair,
        )
      : "");
  return (
    backdrop +
    (behind[id] ?? "") +
    shoulders +
    tailoring[id] +
    head +
    front[id] +
    face
  );
}
