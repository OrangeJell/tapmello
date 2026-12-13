const player = document.querySelector('.detail-player');
const screen = player.querySelector('.detail-screen');
const nativeRuntime = screen.querySelector('.detail-native-runtime');
const nativeFrame = nativeRuntime?.querySelector('iframe');
const nativeHost = nativeRuntime?.firstElementChild;
const preview = player.querySelector('video.detail-preview');
const fullscreen = player.querySelector('.detail-fullscreen');
const helpButton = player.querySelector('.detail-bar-help');
const barBack = player.querySelector('.detail-bar-back');
const barReload = player.querySelector('.detail-bar-reload');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const menuToggle = screen.querySelector('.detail-menu-toggle');
const menu = screen.querySelector('.detail-game-menu');
const backToDetails = menu.querySelector('[data-game-details]');
const openSearch = menu.querySelector('[data-game-search]');
const drawer = player.querySelector('.detail-help-drawer');
const search = drawer.querySelector('input');
const helpContent = drawer.querySelector('.detail-help-content');
const helpEmpty = drawer.querySelector('.detail-help-empty');
let started = false;
let returnToDetails;
let helpTrigger;

const connection = navigator.connection;
const conserveData = () => connection?.saveData || /2g/.test(connection?.effectiveType) || navigator.deviceMemory <= 2;
let loadAt, visibleAt, visibleMs=0, ready=false;
function pauseClock(){
  if(visibleAt!=null) visibleMs+=performance.now()-visibleAt;
  visibleAt=null;
}
function exitPlayer(exit_to){
  if(loadAt==null) return;
  pauseClock();
  window.tapmeloAnalytics?.catalogue('player_exit',player.dataset.game,{exit_to,visible_ms:Math.round(visibleMs)});
  loadAt=null;
  ready=false;
  visibleMs=0;
}
function reportPlayer(state){
  if(state==='loading'){
    exitPlayer('retry');
    loadAt=performance.now();
  }
  if(state==='ready'){
    ready=true;
    if(!document.hidden) visibleAt=performance.now();
  }
  window.tapmeloAnalytics?.catalogue('player_'+state,player.dataset.game,{
    load_type:nativeFrame?'native':'iframe',load_ms:Math.round(performance.now()-loadAt)
  });
}
document.addEventListener('visibilitychange',()=>{
  pauseClock();
  if(!document.hidden && ready) visibleAt=performance.now();
});
let destination='leave';
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href]');
  if(link && !link.target && !e.ctrlKey && !e.metaKey) {
    destination=link.matches('[data-game-tile],[role=option]')?'game':link.origin===location.origin?'site':'external';
    setTimeout(()=>destination='leave',2000);
  }
});
window.addEventListener('pagehide',()=>exitPlayer(destination));
const hoverPreview = matchMedia('(hover: hover) and (pointer: fine)');
const mediaPreview = document.querySelector('.detail-media-preview video');
let mediaPreviewVisible = false;
let mediaPreviewAutoplaying = false;
let mediaPreviewPausedByViewer = false;

function syncMediaPreviewAutoplay() {
  if (!mediaPreview) return;
  const allowed = hoverPreview.matches && mediaPreviewVisible && !mediaPreviewPausedByViewer && !mediaPreview.ended &&
    connection?.type === 'wifi' && !conserveData() && !started && !document.hidden && !reduceMotion.matches;
  if (!allowed) {
    if (mediaPreviewAutoplaying) {
      mediaPreviewAutoplaying = false;
      mediaPreview.pause();
    }
    return;
  }
  if (!mediaPreview.paused || mediaPreviewAutoplaying) return;
  mediaPreviewAutoplaying = true;
  mediaPreview.muted = true;
  mediaPreview.play().catch(() => {
    if (mediaPreview.paused) mediaPreviewAutoplaying = false;
  });
}

let coverVisible = false;
let posterState = 'idle';
async function waitForPoster() {
  posterState = 'loading';
  // Reuse the video poster request, then allow a paint before competing for bandwidth.
  const image = new Image();
  image.src = preview.poster;
  try { await image.decode(); } catch { /* A broken poster should not disable playback. */ }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    posterState = 'ready';
    syncCoverPreview();
  }));
}
function syncCoverPreview() {
  if (!preview) return;
  if (hoverPreview.matches && coverVisible && !conserveData() && !started && !document.hidden && !reduceMotion.matches) {
    if (posterState === 'idle') waitForPoster();
    if (posterState !== 'ready') return;
    if (!preview.hasAttribute('src')) preview.src = preview.dataset.src;
    preview.play().catch(() => {});
  } else {
    preview.pause();
  }
}
if (preview) {
  hoverPreview.addEventListener('change', syncCoverPreview);
  new IntersectionObserver(([entry]) => {
    coverVisible = entry.isIntersecting;
    syncCoverPreview();
  }).observe(preview);
  connection?.addEventListener('change', syncCoverPreview);
  reduceMotion.addEventListener('change', syncCoverPreview);
  document.addEventListener('visibilitychange', syncCoverPreview);
}

