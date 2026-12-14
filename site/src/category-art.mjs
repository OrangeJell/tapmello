// Accessories share the 132 × 100 artwork coordinates of the site mascot.
// Small stamps are drawn on a separate 40 × 40 grid for the repeating print.
const path = (fill, d) => `<path fill="${fill}" d="${d}"/>`;
const line = (stroke, width, d) =>
  `<path fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" d="${d}"/>`;
const dot = (fill, cx, cy, r) => `<circle fill="${fill}" cx="${cx}" cy="${cy}" r="${r}"/>`;
const place = (x, y, s, art, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">${art}</g>`;
const cream = '#fff9df',
  gold = '#ffca44',
  navy = '#373053',
  coral = '#f4525f',
  mint = '#46bc8e',
  blue = '#5091eb',
  violet = '#9263da';
const star = path(gold, 'M20 1 26 13 39 15 29 25 31 38 20 32 8 38 10 25 1 15 14 13Z');
const heart = path(coral, 'M20 37C-17 13 11-7 20 9 29-7 57 13 20 37');
const spark = path(gold, 'M20 0Q22 18 40 20Q22 22 20 40Q18 22 0 20Q18 18 20 0');
const bolt = path(gold, 'M18 1H35L23 16H34L8 40 15 23H4Z');
const leaf = path(mint, 'M18 36Q1 35 2 12Q20 14 18 36M20 36Q15 9 38 4Q40 32 20 36');
const puzzle = path(
  violet,
  'M3 6H14C9-2 30-2 25 6H35V16C25 11 25 30 35 25V36H24C29 26 10 26 15 36H3V26C13 31 13 11 3 16Z',
);
const check = path(navy, 'M3 3H37V37H3Z') + path(cream, 'M3 3H20V20H3ZM20 20H37V37H20Z');
const ball = dot('#f18c39', 20, 20, 18) + line(navy, 2.8, 'M2 20H38M20 2V38M8 7Q22 20 8 33M32 7Q18 20 32 33');
const die =
  path(blue, 'M10 2H30Q38 2 38 10V30Q38 38 30 38H10Q2 38 2 30V10Q2 2 10 2') +
  [
    [11, 11],
    [29, 11],
    [20, 20],
    [11, 29],
    [29, 29],
  ]
    .map(([x, y]) => dot(cream, x, y, 3.6))
    .join('');
const coin = dot('#ed9237', 20, 20, 19) + dot(gold, 20, 19, 15) + line(cream, 5, 'M20 10V27');
const crown = path('#f5ac29', 'M3 8 13 16 20 2 27 16 37 8 33 35H7Z') + line(cream, 3, 'M11 28H29');
const ring = dot(coral, 20, 20, 19) + dot(cream, 20, 20, 13) + dot(coral, 20, 20, 7);
const key = dot(gold, 13, 14, 12) + dot(cream, 13, 14, 5) + line(gold, 7, 'M19 21 34 35M28 29 33 24');
const cube =
  path('#67cdab', 'M2 11 20 1 38 11V30L20 40 2 30Z') + line(cream, 3, 'M3 11 20 21 37 11M20 21V38');
const letter = path('#9861cd', 'M3 3H37V37H3Z') + line(cream, 4, 'M11 30 20 10 29 30M15 23H25');
const clock = dot(mint, 20, 20, 19) + dot(cream, 20, 20, 14) + line(navy, 3.5, 'M20 10V20L27 24');
const paw =
  path('#ee819e', 'M9 25Q20 7 31 25Q40 39 21 35Q1 40 9 25') +
  [
    [6, 17],
    [15, 9],
    [26, 9],
    [34, 17],
  ]
    .map(([x, y]) => dot('#ee819e', x, y, 4.5))
    .join('');
const cap = (color, badge) =>
  path(color, 'M31 33Q34 3 66 3T101 33Z') +
  path(navy, 'M31 29Q59 23 105 29L116 37Q102 42 86 36Q59 31 31 36Z') +
  place(56, 6, 0.5, badge);
const band = (color, badge) =>
  path(color, 'M26 33Q66 19 106 33L110 46Q66 34 22 46Z') + place(52, 17, 0.7, badge);
const phones = (color) =>
  line(navy, 9, 'M20 54C16 -9 116 -9 112 54') +
  line(color, 6, 'M20 51C16 -9 116 -9 112 51') +
  [20, 112]
    .map((x) => line(navy, 19, `M${x} 46v18`) + line(color, 13, `M${x} 47v15`) + dot(cream, x, 54, 3))
    .join('');
const glasses = line(
  navy,
  4,
  'M61 53Q66 48 71 53M37 53a12 12 0 1 0 24 0 12 12 0 1 0-24 0M71 53a12 12 0 1 0 24 0 12 12 0 1 0-24 0',
);
const beret = (color, stamp) =>
  place(
    0,
    6,
    1,
    path(color, 'M29 27C8 6 54-4 74 1S122 15 99 26Q67 21 29 27') +
      line(navy, 6, 'M34 27Q64 21 96 26') +
      place(72, 0, 0.64, stamp),
  );
const knot = path(coral, 'M34 35Q-2 13 7 34L19 40 4 53Q26 56 34 35');
const bow = (color) => path(color, 'M66 91Q36 68 43 98L66 93Q94 109 89 81Z') + dot(gold, 66, 91, 6);
const visor =
  path(navy, 'M30 40H102L96 59Q83 75 70 53L66 49 62 53Q46 75 35 58Z') +
  line('#87ebeb', 4, 'M43 53 50 46M81 53 88 46');
const hat =
  path('#db9844', 'M35 32Q40 -2 66 4Q92 0 98 32') +
  line('#925632', 8, 'M39 24H93') +
  line('#f8bf69', 10, 'M21 33Q66 28 111 33');
const pixels =
  path('#6379dc', 'M4 10H11V4H29V10H36V30H29V36H22V29H18V36H11V30H4Z') +
  path(cream, 'M10 14H17V21H10ZM23 14H30V21H23Z');
const styles = {
  action: [band(coral, bolt) + knot, bolt],
  adventure: [hat + place(73, 4, 0.7, leaf), key],
  arcade: [phones('#b781ff') + visor, pixels],
  board: [beret(blue, die) + bow(blue), die],
  card: [
    path(navy, 'M40 29 36 3H92L88 29Z') +
      line(coral, 7, 'M41 21H88') +
      line(navy, 8, 'M28 31H102') +
      place(54, 4, 0.55, heart) +
      bow(coral),
    heart,
  ],
  clicker: [cap('#eb8934', coin) + place(91, 57, 0.62, coin), coin],
  driving: [
    path('#118aac', 'M20 52Q17 2 66 2T112 52L104 69 94 66 99 43Q66 36 33 43L38 66 28 69Z') +
      path(cream, 'M59 3H73V38H59Z') +
      line(navy, 6, 'M27 42Q66 34 105 42') +
      place(78, 12, 0.5, check),
    check,
  ],
  io: [phones('#52dcd7') + line(navy, 4, 'M66 25V9') + dot('#43cfca', 66, 8, 8) + dot(cream, 64, 6, 3), cube],
  puzzle: [glasses + place(69, 8, 0.91, puzzle, -10), puzzle],
  shooting: [
    cap(coral, ring) +
      line(navy, 4, 'M95 52H108') +
      dot('#ef5366', 83, 54, 14) +
      dot(cream, 83, 54, 10) +
      dot('#ef5366', 83, 54, 5),
    ring,
  ],
  simulation: [cap(cream, leaf) + bow(mint), leaf],
  sports: [band(mint, star) + line(cream, 3, 'M28 39 51 34M81 34 104 39') + place(87, 62, 0.85, ball), ball],
  strategy: [place(42, -2, 1.2, crown) + bow(violet), crown],
  word: [glasses + beret('#c17ee2', letter), letter],
  'one-hand': [cap('#db628c', paw), paw],
  portrait: [phones(blue) + place(74, 2, 0.76, heart), heart],
  quick: [band('#287976', clock) + place(6, 8, 0.64, bolt), clock],
  touch: [beret('#ff88ab', paw) + bow('#db5984'), paw],
  light: [place(48, 0, 0.95, leaf) + bow('#49af92'), leaf],
  'two-players': [phones(coral) + place(47, 7, 0.62, heart) + place(67, 7, 0.62, star), heart],
  'like-slope': [visor + band('#31be90', bolt), bolt],
  all: [cap(violet, star), star],
};

export function categoryArt({ head, eyes, smile }) {
  const face = head + eyes + smile;
  const happy = head + line('#451837', 4, 'M42 56q7-12 14 0m20 0q7-12 14 0') + smile;
  const svg = (box, content) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${content}</svg>`.replace(/>\s+</g, '><');
  const files = {};
  for (const [slug, [look, stamp]] of Object.entries(styles)) {
    const pose = `${face}${look}</g>`;
    files[slug + '.svg'] = svg(
      '-12 -10 156 123',
      place(3, 4, 0.53, spark) + place(111, 70, 0.59, spark) + pose,
    );
    files[slug + '-print.svg'] = svg(
      '0 0 312 188',
      place(10, 27, 0.62, pose, -13) +
        place(179, 100, 0.61, `${happy}${look}</g>`, 13) +
        place(124, 25, 0.91, stamp, 17) +
        place(271, 126, 0.84, stamp, -14) +
        place(226, 18, 0.76, leaf, -10) +
        place(79, 119, 0.81, leaf, 22) +
        place(22, 131, 0.41, spark) +
        place(176, 69, 0.44, spark) +
        place(271, 61, 0.52, spark) +
        dot(mint, 114, 91, 4) +
        dot(coral, 208, 58, 4) +
        dot(violet, 148, 155, 4) +
        dot(gold, 50, 99, 3) +
        dot(mint, 294, 23, 3),
    );
  }
  return files;
}
