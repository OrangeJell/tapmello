import { readFileSync } from 'node:fs';
import {collections} from './collections.mjs';
import { languageCodes, languages, localPath, pageAlternates } from './languages.mjs';
import { renderStandardDetail } from './standard-detail.mjs';
import { catalogueFor, discoveryIcon, discoveryUpdated, gameCount, gamesLabel, gamesPath, genrePath, genres, playedGamesLabel, playedGamesPath, renderDiscoveryBrand, renderDiscoveryNav, renderMobileDiscovery, tagLabel, tagName, tagPath, tagsLabel, tagsPath } from './discovery.mjs';
import { renderGameDetail } from './game-stage.mjs';
import { redundantTag } from './seo.mjs';
import { renderGameTile } from './game-tile.mjs';
import { partnerGameName } from './partner-games.mjs';
import { levels, origin, screenshot, updated } from './game.mjs';
import { locales } from './locales.mjs';
import discoveryCopy from './discovery-copy.json' with { type: 'json' };

// Register page transitions and apply the saved palette before the first paint.
const transitionScript = readFileSync(new URL('./assets/artwork-transition.js', import.meta.url), 'utf8');
const themeScript = readFileSync(new URL('./assets/site-theme.js', import.meta.url), 'utf8');
const escape = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const hindiInfoLabels = { about: 'परिचय', contact: 'संपर्क', privacy: 'गोपनीयता', terms: 'शर्तें' };
const infoLinks = [['about', 'About'], ['contact', 'Contact'], ['privacy', 'Privacy'], ['terms', 'Terms']];
const initialGameCount = 36;
const gameBatchSize = 18;
const homeGameLimit = initialGameCount + 2 * gameBatchSize;

function figure(name, caption, lang) {
  return `<figure class="guide-figure">
            <img src="${screenshot(name, lang)}" width="390" height="844" alt="${escape(caption)}" loading="lazy" decoding="async">
            <figcaption>${escape(caption)}</figcaption>
          </figure>`;
}

function sections(items) {
  return items.map(([title, body]) => `<section><h3>${escape(title)}</h3><p>${escape(body)}</p></section>`).join('\n');
}

function renderGameCollection(games, lang, paginate) {
  const hi = lang === 'hi';
  const initialCount = paginate ? initialGameCount : games.length;
  const batches = [];
  for (let i = initialCount; i < games.length; i += gameBatchSize) {
    const tiles = games.slice(i, i + gameBatchSize).map(game => renderGameTile(game));
    batches.push(`    <template data-game-batch>${tiles.join('\n')}</template>`);
  }
  return `<div id="games" class="game-collection" tabindex="-1">
${games.slice(0, initialCount).map((game, index) => renderGameTile(game, { eager: index < 6 })).join('\n')}
    </div>
${batches.join('\n')}
${batches.length ? `    <span class="collection-heading" data-game-status role="status" data-single="${hi ? 'नए खेल: ' : 'Games added: '}"></span>` : ''}`;
}

