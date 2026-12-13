import { escapeDiscovery as escape } from './discovery.mjs';

export function renderGameTile({ id, title, titleLang, href, cover, width, height, category, categories, preview }, { recommendation = false, eager = false } = {}) {
  const image = `class="game-cover" width="${width}" height="${height}" alt="" decoding="async"`;
  const link = `<a class="${recommendation ? 'detail-tile' : 'tile-link'}" href="${escape(href)}" data-game-tile data-game="${id}"${preview ? ` data-preview="${escape(preview)}"` : ''}>
    <span class="game-tile-art">
      <img ${image} ${eager ? 'src' : 'data-cover'}="${escape(cover)}">
      <span class="game-tile-label"><span class="game-tile-title" lang="${titleLang}">${escape(title)}</span><span class="game-tile-category">${escape(category)}</span></span>
      ${eager ? '' : `<noscript><img ${image} loading="lazy" src="${escape(cover)}"></noscript>`}
    </span>
  </a>`;
  return recommendation ? link : `<div class="collection-game" id="${id}" data-game="${id}" data-genre="${categories?.[0] || ''}">${link}</div>`;
}