if (mediaPreview) {
  hoverPreview.addEventListener('change', syncMediaPreviewAutoplay);
  new IntersectionObserver(([entry]) => {
    mediaPreviewVisible = entry.intersectionRatio >= 0.4;
    syncMediaPreviewAutoplay();
  }, { threshold: 0.4 }).observe(mediaPreview);
  mediaPreview.addEventListener('pause', () => {
    if (mediaPreviewAutoplaying && mediaPreview.paused) {
      mediaPreviewAutoplaying = false;
      mediaPreviewPausedByViewer = true;
    }
  });
  connection?.addEventListener('change', syncMediaPreviewAutoplay);
  document.addEventListener('visibilitychange', syncMediaPreviewAutoplay);
  reduceMotion.addEventListener('change', syncMediaPreviewAutoplay);
}
const startGame = player.querySelector('.detail-play');
const cover = screen.querySelector('.detail-launch');
const partnerTemplate = screen.querySelector(':scope > template');
const partnerStatus = screen.querySelector('.detail-partner-status');
let partnerAttempt;

function createNativeLoader({ onStart, onError, onReady } = {}) {
  const panel = nativeHost.querySelector('.game-loader');
  const status = panel.querySelector('.game-loader-status');
  const bar = panel.querySelector('.game-loader-progress');
  const retry = panel.querySelector('.game-loader-retry');
  const loading = status.textContent;
  let timer;
  let visible = false;

  function syncMotion() {
    panel.toggleAttribute('data-animate', visible && !document.hidden);
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(nativeRuntime);
  document.addEventListener('visibilitychange', syncMotion);

  function fail(reason) {
    if (nativeHost.dataset.state !== 'loading') return;
    clearTimeout(timer);
    nativeHost.dataset.state = 'error';
    status.textContent = nativeRuntime.dataset.error;
    retry.hidden = false;
    if (document.activeElement === status) retry.focus({ preventScroll: true });
    reportPlayer(reason === 'timeout' ? 'timeout' : 'error');
    onError?.(reason);
  }

  function start(isRetry) {
    clearTimeout(timer);
    nativeFrame.inert = true;
    nativeFrame.style.removeProperty('height');
    panel.inert = false;
    bar.removeAttribute('aria-valuenow');
    nativeHost.dataset.state = 'loading';
    status.textContent = loading;
    if (document.activeElement === retry) status.focus({ preventScroll: true });
    retry.hidden = true;
    reportPlayer('loading');
    onStart?.(isRetry);
    timer = setTimeout(() => fail('timeout'), 15000);
  }

  document.addEventListener('game-launch', () => start(false));
  document.addEventListener('game-close', () => {
    clearTimeout(timer);
    nativeHost.dataset.state = 'idle';
    nativeFrame.inert = true;
  });
  retry.addEventListener('click', () => {
    start(true);
    const url = new URL(nativeFrame.dataset.src, location.origin);
    url.searchParams.set('retry', Date.now());
    nativeFrame.contentWindow.location.replace(url);
  });

  return {
    fail,
    ready() {
      if (!['loading', 'error'].includes(nativeHost.dataset.state)) return;
      clearTimeout(timer);
      const moveFocus = panel.contains(document.activeElement);
      bar.setAttribute('aria-valuenow', '100');
      nativeHost.dataset.state = 'ready';
      nativeFrame.inert = false;
      panel.inert = true;
      if (moveFocus) nativeFrame.focus({ preventScroll: true });
      reportPlayer('ready');
      onReady?.();
    },
  };
}

function stopPartnerGame() {
  if (!partnerAttempt) return;
  clearTimeout(partnerAttempt.timer);
  partnerAttempt.controller.abort();
  partnerAttempt.frame.remove();
  partnerAttempt = undefined;
  partnerStatus.hidden = true;
  partnerStatus.querySelector('[data-partner-show]').onclick = null;
}

function loadPartnerGame() {
  stopPartnerGame();
  const frame = partnerTemplate.content.firstElementChild.cloneNode();
  const controller = new AbortController();
  const message = partnerStatus.querySelector('[role="status"]');
  const retry = partnerStatus.querySelector('[data-partner-retry]');
  const show = partnerStatus.querySelector('[data-partner-show]');
  const recoveryActions = retry.parentElement;
  const attempt = { frame, controller, timer: 0 };
  partnerAttempt = attempt;
  let frameLoaded = false;
  let connectionAvailable = false;

  function showStatus(state) {
    const loading = state === 'loading';
    if (loading || partnerStatus.dataset.state === 'loading') reportPlayer(state);
    partnerStatus.dataset.state = state;
    message.textContent = partnerStatus.dataset[state];
    recoveryActions.hidden = loading;
    show.hidden = !frameLoaded;
    if (!loading && document.activeElement === message) retry.focus({ preventScroll: true });
  }

  function revealFrame() {
    clearTimeout(attempt.timer);
    const moveFocus = partnerStatus.contains(document.activeElement);
    if (partnerStatus.dataset.state === 'loading') reportPlayer('ready');
    frame.inert = false;
    partnerStatus.hidden = true;
    if (moveFocus) frame.focus({ preventScroll: true });
  }

  function reportFailure(state) {
    if (partnerAttempt === attempt && !partnerStatus.hidden) showStatus(state);
  }

  frame.inert = true;
  partnerStatus.hidden = false;
  showStatus('loading');
  message.focus({ preventScroll: true });
  attempt.timer = setTimeout(() => reportFailure('timeout'), 15000);
  frame.addEventListener('load', () => {
    if (partnerAttempt !== attempt) return;
    frameLoaded = true;
    if (connectionAvailable) revealFrame();
    else if (!recoveryActions.hidden) show.hidden = false;
  }, { once: true });
  screen.append(frame);

  // Cross-origin iframe load can also fire on errors. A bodyless check can
  // catch connection failures without making a second gameplay request.
  fetch(frame.src, { method: 'HEAD', mode: 'no-cors', credentials: 'omit', signal: controller.signal })
    .then(() => {
      if (partnerAttempt !== attempt) return;
      connectionAvailable = true;
      if (frameLoaded) revealFrame();
    })
    .catch(() => {
      if (controller.signal.aborted) return;
      clearTimeout(attempt.timer);
      reportFailure('error');
    });
  show.onclick = revealFrame;
}

partnerStatus?.querySelector('[data-partner-retry]').addEventListener('click', loadPartnerGame);
partnerStatus?.querySelector('[data-partner-back]').addEventListener('click', () => returnToDetails?.());
barReload?.addEventListener('click', loadPartnerGame);
barBack.addEventListener('click', () => returnToDetails?.());
helpButton.hidden = false;

// Warm only the connection after intent, without fetching the game itself.
function warmPlayer(){
  const frame=screen.querySelector('template')?.content.querySelector('iframe');
  if(!frame || conserveData()) return;
  const hint=document.createElement('link');
  hint.rel='preconnect';
  hint.href=new URL(frame.src).origin;
  document.head.append(hint);
  startGame.removeEventListener('focus',warmPlayer);
  startGame.removeEventListener('pointerenter',warmPlayer);
}
startGame.addEventListener('pointerenter',warmPlayer);
startGame.addEventListener('focus',warmPlayer);
startGame.addEventListener('click', () => {
  if (startGame instanceof HTMLAnchorElement) {
    player.dispatchEvent(new Event('game-played'));
    return;
  }
  if (started) return;
  started = true;
  player.dispatchEvent(new Event('game-played'));
  syncMediaPreviewAutoplay();
  preview?.pause();
  cover.hidden = true;
  if (nativeFrame) {
    nativeRuntime.hidden = false;
    document.dispatchEvent(new Event('game-launch'));
    nativeFrame.contentWindow.location.replace(nativeFrame.dataset.src);
  } else {
    loadPartnerGame();
  }
  player.classList.add('detail-is-playing');
  menuToggle.hidden = false;
  if (barReload) barReload.hidden = false;

  function restorePreview() {
    exitPlayer('details');
    tuckToggle();
    if (drawer.open) drawer.close();
    menuToggle.hidden = true;
    barBack.hidden = true;
    fullscreen.hidden = false;
    if (barReload) barReload.hidden = true;
    player.classList.remove('detail-is-playing');
    if (nativeFrame) {
      document.dispatchEvent(new Event('game-close'));
      nativeRuntime.hidden = true;
      nativeFrame.contentWindow.location.replace('about:blank');
    } else {
      stopPartnerGame();
    }
    cover.hidden = false;
    started = false;
    returnToDetails = undefined;
    syncCoverPreview();
    syncMediaPreviewAutoplay();
    startGame.focus({ preventScroll: true });
  }
  returnToDetails = openDetailMobilePlayer(player, restorePreview);
  if (!returnToDetails) {
    returnToDetails = () => {
      if (document.fullscreenElement === player) document.exitFullscreen().catch(() => {});
      fallbackFullscreen(false);
      restorePreview();
    };
    nativeHost?.querySelector('.game-loader-status').focus({ preventScroll: true });
  }
  const mobilePlayer = document.documentElement.classList.contains('detail-mobile-playing');
  barBack.hidden = Boolean(nativeFrame) && !mobilePlayer;
  fullscreen.hidden = mobilePlayer && document.fullscreenEnabled === false;
});
if (nativeFrame && nativeRuntime.dataset.layout === 'board') {
  function fitBoard() {
    if (nativeRuntime.hidden) return;
    const width = screen.clientWidth;
    const height = screen.clientHeight;
    const narrow = matchMedia('(any-pointer: coarse)').matches && Math.min(innerWidth, innerHeight) <= 600;
    const wideMarble = width >= 760 && nativeHost.matches('[data-marble-embed][data-playfield]');
    const maxWidth = wideMarble || (narrow && innerWidth > innerHeight) ? 900 : 480;
    const boardWidth = Math.min(width, maxWidth);
    const frameHeight = parseFloat(nativeFrame.style.height);
    const ready = nativeHost.dataset.state === 'ready' && frameHeight > 0;
    const scale = ready ? Math.min(1.4, width / boardWidth, height / frameHeight) : 1;
    nativeRuntime.style.setProperty('--board-width', boardWidth + 'px');
    nativeRuntime.style.setProperty('--board-scale', scale);
    nativeRuntime.style.setProperty('--board-box-width', (ready ? boardWidth * scale : width) + 'px');
    nativeRuntime.style.setProperty('--board-box-height', (ready ? frameHeight * scale : height) + 'px');
  }
  new ResizeObserver(fitBoard).observe(screen);
  const observer = new MutationObserver(fitBoard);
  observer.observe(nativeRuntime, { attributes: true, attributeFilter: ['hidden'] });
  observer.observe(nativeHost, { attributes: true, attributeFilter: ['data-state', 'data-playfield'] });
  observer.observe(nativeFrame, { attributes: true, attributeFilter: ['style'] });
}
function updateFullscreen() {
  const expanded = document.fullscreenElement === player || player.classList.contains('is-expanded');
  fullscreen.setAttribute('aria-pressed', String(expanded));
  fullscreen.setAttribute('aria-label', expanded ? player.dataset.exitFullscreenLabel : player.dataset.fullscreenLabel);
}
function fallbackFullscreen(enabled) {
  player.classList.toggle('is-expanded', enabled);
  document.documentElement.classList.toggle('detail-expanded', enabled);
  updateFullscreen();
}
fullscreen.addEventListener('click', async () => {
  if (document.fullscreenElement === player) {
    await document.exitFullscreen();
  } else if (player.classList.contains('is-expanded')) {
    fallbackFullscreen(false);
  } else {
    try { await player.requestFullscreen(); } catch {
      if (!document.documentElement.classList.contains('detail-mobile-playing')) fallbackFullscreen(true);
    }
  }
});
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || drawer.open) return;
  if (!menuToggle.hidden && !menuToggle.classList.contains('is-tucked')) {
    tuckToggle();
    menuToggle.focus({ preventScroll: true });
    event.preventDefault();
  } else fallbackFullscreen(false);
});
const rail = document.querySelector('.detail-rail');
const discovery = document.querySelector('.detail-discovery');
const loadMore = rail.querySelector('.detail-rail-more');
const currentCategories = rail.dataset.categories.split(' ');
const recommendationLimit = 36;
let catalogue;
let loadingRecommendations = false;