export function renderHome(lang, sharedOnly, entries) {
  const hi = lang === 'hi';
  const { games } = catalogueFor(lang, sharedOnly);
  const homeGames = [
    ...games.filter(game => !game.provider),
    ...games.filter(game => game.provider === '1games'),
    ...games.filter(game => game.provider && game.provider !== '1games'),
  ];
  const ranked = entries.filter(g=>g.trend>0 && g.quality>=40).sort((a,b)=>b.trend-a.trend);
  const top = ranked.slice(0,24).map(g=>g.id);
  const instant = [...new Set(['clock-out','glass-twist','mahjong', ...ranked.filter(g=>g.fast).slice(0,15).map(g=>g.id)])];
  const first = new Set(homeGames.slice(0,36).map(g=>g.id));
  const signals = entries.filter(g=>first.has(g.id)).map(g=>[g.id,g.fit,g.quality??50].join(':'));
  const daily = ['paws-bowls-logic-puzzle','piece-of-cake-merge--bake','track-puzzle','kitty-kitty',
    'fruit-merge-playgama','pet-run-bridge-of-heart','bus-parking-game-car-sort','ants-color-puzzle',
    'diy-cake-making','cat-blocks','ballpit-clean-master','jewel-coloring-crystal-sorting'];
  const newest = homeGames.filter(game => game.addedOn).reverse().sort((a,b) => b.addedOn.localeCompare(a.addedOn)).slice(0,12).map(game => game.id);
  const remaining = homeGames.slice(homeGameLimit).filter(game => daily.includes(game.id) || newest.includes(game.id));

  return `<main id="main" class="shell collection-main" tabindex="-1">
    <section class="continue-playing" aria-labelledby="continue-playing-title" hidden>
      <h2 id="continue-playing-title"><a href="${playedGamesPath(lang)}">${hi ? 'खेलना जारी रखें' : 'Continue playing'}${discoveryIcon('next')}</a></h2>
      <div class="game-collection" data-played-games data-catalogue="/assets/game-recommendations-${lang}.json"></div>
    </section>
    <div class="game-picker">
      <h1 class="home-games-heading">
        ${mascot}
        <span>${escape(locales[lang].homeHeading)}</span>
      </h1>
      <button class="surprise" type="button" hidden>
        <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" stroke-width="2.2" fill="#fffaf4"/>
          <circle cx="8" cy="8" r="1.6"/><circle cx="16" cy="8" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="8" cy="16" r="1.6"/><circle cx="16" cy="16" r="1.6"/>
        </svg>
        ${escape(locales[lang].surprise)}
      </button>
    </div>
    <div id="favorites" class="library-tools" data-signals="${signals.join(' ')}" data-top="${top.join(' ')}" data-fast="${instant.join(' ')}" data-daily="${daily.join(' ')}" data-new-games="${newest.join(' ')}" hidden>
      <div class="library-modes"></div>
      ${['puzzle','driving','sports','arcade'].map(id => `<a href="${genrePath(lang,id)}">${discoveryIcon(id)}${genres[id][lang]}</a>`).join('')}
    </div>
    <nav class="quick-topics">${collections.map(c=>`<a href="${c.route(lang)}">${c.title[lang]}</a>`).join('')}</nav>
    <div class="library-panel" hidden>
      <div class="game-collection"></div>
      <p role="status"></p>
      <section class="play-record" hidden><h2></h2><p></p><ul></ul><button type="button" data-save-tapmelo>${locales[lang].save}</button></section>
    </div>
    ${renderGameCollection(homeGames.slice(0, homeGameLimit), lang, true)}
    <a class="collection-more" href="${gamesPath(lang)}" data-all-games-link>${gamesLabel(lang)}${discoveryIcon('next')}</a>
    <nav class="game-topics" aria-label="${tagsLabel(lang)}">
      ${['color-sorting','one-button-games','2-player-puzzle','relaxing-games','touchscreen-games','rhythm-games'].map(id =>
        `<a href="${tagPath(lang,id)}">${escape(tagLabel(id,lang))}</a>`).join('')}
    </nav>
    <p class="home-catalogue-note">${escape(discoveryCopy.home[lang])}</p>
${remaining.length ? `    <template data-played-catalogue>${remaining.map(game => renderGameTile(game)).join('\n')}</template>` : ''}
  </main>`;
}

