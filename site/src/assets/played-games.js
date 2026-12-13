// The first screen and featured games are static. Load the full localized
// catalogue only for saved games outside that set or a random selection.
const gameLibrary = (() => {
  const tiles = new Map();
  const grid = document.querySelector('[data-played-games]');
  if (!grid) return { tiles };
  for (const root of [document.getElementById('games'), ...Array.from(document.querySelectorAll('template[data-game-batch],template[data-played-catalogue]'), t => t.content)]) {
    for (const card of root?.querySelectorAll('.collection-game') ?? []) tiles.set(card.dataset.game, card);
  }
  let catalogue;
  function load() {
    catalogue ??= fetch(grid.dataset.catalogue).then(response => {
      if (!response.ok) throw Error('Catalogue unavailable');
      return response.json();
    }).then(entries => new Map(entries.map(item => [item.id, item]))).catch(() => {
      catalogue = undefined;
      return new Map();
    });
    return catalogue;
  }
  function card(game) {
    if (tiles.has(game.id)) return tiles.get(game.id);
    const slot = document.createElement('template');
    slot.innerHTML = '<div class="collection-game"><a class="tile-link" data-game-tile><span class="game-tile-art"><img class="game-cover" alt="" loading="lazy" decoding="async"><span class="game-tile-label"><span class="game-tile-title"></span><span class="game-tile-category"></span></span></span></a></div>';
    const node = slot.content.firstElementChild;
    node.dataset.game = node.id = game.id;
    node.dataset.genre = game.categories[0];
    const link = node.firstElementChild;
    link.href = game.href;
    link.dataset.game = game.id;
    const img = node.querySelector('img');
    Object.assign(img, { src: game.cover, width: game.width, height: game.height });
    if (game.preview) {
      const video = document.createElement('video');
      video.className = 'game-tile-video';
      video.dataset.src = game.preview;
      video.muted = video.playsInline = video.loop = true;
      video.preload = 'none';
      video.setAttribute('aria-hidden','true');
      img.after(video);
    }
    const label = node.querySelector('.game-tile-title');
    label.lang = game.titleLang;
    label.textContent = game.title;
    label.nextElementSibling.textContent = game.category;
    tiles.set(game.id, node);
    return node;
  }
  return {
    tiles, load,
    async ensure(ids) {
      const entries = await load();
      for (const id of ids) if (entries.has(id)) card(entries.get(id));
    },
    async random() {
      const entries = [...(await load()).values()];
      const choose = array => array[Math.floor(Math.random() * array.length)];
      const compatible = entries.filter(g=>(!touchScreen || g.fit) && (g.quality??50)>=40);
      return entries.length ? card(choose(compatible.length ? compatible : entries)) : choose([...tiles.values()]);
    },
  };
})();
(() => {
  const keyPrefix = 'tapmelo.lastPlayed.';
  const player = document.querySelector('.detail-player[data-game]');

  if (player) {
    player.addEventListener('game-played', () => {
      try {
        localStorage.setItem(keyPrefix + player.dataset.game, String(performance.timeOrigin + performance.now()));
      } catch {
        // Browsers can disable storage. The game can still open.
      }
    });
  }

  const grid = document.querySelector('[data-played-games]');
  if (!grid) return;

  const section = grid.closest('.continue-playing');
  const emptyState = document.querySelector('[data-played-empty]');
  const tiles = gameLibrary.tiles;
  const mobile = window.matchMedia('(max-width: 700px)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const movingCards = new Set();
  function stopCardMotion() {
    for (const animation of movingCards) animation.cancel();
    movingCards.clear();
  }
  motion.addEventListener('change', stopCardMotion);
  let history = [];

  function render() {
    if (section) section.hidden = history.length === 0;
    if (emptyState) emptyState.hidden = history.length > 0;

    let visible = history;
    if (section && history.length) {
      // The recent shelf uses the same responsive grid as the main catalogue.
      const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      visible = history.slice(0, columns * (mobile.matches ? 2 : 1));
    }

    if (visible.length === grid.childElementCount &&
        visible.every((id, index) => grid.children[index].dataset.game === id)) return;

    const existing = new Map([...grid.children].map(tile => [tile.dataset.game, tile]));
    const focused = grid.contains(document.activeElement) ? document.activeElement : null;
    const animate = !motion.matches && !document.hidden && existing.size > 0;
    const previous = new Map();
    if (animate) {
      for (const id of visible.slice(0, 12)) {
        const tile = existing.get(id);
        if (tile) previous.set(id, tile.getBoundingClientRect());
      }
    }
    stopCardMotion();
    const added = [];
    visible.forEach((id, index) => {
      let tile = existing.get(id);
      if (tile) existing.delete(id);
      else {
        tile = tiles.get(id).cloneNode(true);
        tile.classList.remove('is-previewing');
        tile.style.removeProperty('rotate');
        tile.querySelector('.tile-link').classList.remove('is-previewing');
        tile.querySelector('video')?.removeAttribute('src');
        tile.querySelector('.save-game')?.remove();
        if (section) tile.removeAttribute('id');
        added.push(tile.querySelector('.tile-link'));
      }
      if (tile !== grid.children[index]) grid.insertBefore(tile, grid.children[index] ?? null);
    });
    document.dispatchEvent(new CustomEvent('game-tiles-removed', { detail: [...existing.values()].map(tile => tile.querySelector('.tile-link')) }));
    for (const tile of existing.values()) tile.remove();
    if (focused?.isConnected && focused !== document.activeElement) focused.focus({ preventScroll: true });
    if (added.length) document.dispatchEvent(new CustomEvent('game-tiles-added', { detail: added }));

    if (animate) {
      for (const tile of [...grid.children].slice(0, 12)) {
        const now = tile.getBoundingClientRect();
        if (now.bottom <= 0 || now.top >= innerHeight) continue;
        const old = previous.get(tile.dataset.game);
        const dx = old ? old.left - now.left : 0;
        const dy = old ? old.top - now.top : 0;
        if (old && !dx && !dy) continue;
        // Only travel between nearby slots. Cards coming from another row settle in place.
        const from = old && Math.abs(dx) <= now.width * 2 && Math.abs(dy) <= now.height
          ? { transform: `translate(${dx}px, ${dy}px)` }
          : { transform: 'scale(.94) rotate(-2deg)', opacity: .7 };
        const animation = tile.animate([from, { transform: 'none', opacity: 1 }], {
          duration: 240, easing: 'cubic-bezier(.2,.8,.25,1)',
        });
        movingCards.add(animation);
        animation.onfinish = animation.oncancel = () => movingCards.delete(animation);
      }
    }
  }

  let request = 0;
  async function refresh() {
    const current = ++request;
    try {
      const ids = Object.keys(localStorage)
        .filter(key => key.startsWith(keyPrefix))
        .map(key => key.slice(keyPrefix.length));
      if (ids.some(id => !tiles.has(id))) await gameLibrary.ensure(ids);
      if (current !== request) return;
      history = ids
        .filter(id => tiles.has(id))
        .map(id => ({ id, lastPlayed: Number(localStorage.getItem(keyPrefix + id)) }))
        .filter(entry => Number.isFinite(entry.lastPlayed) && entry.lastPlayed > 0)
        .sort((left, right) => right.lastPlayed - left.lastPlayed)
        .map(entry => entry.id);
    } catch {
      history = [];
    }
    render();
  }

  if (section) {
    new ResizeObserver(render).observe(grid);
    mobile.addEventListener('change', render);
  }
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', event => {
    if (event.key === null || event.key.startsWith(keyPrefix)) refresh();
  });
  refresh();
})();

// Shared by the home library and the related games panel.
const touchScreen = matchMedia('(pointer: coarse)').matches;
function genreHistory() {
  try {return new Map(Object.entries(JSON.parse(localStorage.getItem('tapmelo.genres')) || {}).filter(([,n])=>Number.isFinite(n) && n>0));}
  catch {return new Map();}
}
function preferenceScore(game, history) {
  const affinity = history.get(game.categories[0]) || 0;
  const fit = touchScreen ? [0.08,1,2][game.fit] : 1;
  return (fit || 1) * (1 + Math.min(5,affinity)) * ((game.quality ?? 50)+5)/55;
}
