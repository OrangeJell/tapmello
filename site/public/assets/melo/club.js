import { profile } from './profile.js';
import { words } from './words.js';
const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = '/assets/melo/club.css';
const styled = new Promise((resolve) => {
  css.onload = css.onerror = resolve;
});
document.head.append(css);
const sheet = document.createElement('dialog');
sheet.className = 'club';
document.body.append(sheet);
sheet.onclick = (e) => {
  if (e.target === sheet) sheet.close();
};
let revision = 0,
  catalogue;
sheet.onclose = () => {
  if (sheet.open) return;
  sheet.onResume?.();
  revision++;
  sheet.replaceChildren();
};
const make = (tag, text = '', className = '') =>
  Object.assign(document.createElement(tag), { textContent: text, className });
const click = (label, fn, cls = '') =>
  Object.assign(make('button', label, cls), { type: 'button', onclick: fn });
const today = () => Math.floor(Date.now() / 86400000);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const range = (n) => Array.from({ length: n }, (_, i) => i);
const hard = (g) => /^(vex-|slope-|geometry-|only-up|trap-the-cat|sudoku|chess|worlds-hardest)/.test(g.id);
const paths = {
  games: 'M4 6h16v12H4zM7 12h5m-2.5-2.5v5M16 11h.1M18 14h.1',

  daily: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  mood: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 10h.1m8 0h.1M8 14q4 6 8 0',
  box: 'M2 6h20v5H2zM4 11v10h16V11M12 6v15M12 6C1 7 6-4 12 6c11 1 6-10 0 0',
  passport: 'M5 2h15v20H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M16 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0M8 17h8',
  week: 'M3 20V10h4v10zm7 0V4h4v16zm7 0V7h4v13z',
  mix: 'M3 5h16M3 11h12M3 17h8m7-3v8m-4-4h8',
  style: 'M8 3l-6 4 3 6 2-1v9h10v-9l2 1 3-6-6-4q-4 7-8 0Z',
  vote: 'M3 5h18v16H3zM7 12l4 4 6-7',
  settings: 'M3 6h18M3 12h18M3 18h18M9 4v4m7 2v4m-9 2v4',
};
function icon(key) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', paths[key]);
  svg.append(path);
  return svg;
}
export async function show(ctx, page = 'main', id) {
  await styled;
  const { lang, get, put, day, tone, notice, hidden, player, fox, fail } = ctx,
    w = words(lang);
  ctx.pause?.();
  sheet.onResume = ctx.resume;
  sheet.dataset.page = page;
  const version = ++revision,
    valid = () => version === revision && sheet.open;
  const root = document.documentElement,
    prefix = lang === 'en' ? '/' : '/' + root.lang.toLowerCase() + '/';
  const go = (p, arg) => show(ctx, p, arg).catch(() => notice(fail));
  const body = make('section'),
    head = make('header'),
    content = make('div', '', 'contents');
  const title = make('h2', w[page] || 'Melo');
  const back = click('‹', () => go(page === 'feedback' ? 'switch' : 'main'));
  back.ariaLabel = 'Melo';
  if (page !== 'main' && page !== 'switch') head.append(back);
  const close = click('×', () => sheet.close());
  close.ariaLabel = w.close;
  head.append(title, close);
  body.append(head, content);
  sheet.replaceChildren(body);
  sheet.setAttribute('aria-label', title.textContent);
  if (typeof stopPreview === 'function') stopPreview();
  if (!sheet.open) {
    (document.fullscreenElement || document.body).append(sheet);
    sheet.showModal();
  }
  close.focus({ preventScroll: true });
  sheet.scrollTop = 0;
  const append = (...nodes) => content.append(...nodes);
  const note = (s) => append(make('p', s));
  const row = (...nodes) => {
    const el = make('div', '', 'choices');
    el.append(...nodes);
    append(el);
    return el;
  };
  const chips = (labels, active, fn) =>
    row(
      ...labels.map((s, i) => {
        const b = click(s, () => fn(i));
        b.setAttribute('aria-pressed', i === active);
        return b;
      }),
    );
  const share = async (text, url) => {
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(text + ' ' + url);
      notice(w.copy);
    } catch (e) {
      if (e.name !== 'AbortError') window.prompt(w.share, text + ' ' + url);
    }
  };
  const week = get('week', []).filter((r) => r.day > day() - 7),
    plays = get('launches', {}),
    saved = get('favorites', []);
  const played = Object.keys(plays);
  if (['main', 'daily', 'style', 'settings'].includes(page)) {
    return profile({
      ctx,
      w,
      page,
      id,
      go,
      make,
      click,
      icon,
      append,
      row,
      valid,
      head,
      content,
      sheet,
      played,
      week,
      prefix,
    });
  }
  if (page === 'catch') {
    const { play } = await import('./coins.js');
    if (valid()) play(content, w, valid);
    return;
  }
  if (page === 'feedback') {
    for (const [i, label] of w.issues.split(',').entries())
      append(
        click(
          label,
          async (e) => {
            const b = e.currentTarget;
            b.disabled = true;
            try {
              const res = await fetch('/api/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: player.dataset.game, choice: i }),
              });
              if (!res.ok) throw Error();
              b.textContent = w.thanks;
            } catch {
              notice(fail);
              b.disabled = false;
            }
          },
          'option',
        ),
      );
    return;
  }
  if (page === 'switch') row(click(w.feedback, () => go('feedback')));
  const wait = make('p', '…');
  append(wait);
  try {
    catalogue ??=
      typeof gameLibrary !== 'undefined' && gameLibrary.load
        ? gameLibrary.load().then((m) => [...m.values()])
        : fetch(
            document.querySelector('.detail-rail')?.dataset.catalogue ||
              '/assets/game-recommendations-' + root.lang.toLowerCase() + '.json',
          ).then((r) => r.json());
    const all = await catalogue;
    if (!all.length) throw Error();
    if (!valid()) return;
    wait.remove();
    const games = new Map(all.map((g) => [g.id, g])),
      pool = all.filter((g) => !hidden.has(g.id) && g.id !== player?.dataset.game);
    if (matchMedia('(pointer:coarse)').matches) pool.sort((a, b) => b.fit - a.fit);
    const mobile = matchMedia('(pointer:coarse)').matches;
    const suited = pool.filter((g) => !mobile || g.fit);
    function card(g) {
      const a = make('a', '', 'pick'),
        img = make('img');
      img.alt = '';
      img.src = g.cover;
      img.loading = 'lazy';
      a.href = g.href;
      a.append(img, make('span', g.title));
      return a;
    }
    function list(items) {
      const grid = make('div', '', 'picks');
      for (const g of items.filter(Boolean)) grid.append(card(g));
      append(grid);
      if (!grid.childElementCount) note(w.empty);
      return grid;
    }
    if (page === 'games') {
      const recent = played.sort((a, b) => get('lastPlayed.' + b, 0) - get('lastPlayed.' + a, 0));
      list(recent.map((k) => games.get(k)));
      return;
    }
    if (page === 'tile') {
      const g = games.get(id);
      if (!g) return note(w.empty);
      title.textContent = g.title;
      append(card(g));
      note(g.category);
      row(
        click(w.add, () => go('mix', { ids: [id] })),
        click(w.hide, () => {
          hidden.add(id);
          if (put('hidden', [...hidden])) {
            const history = get('genres', {}),
              genre = g.categories[0];
            if (history[genre]) {
              history[genre] *= 0.5;
              put('genres', history);
            }
            sheet.close();
            document.dispatchEvent(new Event('hidden-games-changed'));
            notice(w.hide + ' · ' + g.title);
          } else notice(fail);
        }),
      );
      return;
    }
    if (page === 'switch') {
      const genre = games.get(player.dataset.game)?.categories[0];

      const recent = played
        .filter((k) => k !== player.dataset.game)
        .sort((a, b) => get('lastPlayed.' + b, 0) - get('lastPlayed.' + a, 0))
        .map((k) => games.get(k))
        .filter(Boolean);
      const mode = id ?? (recent.length ? 0 : 1);
      chips([w.recent, w.similar, w.hard, w.other], mode, go.bind(null, 'switch'));
      list(
        (mode === 0
          ? recent
          : pool.filter((g) =>
              mode === 2
                ? hard(g)
                : mode === 3
                  ? !g.categories.includes(genre)
                  : g.categories.includes(genre),
            )
        ).slice(0, 12),
      );
      return;
    }
    if (page === 'mood') {
      const i = id ?? 0;
      chips(w.moods.split(','), i, go.bind(null, page));
      const matches = (i === 6 ? pool : suited).filter((g) =>
        [
          /asmr|clean|cut-|sort|slice|squish|smash|crush/,
          /puzzle|board|word|strategy/,
          /slope|race|drift|speed|rush|vex-/,
          /./,
          /^(tap-road|curve-rush|golf-hit|slope-2|tap-drift|mahjong) /,
          /merge|idle|farm|garden/,
          /fireboy-and-watergirl|two-player|2-player/,
        ][i].test(g.id + ' ' + g.categories.join(' ')),
      );
      if (i === 3) matches.splice(0, Math.floor(Math.random() * Math.max(1, matches.length - 12)));
      list(matches.slice(0, 12));
      row(click(w.box, () => go('box')));
      return;
    }
    if (page === 'box') {
      const filter = id || 0,
        genres = [...new Set(suited.map((g) => g.categories[0]))];
      chips([w.all, w.fresh, w.saved], filter, go.bind(null, page));
      const select = make('select');
      select.ariaLabel = w.box;
      select.add(new Option(w.all, ''));
      genres.forEach((k) =>
        select.add(new Option(suited.find((g) => g.categories[0] === k).genreName || k, k)),
      );
      append(select);
      const boxes = row(),
        out = make('div', '', 'reveal');
      append(out);
      select.onchange = () => out.replaceChildren();
      w.boxes.split(',').forEach((s, i) => {
        const b = click(
          s,
          () => {
            const g = pick(
              (filter === 2 ? pool : suited).filter(
                (g) =>
                  (!select.value || g.categories[0] === select.value) &&
                  (filter === 1 ? !plays[g.id] : filter === 2 ? saved.includes(g.id) : true) &&
                  (i === 2 || hard(g) === !!i),
              ),
            );
            out.replaceChildren(g ? card(g) : make('p', w.empty));
            if (g) {
              tone(720);
              put('rolls', get('rolls', 0) + 1);
              if (!ctx.lite())
                out.animate(
                  [
                    { scale: '.85', rotate: '-4deg' },
                    { scale: '1', rotate: '0deg' },
                  ],
                  { duration: 320, easing: 'ease-out' },
                );
            }
          },
          'gift',
        );
        b.prepend(icon('box'));
        boxes.append(b);
      });
      return;
    }
    if (page === 'persona') {
      const { personality } = await import('./persona.js');
      if (valid()) await personality({games, plays, w, ctx, make, append, row, click, share, valid, list, suited, note});
      return;
    }
    if (page === 'passport') {
      const genres = [...new Set(all.map((g) => g.categories[0]))],
        counts = (k) => played.filter((id) => games.get(id)?.categories[0] === k).length;
      const ok = [
        played.length >= 1,
        played.length >= 10,
        played.length >= 20,
        get('night', false),
        get('rolls', 0) >= 10,
        saved.length >= 20 || get('stamps', []).includes(0),
        counts('puzzle') >= 10,
        get('visit', {}).best >= 7,
        genres.every(counts),
      ];
      const stamps = make('div', '', 'stamps');
      w.badges.split(',').forEach((s, i) => {
        const stamp = make('span', s, ok[i] ? 'earned' : '');
        stamp.prepend(icon(Object.keys(paths)[i]));
        stamps.append(stamp);
      });
      append(stamps);
      for (const k of genres) {
        const group = all.filter((g) => g.categories[0] === k);
        const n = counts(k);
        const r = row(make('strong', group[0].genreName || k), make('span', n + ' / ' + group.length));
        r.classList.add('stat');
      }
      return;
    }
    if (page === 'week') {
      const ids = [...new Set(week.map((r) => r.id))],
        total = (id) => week.filter((r) => r.id === id).reduce((a, b) => a + b.ms, 0);
      const top = games.get(ids.sort((a, b) => total(b) - total(a))[0]);
      if (!top) return note(w.empty);
      const canvas = make('canvas');
      canvas.width = 900;
      canvas.height = 790;
      const c = canvas.getContext('2d');
      c.fillStyle = '#2a2142';
      c.fillRect(0, 0, 900, 790);
      function line(str, y, size, color = '#fff') {
        c.font = 'bold ' + size + 'px system-ui';
        c.fillStyle = color;
        c.fillText(str, 60, y, 780);
      }
      line('tapmelo   /   ' + w.week, 80, 42, '#ffdc62');
      line(
        top.genreName +
          '  ·  ' +
          w.personas.split(',')[ids.length >= 6 ? 0 : top.categories.includes('puzzle') ? 1 : 2],
        130,
        26,
        '#cfbdfb',
      );
      line(top.title, 205, 76);
      line(
        w.games +
          '  ' +
          ids.length +
          '    ·    ' +
          w.mins +
          '  ' +
          Math.round(ids.reduce((n, id) => n + total(id), 0) / 60000),
        286,
        32,
      );
      const bars = range(7).map((i) =>
        week.filter((r) => r.day === day() - 6 + i).reduce((n, r) => n + r.ms, 0),
      );
      bars.forEach((n, i) => {
        const h = 10 + (300 * n) / Math.max(1, ...bars);
        c.fillStyle = i === 6 ? '#ffda56' : '#beacff';
        c.beginPath();
        c.roundRect(62 + i * 113, 668 - h, 80, h, 16);
        c.fill();
        c.font = 'bold 28px system-ui';
        c.fillText(String(new Date((day() - 6 + i) * 86400000).getUTCDate()), 83 + i * 113, 724);
      });
      append(canvas);
      row(
        click(w.image, () => {
          const a = make('a');
          a.href = canvas.toDataURL();
          a.download = 'tapmelo.png';
          a.click();
        }),
        click(w.share, async () => {
          const blob = await new Promise((resolve) => canvas.toBlob(resolve));
          const files = blob && [new File([blob], 'tapmelo.png', { type: 'image/png' })];
          if (files && navigator.canShare?.({ files })) {
            try {
              await navigator.share({ files });
              return;
            } catch (e) {
              if (e.name === 'AbortError') return;
            }
          }
          await share(w.week + ' · ' + top.title, location.origin + top.href);
        }),
      );
      return;
    }
    if (page === 'mix') {
      const sets = get('mixes', []);
      let mix = id;
      if (!mix && location.hash.startsWith('#mix=')) {
        try {
          mix = JSON.parse(decodeURIComponent(location.hash.slice(5)));
        } catch {
          notice(fail);
        }
      }
      if (!Array.isArray(mix?.ids)) {
        row(click(w.new, () => go(page, { ids: [] }), 'gold'));
        for (const m of sets) append(click(m.name + ' · ' + m.ids.length, () => go(page, m), 'option'));
        return;
      }
      const name = make('input');
      name.placeholder = w.name;
      name.ariaLabel = w.name;
      name.maxLength = 48;
      name.value = String(mix.name || '').slice(0, 48);
      append(name);
      const ids = new Set(mix.ids.filter((k) => games.has(k)).slice(0, 24)),
        selected = make('div', '', 'choices');
      const data = () => ({ name: name.value.trim() || w.mix, ids: [...ids] });
      const save = click(w.save, () => {
        if (put('mixes', [data(), ...sets.filter((m) => m.name !== data().name)])) {
          history.replaceState(null, '', location.pathname);
          go(page);
        } else notice(fail);
      });
      const send = click(w.share, () =>
        share(data().name, location.origin + prefix + '#mix=' + encodeURIComponent(JSON.stringify(data()))),
      );
      row(save, send);
      append(selected);
      if (sets.some((m) => m.name === mix.name))
        row(
          click(w.remove, () => {
            if (
              confirm(w.remove + ' · ' + mix.name + '?') &&
              put(
                'mixes',
                sets.filter((m) => m.name !== mix.name),
              )
            )
              go(page);
          }),
        );
      const search = make('input');
      search.placeholder = document.querySelector('.site-game-search input').placeholder;
      search.ariaLabel = search.placeholder;
      append(search);
      const options = make('div', '', 'choices');
      append(options);
      function render() {
        save.disabled = send.disabled = !ids.size;
        selected.replaceChildren();
        options.replaceChildren();
        for (const k of ids) {
          const g = games.get(k);
          const a = make('a', g.title);
          a.href = g.href;
          const b = click('×', () => {
            ids.delete(k);
            render();
          });
          b.ariaLabel = '− ' + g.title;
          const group = make('span');
          group.append(a, b);
          selected.append(group);
        }
        if (ids.size >= 24) return;
        const q = search.value.toLowerCase();
        const candidates = new Set([...saved, ...played, ...pool.map((g) => g.id)]);
        for (const k of candidates) {
          const g = games.get(k);
          if (!g || ids.has(k) || !g.title.toLowerCase().includes(q)) continue;
          options.append(
            click('+ ' + g.title, () => {
              ids.add(k);
              render();
            }),
          );
          if (options.children.length === 10) break;
        }
      }
      search.oninput = render;
      render();
      return;
    }
    if (page === 'vote') {
      const vs = [
        ['clock-out', 'glass-twist'],
        ['tap-road', 'curve-rush'],
        ['golf-hit', 'tap-drift'],
        ['mahjong', 'clock-out'],
      ];
      const pair = vs[today() % vs.length].map((k) => games.get(k));
      const voted = get('vote', null) === today();
      const area = make('div', '', 'picks');
      append(area);
      async function vote(choice) {
        area.replaceChildren(make('p', '…'));
        const token = get('ballot', null) || crypto.randomUUID();
        put('ballot', token);
        try {
          const res = await fetch(
            '/api/vote',
            choice === undefined
              ? {}
              : {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ choice, token }),
                },
          );
          if (!res.ok) throw Error();
          const counts = await res.json();
          if (!valid()) return;
          put('vote', today());
          area.replaceChildren();
          pair.forEach((g, i) => {
            const a = card(g);
            a.append(
              make(
                'strong',
                counts[i] +
                  ' ' +
                  w.votes +
                  ' · ' +
                  Math.round((100 * counts[i]) / Math.max(1, counts[0] + counts[1])) +
                  '%',
              ),
            );
            area.append(a);
          });
        } catch {
          area.replaceChildren(click(fail, () => vote(choice)));
        }
      }
      if (voted) return vote();
      pair.forEach((g, i) => {
        const b = click('', () => vote(i), 'pick');
        b.append(...card(g).childNodes);
        area.append(b);
      });
    }
  } catch (err) {
    catalogue = null;
    if (page === 'switch') {
      const fallback = [...document.querySelectorAll('.detail-rail .detail-tile')].slice(0, 6);
      const picks = make('div', '', 'picks');
      for (const item of fallback) {
        const a = make('a', item.querySelector('.game-tile-title')?.textContent || item.dataset.game, 'pick');
        a.href = item.href;
        picks.append(a);
      }
      append(picks);
    }
    wait.remove();
    console.error(err);
    append(click(fail, () => go(page, id)));
  }
}