export function discoveryPages(lang, sharedOnly) {
  const hi = lang === 'hi';
  const { games, byGenre, byTag, tags } = catalogueFor(lang, sharedOnly);
  const page = (route, heading, description, main) => ({
    language: lang, kind: 'browse', path: route(lang), title: `${heading} | tapmelo`, description,
    alternates: { en: route('en'), hi: route('hi') }, main, updated: discoveryUpdated,
  });
  const topCategories = items => {
    const counts = new Map();
    for (const game of items) {
      for (const id of game.categories) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en')).slice(0, 3);
  };
  const categoryLinks = categories => {
    const label = hi ? 'इन गेम की श्रेणियाँ' : 'Categories for these games';
    return `<nav class="browse-topics" aria-label="${label}"><span>${label}</span><ul>${categories.map(([id]) => `<li><a href="${genrePath(lang, id)}">${genres[id][lang]}</a></li>`).join('')}</ul></nav>`;
  };
  const listing = (route, heading, description, items, { style = '', theme, back, label = heading, intro, tag } = {}) => {
    const categories = tag ? topCategories(items) : [];
    const print = theme || categories[0]?.[0] || 'all';
    const size = 72;
    const total = Math.ceil(items.length / size);
    const numbered = (language, n) => route(language) + (n === 1 ? '' : 'page/' + n + '/');
    return Array.from({length:total}, (_, i) => {
      const number = i + 1;
      const slice = items.slice(i * size, (i + 1) * size);
      const links = Array.from({length:total}, (_, index) => {
        const n = index + 1;
        const rel = n === number - 1 ? ' rel="prev"' : n === number + 1 ? ' rel="next"' : '';
        return n === number ? `<strong aria-current="page">${n}</strong>` : `<a href="${numbered(lang,n)}"${rel}>${n}</a>`;
      });
      const updated = slice.reduce((latest, game) => game.addedOn > latest ? game.addedOn : latest, discoveryUpdated);
      return { ...page(language => numbered(language,number), heading, description, `<main id="main" class="shell collection-main browse-main" tabindex="-1">
    ${back ? `<nav class="discovery-breadcrumb" aria-label="${hi ? 'पेज का पथ' : 'Breadcrumb'}"><a href="${back[0]}">${back[1]}</a>${discoveryIcon('next')}<span aria-current="page">${escape(label)}</span></nav>` : ''}
    <header class="browse-heading" data-print="${print}" style="--category-print:url('/assets/melo/categories/${print}-print.svg');${style}">
      <div class="browse-heading-copy">
        <h1${hi && tag ? ' lang="en"' : ''}>${escape(label)}</h1>
        ${hi && tag ? `<p class="browse-local-tag">${escape(tagLabel(tag, lang))}</p>` : ''}
        ${intro ? `<p class="browse-intro">${escape(intro)}</p>` : ''}
        ${tag ? categoryLinks(categories) : ''}
      </div>
      <span class="browse-count">${gameCount(lang, items.length)}</span>
      <img class="category-melo" src="/assets/melo/categories/${print}.svg" width="156" height="123" alt="" decoding="async">
    </header>
    ${renderGameCollection(slice, lang, false)}
    ${total > 1 ? `<nav class="catalogue-pages" data-size="${size}" data-ids="${items.map(item => item.id).join(' ')}">${links.join('')}</nav>` : ''}
  </main>`), updated, number, tag, listing: true, noindex: tag && !intro && redundantTag(tag, byTag) };
    });
  };
  const tagDescription = hi ? 'सभी टैग देखें और अपनी पसंद के गेम खोजें।' : 'Browse every tag, from game mechanics to themes. Pick one to see matching games.';
  const tagHeading = tagsLabel(lang);
  const playedHeading = playedGamesLabel(lang);
  const playedDescription = hi ? 'इस ब्राउज़र में खेले गए गेम देखें।' : 'Find the games you’ve played in this browser.';
  return [
    ...collections.flatMap(c=>listing(c.route,c.title[lang],c.intro[lang],games.filter(c.matches),{
      theme:c.slug,intro:c.intro[lang],back:[gamesPath(lang),gamesLabel(lang)],
    })),
    ...listing(gamesPath, gamesLabel(lang), hi ? 'tapmelo की पूरी गेम लाइब्रेरी देखें।' : 'Explore the full tapmelo library and play any game right in your browser.', games, { intro: discoveryCopy.all[lang] }),
    { ...page(playedGamesPath, playedHeading, playedDescription, `<main id="main" class="shell collection-main browse-main" tabindex="-1">
      <header class="browse-heading"><h1>${playedHeading}</h1></header>
      <div class="game-collection" data-played-games data-catalogue="/assets/game-recommendations-${lang}.json"></div>
      <p class="played-games-empty" data-played-empty>${hi ? 'आपके खेले गए गेम यहाँ दिखेंगे।' : 'Games you play will appear here.'} <a href="${gamesPath(lang)}">${hi ? 'गेम देखें' : 'Browse games'}</a></p>

    </main>`), noindex: true },
    ...Object.values(genres).filter(genre => byGenre.has(genre.id)).flatMap(genre => {
      const description = hi ? `${genre.hi} श्रेणी के गेम ब्राउज़र में खेलें।` : `Explore ${genre.en.toLowerCase()} games you can play right in your browser.`;
      return listing(
        language => genrePath(language, genre.id), genre[lang], description,
        byGenre.get(genre.id), {
          theme: genre.id,
          style: `--browse-tint:${genre.fill};--browse-accent:${genre.ink}`,
          back: [gamesPath(lang), gamesLabel(lang)], intro: discoveryCopy[genre.id][lang],
        },
      );
    }),
    page(tagsPath, tagHeading, tagDescription, `<main id="main" class="shell collection-main browse-main" tabindex="-1">
      <header class="browse-heading"><div><h1>${tagHeading}</h1><p>${tagDescription}</p></div><span class="browse-count">${tags.length} ${hi ? 'टैग' : 'tags'}</span></header>
      <ul class="discovery-tags">${tags.map(id => `<li><a href="${tagPath(lang, id)}"><span lang="${lang}">${escape(tagLabel(id, lang))}</span><span class="tag-count">${gameCount(lang, byTag.get(id).length)}</span></a></li>`).join('')}</ul>
    </main>`),
    ...tags.flatMap(id => listing(language => tagPath(language, id), tagName(id), hi ? `“${tagName(id)}” टैग वाले गेम।` : `Games tagged “${tagName(id)}”.`, byTag.get(id), {
      back: [tagsPath(lang), tagHeading], label: tagLabel(id), intro: discoveryCopy[id]?.[lang], tag: id,
    })),
  ];
}

export function renderPartnerGame(lang, game, sharedOnly, copyLanguage = lang) {
  const detail = game.details[copyLanguage];
  const title = partnerGameName(copyLanguage, game);
  return renderStandardDetail(lang, { ...game, title, titleLang: detail.localizedName ? copyLanguage : 'en' }, {
    ...detail, copyLanguage, sharedOnly,
  });
}

export function renderGame(lang, sharedOnly) {
  const c = locales[lang];
  const embed = {
    host: 'id="game-embed" class="embedded-game"',
    frame: 'game-frame',
    title: c.frameTitle,
    src: `/play/screw-sort/?embed=1&lang=${lang}`,
    loading: c.loading,
  };
  const guideExtras = `<div class="play-guide">
      <section id="strategy" class="guide-section">
        <div class="guide-section-heading"><h3>${c.strategyTitle}</h3></div>
        <div class="guide-split guide-split-reverse">
          <div class="strategy-list">${sections(c.tips)}</div>
          ${figure('tray-example', c.trayCaption, lang)}
        </div>
        <aside class="guide-callout"><h4>${c.jamTitle}</h4><p>${c.jam}</p></aside>
      </section>
      <section id="levels" class="guide-section">
        <div class="guide-section-heading"><h3>${c.levelsTitle}</h3></div>
        <div class="guide-split">
          ${figure('level-2', c.levelCaption, lang)}
          <div><p>${c.levelsIntro}</p>
            <div class="level-table-wrap"><table class="level-table">
              <caption>${c.tableCaption}</caption>
              <thead><tr>${c.columns.map(column => `<th scope="col">${column}</th>`).join('')}</tr></thead>
              <tbody>${levels.map(level => `<tr><th scope="row"><span>${String(level.id).padStart(2, '0')}</span> ${escape(level.name(lang))}</th><td>${level.screws}</td><td>${level.layers}</td><td>${level.colours}</td></tr>`).join('\n')}</tbody>
            </table></div>
          </div>
        </div>
      </section>
      <section id="rewards" class="guide-section">
        <div class="guide-section-heading"><h3>${c.rewardsTitle}</h3></div>
        <p>${c.rewardsIntro}</p>
        <div class="reward-grid">${sections(c.rewards)}</div>
        <p>${c.rewardReset}</p>
      </section>
    </div>`;
  return renderGameDetail(lang, {
    game: 'glass-twist', embed, sharedOnly,
    aboutTitle: c.aboutTitle, about: c.about,
    genres: lang === 'hi' ? ['पहेली', 'रंग छाँटना'] : ['Puzzle', 'Colour sorting'],
    steps: c.steps,
    guides: [{ href: c.guide, title: c.walkthroughLabel, description: c.walkthroughIntro }],
    guideExtras,
    faq: c.faqs,
  });
}

function structuredData(page, c) {
  const url = origin + page.path;
  if (page.kind === 'home') return {
    '@context': 'https://schema.org', '@type': 'WebSite', name: 'tapmelo', url,
    description: page.description, inLanguage: c.lang, publisher: { '@type': 'Person', name: 'Jelly' },
  };
  if (page.kind === 'guide') return {
    '@context': 'https://schema.org', '@graph': [
      { '@type': 'Article', '@id': `${url}#article`, headline: page.headline,
        description: page.description, inLanguage: c.lang, datePublished: updated, dateModified: updated,
        mainEntityOfPage: url, author: { '@type': 'Person', name: 'Jelly' },
        image: ['level-2', 'level-2-opening', 'level-2-tray'].map(name => origin + screenshot(name, page.language)),
        about: { '@type': 'VideoGame', name: 'Glass Twist: Screw Puzzle', url: origin + c.game } },
      { '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`, itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'tapmelo', item: origin + c.home },
        { '@type': 'ListItem', position: 2, name: 'Glass Twist: Screw Puzzle', item: origin + c.game },
        { '@type': 'ListItem', position: 3, name: c.walkthroughLabel, item: url },
      ] },
    ],
  };
  if (page.kind !== 'game') return null;
  return {
    '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: page.title,
        description: page.description, inLanguage: c.lang, dateModified: page.updated || updated,
        mainEntity: { '@id': `${url}#game` }, breadcrumb: { '@id': `${url}#breadcrumb` } },
      { '@type': ['VideoGame', 'WebApplication'], '@id': `${url}#game`, name: 'Glass Twist: Screw Puzzle', url,
        image: `${origin}${page.cover || '/assets/screw-sort-cover.png'}`,
        screenshot: ['first-level', 'tray-example', 'level-2'].map(name => origin + screenshot(name, page.language)),
        description: page.description, genre: ['Puzzle', 'Colour sorting'],
        applicationCategory: 'GameApplication', operatingSystem: 'Web browser',
        inLanguage: languageCodes, isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        publisher: { '@type': 'Person', name: 'Jelly' } },
      { '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`, itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'tapmelo', item: origin + c.home },
        { '@type': 'ListItem', position: 2, name: 'Glass Twist: Screw Puzzle', item: url },
      ] },
    ],
  };
}