async function loadRecommendationCatalogue() {
  if (!catalogue) {
    const response = await fetch(rail.dataset.catalogue);
    if (!response.ok) throw Error('Recommendations unavailable');
    catalogue = (await response.json()).filter(item => item.id !== rail.dataset.game);
  }
  return catalogue;
}

function drawRecommendations(entries, count) {
  const history=genreHistory();
  const totalTrend=entries.reduce((sum,item)=>sum+(item.trend||0),0);
  const similar=item=>item.categories[0]===currentCategories[0]?20:item.categories.some(c=>currentCategories.includes(c))?7:0;
  const similarity=entries.reduce((sum,item)=>sum+similar(item),0);
  const affinity=entries.reduce((sum,item)=>sum+preferenceScore(item,history),0);
  const candidates = entries
    .map(item => ({
      item,
      weight: preferenceScore(item,new Map()) * (
          .5*similar(item)/(similarity||1) + .25*preferenceScore(item,history)/(affinity||1)
          + .15*(totalTrend?(item.trend||0)/totalTrend:1/entries.length) + .1/entries.length),
    }));
  const drawn = [];
  let totalWeight = candidates.reduce((total, entry) => total + entry.weight, 0);
  while (drawn.length < count && candidates.length) {
    let ticket = Math.random() * totalWeight;
    const index = candidates.findIndex(entry => (ticket -= entry.weight) < 0);
    const [winner] = candidates.splice(index, 1);
    totalWeight -= winner.weight;
    drawn.push(winner.item);
  }
  return drawn;
}

