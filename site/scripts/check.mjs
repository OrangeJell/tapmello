import { redundantTag } from '../src/seo.mjs';
import discoveryCopy from '../src/discovery-copy.json' with { type: 'json' };
import { languageCodes, languagePrefix, localPath, pageAlternates, pageLanguage } from '../src/languages.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { parse, parseFragment } from 'parse5';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marbleGuides } from '../src/marble.mjs';
import { levels, origin } from '../src/game.mjs';
import { gameDetailTitle, gamesFor } from '../src/game-catalog.mjs';
import { partnerGames, partnerGamesFor, partnerGameName, partnerGamePath, partnerLocales } from '../src/partner-games.mjs';
import { catalogueFor, gameCount, gamesPath, genrePath, playedGamesPath, tagLabel, tagPath, tagsPath, taxonomyFor } from '../src/discovery.mjs';
import hindiTags from '../src/translations/tags-hi.json' with { type: 'json' };

const retiredLanguageCodes = ['ta', 'te', 'bn', 'id', 'es', 'de', 'it'];
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory()
    ? walk(path.join(directory, entry.name)) : path.join(directory, entry.name)))).flat();
}
const files = await walk(dist), htmlFiles = files.filter(file => file.endsWith('.html'));
// Only content-addressed assets can safely skip revalidation for a year.
const cacheDir = path.join(dist, 'assets/cache');
for (const file of files.filter(file => path.dirname(file) === cacheDir)) {
  const hash = path.basename(file).match(/^([a-f0-9]{12,16})[-.]/)?.[1];
  assert.ok(hash && createHash('sha256').update(await readFile(file)).digest('hex').startsWith(hash),
    'Cache filename must match the file contents: ' + file);
}
assert.match(await readFile(path.join(dist, '_headers'), 'utf8'),
  /\/assets\/cache\/\*\s+Cache-Control: public, max-age=31536000, immutable/);
