const allowed =
  /^(?:tapmelo\.(?:wardrobe|favorites|launches|genres|visit|hidden|lastPlayed\.[a-z0-9-]+|mixes|week|solved|puzzle|night|rolls|prize|stamps|fur|hat|world|chime|pet|theme)|marble-sort\.(?:round|level|tutorial-v2-done|tutorial-mystery-done|vibration|sound|music)|mahjong-tutor\.(?:v2|selection|practice)|screw-sort\.glass\.v1(?:\.round)?)$/;
const ids = (a) => Array.isArray(a) && a.every((id) => typeof id === 'string' && /^[a-z0-9-]+$/.test(id));
function validate(k, raw) {
  if (!allowed.test(k) || typeof raw !== 'string') return false;
  if (['tapmelo.theme', 'tapmelo.world'].includes(k)) return /^[a-z]{0,12}$/.test(raw);
  const v = JSON.parse(raw);
  if (k === 'tapmelo.wardrobe')
    return (
      Number.isSafeInteger(v?.balance) &&
      v.balance >= 0 &&
      Array.isArray(v.owned) &&
      v.owned.every((x) => typeof x === 'string') &&
      Array.isArray(v.claimed) &&
      v.claimed.every((i) => Number.isInteger(i) && i >= 0 && i < 4)
    );
  if (k === 'tapmelo.stamps') return Array.isArray(v) && v.every(Number.isInteger);
  if (['tapmelo.launches', 'tapmelo.genres'].includes(k))
    return v && !Array.isArray(v) && ids(Object.keys(v)) && Object.values(v).every(Number.isFinite);
  if (['tapmelo.hidden', 'tapmelo.favorites'].includes(k)) return ids(v);
  if (k === 'tapmelo.mixes')
    return Array.isArray(v) && v.every((m) => ids(m.ids) && typeof m.name === 'string');
  if (k === 'tapmelo.week')
    return (
      Array.isArray(v) &&
      v.every(
        (m) =>
          m &&
          typeof m.id === 'string' &&
          Number.isFinite(m.ms) &&
          Number.isInteger(m.day) &&
          Number.isInteger(m.n),
      )
    );
  if (k === 'tapmelo.puzzle') return !v || (Number.isInteger(v.bits) && Number.isInteger(v.moves));
  return !/"(?:__proto__|constructor|prototype)"\s*:/.test(raw);
}
async function install() {
  await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  const meta = await caches.open('tapmelo-offline'),
    key = '/offline-active',
    old = await (await meta.match(key))?.text();
  const name = 'tapmelo-games-' + crypto.randomUUID(),
    pack = await caches.open(name);
  try {
    const urls = await (await fetch('/offline.json', { cache: 'no-store' })).json();
    if (!urls.length || urls.some((p) => !p.startsWith('/play/'))) throw Error();
    await pack.addAll(['/offline', ...urls].map((url) => new Request(url, { cache: 'reload' })));
    await meta.put(key, new Response(name));
  } catch (err) {
    await caches.delete(name);
    throw err;
  }
  if (old) await caches.delete(old);
}
export function settings({ ctx, w, append, click, make, mark, label, sheet, face }) {
  const { get, put, tone, pet, hidden, notice, fail } = ctx;
  function group(text) {
    const el = make('div', '', 'setting-section');
    append(make('h3', text), el);
    return el;
  }
  function line(parent, glyph, title, desc, action) {
    const el = make('div', '', 'setting-row'),
      symbol = make('span', '', 'badge-icon');
    symbol.append(glyph === 'pet' ? face() : mark(glyph));
    const caption = label(title, desc);
    el.append(symbol, caption, action);
    el.addEventListener('click', (e) => {
      if (!action.contains(e.target)) action.click();
    });
    if (!action.disabled) el.style.cursor = 'pointer';
    parent.append(el);
    return caption;
  }
  const prefs = group(w.opts);
  for (const [k, title, desc] of [
    ['chime', w.sound, w.siteSound],
    [
      'pet',
      w.pet,
      matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.deviceMemory <= 2
        ? w.paused
        : w.walking,
    ],
  ]) {
    const toggle = click(
      '',
      () => {
        const next = !get(k, false);
        if (!put(k, next)) return notice(fail);
        toggle.setAttribute('aria-checked', next);
        if (k === 'pet') pet();
        else if (next) tone();
      },
      'switch',
    );
    toggle.role = 'switch';
    toggle.ariaLabel = title;
    toggle.setAttribute('aria-checked', get(k, false));
    line(prefs, k === 'pet' ? 'pet' : 'sound', title, desc, toggle);
  }
  const device = group(w.device);
  const installApp = click(
    '',
    () => {
      sheet.close();
      window.tapmeloReturnVisit.open({ language: document.documentElement.lang, trigger: ctx.hub });
    },
    'plain',
  );
  installApp.ariaLabel = w.install;
  installApp.append(mark('arrow'));
  line(device, 'phone', w.install, '', installApp);
  const pack = click(
    w.download + ' · 2.3 MB',
    async () => {
      pack.disabled = true;
      pack.textContent = '…';
      try {
        await install();
        downloaded();
      } catch {
        pack.textContent = fail;
      } finally {
        pack.disabled = false;
      }
    },
    'soft',
  );
  const caption = line(device, 'download', w.pack, 'Clock Out! · Glass Twist · Mahjong', pack);
  function downloaded() {
    caption.querySelector('small').textContent = w.installed + ' · 2.3 MB';
    pack.textContent = w.update;
  }
  if ('caches' in window)
    caches
      .match('/offline-active', { cacheName: 'tapmelo-offline' })
      .then((found) => {
        if (found && !pack.disabled) downloaded();
      })
      .catch(() => {});
  const restore = click(
    String(hidden.size),
    () => {
      if (put('hidden', [])) location.reload();
    },
    'plain',
  );
  restore.disabled = !hidden.size;
  restore.ariaLabel = w.restore;
  restore.append(mark('arrow'));
  line(device, 'eye', w.restore, '', restore);
  const data = group(w.data);
  data.append(make('p', w.backupText));
  const file = make('input');
  file.type = 'file';
  file.accept = '.json';
  file.hidden = true;
  append(file);
  file.onchange = async () => {
    try {
      const f = file.files[0];
      if (!f || f.size > 5000000) throw Error();
      const backup = JSON.parse(await f.text());
      const entries = Object.entries(backup.data);
      if (backup.format !== 'tapmelo-1' || !entries.length || !entries.every(([k, v]) => validate(k, v)))
        throw Error();
      if (!confirm(w.replace)) return;
      const previous = entries.map(([k]) => [k, localStorage.getItem(k)]);
      try {
        for (const [k, v] of entries) localStorage.setItem(k, v);
      } catch (error) {
        for (const [k, v] of previous)
          if (v === null) localStorage.removeItem(k);
          else localStorage.setItem(k, v);
        throw error;
      }
      location.reload();
    } catch {
      notice(fail);
    } finally {
      file.value = '';
    }
  };
  const tools = make('div', '', 'backup-tools');
  data.append(tools);
  tools.append(
    click(w.backup, () => {
      try {
        const data = Object.fromEntries(Object.entries(localStorage).filter(([k]) => allowed.test(k)));
        const a = make('a');
        a.download = 'tapmelo.json';
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify({ format: 'tapmelo-1', data })], { type: 'application/json' }),
        );
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      } catch {
        notice(fail);
      }
    }),
    click(w.import, () => file.click()),
  );
  tools.firstChild.prepend(mark('download'));
  tools.lastChild.prepend(mark('upload'));
}