function createRecommendation(game) {
  const tile = document.createElement('a');
  tile.className = 'detail-tile';
  tile.href = game.href;
  tile.dataset.gameTile = '';
  tile.dataset.game = game.id;
  const art = document.createElement('span');
  art.className = 'game-tile-art';
  const cover = document.createElement('img');
  cover.className = 'game-cover';
  cover.dataset.cover = game.cover;
  cover.alt = '';
  cover.width = game.width;
  cover.height = game.height;
  cover.loading = 'lazy';
  cover.decoding = 'async';
  art.append(cover);
  if (game.preview) tile.dataset.preview = game.preview;
  const label = document.createElement('span');
  label.className = 'game-tile-label';
  const title = document.createElement('span');
  title.className = 'game-tile-title';
  title.lang = game.titleLang;
  title.textContent = game.title;
  const category = document.createElement('span');
  category.className = 'game-tile-category';
  category.textContent = game.category;
  label.append(title, category);
  art.append(label);
  tile.append(art);
  return tile;
}

async function refreshRecommendations() {
  const discoveryTiles = discovery.querySelectorAll('[data-game-tile]');
  const railTiles = rail.querySelectorAll('[data-game-tile]');
  try {
    const entries = await loadRecommendationCatalogue();
    const fixed = [...discoveryTiles].slice(0,3);
    const ids = new Set(fixed.map(tile => tile.dataset.game));
    const count = discoveryTiles.length - fixed.length;
    const tiles = drawRecommendations(entries.filter(item => !ids.has(item.id)), count + railTiles.length).map(createRecommendation);
    document.dispatchEvent(new CustomEvent('game-tiles-removed', { detail: [...discoveryTiles].slice(fixed.length).concat([...railTiles]) }));
    discovery.replaceChildren(...fixed, ...tiles.slice(0, count));
    railTiles.forEach(tile => tile.remove());
    loadMore.before(...tiles.slice(count));
    document.dispatchEvent(new CustomEvent('game-tiles-added', { detail: tiles }));
    return tiles.length + fixed.length < entries.length;
  } catch {
    // Keep the initial HTML recommendations when the catalogue is unavailable.
    return true;
  }
}