assert.deepEqual(
  partnerGames.filter(game => !game.details.hi).map(game => game.id),
  [],
  'Publish partner games in all supported languages',
);
const gamePages = new Set();
const legacyGameRedirects = new Map();
for (const code of languageCodes) {
  for (const slug of ['mahjong', 'marble-sort', 'screw-sort']) {
    gamePages.add(localPath(code, '/' + slug));
    legacyGameRedirects.set(localPath(code, '/games/' + slug), localPath(code, '/' + slug));
  }
  for (const game of partnerGamesFor(code)) {
    gamePages.add(localPath(code, '/' + game.id));
    legacyGameRedirects.set(localPath(code, `/play/${game.provider}/${game.id}`), partnerGamePath(code, game));
  }
}
const workerRedirects = JSON.parse(await readFile(path.join(dist, 'legacy-game-redirects.json'), 'utf8'));
assert.deepEqual(workerRedirects, Object.fromEntries(legacyGameRedirects), 'Legacy game redirect destinations');
const retiredGamePaths = new Set([...legacyGameRedirects.keys(), '/games/coming-soon']);
for (const code of retiredLanguageCodes) {
  for (const file of [code, `assets/game-search-${code}.json`, `assets/game-recommendations-${code}.json`]) {
    await assert.rejects(stat(path.join(dist, file)), { code: 'ENOENT' }, `Retired locale asset: ${file}`);
  }
}
const redirects = await readFile(path.join(dist, '_redirects'), 'utf8');
const redirectSources = new Set();
for (const line of redirects.split('\n')) {
  const rule = line.trim();
  if (!rule || rule.startsWith('#')) continue;
  const [source, , status = '302'] = rule.split(/\s+/);
  assert.ok(!retiredLanguageCodes.includes(source.split('/')[1]), `Retired locale redirect: ${source}`);
  assert.ok(!retiredGamePaths.has(source.replace(/\/(?:index\.html)?$/, '')), `Retired game path in static redirects: ${source}`);
  if (status.startsWith('3')) redirectSources.add(source);
}
const runtimePaths = new Set(['/play/mahjong/', '/play/marble-sort/', '/play/screw-sort/']);
const historyPaths = new Set(languageCodes.map(code => localPath(code, playedGamesPath('en'))));
const partnerPages = new Map(languageCodes.flatMap(code => partnerGamesFor(code).map(game => [localPath(code, partnerGamePath('en', game)), game])));
const tagPages = new Map(languageCodes.flatMap(code => [...catalogueFor(code === 'hi' ? 'hi' : 'en', code !== 'en').byTag].map(([id, games]) => [localPath(code, tagPath('en', id)), { id, games }])));
const sharedTags = catalogueFor('en', true).byTag;
const sharedGenres = catalogueFor('en', true).byGenre;
const englishOnlyRoutes = new Set([
  ...partnerGames.filter(game => !game.details.hi).map(game => partnerGamePath('en', game)),
  ...[...catalogueFor('en').byTag.keys()].filter(id => !sharedTags.has(id)).map(id => tagPath('en', id)),
  ...[...catalogueFor('en').byGenre.keys()].filter(id => !sharedGenres.has(id)).map(id => genrePath('en', id)),
]);
const indexable = new Set();
let checkedLinks = 0;
const checkedTargets = new Set();
const imageDimensions = new Map();
async function localTarget(value, page) {
  const url = new URL(value.replace(/&amp;/g, '&'), origin + page);
  if (url.origin !== origin) return;
  checkedLinks++;
  const key = url.pathname + url.hash;
  if (checkedTargets.has(key)) return;
  let target = path.join(dist, decodeURIComponent(url.pathname));
  assert.ok(!retiredGamePaths.has(url.pathname.replace(/\/(?:index\.html)?$/, '')), `Legacy game link: ${value} on ${page}`);
  if (gamePages.has(url.pathname)) {
    target += '.html';
  } else if (url.pathname.endsWith('/')) {
    target = path.join(target, 'index.html');
  }
  await assert.doesNotReject(stat(target), `Missing file: ${value} on ${page}`);
  if (url.hash && target.endsWith('.html')) {
    const content = await readFile(target, 'utf8');
    assert.ok(content.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `Missing anchor: ${value} on ${page}`);
  }
  checkedTargets.add(key);
}

async function pngDimensions(imagePath) {
  if (!imageDimensions.has(imagePath)) {
    const png = await readFile(path.join(dist, imagePath));
    imageDimensions.set(imagePath, [png.readUInt32BE(16), png.readUInt32BE(20)]);
  }
  return imageDimensions.get(imagePath);
}

