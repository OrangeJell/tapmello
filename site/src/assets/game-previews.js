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

function schedulePreview(tile, video) {
  if (navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType) || reduceTileMotion.matches || document.hidden || activePreview?.tile === tile) return;

  stopPreview();
  const preview = { tile, video, delay: 0 };
  activePreview = preview;
  preview.delay = window.setTimeout(async () => {
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
    try {
      await video.play();
      if (activePreview === preview) tile.classList.add('is-previewing');
    } catch {
      if (activePreview === preview) stopPreview(tile);
    }
  }, 120);
}

const visibilityObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) stopPreview(entry.target);
  }
});

function attachPreview(tile) {
  const video = tile.querySelector('.game-tile-video');
  if (!video || navigator.deviceMemory <= 2) return;
  visibilityObserver.observe(tile);

  tile.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') schedulePreview(tile, video);
  });
  tile.addEventListener('pointerleave', () => {
    if (!tile.matches(':focus-visible')) stopPreview(tile);
  });
  tile.addEventListener('focus', () => {
    if (tile.matches(':focus-visible')) schedulePreview(tile, video);
  });
  tile.addEventListener('blur', () => stopPreview(tile));
}

document.addEventListener('game-tiles-removed', event => {
  for (const tile of event.detail) {
    visibilityObserver.unobserve(tile);
    stopPreview(tile);
  }
});
document.querySelectorAll('[data-game-tile]').forEach(attachPreview);
document.addEventListener('game-tiles-added', event => {
  event.detail.forEach(attachPreview);
});

const status = document.querySelector('[data-game-status]');
if (status) {
  const grid = document.querySelector('#games');
  const batches = [...document.querySelectorAll('template[data-game-batch]')];
  const allGamesLink = document.querySelector('[data-all-games-link]');
  if (allGamesLink) allGamesLink.hidden = true;
  let previousScrollY = window.scrollY;
  let pendingBatch;

  function appendGames() {
    const batch = batches.shift();
    if (!batch) return;
    const fragment = pendingBatch?.template === batch ? pendingBatch.fragment : batch.content;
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

  async function loadNextBatch() {
    const template = batches[0];
    if (!template || pendingBatch) return;
    const fragment = document.importNode(template.content, true);
    pendingBatch = { template, fragment };
    // Decode covers offscreen so a batch can appear with its artwork ready.
    if (!navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType)) await Promise.allSettled([...fragment.querySelectorAll('.game-cover')].map(cover => cover.decode()));
    if (batches[0] === template) appendGames();
    pendingBatch = undefined;
  }

  function loadWhileScrolling() {
    const scrollY = window.scrollY;
    const movingDown = scrollY > previousScrollY;
    previousScrollY = scrollY;
    const viewportHeight = document.documentElement.clientHeight;
    if (movingDown && !grid.hidden && grid.getBoundingClientRect().bottom < viewportHeight * 2.5) loadNextBatch();
  }

  async function fillInitialScrollBuffer() {
    // Wide layouts can fit all 36 initial games within the first screen.
    const minimumBottom = document.documentElement.clientHeight * 1.5;
    while (!grid.hidden && batches.length && !pendingBatch && window.scrollY === 0 &&
      grid.getBoundingClientRect().bottom < minimumBottom) {
      await loadNextBatch();
    }
  }

  // On a tall desktop viewport the first batch may fit without a scrollbar.
  function loadWhenPageFits(event) {
    const page = document.documentElement;
    if (!grid.hidden && event.deltaY > 0 && !event.ctrlKey && page.scrollHeight <= page.clientHeight) loadNextBatch();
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

// Carry just the selected artwork between catalogue and player. Ordinary links
// still navigate immediately if either page has no visible matching artwork.
function transitionArtwork(event, activation, leaving) {
  const transition = event.viewTransition;
  if (!transition) return;
  if (reduceTileMotion.matches || !activation?.from || !activation.entry) {
    transition.skipTransition();
    return;
  }

  const back = activation.navigationType === 'traverse' && activation.entry.index < activation.from.index;
  let artwork;
  if (leaving !== back) {
    const gameURL = leaving ? activation.entry.url : activation.from.url;
    const path = new URL(gameURL).pathname;
    const candidates = document.querySelectorAll(`[data-game-tile][href="${CSS.escape(path)}"]`);
    const tile = [...candidates].find(item => {
      const rect = item.getBoundingClientRect();
      return rect.width && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
    });
    artwork = tile?.querySelector('.game-cover');
  } else {
    artwork = document.querySelector('.detail-launch:not([hidden]) .detail-launch-content img');
  }

  if (!artwork) {
    transition.skipTransition();
    return;
  }
  artwork.style.viewTransitionName = 'selected-game-art';
  const cleanup = () => artwork.style.removeProperty('view-transition-name');
  transition.finished.then(cleanup, cleanup);
}

window.addEventListener('pageswap', event => transitionArtwork(event, event.activation, true));
window.addEventListener('pagereveal', event => transitionArtwork(event, window.navigation?.activation, false));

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
