const reduceTileMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let activePreview;

function stopPreview(tile = activePreview?.tile) {
  if (!activePreview || activePreview.tile !== tile) return;

  const { video, delay } = activePreview;
  activePreview = undefined;
  window.clearTimeout(delay);
  tile.classList.remove('is-previewing');
  video.pause();
  if (video.readyState > 0) video.currentTime = 0;
}

function schedulePreview(tile) {
  if (navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType) || reduceTileMotion.matches || document.hidden || activePreview?.tile === tile) return;

  stopPreview();
  let video = tile.querySelector('.game-tile-video');
  if (!video) {
    video = document.createElement('video');
    video.className = 'game-tile-video';
    video.muted = video.playsInline = video.loop = true;
    video.setAttribute('aria-hidden', 'true');
    tile.querySelector('.game-cover').after(video);
  }
  const preview = { tile, video, delay: 0 };
  activePreview = preview;
  preview.delay = window.setTimeout(async () => {
    if (!video.hasAttribute('src')) video.src = tile.dataset.preview;
    try {
      await video.play();
      if (activePreview === preview) tile.classList.add('is-previewing');
    } catch {
      if (activePreview === preview) stopPreview(tile);
    }
  }, 280);
}

// Keep the browser's native lazy-load distance from fetching several screens at once.
const coverObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const { target, isIntersecting } = entry;
    if (!isIntersecting || !target.dataset.cover) continue;
    coverObserver.unobserve(target);
    if (target.closest('.detail-page') || entry.boundingClientRect.top >= innerHeight) {
      target.fetchPriority = 'low';
    }
    target.src = target.dataset.cover;
    delete target.dataset.cover;
  }
}, { rootMargin: '240px 0px' });

const canPreview = matchMedia('(any-hover: hover) and (any-pointer: fine)');
const visibilityObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) stopPreview(entry.target);
  }
});

function attachTile(tile) {
  const cover = tile.querySelector('img[data-cover]');
  if (cover) coverObserver.observe(cover);
  if (!canPreview.matches || !tile.dataset.preview || navigator.deviceMemory <= 2) return;
  visibilityObserver.observe(tile);

  tile.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') schedulePreview(tile);
  });
  tile.addEventListener('pointerleave', () => {
    if (!tile.matches(':focus-visible')) stopPreview(tile);
  });
  tile.addEventListener('focus', () => {
    if (tile.matches(':focus-visible')) schedulePreview(tile);
  });
  tile.addEventListener('blur', () => stopPreview(tile));
}

document.addEventListener('game-tiles-removed', event => {
  for (const tile of event.detail) {
    const cover = tile.querySelector('img[data-cover]');
    if (cover) coverObserver.unobserve(cover);
    visibilityObserver.unobserve(tile);
    stopPreview(tile);
  }
});
document.querySelectorAll('[data-game-tile]').forEach(attachTile);
document.addEventListener('game-tiles-added', event => {
  event.detail.forEach(attachTile);
});

const status = document.querySelector('[data-game-status]');
if (status) {
  const grid = document.querySelector('#games');
  const batches = [...document.querySelectorAll('template[data-game-batch]')];
  const allGamesLink = document.querySelector('[data-all-games-link]');
  if (allGamesLink) allGamesLink.hidden = true;
  let previousScrollY = window.scrollY;

  function appendGames() {
    const batch = batches.shift();
    if (!batch) return;
    const fragment = batch.content;
    const tiles = [...fragment.querySelectorAll('.tile-link')];
    grid.append(fragment);
    batch.remove();
    document.dispatchEvent(new CustomEvent('game-tiles-added', { detail: tiles }));
    status.textContent = status.dataset.single + tiles.length;
    if (!batches.length) {
      if (allGamesLink) allGamesLink.hidden = false;
      window.removeEventListener('scroll', loadWhileScrolling);
      window.removeEventListener('wheel', loadWhenPageFits);
      grid.removeEventListener('focusin', loadForKeyboard);
    }
  }

  function loadWhileScrolling() {
    const scrollY = window.scrollY;
    const movingDown = scrollY > previousScrollY;
    previousScrollY = scrollY;
    const viewportHeight = document.documentElement.clientHeight;
    if (movingDown && !grid.hidden && grid.getBoundingClientRect().bottom < viewportHeight * 2.5) appendGames();
  }

  function fillInitialScrollBuffer() {
    // Wide layouts can fit all 36 initial games within the first screen.
    const minimumBottom = document.documentElement.clientHeight * 1.5;
    while (!grid.hidden && batches.length && window.scrollY === 0 &&
      grid.getBoundingClientRect().bottom < minimumBottom) {
      appendGames();
    }
  }

  // On a tall desktop viewport the first batch may fit without a scrollbar.
  function loadWhenPageFits(event) {
    const page = document.documentElement;
    if (!grid.hidden && event.deltaY > 0 && !event.ctrlKey && page.scrollHeight <= page.clientHeight) appendGames();
  }

  function loadForKeyboard(event) {
    if (grid.lastElementChild?.contains(event.target) && event.target.matches(':focus-visible')) appendGames();
  }

  window.addEventListener('scroll', loadWhileScrolling, { passive: true });
  window.addEventListener('wheel', loadWhenPageFits, { passive: true });
  window.addEventListener('load', fillInitialScrollBuffer, { once: true });
  grid.addEventListener('focusin', loadForKeyboard);

  // An incoming #game-id may point outside the first batch.
  async function revealLinkedGame() {
    const id = location.hash.slice(1);
    if (id==='daily' || id.startsWith('mix=')) return;
    const pendingIndex = batches.findIndex(batch => batch.content.getElementById(id));
    if (pendingIndex === -1) {
      if (allGamesLink && !document.getElementById(id) && /^[a-z0-9-]+$/i.test(id)) {
        if (!gameLibrary.tiles.has(id)) await gameLibrary.ensure([id]);
        if (location.hash.slice(1) === id && gameLibrary.tiles.has(id)) {
          location.replace(allGamesLink.href + location.hash);
        }
      }
      return;
    }
    for (let i = 0; i <= pendingIndex; i++) appendGames();
    document.getElementById(id)?.scrollIntoView();
  }
  // The catalogue helper is initialized by the next deferred script.
  document.addEventListener('DOMContentLoaded', revealLinkedGame, { once: true });
  window.addEventListener('hashchange', revealLinkedGame);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopPreview();
});
window.addEventListener('pagehide', () => stopPreview());
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') stopPreview();
});
reduceTileMotion.addEventListener('change', () => {
  if (reduceTileMotion.matches) stopPreview();
});

// Old bookmarks used /games/#id before the static catalogue was paginated.
const pagesNav = document.querySelector('.catalogue-pages');
if (pagesNav) {
  function locateCard() {
    const id = location.hash.slice(1);
    if (!id || document.getElementById(id)) return;
    const index = pagesNav.dataset.ids.split(' ').indexOf(id);
    const link = pagesNav.children[Math.floor(index / Number(pagesNav.dataset.size))];
    if (link?.href) location.replace(link.href + location.hash);
  }
  locateCard();
  window.addEventListener('hashchange', locateCard);
}

// Warm only shared, content-hashed player assets after the catalogue has loaded.
const detailAssets = document.currentScript.dataset.detailAssets;
if (detailAssets) {
  window.addEventListener('load', () => {
    const network = navigator.connection;
    if (document.hidden || network?.saveData || /2g|3g/.test(network?.effectiveType)) return;
    for (const href of detailAssets.split(' ')) {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = href;
      document.head.append(link);
    }
  }, { once: true });
}