const gameLinks = new Set();
const metadata = new Set();
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const page = ('/' + path.relative(dist, file)).replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  // Keep external script URLs, but don't interpret selectors in inline JS as HTML links.
  const markup = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>');
  const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length, `Duplicate ID: ${page}`);
  for (const [, value] of markup.matchAll(/\b(?:src|href|data-cover|data-preview|poster)="([^"]+)"/g)) await localTarget(value, page);
  for (const [, body] of html.matchAll(/<script type="(?:application\/ld\+json|importmap)"[^>]*>([\s\S]*?)<\/script>/g)) {
    const data = JSON.parse(body);
    if (data.imports) for (const value of Object.values(data.imports)) await localTarget(value, page);
  }
  for (const [, attributes] of html.matchAll(/<img\b([^>]+)>/g)) {
    const value = attributes.match(/src="([^"]+)"/)?.[1];
    const imagePath = value && new URL(value.replace(/&amp;/g, '&'), origin + page).pathname;
    if (!imagePath?.endsWith('.png')) continue;
    const [width, height] = await pngDimensions(imagePath);
    assert.equal(Number(attributes.match(/\bwidth="(\d+)"/)?.[1]), width, `Image width: ${page}/${value}`);
    assert.equal(Number(attributes.match(/\bheight="(\d+)"/)?.[1]), height, `Image height: ${page}/${value}`);
  }
  if (page === '/offline') {
    assert.match(html, /name="robots"\s+content="noindex"/);
    const pack = JSON.parse(await readFile(path.join(dist,'offline.json'),'utf8'));
    for (const route of runtimePaths) {
      assert.ok(html.includes('href="'+route+'"') && pack.includes(route), 'Offline game: '+route);
    }
    for (const asset of pack) await localTarget(asset,page);
    continue;
  }
  if (runtimePaths.has(page)) {
    assert.match(html, /name="robots" content="noindex, follow"/);
    continue;
  }
  assert.ok(!retiredGamePaths.has(page.replace(/\/$/, '')), `Legacy game HTML: ${page}`);
  assert.match(html, /class="discovery-nav"/, `Shared navigation: ${page}`);
  assert.match(html, /<details class="language-picker">/, `Language picker: ${page}`);
  const tag = tagPages.get(page)?.id;
  const locale = pageLanguage(page);
  const excluded = tag && !discoveryCopy[tag] && redundantTag(tag, catalogueFor(locale === 'hi' ? 'hi' : 'en', locale !== 'en').byTag);
  if (historyPaths.has(page) || excluded) {
    assert.match(html, /name="robots" content="noindex, follow"/, `Search indexing disabled: ${page}`);
  } else {
    assert.doesNotMatch(html, /<meta name="robots" content="[^"]*\bnoindex\b/, `Search indexing enabled: ${page}`);
    indexable.add(origin + page);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(title?.trim() && description?.trim(), 'Missing metadata: ' + page);
    const signature = [locale,title,description].join('::');
    assert.ok(!metadata.has(signature), 'Identical metadata: ' + page);
    metadata.add(signature);
    if (page.endsWith('/games/') || page === localPath(locale,'/')) assert.ok(Buffer.byteLength(html) < 150000,'Oversized catalogue: ' + page);
    if (html.includes('class="browse-count"') && html.includes('id="games"')) {
      const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
      assert.equal(schema['@type'], 'CollectionPage');
      const links = [...html.matchAll(/class="tile-link" href="([^"]+)"/g)].map(m => m[1]);
      assert.deepEqual(schema.mainEntity.itemListElement.map(item => item.url), links.map(href => origin + href), 'Collection JSON-LD: ' + page);
      for (const link of links) {
        assert.ok(gamePages.has(link) && pageLanguage(link) === locale, 'Wrong game link: ' + page);
        gameLinks.add(link);
      }
    }
  }
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1, `Single H1: ${page}`);
  assert.ok(html.includes(`<link rel="canonical" href="${origin + page}">`), `Canonical: ${page}`);
  const partnerGame = partnerPages.get(page);
  const code = pageLanguage(page);
  const tagPage = tagPages.get(page);
  if (tagPage) {
    const { id, games } = tagPage;
    const navigation = html.match(/<nav class="browse-topics"[\s\S]*?<\/nav>/)?.[0];
    const categories = new Set(games.flatMap(game => game.categories.map(category => localPath(code, genrePath('en', category)))));
    const links = [...(navigation ?? '').matchAll(/<a href="([^"]+)"/g)].map(([, href]) => href);
    assert.ok(links.length >= 1 && links.length <= 3 && links.every(link => categories.has(link)), `Related categories for tag: ${page}`);
    if (code === 'hi') {
      assert.ok(Object.hasOwn(hindiTags, id), `Hindi tag name: ${id}`);
      assert.ok(html.includes(`<p class="browse-local-tag">${tagLabel(id, code)}</p>`), `Localized tag name: ${page}`);
    }
  }
  const picker = html.match(/<details class="language-picker">[\s\S]*?<\/details>/)?.[0];
  assert.deepEqual([...picker.matchAll(/hreflang="([^"]+)"/g)].map(([, language]) => language), languageCodes, `Picker languages: ${page}`);
  if (gamePages.has(page)) {
    const lang = code === 'hi' ? 'hi' : 'en';
    const detailGame = partnerGame ?? gamesFor(lang).find(game => game.href === (lang === 'hi' ? page : page.slice(languagePrefix(code).length)));
    const titleMarkup = html.match(/<title>[\s\S]*?<\/title>/)?.[0];
    const shareTitleMarkup = html.match(/<meta property="og:title"[^>]*>/)?.[0];
    assert.ok(titleMarkup && shareTitleMarkup, `Game title metadata: ${page}`);
    const [title, shareTitle] = parseFragment(titleMarkup + shareTitleMarkup).childNodes;
    const name = partnerGame ? partnerGameName(code, partnerGame) : detailGame.title;
    const expectedTitle = gameDetailTitle(code, name, detailGame);
    assert.ok(html.includes('"@type":"BreadcrumbList"'), 'Missing game breadcrumb schema: ' + page);
    assert.equal(title.childNodes[0]?.value, expectedTitle, `Game search title: ${page}`);
    assert.equal(shareTitle.attrs.find(attr => attr.name === 'content')?.value, expectedTitle, `Game share title: ${page}`);
    const breadcrumb = html.match(/<nav class="discovery-breadcrumb"[\s\S]*?<\/nav>/)?.[0];
    assert.ok(breadcrumb, `Game breadcrumb: ${page}`);
    const links = parseFragment(breadcrumb).childNodes[0].childNodes.filter(node => node.tagName === 'a');
    const attr = (node, name) => node.attrs.find(attribute => attribute.name === name)?.value;
    const [primary] = taxonomyFor(detailGame).categories;
    assert.deepEqual(links.map(link => attr(link, 'href')), [
      localPath(code, gamesPath('en')), localPath(code, genrePath('en', primary)), '#play',
    ], `Game breadcrumb links: ${page}`);
    assert.equal(links[2].childNodes[0]?.value, name, `Game breadcrumb title: ${page}`);
    assert.equal(attr(links[2], 'aria-current'), 'page', `Current breadcrumb page: ${page}`);
  }
  assert.ok(html.includes(`<html lang="${code === 'en' ? 'en-IN' : code}">`), `HTML language: ${page}`);
  const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(([, language, url]) => [language, url]);
  assert.deepEqual(Object.fromEntries(alternates), Object.fromEntries(Object.entries(pageAlternates(code, page, englishOnlyRoutes.has(page))).map(([language, route]) => [language, origin + route])), `Language alternates: ${page}`);
  if (page.endsWith('/screw-sort')) {
    assert.equal([...html.matchAll(/<details>/g)].length, 9, `FAQ count: ${page}`);
    const rows = html.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1];
    assert.equal([...rows.matchAll(/<tr>/g)].length, levels.length, `Level count: ${page}`);
    for (const level of levels) assert.ok(rows.includes(`<td>${level.screws}</td><td>${level.layers}</td><td>${level.colours}</td>`), `Catalogue mismatch: ${page}/${level.id}`);
  }
  const coverPath=html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(coverPath,`Share image: ${page}`);
  const coverUrl = new URL(coverPath);
  let width;
  let height;
  if (partnerGame) {
    assert.equal(coverUrl.origin + coverUrl.pathname, origin + partnerGame.artwork, `Share image source: ${page}`);
    ({ artworkWidth: width, artworkHeight: height } = partnerGame.media);
    await localTarget(coverPath, page);
  } else {
    const cover=await readFile(path.join(dist,coverUrl.pathname));
    const isSvg=coverUrl.pathname.endsWith('.svg');
    width=isSvg?Number(cover.toString().match(/width="(\d+)"/)[1]):cover.readUInt32BE(16);
    height=isSvg?Number(cover.toString().match(/height="(\d+)"/)[1]):cover.readUInt32BE(20);
  }
  assert.ok(html.includes(`property="og:image:width" content="${width}"`),`Share image width: ${page}`);
  assert.ok(html.includes(`property="og:image:height" content="${height}"`),`Share image height: ${page}`);
}
for (const language of languageCodes) {
  const manifestPath = localPath(language, '/manifest.webmanifest');
  const manifest = JSON.parse(await readFile(path.join(dist, manifestPath), 'utf8'));
  assert.equal(manifest.id, '/', `Installation identity: ${language}`);
  assert.equal(manifest.start_url, localPath(language, '/'), `Installation URL: ${language}`);
  assert.equal(manifest.lang, language === 'en' ? 'en-IN' : language, `Installation language: ${language}`);
  await localTarget(manifest.start_url, manifestPath);
  const slug = language.toLowerCase();
  for (const family of ['search', 'recommendations']) {
    const catalogue = JSON.parse(await readFile(path.join(dist, 'assets', `game-${family}-${slug}.json`), 'utf8'));
    assert.deepEqual(catalogue.map(entry => entry.href), catalogueFor(language === 'hi' ? 'hi' : 'en', language !== 'en').games.map(game => language === 'hi' ? game.href : localPath(language, game.href)), `Catalogue routes: ${family}/${language}`);
    for (const entry of catalogue) {
      assert.equal(pageLanguage(entry.href), language, `Catalogue route: ${family}/${language}/${entry.href}`);
      await localTarget(entry.href, '/');
    }
  }
}
for (const route of englishOnlyRoutes) {
  for (const code of languageCodes.filter(code => code !== 'en')) {
    await assert.rejects(stat(path.join(dist, localPath(code, route) + (route.endsWith('/') ? '' : '.html'))), { code: 'ENOENT' }, `English-only route: ${code}/${route}`);
  }
}
const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
assert.deepEqual(gameLinks, gamePages, 'Every game reachable from an indexable static catalogue');
assert.match(sitemap, /<sitemapindex /);
const sitemapUrls = [];
for (const [,url] of sitemap.matchAll(/<loc>(.*?)<\/loc>/g)) {
  assert.ok(url.startsWith(origin + '/sitemap-'));
  const child = await readFile(path.join(dist,new URL(url).pathname),'utf8');
  const entries = [...child.matchAll(/<loc>(.*?)<\/loc><lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)];
  assert.ok(entries.length > 0 && entries.length <= 50000, url);
  for (const [,loc,date] of entries) {
    assert.equal(new Date(date).toISOString().slice(0,10),date);
    sitemapUrls.push(loc);
  }
}
assert.equal(sitemapUrls.length, indexable.size, 'Sitemap URL count');
assert.deepEqual(new Set(sitemapUrls), indexable, 'Sitemap contains only indexable pages');
for (const route of gamePages) assert.ok(indexable.has(origin + route), `Game in sitemap: ${route}`);
for (const url of sitemapUrls) {
  const { pathname } = new URL(url);
  assert.ok(!redirectSources.has(pathname), `Redirect in sitemap: ${url}`);
  await localTarget(url, '/');
}
function pageCopy(html) {
  const copy = new Set();
  function visit(node) {
    if (node.nodeName === '#text' && !['script', 'style'].includes(node.parentNode?.tagName)) {
      copy.add(node.value.trim());
    }
    if (node.tagName === 'meta' && node.attrs.some(attr => attr.name === 'name' && attr.value === 'description')) {
      copy.add(node.attrs.find(attr => attr.name === 'content')?.value);
    }
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(parse(html));
  return copy;
}

const sitemapSet = new Set(sitemapUrls);
for (const [code, locale] of Object.entries(partnerLocales)) {
  const catalogPath = path.join(dist, 'assets', `game-search-${code.toLowerCase()}.json`);
  const search = new Map(JSON.parse(await readFile(catalogPath, 'utf8')).map(entry => [entry.href, entry]));
  const recommendations = new Map(JSON.parse(await readFile(path.join(dist, 'assets', `game-recommendations-${code.toLowerCase()}.json`), 'utf8')).map(entry => [entry.id, entry]));
  for (const game of partnerGamesFor(code).filter(game => Object.hasOwn(locale.games, game.id))) {
    const route = localPath(code, partnerGamePath('en', game));
    const html = await readFile(path.join(dist, route + '.html'), 'utf8');
    const copy = game.details[code];
    assert.ok(sitemapSet.has(origin + route), `Localized game in sitemap: ${route}`);
    const entry = search.get(route);
    assert.ok(entry?.keywords.includes(game.category[code]), `Localized game in search: ${route}`);
    if (copy.localizedName) {
      assert.equal(entry.title, copy.localizedName, `Localized search result title: ${route}`);
      if (game.title !== copy.localizedName) assert.equal(entry.originalTitle, game.title, `Search by official game name: ${route}`);
      assert.equal(recommendations.get(game.id)?.title, copy.localizedName, `Localized recommendation title: ${route}`);
      assert.equal(recommendations.get(game.id)?.titleLang, code, `Recommendation title language: ${route}`);
      const heading = parseFragment(html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? '').childNodes[0];
      assert.equal(heading?.childNodes[0]?.value, copy.localizedName, `Localized main heading: ${route}`);
      assert.equal(heading?.attrs.find(attr => attr.name === 'lang')?.value, code, `Main heading language: ${route}`);
      const structured = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1]);
      assert.equal(structured.name, copy.localizedName, `Localized WebPage name: ${route}`);
      assert.equal(structured.mainEntity.name, copy.localizedName, `Localized VideoGame name: ${route}`);
      assert.equal(structured.description, copy.summary, `Localized structured summary: ${route}`);
    }
    const renderedCopy = pageCopy(html);
    for (const text of [copy.summary, ...copy.about, ...copy.steps.flat(), ...copy.faq.flat()]) {
      assert.ok(renderedCopy.has(text), `Authored localized game copy: ${route} / ${text}`);
    }
  }
}

