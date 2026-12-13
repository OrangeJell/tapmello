// Register before pagereveal, which can fire before deferred scripts execute.
// Carry just the selected artwork between catalogue and player. Ordinary links
// still navigate immediately if either page has no visible matching artwork.
function transitionArtwork(event, activation, leaving) {
  const transition = event.viewTransition;
  if (!transition) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !activation?.from || !activation.entry) {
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