async function loadRecommendations() {
  if (started || loadingRecommendations || loadMore.hidden) return;
  loadingRecommendations = true;
  recommendationObserver.unobserve(loadMore);
  loadMore.setAttribute('aria-busy', 'true');
  try {
    const entries = await loadRecommendationCatalogue();
    const shownGames = new Set([...discovery.querySelectorAll('[data-game-tile]'), ...rail.querySelectorAll('[data-game-tile]')]
      .map(tile => tile.dataset.game));
    const remaining = recommendationLimit - rail.querySelectorAll('[data-game-tile]').length;
    const next = drawRecommendations(entries.filter(game => !shownGames.has(game.id)), Math.min(6, remaining));
    const tiles = next.map(createRecommendation);
    loadMore.before(...tiles);
    document.dispatchEvent(new CustomEvent('game-tiles-added', { detail: tiles }));
    if (document.activeElement === loadMore && tiles.length) tiles[0].focus();
    loadMore.hidden = next.length < 6 || next.length >= remaining || shownGames.size + next.length >= entries.length;
    if (!loadMore.hidden && !conserveData()) recommendationObserver.observe(loadMore);
  } catch {
    // Leave the button available for a manual retry.
  } finally {
    loadMore.removeAttribute('aria-busy');
    loadingRecommendations = false;
  }
}

const recommendationObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) loadRecommendations();
}, { rootMargin: '240px' });
loadMore.addEventListener('click', loadRecommendations);
(conserveData() ? Promise.resolve(true) : refreshRecommendations()).then(hasMore => {
  loadMore.hidden = !hasMore;
  if (hasMore && !conserveData()) recommendationObserver.observe(loadMore);
});

function openDetailMobilePlayer(stage, restorePreview) {
  if (!matchMedia('(any-pointer: coarse)').matches || Math.min(innerWidth, innerHeight) > 600) return;

  const root = document.documentElement;
  const hidden = [];
  const savedScroll = scrollY;
  let closed = false;

  for (let node = stage; node !== document.body; node = node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling !== node && !sibling.inert) {
        sibling.inert = true;
        hidden.push(sibling);
      }
    }
  }
  root.classList.add('detail-mobile-playing');

  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
    root.classList.remove('detail-mobile-playing');
    for (const sibling of hidden) sibling.inert = false;
    restorePreview();
    window.scrollTo({ top: savedScroll, behavior: 'instant' });
  }

  function onKey(event) {
    if (event.key === 'Escape' && !event.defaultPrevented && !drawer.open) close();
  }

  document.addEventListener('keydown', onKey);

  // Keep the fixed player when the browser cannot hide its own controls.
  stage.requestFullscreen?.().catch(() => {});
  if (nativeFrame) helpButton.focus({ preventScroll: true });
  return close;
}

const actions = [...menu.children];
let drag;
let moved = false;
let buttonPosition = { x: 0, y: 0 };

function positionMenu() {
  const radius = 62;
  const { x, y } = buttonPosition;
  const centerX = x + menuToggle.offsetWidth / 2;
  const centerY = y + menuToggle.offsetHeight / 2;
  const direction = menuToggle.dataset.edge === 'right' ? -1 : 1;
  const room = radius + 22;
  const angles = centerY < room ? [0, 45, 90]
    : screen.clientHeight - centerY < room ? [-90, -45, 0] : [-50, 0, 50];

  actions.forEach((action, index) => {
    const angle = angles[index] * Math.PI / 180;
    const dx = Math.cos(angle) * radius * direction;
    const dy = Math.sin(angle) * radius;
    action.style.left = (centerX + dx) + 'px';
    action.style.top = (centerY + dy) + 'px';
    action.style.setProperty('--return-x', -dx + 'px');
    action.style.setProperty('--return-y', -dy + 'px');
  });
}

function setMenu(open) {
  if (open) positionMenu();
  menu.inert = !open;
  menu.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

function setTucked(tucked) {
  menuToggle.classList.toggle('is-tucked', tucked);
  menuToggle.setAttribute('aria-label', tucked ? menuToggle.dataset.showLabel : menuToggle.dataset.menuLabel);
}

function tuckToggle() {
  setMenu(false);
  setTucked(true);
}

function placeToggle(x, y) {
  buttonPosition = {
    x: Math.max(0, Math.min(x, screen.clientWidth - menuToggle.offsetWidth)),
    y: Math.max(0, Math.min(y, screen.clientHeight - menuToggle.offsetHeight)),
  };
  menuToggle.style.left = buttonPosition.x + 'px';
  menuToggle.style.top = buttonPosition.y + 'px';
}

function dockToggle(y) {
  const x = menuToggle.dataset.edge === 'right' ? screen.clientWidth - menuToggle.offsetWidth : 0;
  placeToggle(x, y);
}

menuToggle.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  const area = screen.getBoundingClientRect();
  const button = menuToggle.getBoundingClientRect();
  moved = false;
  screen.classList.add('detail-dragging-menu');
  menuToggle.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: button.left - area.left, top: button.top - area.top };
});
menuToggle.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!moved && Math.hypot(dx, dy) < 6) return;
  if (!moved) {
    moved = true;
    setTucked(false);
    setMenu(false);
  }
  placeToggle(drag.left + dx, drag.top + dy);
});
menuToggle.addEventListener('pointerup', event => {
  if (drag?.id === event.pointerId && moved) {
    placeToggle(drag.left + event.clientX - drag.x, drag.top + event.clientY - drag.y);
  }
  finishDrag();
});
function finishDrag() {
  if (drag && moved) {
    menuToggle.dataset.edge = buttonPosition.x + menuToggle.offsetWidth / 2 < screen.clientWidth / 2 ? 'left' : 'right';
    dockToggle(buttonPosition.y);
    tuckToggle();
  }
  drag = undefined;
  screen.classList.remove('detail-dragging-menu');
}
menuToggle.addEventListener('pointercancel', finishDrag);
menuToggle.addEventListener('lostpointercapture', finishDrag);
menuToggle.addEventListener('click', event => {
  if (moved && event.detail > 0) return;
  if (menuToggle.classList.contains('is-tucked')) {
    setTucked(false);
  } else if (menu.inert) {
    setMenu(true);
    if (event.detail === 0) backToDetails.focus();
  } else {
    tuckToggle();
  }
});
new ResizeObserver(() => {
  if (!started || drag) return;
  dockToggle(buttonPosition.y);
  if (!menu.inert) positionMenu();
}).observe(screen);
document.addEventListener('pointerdown', event => {
  if (started && !menu.contains(event.target) && !menuToggle.contains(event.target) && !drawer.contains(event.target)) tuckToggle();
});

