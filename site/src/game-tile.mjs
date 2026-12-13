import { escapeDiscovery as escape } from './discovery.mjs';

export function renderGameTile({ id, title, titleLang, href, cover, width, height, category, categories, preview }, { recommendation = false, loading = 'lazy' } = {}) {
  const link = `<a class="${recommendation ? 'detail-tile' : 'tile-link'}" href="${escape(href)}" data-game-tile data-game="${id}">
    <span class="game-tile-art">
      <img class="game-cover" src="${escape(cover)}" width="${width}" height="${height}" alt="" loading="${loading}" decoding="async">
      ${preview ? `<video class="game-tile-video" data-src="${escape(preview)}" preload="none" muted playsinline loop aria-hidden="true"></video>` : ''}
      <span class="game-tile-label"><span class="game-tile-title" lang="${titleLang}">${escape(title)}</span><span class="game-tile-category">${escape(category)}</span></span>
    </span>
  </a>`;
  return recommendation ? link : `<div class="collection-game" id="${id}" data-game="${id}" data-genre="${categories?.[0] || ''}">${link}</div>`;
}