function checkDetailLayout(html, page, hasMedia = true) {
  const sections = ['detail-player', 'detail-discovery', 'detail-title-block', 'detail-media', 'detail-about', 'detail-how', 'detail-faq', 'detail-rail'];
  const positions = sections.filter(section => hasMedia || section !== 'detail-media').map(section => html.indexOf('class="' + (['detail-title-block', 'detail-media', 'detail-about', 'detail-how', 'detail-faq'].includes(section) ? 'detail-block ' : '') + section + '"'));
  assert.ok(positions.every((position, index) => position >= 0 && (!index || position > positions[index - 1])), 'Standard detail layout: ' + page);
  assert.match(html, /class="detail-instruction"/, 'Game has instructions: ' + page);
  assert.match(html, /class="detail-block detail-faq"[\s\S]*?<details><summary>/, 'Game has FAQs: ' + page);
}

const tileIds = html => [...html.matchAll(/class="collection-game" id="([^"]+)"/g)].map(match => match[1]);
const batchTileIds = html => [...html.matchAll(/<template data-game-batch(?:="")?>([\s\S]*?)<\/template>/g)].map(match => tileIds(match[1]));
const initialTileIds = html => tileIds(html.split(/<template data-game-batch(?:="")?>/)[0]);

for (const lang of ['en']) {
  const prefix = '';
  const { games, byGenre, byTag } = catalogueFor(lang);
  const readPage = route => readFile(path.join(dist, route, 'index.html'), 'utf8');
  const tagIndex = await readPage(tagsPath(lang));
  async function listing(route) {
    const start = await readPage(route);
    const pageLinks = [...(start.match(/<nav class="catalogue-pages".*?<\/nav>/)?.[0] || '').matchAll(/href="([^"]+)"/g)];
    const parts = [start];
    for (const [,href] of pageLinks) {
      assert.equal(href, route+'page/'+(parts.length+1)+'/');
      parts.push(await readPage(href));
    }
    return parts.join('\n');
  }
  const allGames = await listing(gamesPath(lang));
  assert.deepEqual(tileIds(allGames), games.map(game => game.id));

  for (const [id, matches] of byGenre) {
    assert.deepEqual(tileIds(await listing(genrePath(lang, id))), matches.map(game => game.id), `Category membership: ${id}/${lang}`);
  }
  for (const [id, matches] of byTag) {
    assert.deepEqual(tileIds(await listing(tagPath(lang, id))), matches.map(game => game.id), `Tag membership: ${id}/${lang}`);
    const tagLink = tagIndex.split(`href="${tagPath(lang, id)}"`)[1]?.split('</a>')[0];
    assert.ok(tagLink?.includes(`>${gameCount(lang, matches.length)}</span>`), `Tag count: ${id}/${lang}`);
  }
  const home = await readFile(path.join(dist, prefix, 'index.html'), 'utf8');
  assert.doesNotMatch(home, /class="game-tile-video"/, 'Tile videos are created on demand');
  assert.match(home, /class="game-cover"[^>]+data-cover=/, 'Offscreen tiles defer their image');
  assert.doesNotMatch(home, /discovery-hero|discovery-filters|home-questions/, 'Homepage only shows the game grid');
  assert.match(home, /href="\/games\/" data-all-games-link/, 'Homepage links to the full game catalogue');
  for (const game of partnerGames) {
    const gamePath = partnerGamePath(lang, game);
    assert.ok(allGames.includes(`href="${gamePath}"`), `Partner game card link: ${gamePath}`);
    const player = await readFile(path.join(dist, gamePath + '.html'), 'utf8');
    const screenshots = game.media.screenshots ?? [];
    const hasMedia = game.provider !== '1games' || Boolean(game.preview) || screenshots.length > 0;
    checkDetailLayout(player, gamePath, hasMedia);
    if (game.provider === '1games') {
      const media = player.match(/<section class="detail-block detail-media">[\s\S]*?<\/section>/)?.[0];
      assert.equal(Boolean(media), hasMedia, `1Games media section presence: ${gamePath}`);
      assert.equal(Boolean(media?.match(/<video\b[^>]*\bcontrols\b/)), Boolean(game.preview), `1Games playable video: ${gamePath}`);
      const imageSources = [...(media ?? '').matchAll(/<img\s+src="([^"]+)"/g)].map(([, src]) => src);
      assert.deepEqual(imageSources, screenshots.map(({ src }) => src), `1Games media shows only registered screenshots as images: ${gamePath}`);
    }
    assert.match(player, /class="detail-tile"[^>]+data-game-tile[^>]*>\s*<span class="game-tile-art">\s*<img[^>]*>\s*(?:<video[^>]*><\/video>\s*)?<span class="game-tile-label">/, 'Recommendation labels are inside the artwork');
    const { tags } = taxonomyFor(game);
    for (const id of tags) assert.ok(player.includes(`href="${tagPath(lang, id)}"`), `Game tag: ${id}/${gamePath}`);
    const frameUrl = player.match(/<iframe\b[^>]*\bsrc="([^"]+)"/)?.[1];
    if (game.externalPlay) {
      assert.equal(frameUrl, undefined, `External game has no embedded frame: ${gamePath}`);
      const playUrl = player.match(/<a class="detail-play" href="([^"]+)" target="_blank" rel="noopener">/)?.[1];
      assert.equal(playUrl?.replaceAll('&amp;', '&'), game.source, `External play link: ${gamePath}`);
    } else {
      assert.equal(frameUrl?.replaceAll('&amp;', '&'), game.url, `Exact partner link: ${gamePath}`);
    }
  }
  const mahjong = await readFile(path.join(dist, prefix, 'mahjong.html'), 'utf8');
  assert.equal((mahjong.match(/class="game-guide-link"/g) || []).length, 7, 'seven guides');
}
for (const code of languageCodes) {
  const prefix = languagePrefix(code).slice(1);
  const home = await readFile(path.join(dist, prefix, 'index.html'), 'utf8');
  assert.doesNotMatch(home, /<iframe\b/, `Homepage does not start embedded games: ${code}`);
  assert.match(home, /class="home-catalogue-note">[^<]+<\/p>/, `Catalogue help: ${code}`);
  const catalogue = catalogueFor(code === 'hi' ? 'hi' : 'en', code !== 'en');
  const expectedHome = [
    'clock-out', 'glass-twist', 'mahjong',
    ...catalogue.games.filter(game => game.provider === '1games').map(game => game.id),
  ];
  assert.deepEqual(initialTileIds(home), expectedHome.slice(0, 36), `Homepage prioritizes original and 1Games titles: ${code}`);
  const homeBatches = batchTileIds(home);
  assert.ok(homeBatches.length <= 2 && homeBatches.every(batch => batch.length <= 18), `Homepage has at most two game batches: ${code}`);
  assert.deepEqual(homeBatches.flat(), expectedHome.slice(36, 72), `Homepage batches prioritize 1Games titles: ${code}`);
  for (const route of [gamesPath('en'), ...[...catalogue.byGenre.keys()].map(id => genrePath('en', id))]) {
    const listing = await readFile(path.join(dist, prefix, route, 'index.html'), 'utf8');
    assert.match(listing, /class="browse-intro">[^<]+<\/p>/, `Category introduction: ${code}/${route}`);
  }
  for (const slug of ['marble-sort', 'screw-sort', 'mahjong']) {
    const detail = await readFile(path.join(dist, prefix, slug + '.html'), 'utf8');
    checkDetailLayout(detail, prefix + '/' + slug);
    // Preload hints can appear before either deferred script.
    const scripts = [...detail.matchAll(/<script src="([^"]+)" defer/g)].map(match => match[1]);
    const historyScript = scripts.findIndex(src => src.endsWith('-played-games.js'));
    assert.ok(historyScript >= 0 && historyScript < scripts.findIndex(src => src.endsWith('-standard-detail.js')),
      'Recommendation scoring must be ready before the detail script runs');
    const poster = detail.match(/<video class="detail-preview"[^>]* poster="([^"]+)"/)?.[1];
    assert.ok(poster && detail.includes(`rel="preload" as="image" href="${poster}"`),
      'Preload the same poster displayed by the player');
    assert.match(detail, new RegExp(`data-src="/play/${slug}/\\?[^"]*lang=${code}(?:&amp;|")`), `Supported iframe language: ${code}/${slug}`);
    assert.match(detail, /class="detail-native-runtime"/, 'Original game retains its local loader: ' + slug);
  }
  const marble=await readFile(path.join(dist,prefix,'marble-sort.html'),'utf8');
  assert.equal((marble.match(/class="game-guide-link"/g)||[]).length,marbleGuides.length,'four Marble Sort guides');
  assert.ok(/\/assets\/cache\/[a-f0-9]{12}-marble-embed\.js/.test(marble),'Marble Sort embed controller');
  assert.ok(marble.includes('/play/marble-sort/?embed=1&amp;lang='),'same-origin Marble Sort iframe');
  for(const a of marbleGuides) {
    const article=await readFile(path.join(dist,prefix,'guides/marble-sort',a.id,'index.html'),'utf8');
    assert.match(article, /<article\b/, 'Static guide content');
    if (code === 'en') for (const title of a.sections.map(s => s.title.en)) assert.ok(article.includes(title), 'English guide headings');
  }
}
for(const file of ['tests','README.md','package.json']) {
  await assert.rejects(stat(path.join(dist,'play/marble-sort',file)),{code:'ENOENT'},'development files excluded');
}
// Exercise the Worker independently of static hosting and its URL normalization.
await import('./check-melo.mjs');
const { default: worker } = await import('../worker.mjs');
const missingAsset = { ASSETS: { fetch: () => new Response('missing', { status: 404 }) } };
const requestPath = (route, accept = 'text/html') =>
  worker.fetch(new Request('https://tapmelo.com' + route, { headers: { accept } }), missingAsset);
const moved = await requestPath('/ja/play/1games/slope-2/?ref=test');
assert.equal(moved.status, 301);
assert.equal(moved.headers.get('location'), 'https://tapmelo.com/ja/slope-2?ref=test');
for (const route of ['/de/slope-2', '/es/play/1games/slope-2/']) {
  const lost = await requestPath(route);
  assert.equal(lost.status, 404);
  assert.match(await lost.text(), /href="\/slope-2" hreflang="en"/);
}
assert.doesNotMatch(await (await requestPath('/de/missing')).text(), /Play in English/);
assert.equal(await (await requestPath('/missing.png', 'image/png')).text(), 'missing');
console.log(`Checked ${htmlFiles.length} HTML files, ${checkedLinks} local links, image dimensions, JSON-LD, level counts, sitemap and locale declarations.`);
