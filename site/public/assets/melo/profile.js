import { wear } from './looks.js';
import { inventory, minutes, progress, rewards, transact } from './rewards.js';
const symbols = {
  persona: 'M3 4l5 3q4-2 8 0l5-3-1 10-8 7-8-7Zm5 8h.1m7.9 0h.1M11 16h2',
  coin: 'M12 3 14.8 9 21.5 10 16.5 14.5 18 21 12 17.8 6 21 7.5 14.5 2.5 10 9.2 9Z',
  arrow: 'm9 5 7 7-7 7',
  tick: 'm5 12 5 5L20 7',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  calendar: 'M4 5h16v16H4zM8 3v5m8-5v5M4 10h16m-12 5 3 3 5-5',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l4 2',
  sound: 'M3 9h4l5-5v16l-5-5H3zm13 0q3 3 0 6m3-9q6 6 0 12',
  pet: 'M5 18q0-3 4-6 3-3 6 0 4 3 4 6 0 4-5 2-2-1-4 0-5 2-5-2ZM3 9a1 2 0 1 0 2 0 1 2 0 1 0-2 0m5-4a1 2 0 1 0 2 0 1 2 0 1 0-2 0m6 0a1 2 0 1 0 2 0 1 2 0 1 0-2 0m5 4a1 2 0 1 0 2 0 1 2 0 1 0-2 0',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  upload: 'M12 15V3M7 8l5-5 5 5M4 16v5h16v-5',
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2m3 17h4',
  eye: 'M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  fur: 'M12 3C10 7 5 11 5 15a7 7 0 1 0 14 0c0-4-5-8-7-12zM9 15q0 3 3 3',
  world: 'M3 4h18v16H3ZM3 17l5-6 4 5 3-3 6 6M15 9h1',
};
export async function profile(ui) {
  const { ctx, w, page, id, go, make, click, icon, append, row, valid, head, content, sheet, played } = ui;
  const { get, put, tone, notice, fail } = ctx;
  const { wallet, ms, available } = progress(ctx);
  const mark = (key) => {
    const svg = icon(symbols[key] ? 'daily' : key);
    if (symbols[key]) svg.firstChild.setAttribute('d', symbols[key]);
    return svg;
  };
  const coin = (n) => {
    const el = make('span', String(n), 'points');
    el.prepend(mark('coin'));
    return el;
  };
  const balance = coin(wallet.balance);
  balance.title = w.points;
  if (page === 'style' || page === 'daily') head.insertBefore(balance, head.lastChild);
  const label = (s, t) => {
    const el = make('span', '', 'caption');
    el.append(make('strong', s));
    if (t) el.append(make('small', t));
    return el;
  };
  function face(hat = document.documentElement.dataset.hat, fur = document.documentElement.dataset.fur) {
    const a = ctx.fox.cloneNode(true);
    a.setAttribute('class', 'melo portrait');
    a.removeAttribute('style');
    for (const key of ['role', 'tabindex', 'aria-label', 'data-react']) a.removeAttribute(key);
    a.setAttribute('aria-hidden', 'true');
    a.removeAttribute('data-genre');
    a.querySelector('.melo-eyes').removeAttribute('transform');
    if (hat === 'auto') {
      if (wallet.owned.includes('crown') && get('visit', {}).run >= 7) hat = 'crown';
      else if (new Date().getMonth() === 11) hat = 'snow';
      else {
        hat = document.documentElement.classList.contains('night') ? 'snow' : 'none';
        a.classList.add('automatic');
      }
    }
    a.dataset.outfit = hat;
    for (const node of a.querySelectorAll('[fill="#ff8500"]'))
      node.style.fill =
        {
          blue: '#659eee',
          rose: '#ed7197',
          mint: '#27bd9e',
          grape: '#9967df',
          mocha: '#ac6b48',
          lemon: '#ffc123',
          ink: '#68729c',
        }[fur] || '#ff8500';
    for (const [v, cls] of Object.entries({
      snow: 'cap',
      specs: 'glasses',
      crown: 'crown',
      helmet: 'helmet',
    }))
      a.querySelector('.melo-' + cls).style.display = hat === v ? 'block' : 'none';
    wear(a, hat);
    return a;
  }
  const commit = async (action, fn) => {
    try {
      const run = () => {
        if (!valid()) return;
        if (!transact(ctx, { ...action, day: wallet.date })) return go(page, id);
        fn();
        tone(880);
      };
      if (navigator.locks) await navigator.locks.request('tapmelo-wardrobe', run);
      else run();
    } catch {
      notice(fail);
    }
  };
  if (page === 'main') {
    const strip = make('div', '', 'account-strip');
    strip.append(face(), label('Melo', w.points), balance);
    append(strip);
    for (const key of ['games', 'persona', 'daily', 'passport', 'week', 'mix', 'style', 'settings']) {
      const b = click('', () => go(key), 'account-link');
      const glyph = make('span', '', 'badge-icon');
      glyph.append(mark(key));
      b.append(glyph, make('strong', w[key]));
      if (key === 'games') b.append(make('small', played.length));
      if (key === 'daily')
        b.append(make('small', wallet.claimed.length + '/4', available.some(Boolean) ? 'waiting' : ''));
      b.append(mark('arrow'));
      b.dataset.link = key;
      append(b);
    }
    return;
  }
  if (page === 'daily') {
    const panel = make('div', '', 'today-play');
    const time = make('strong', Math.floor(ms / 60000) + ' ' + w.minutes);
    const summary = make('div');
    summary.append(make('span', w.today), time);
    panel.append(summary, face());
    append(panel);
    const list = make('div', '', 'task-list');
    append(list);
    const claim = (i) =>
      commit({ task: i }, () => {
        go(page);
        notice('+' + rewards[i] + ' · ' + w.points);
      });
    w.tasks.split(',').forEach((name, i) => {
      const item = make('div', '', 'task-item');
      const taken = wallet.claimed.includes(i);
      const badge = make('span', '', 'badge-icon');
      badge.append(mark(taken ? 'tick' : i ? 'time' : 'calendar'));
      const text = label(name);
      const sub = make('span', '', 'reward-line');
      sub.append(coin('+' + rewards[i]));
      if (i)
        sub.append(
          make('small', Math.min(minutes[i], Math.floor(ms / 60000)) + ' / ' + minutes[i] + ' ' + w.minutes),
        );
      text.append(sub);
      const b = click(taken ? (i ? w.claimed : w.signed) : i ? w.claim : w.check, () => claim(i), 'primary');
      b.disabled = !available[i];
      item.classList.toggle('taken', taken);
      item.append(badge, text, b);
      if (i) {
        const track = make('progress');
        track.max = minutes[i] * 60000;
        track.value = ms;
        track.ariaLabel = name;
        text.append(track);
      }
      list.append(item);
    });
    append(make('p', w.reset, 'footnote'));
    const shop = click(w.style, () => go('style'), 'jump');
    shop.prepend(mark('style'));
    shop.append(mark('arrow'));
    append(shop);
    return;
  }
  if (page === 'settings') {
    const { settings } = await import('./settings.js');
    if (valid()) settings({ ...ui, mark, label, face });
    return;
  }
  const types = Object.keys(inventory);
  const group = types.includes(id) ? id : 'hat';
  const tabs = make('div', '', 'shop-tabs');
  w.categories.split(',').forEach((title, i) => {
    const tab = click(title, () => go(page, types[i]));
    tab.prepend(mark(i ? types[i] : 'style'));
    tab.setAttribute('aria-pressed', group === types[i]);
    tabs.append(tab);
  });

  const names = {
    hat: [...w.hats.split(','), w.helmet, ...w.caps.split(',')],
    fur: (w.fur + ',' + w.colors).split(','),
    world: (w.themes + ',' + w.prints).split(','),
  }[group];
  const current =
    group === 'world' ? document.documentElement.dataset.world || '' : get(group, inventory[group][0][0]);
  const items = make('div', '', 'products');
  items.dataset.group = group;
  const footer = make('div', '', 'shop-footer');
  const showcase = make('div', '', 'showcase');
  const preview = make('div', '', 'fitting');
  footer.setAttribute('aria-live', 'polite');
  showcase.append(preview, footer);
  head.after(showcase, tabs);
  append(items);
  const cards = [];
  const colors = {
    berry: '#ffd1db',
    magic: '#d4c4ff',
    beats: '#a8eef8',
    frog: '#d3f2b0',
    bow: '#ffcee7',
    sailor: '#bedaff',
    snow: '#bfe4ff',
    crown: '#ffe4a5',
    helmet: '#b3eee7',
    specs: '#dcd6ff',
    orange: '#ffdfba',
    mint: '#b3f3e3',
    grape: '#e0ccff',
    mocha: '#eed2b5',
    lemon: '#fff0a6',
    ink: '#cbd8f3',
    blue: '#bedfff',
    rose: '#ffd4e3',
  };
  const backdrop = (art, key) => {
    if (group === 'world') art.dataset.scene = key || 'default';
    else art.style.setProperty('--swatch', colors[key] || '#e1dcff');
  };
  function select(i) {
    cards.forEach((card, n) => card.setAttribute('aria-pressed', n === i));
    const [key, cost] = inventory[group][i];
    const scene = document.documentElement.dataset.world;
    if (group !== 'world' && scene) preview.dataset.scene = scene;
    else backdrop(preview, key);
    preview.replaceChildren(face(group === 'hat' ? key : undefined, group === 'fur' ? key : undefined));
    const active = key === current,
      owned = !cost || wallet.owned.includes(key),
      short = !owned && wallet.balance < cost;
    function apply() {
      if (group === 'world') {
        localStorage.setItem('tapmelo.world', key);
        document.documentElement.dataset.world = key;
        window.dispatchEvent(new Event('world-change'));
      } else if (!put(group, key)) throw Error();
      if (group === 'hat') ctx.fox.removeAttribute('data-genre');
      ctx.pet();
      go(page, group);
    }
    const b = click(
      short ? w.morePoints : owned ? w.use : w.buy,
      () => {
        if (short) return go('daily');
        commit({ group, index: i }, apply);
      },
      'primary',
    );

    const info = label(
      names[i],
      short ? w.need.replace('#', cost - wallet.balance) : active ? w.active : owned ? w.owned : '',
    );
    if (!owned && !short) info.append(coin(cost));
    if (active) {
      const earn = click(w.morePoints, () => go('daily'), 'soft');
      footer.replaceChildren(info, earn);
      return;
    }
    footer.replaceChildren(info, b);
  }
  inventory[group].forEach(([key, cost], i) => {
    const card = click('', () => select(i), 'product');
    const art = make('span', '', 'sample');
    cards.push(card);
    card.dataset.item = key;
    backdrop(art, key);
    if (group !== 'world') {
      art.append(group === 'hat' ? face(key) : face('none', key));
      if (key === 'auto') {
        const auto = mark('time');
        auto.classList.add('locked');
        art.append(auto);
      }
    }
    const owned = !cost || wallet.owned.includes(key);
    const tag = owned ? make('small', current === key ? w.active : w.owned) : coin(cost);
    if (current === key) {
      tag.prepend(mark('tick'));
      card.classList.add('equipped');
    }
    if (!owned) {
      const lock = mark('lock');
      lock.classList.add('locked');
      art.append(lock);
    }
    card.append(art, make('strong', names[i]), tag);
  });
  // Keep inventory indices stable when featuring the new designs.
  const order = { hat: [6, 7, 8, 9, 10, 11], fur: [3, 4, 5, 6, 7], world: [8, 9, 10, 11] }[group];
  const equipped = inventory[group].findIndex(([key]) => key === current);
  for (const i of new Set([equipped, ...order, ...cards.keys()])) if (cards[i]) items.append(cards[i]);
  select(Math.max(0, equipped));
}
