import { wear } from './looks.js';

export function classify(games, plays) {
  const genres = new Map();
  let total = 0,
    count = 0,
    best = 0;
  for (const [id, n] of Object.entries(plays)) {
    const game = games.get(id);
    if (!game || !Number.isSafeInteger(n) || n < 1) continue;
    count++;
    total += n;
    best = Math.max(best, n);
    const key = game.categories[0];
    const group = genres.get(key) || { key, name: game.genreName, n: 0 };
    group.n += n;
    genres.set(key, group);
  }
  if (!total) return null;
  const [top] = [...genres.values()].sort((a, b) => b.n - a.n || a.key.localeCompare(b.key));
  const role =
    best >= 5 && best > total / 2
      ? 4
      : genres.size >= 4 && top.n * 2 <= total
        ? 3
        : ['board', 'puzzle', 'strategy', 'word', 'card'].includes(top.key)
          ? 0
          : ['driving', 'sports', 'arcade', 'action', 'shooting'].includes(top.key)
            ? 1
            : ['clicker', 'simulation'].includes(top.key)
              ? 2
              : 5;
  return { role, count, total, genres: genres.size, top };
}

const looks = [
  ['magic', '#4927a4', '#ac86ff'],
  ['beats', '#123870', '#29cdd6'],
  ['frog', '#09584f', '#6ed599'],
  ['sailor', '#253389', '#68aaff'],
  ['berry', '#8e2054', '#ff8c9d'],
  ['bow', '#772b86', '#fb8bc9'],
];

async function portrait(fox, hat) {
  const svg = fox.cloneNode(true);
  svg.removeAttribute('style');
  svg.setAttribute('width', 660);
  svg.setAttribute('height', 500);
  svg
    .querySelectorAll('.melo-cap,.melo-sleep,.melo-love,.melo-crown,.melo-helmet,.melo-glasses,.melo-smile')
    .forEach((n) => n.remove());
  svg.querySelector('.melo-eyes').removeAttribute('transform');
  const fur = getComputedStyle(fox.querySelector('[fill="#ff8500"]')).fill;
  svg.querySelectorAll('[fill="#ff8500"]').forEach((n) => n.setAttribute('fill', fur));
  wear(svg, hat);
  const img = new Image();
  img.src =
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await img.decode();
  return img;
}

export async function personality({
  games,
  plays,
  w,
  ctx,
  make,
  append,
  row,
  click,
  share,
  valid,
  list,
  suited,
  note,
}) {
  const data = classify(games, plays);
  if (!data) {
    note(w.reveal);
    list(suited.slice(0, 3));
    note(w.basis);
    return;
  }
  const { role, count, total, genres, top } = data;
  const [hat, ink, light] = looks[role];
  const title = w.roles.split(',')[role];
  const motto = w.mottos.split(',')[role];
  const stats = [
    [w.games, count],
    [w.genresCount, genres],
    [w.starts, total],
  ];
  const summary = [title, motto, ...stats.map((pair) => pair.join(' ')), w.topGenre, top.name].join(' · ');
  const canvas = make('canvas');
  canvas.width = 900;
  canvas.height = 1000;
  canvas.role = 'img';
  canvas.ariaLabel = summary;
  const c = canvas.getContext('2d');
  const image = await portrait(ctx.fox, hat).catch(() => null);
  if (!valid()) return;
  if (!c || !image) {
    note(summary);
    note(w.basis);
    return;
  }
  const sky = c.createRadialGradient(450, 300, 50, 450, 340, 610);
  sky.addColorStop(0, light);
  sky.addColorStop(1, ink);
  c.fillStyle = sky;
  c.fillRect(0, 0, 900, 1000);
  function line(str, x, y, size, width, color = '#fff') {
    c.textAlign = 'center';
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px Outfit,system-ui,sans-serif';
    c.fillText(str, x, y, width);
  }
  line('tapmelo', 450, 83, 53, 510);
  c.beginPath();
  c.ellipse(450, 315, 384, 116, -0.24, 0, 2 * Math.PI);
  c.strokeStyle = '#ffffff70';
  c.lineWidth = 4;
  c.stroke();
  for (const [x, y, r] of [
    [104, 202, 21],
    [203, 133, 9],
    [724, 143, 16],
    [793, 381, 27],
    [664, 462, 12],
    [116, 480, 11],
  ]) {
    c.save();
    c.translate(x, y);
    c.fillStyle = r > 15 ? '#ffdf6d' : '#fff';
    c.beginPath();
    c.moveTo(0, -r * 1.4);
    for (let j = 0; j < 4; j++) {
      c.quadraticCurveTo(0, 0, r * 1.4, 0);
      c.rotate(Math.PI / 2);
    }
    c.fill();
    c.restore();
  }
  c.drawImage(image, 188, 106, 524, 397);
  line(title, 450, 592, 86, 790);
  line(motto, 450, 666, 39, 805);
  c.fillStyle = '#fff9e9';
  c.beginPath();
  c.roundRect(36, 723, 828, 241, 44);
  c.fill();
  stats.forEach(([label, n], i) => {
    line(n, 175 + i * 275, 807, 62, 224, ink);
    line(label, 175 + i * 275, 857, 33, 244, '#514360');
  });
  line(
    w.topGenre + '  ·  ' + top.name + '  ' + Math.round((top.n / total) * 100) + '%',
    450,
    928,
    37,
    757,
    ink,
  );
  append(canvas);
  const filename = 'tapmelo-melo.png';
  const blob = await new Promise((resolve) => canvas.toBlob(resolve));
  if (!valid()) return;
  row(
    click(
      w.image,
      () => {
        const a = make('a');
        a.download = filename;
        a.href = canvas.toDataURL();
        a.click();
      },
      'primary',
    ),
    click(w.share, async () => {
      try {
        const files = blob && [new File([blob], filename, { type: 'image/png' })];
        if (files && navigator.canShare?.({ files })) return await navigator.share({ files });
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
      await share(title + ' · ' + motto, location.origin + '/');
    }),
  );
  note(w.basis);
  if (!ctx.limitMotion())
    canvas.animate(
      [
        { transform: 'perspective(850px) rotateY(-28deg) scale(.91)' },
        { transform: 'perspective(850px) rotateY(5deg) scale(1.01)', offset: 0.7 },
        { transform: 'perspective(850px) rotateY(0) scale(1)' },
      ],
      { duration: 490, easing: 'ease-out' },
    );
}