backToDetails.addEventListener('click', () => returnToDetails?.());

for (const selector of ['.detail-how', '.detail-faq']) {
  const section = document.querySelector(selector).cloneNode(true);
  section.classList.remove('detail-block');
  section.removeAttribute('id');
  helpContent.append(section);
}
const guideBlock = document.querySelector('.detail-guides');
const drawerGuides = guideBlock ? document.createElement('section') : null;
if (drawerGuides) {
  drawerGuides.append(
    guideBlock.querySelector('h2').cloneNode(true),
    guideBlock.querySelector('.game-guide-links').cloneNode(true),
  );
  helpContent.append(drawerGuides);
}
const helpItems = [...helpContent.querySelectorAll('.detail-instruction, .detail-controls, details')];

function filterHelp() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  for (const item of helpItems) {
    item.hidden = !terms.every(term => item.textContent.toLowerCase().includes(term));
    if (item.matches('details')) item.open = terms.length > 0 && !item.hidden;
  }
  for (const section of helpContent.children) {
    section.hidden = section === drawerGuides
      ? terms.length > 0
      : !helpItems.some(item => section.contains(item) && !item.hidden);
  }
  helpEmpty.hidden = helpItems.some(item => !item.hidden);
}

function showHelp(event) {
  helpTrigger = event?.currentTarget === helpButton || !started ? helpButton : menuToggle;
  tuckToggle();
  search.value = '';
  filterHelp();
  drawer.showModal();
  drawer.querySelector('form button').focus();
}
openSearch.addEventListener('click', showHelp);
helpButton.addEventListener('click', showHelp);
if (nativeFrame?.id === 'mahjong-frame') {
  window.addEventListener('message', event => {
    if (!started || drawer.open || event.origin !== location.origin ||
        event.source !== nativeFrame.contentWindow || event.data?.type !== 'tapmelo-mahjong-guides') return;
    showHelp();
    drawerGuides?.scrollIntoView({ block: 'start' });
  });
  const resume = new URLSearchParams(location.search).get('resume');
  if (resume && /^#(?:home|practice|learn\/[a-z0-9/-]+)$/.test(resume)) {
    document.addEventListener('DOMContentLoaded', () => startGame.click(), { once: true });
  }
}
async function closeHelp() {
  if (!drawer.open || drawer.classList.contains('is-closing')) return;
  drawer.classList.add('is-closing');
  await Promise.allSettled(drawer.getAnimations().map(animation => animation.finished));
  if (drawer.open) drawer.close();
}

function hitsBackdrop(event) {
  if (event.target !== drawer) return false;
  const bounds = drawer.getBoundingClientRect();
  return event.clientX < bounds.left || event.clientX > bounds.right ||
    event.clientY < bounds.top || event.clientY > bounds.bottom;
}

let pressedBackdrop = false;
drawer.addEventListener('pointerdown', event => { pressedBackdrop = hitsBackdrop(event); });
drawer.addEventListener('click', event => {
  if (pressedBackdrop && hitsBackdrop(event)) closeHelp();
  pressedBackdrop = false;
});
drawer.addEventListener('cancel', event => {
  event.preventDefault();
  closeHelp();
});
drawer.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  closeHelp();
});
search.addEventListener('input', filterHelp);
drawer.addEventListener('close', () => {
  drawer.classList.remove('is-closing');
  if (helpTrigger?.getClientRects().length) helpTrigger.focus({ preventScroll: true });
});