function renderSiteSearch(lang) {
  const hi = lang === 'hi';
  const name = hi ? 'खेल खोजें' : 'Search games';
  return `<div class="site-game-search" role="search" aria-label="${name}" data-catalogue="/assets/game-search-${lang}.json"
        data-loading="${hi ? 'खोज रहे हैं…' : 'Searching…'}"
        data-empty="${hi ? 'कोई खेल नहीं मिला।' : 'No matching games.'}"
        data-error="${hi ? 'खोज लोड नहीं हुई। दोबारा कोशिश करें।' : 'Search could not load. Try again.'}">
        <svg class="site-search-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>
        <input type="search" role="combobox" aria-label="${name}" aria-autocomplete="list" aria-controls="site-search-options" aria-expanded="false" placeholder="${name}" autocomplete="off" spellcheck="false">
        <div class="site-search-popup" hidden>
          <div id="site-search-options" role="listbox" aria-label="${name}"></div>
          <p role="status" hidden></p>
        </div>
      </div>`;
}

export function renderPage(page, main, sharedOnly) {
  const standardDetail = ['game', 'mahjong', 'marble', 'partner-play'].includes(page.kind);
  const c = locales[page.language || 'en'];
  const collection = ['home', 'browse'].includes(page.kind);
  const arcade = standardDetail || collection;
  const poster = standardDetail && main.match(/<video class="detail-preview"[^>]* poster="([^"]+)"/)?.[1];
  const url = origin + page.path, json = page.structured || structuredData(page, c);
  const lang = page.language || 'en';
  const current = slug => page.path === localPath(lang, `/${slug}/`) ? ' aria-current="page"' : '';
  const alternates = pageAlternates(lang, page.path, page.englishOnly);
  const mobileDiscovery = renderMobileDiscovery(lang);
  const languageLabel = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>';
  const languageOptions = languageCodes.map(code => ({ code, label: languages[code].name, href: alternates[code] ?? localPath(code, '/games/') }));
  const languageNav = `<details class="language-picker">
          <summary aria-label="${c.chooseLanguage}">${languageLabel}</summary>
          <nav aria-label="${c.chooseLanguage}">${languageOptions.map(({ code, label, href }) =>
            `<a href="${href}" lang="${code}" hreflang="${code}"${code === lang ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
        </details>`;
  const themeToggle = `<button type="button" class="theme-toggle" data-light-label="${c.lightMode}" data-dark-label="${c.darkMode}" hidden>
          <svg data-theme-icon="dark" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.9 14.5A9.25 9.25 0 0 1 9.5 3.1a9.25 9.25 0 1 0 11.4 11.4Z"/></svg>
          <svg data-theme-icon="light" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true" hidden><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>
        </button>`;
  return `<!doctype html>
<html lang="${c.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${standardDetail ? '  <link rel="preload" as="style" href="/assets/standard-detail.css">\n  <link rel="preload" as="script" href="/assets/standard-detail.js">\n' : ''}  <meta name="theme-color" content="#f8f7f2">
${arcade ? `  <style>@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>
  <script>${transitionScript}</script>
` : ''}  <script>${themeScript}</script>
  <meta name="description" content="${escape(page.description)}">
${page.noindex ? '  <meta name="robots" content="noindex, follow">\n' : ''}  <title>${escape(page.title)}</title>
  <link rel="canonical" href="${url}">
${Object.entries(alternates).map(([code, href]) => `  <link rel="alternate" hreflang="${code}" href="${origin + href}">\n`).join('')}  <meta property="og:type" content="${['guide','mahjong-guide','marble-guide'].includes(page.kind) ? 'article' : 'website'}">
  <meta property="og:site_name" content="tapmelo">
  <meta property="og:locale" content="${languages[lang].og}">
${languageCodes.filter(code => code !== lang && alternates[code]).map(code => `  <meta property="og:locale:alternate" content="${languages[code].og}">\n`).join('')}  <meta property="og:title" content="${escape(page.title)}">
  <meta property="og:description" content="${escape(page.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${origin}${page.cover || '/assets/screw-sort-cover.png'}">
  <meta property="og:image:width" content="${page.coverWidth || 1200}">
  <meta property="og:image:height" content="${page.coverHeight || 800}">
  <meta property="og:image:alt" content="${escape(page.coverAlt || c.coverAlt)}">
  <meta name="twitter:card" content="summary_large_image">
${json ? `  <script type="application/ld+json">${JSON.stringify(json).replace(/</g, '\\u003c')}</script>\n` : ''}  <link rel="icon" type="image/png" href="/favicon-fox.png" sizes="96x96">
  <link rel="apple-touch-icon" href="/assets/tapmelo-fox-180.png" sizes="180x180">
  <link rel="manifest" href="${page.language === 'hi' ? '/hi' : ''}/manifest.webmanifest">
${poster ? `  <link rel="preload" as="image" href="${poster}" fetchpriority="high">\n` : ''}  <link rel="preload" href="/assets/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/base.css">
${arcade ? '  <noscript><style>.game-cover[data-cover]{display:none}</style></noscript>\n  <link rel="stylesheet" href="/assets/tiles.css">\n' : ''}${standardDetail ? '  <link rel="stylesheet" href="/assets/standard-detail.css">\n' : ''}  <link rel="stylesheet" href="/assets/navigation.css">
${arcade ? `  <script src="/assets/game-previews.js" defer${collection ? ' data-detail-assets="/assets/standard-detail.css /assets/standard-detail.js"' : ''}></script>\n` : ''}  <script src="/assets/services.js" defer></script>
${standardDetail || page.kind === 'home' || page.path === playedGamesPath(lang) ? '  <script src="/assets/played-games.js" defer></script>\n' : ''}${standardDetail ? '  <script src="/assets/standard-detail.js" defer></script>\n' : ''}${arcade ? '  <script src="/assets/library.js" defer></script>\n' : ''}  <script src="/assets/navigation.js" defer></script>
</head>
<body class="discovery-shell ${standardDetail ? 'detail-page ' : ''}${page.kind}-page${arcade ? ' arcade-page' : ''}${standardDetail ? ' game-detail-page' : ''}">
  <a class="skip-link" href="#main">${c.skip}</a>
  <header class="site-header">
    <div class="header-inner has-compact-nav">
      ${mobileDiscovery.toggle}
      <a class="brand" href="${c.home}" aria-label="${c.homeLabel}">${renderDiscoveryBrand()}</a>
      ${renderSiteSearch(lang)}
      <div class="header-actions">
        ${page.kind === 'guide' ? `<button type="button" class="save-tapmelo" data-save-tapmelo>${c.save}</button>` : ''}
        <div class="header-preferences">${languageNav}${themeToggle}${arcade ? '<button class="melo-hub" type="button" hidden aria-haspopup="dialog">' + (page.kind === 'home' ? '' : mascot) + '</button>' : ''}</div>
      </div>
    </div>
  </header>
${renderDiscoveryNav(lang, page.path, sharedOnly)}
${mobileDiscovery.drawer}
${main}
  <footer class="site-footer">
    <div class="shell footer-inner">
      <p class="footer-note">${page.language==='hi'?'© 2026 tapmelo · Jelly की स्वतंत्र गेम साइट।':'© 2026 tapmelo · An independent game site by Jelly.'}</p>
      <nav class="footer-nav" aria-label="${c.footerLabel}"><a href="${localPath(lang,'/guides/')}"${current('guides')}>${lang === 'hi' ? 'गेम गाइड' : 'Game guides'}</a>${infoLinks.map(([slug, label]) => `<a href="${localPath(lang, `/${slug}/`)}"${current(slug)}>${lang === 'hi' ? hindiInfoLabels[slug] : label}</a>`).join('')}</nav>
${page.kind === 'home' ? `      <div class="footer-links">
        <a class="footer-badge" href="https://fazier.com/launches/tapmelo.com" target="_blank" rel="noopener">
          <img src="https://fazier.com/api/v1//public/badges/launch_badges.svg?badge_type=featured&amp;theme=neutral" width="160" height="38" alt="Fazier badge" loading="lazy">
        </a>
        <a class="footer-x" href="https://x.com/tapmelocom" target="_blank" rel="noopener noreferrer" aria-label="${c.footerXLabel}">
          <img src="/assets/x-logo.svg" width="22" height="22" alt="">
        </a>
      </div>
` : ''}    </div>
  </footer>
${page.kind === 'game' ? '  <script src="/assets/game-embed.js" defer></script>\n' : page.kind==='mahjong'?'  <script src="/assets/mahjong-embed.js" defer></script>\n':page.kind==='marble'?'  <script src="/assets/marble-embed.js" defer></script>\n':''}</body>
</html>
`;
}

export const meloFace = {
  head: `<g class="melo-head">
            <g class="melo-ear"><path fill="#ff8500" d="M26 49C18 34 26 5 33 5Q41 5 60 25Z"/><path fill="#ffebd3" d="M31 42Q27 27 33 13Q39 14 49 26Z"/></g>
            <g class="melo-ear"><path fill="#ff8500" d="M106 49C114 34 106 5 99 5Q91 5 72 25Z"/><path fill="#ffebd3" d="M101 42Q105 27 99 13Q93 14 83 26Z"/></g>
            <path fill="#ff8500" d="M22 67C19 49 36 22 66 22S113 49 110 67Z"/>
            <path fill="#ffebd3" d="M22 67Q32 52 50 64Q66 51 82 64Q100 52 110 67C106 81 85 93 66 93S26 81 22 67"/>`,
  eyes: `<g class="melo-eyes" fill="#451837">
              <ellipse cx="49" cy="54" rx="6.6" ry="7.6"/>
              <ellipse cx="83" cy="54" rx="6.6" ry="7.6"/>
              <path d="M42 45L54 50M90 45L78 50" stroke="#451837" stroke-width="2.7" stroke-linecap="round"/>
              <g fill="white">
                <circle cx="51" cy="52" r="2.3"/><circle cx="85" cy="52" r="2.3"/>
                <circle cx="46.5" cy="56.5" r="1"/><circle cx="80.5" cy="56.5" r="1"/>
              </g>
            </g>`,
  smile: `<g fill="#ffab95"><ellipse cx="37" cy="65" rx="5.5" ry="3"/><ellipse cx="95" cy="65" rx="5.5" ry="3"/></g>
            <path fill="#511c3e" d="M61 61C61 58 71 58 71 61Q71 63 66 66Q61 63 61 61M55 66Q61 69 66 66Q71 69 77 66C76 86 56 86 55 66"/>
            <path fill="#ff756c" d="M58 75Q66 68 74 75C71 83 61 83 58 75"/>`,
};

export const mascot = `<svg xmlns="http://www.w3.org/2000/svg" class="melo" viewBox="0 0 132 100" aria-hidden="true">
          <path fill="#ffbf27" d="M12 24Q13 35 22 36Q13 37 12 48Q11 37 2 36Q11 35 12 24M118 48Q119 62 130 63Q119 64 118 78Q117 64 106 63Q117 62 118 48"/>
          ${meloFace.head}
            ${meloFace.eyes}
            <g class="melo-cap">
              <path d="M22 29Q34 -5 72 9Q88 10 94 27Q71 22 41 32Q39 24 22 29" fill="#8c69ef"/>
              <path d="M39 31Q62 21 94 27" fill="none" stroke="#f9f0ff" stroke-width="8" stroke-linecap="round"/>
              <circle cx="22" cy="29" r="7" fill="#fff8e5"/><path fill="#ffdb57" d="m61 9 2 5 5 1-5 2-2 5-2-5-5-2 5-1z"/>
            </g>
            <g class="melo-love" display="none" fill="#e32156"><path d="M49 63l-8-8c-6-8 5-13 8-6 4-7 14-2 8 6Z"/><path d="M83 63l-8-8c-6-8 5-13 8-6 4-7 14-2 8 6Z"/></g>
            <path class="melo-crown" display="none" fill="#ffdf57" stroke="#8c4518" stroke-width="2" d="M46 30 42 9l14 9L66 3l10 15 14-9-4 21Z"/>
            <g class="melo-helmet" display="none"><path fill="#00a1b4" d="M24 44Q27 8 66 8T108 44Z"/><path d="M62 10h8v32h-8z" fill="#fff5c7"/><path fill="none" stroke="#283053" stroke-linecap="round" stroke-width="6" d="M25 43h82"/></g>
            <g class="melo-glasses" stroke="#342349" fill="none" stroke-width="3">
              <circle cx="49" cy="54" r="12"/><circle cx="83" cy="54" r="12"/><path d="M61 53q5-5 10 0"/>
            </g>
            <path class="melo-sleep" d="M42 54q7 7 14 0m20 0q7 7 14 0M98 26h12l-12 12h12m2-31h16l-16 16h16" fill="none" stroke="#8565d9" stroke-width="4" stroke-linecap="round"/>
            ${meloFace.smile}
          </g>
        </svg>`;
