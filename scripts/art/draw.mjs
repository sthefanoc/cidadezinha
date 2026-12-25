export const ink = "#25354b",
  dark = "#172a3c",
  paper = "#fff1cc",
  clay = "#c94636",
  gold = "#ffba3c",
  teal = "#16736d",
  pink = "#f58175",
  mint = "#83c6a0",
  blue = "#559bb1",
  white = "#fff8e1",
  umber = "#803f36";
export const colors = [clay, blue, teal, pink, gold];
export const repeat = (n, fn) =>
  Array.from({ length: n }, (_, i) => fn(i)).join("");
export const group = (transform, content) =>
  `<g transform="${transform}">${content}</g>`;
export const at = (x, y, content, scale = 1, angle = 0) =>
  group(`translate(${x} ${y}) scale(${scale}) rotate(${angle})`, content);
export const path = (d, c) => `<path fill="${c}" d="${d}"/>`;
export const line = (d, c = ink, w = 3) =>
  `<path fill="none" stroke="${c}" stroke-width="${w}" d="${d}"/>`;
export const rect = (x, y, w, h, c, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
export const oval = (x, y, rx, ry, c) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
export const dot = (x, y, r, c) => oval(x, y, r, r, c);
export const star = path(
  "M0 -20L5 -6L20 -5L8 4L12 18L0 10L-12 18L-8 4L-20 -5L-5 -6Z",
  gold,
);
export const shine = path(
  "M0 -14Q1 -1 10 0Q1 2 0 14Q-1 2 -10 0Q-1 -1 0 -14",
  paper,
);
export const svg = (w, h, content) =>
  `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round">\n${content}\n</svg>\n`;
export const icons = {
  commerce:
    path("M12 24H88V88H12Z", teal) +
    rect(20, 51, 32, 25, paper) +
    rect(59, 51, 22, 37, ink) +
    path("M18 12H82L96 39H4Z", clay) +
    repeat(
      5,
      (i) =>
        oval(13 + 18 * i, 39, 9, 10, i % 2 ? paper : clay) +
        (i % 2
          ? path(
              `M${4 + 18 * i} 39l${i === 1 ? 8 : -4} -27h13L${22 + 18 * i} 39`,
              paper,
            )
          : ""),
    ),
  infrastructure:
    path("M5 32H95V78H72C72 41 28 41 28 78H5Z", ink) +
    line("M6 20H94M15 20V32M50 20V32M85 20V32", clay, 7) +
    line("M8 87Q18 80 28 87T48 87T68 87T88 87", blue, 6),
  entertainment:
    path("M30 19L84 7V71H73V32L41 39V79H30Z", teal) +
    oval(24, 79, 17, 12, teal) +
    oval(67, 70, 17, 12, teal) +
    at(15, 33, star, 0.72),
  underworld:
    path("M8 48L13 22L39 15L53 23L72 16L90 48Z", ink) +
    rect(2, 43, 96, 11, clay, 5) +
    path("M8 58Q26 55 50 66Q76 55 92 58Q92 103 50 79Q8 103 8 58", dark) +
    line("M22 68L34 73M78 68L66 73", gold, 6),
  culture:
    path("M4 20Q30 14 50 31Q69 14 96 20V79Q69 73 50 90Q30 73 4 79Z", teal) +
    path(
      "M12 12Q35 13 47 27V77Q31 64 12 66ZM88 12Q65 13 53 27V77Q69 64 88 66Z",
      gold,
    ) +
    path("M64 14L77 9V48L70 40L64 48Z", clay),
  services:
    path("M37 7H63V36H92V63H63V93H37V63H8V36H37Z", teal) +
    dot(50, 49, 15, paper) +
    path("M50 60Q30 44 43 41Q47 40 50 45Q55 36 61 44Q64 49 50 60", clay),
};