// Only expose controls that the current runtime can honor.
player.addEventListener('player-controls', ({ detail }) => {
  const bar = player.querySelector('.detail-bar-controls');
  function control(name, path) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = name;
    button.setAttribute('aria-label', name);
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
    bar.prepend(button);
    return button;
  }
  if (nativeFrame && ['glass-twist','clock-out'].includes(player.dataset.game)) {
    const mute = control(detail.mute, 'M3 9h4l6-5v16l-6-5H3zM17 9q3 3 0 6M20 6q5 6 0 12');
    mute.className = 'player-mute';
    mute.setAttribute('aria-pressed','false');
    const sync = () => nativeFrame.contentWindow?.postMessage({type:'tapmelo-mute', muted: mute.getAttribute('aria-pressed') === 'true'}, location.origin);
    nativeFrame.addEventListener('load', sync);
    mute.addEventListener('click', () => {
      mute.setAttribute('aria-pressed', String(mute.getAttribute('aria-pressed') !== 'true'));
      sync();
    });
  }
  const orientation = window.screen.orientation;
  if (orientation?.lock && document.fullscreenEnabled && matchMedia('(pointer: coarse)').matches) {
    const rotate = control(detail.rotate, 'M3 10q0-7 8-7L8 6m13 8q0 7-8 7l3-3M4 12l8-8 8 8-8 8z');
    rotate.className = 'player-rotate';
    rotate.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement !== player) await player.requestFullscreen();
        await orientation.lock(orientation.type.startsWith('portrait') ? 'landscape' : 'portrait');
      } catch { rotate.hidden = true; }
    });
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement !== player) orientation.unlock?.();
    });
  }
});

// Leave the in-player help copy expanded and searchable.
for (const section of document.querySelectorAll('.detail-blocks :is(.detail-how,.detail-guides)')) {
  const summary = document.createElement('summary');
  const details = document.createElement('details');
  summary.append(section.querySelector('h2'));
  details.append(summary, ...section.children);
  section.append(details);
  const reveal = () => {
    if (location.hash === '#' + section.id) details.open = true;
  };
  reveal();
  window.addEventListener('hashchange', reveal);
}

// Compare results with a friend without uploading either player's score.
function addChallenge(){
  const [invite,rule,copied]=({
    en:['Challenge a friend','Play three rounds each and compare your best results.','Link copied'],
    zh:['挑战好友','每人玩三局，比一比谁的最佳成绩更好。','已复制链接'],
    hi:['दोस्त को चुनौती दें','तीन-तीन राउंड खेलें और अपना सबसे अच्छा नतीजा मिलाएँ।','लिंक कॉपी हुआ'],
    ja:['友達に挑戦','3回ずつプレイして、ベスト記録を比べよう。','リンクをコピーしました'],
    fr:['Défier un ami','Jouez trois manches chacun et comparez vos meilleurs résultats.','Lien copié'],
    ko:['친구에게 도전','각자 세 번 플레이하고 최고 기록을 비교하세요.','링크 복사 완료']
  })[document.documentElement.lang.split('-')[0]];
  const button=document.createElement('button');
  button.type='button';
  button.className='invite-friend';
  button.textContent=invite;
  const status=document.createElement('p');
  status.role='status';
  const title=player.querySelector('h1').textContent.trim();
  const url=location.origin+location.pathname+'?challenge=3';
  document.querySelector('.detail-info-title').after(button,status);
  if(new URLSearchParams(location.search).get('challenge')==='3'){
    const notice=document.createElement('p');
    notice.className='challenge-rule';
    notice.textContent=rule;
    player.before(notice);
    window.tapmeloAnalytics?.catalogue('challenge_open',player.dataset.game);
  }
  button.onclick=async()=>{
    try{
      if(navigator.share) await navigator.share({title,text:title+' · '+rule,url});
      else {
        await navigator.clipboard.writeText(url);
        status.textContent=copied;
      }
      window.tapmeloAnalytics?.catalogue('challenge_share',player.dataset.game);
    }catch(error){
      if(error.name==='AbortError') return;
      const input=document.createElement('input');
      input.readOnly=true;
      input.value=url;
      input.setAttribute('aria-label',invite);
      status.replaceChildren(input);
      input.select();
    }
  };
}
addChallenge();
