import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addGameplayNote } from './gameplay-notes.mjs';
import { languageCodes, localPath } from './languages.mjs';

const providers = ['1games', 'playgama'];
const catalogue = providers.flatMap(provider =>
  JSON.parse(readFileSync(new URL(`./${provider}-games.json`, import.meta.url), 'utf8'))
    .map(game => ({ ...game, provider })));
const ids = new Set();
const isText = value => typeof value === 'string' && value.trim().length > 0;
const isPair = value => Array.isArray(value) && value.length === 2 && value.every(isText);
const asset = value => typeof value === 'string' && (
  /^\/assets\/[a-z0-9./_-]+\.(?:png|jpg|svg|mp4|webp)$/i.test(value) && !value.includes('..') ||
  URL.canParse(value) && new URL(value).protocol === 'https:'
);

export const partnerLocales = Object.fromEntries(languageCodes.filter(code => code !== 'en').map(code => {
  const locale = JSON.parse(readFileSync(new URL(`./partner-locales/${code}.json`, import.meta.url), 'utf8'));
  assert.equal(locale.title.split('{title}').length, 2, `Partner page title pattern: ${code}`);
  assert.equal(locale.player.split('{title}').length, 2, `Partner player label pattern: ${code}`);
  return [code, locale];
}));

const localizedIds = Object.keys(partnerLocales.hi.games).sort();
for (const [code, locale] of Object.entries(partnerLocales)) {
  assert.deepEqual(Object.keys(locale.games).sort(), localizedIds, `Localized partner game coverage: ${code}`);
}

export const partnerGames = catalogue.map(game => {
  const { id, media, metadata, provider } = game;
  assert.match(id, /^[a-z0-9]+(?:-+[a-z0-9]+)*-?$/);
  assert.ok(!ids.has(id), 'Duplicate partner game: ' + id);
  ids.add(id);
  assert.ok(isText(game.title) && URL.canParse(game.url) && new URL(game.url).protocol === 'https:', 'Game title and HTTPS embed: ' + id);
  if (game.externalPlay) {
    assert.ok(provider === '1games' && game.url === game.source && new URL(game.url).origin === 'https://1games.io',
      'External play uses the original 1Games page: ' + id);
  }
  assert.ok(asset(media.icon) && asset(media.artwork) && (!media.preview || asset(media.preview)), 'Playable media paths: ' + id);
  assert.ok([game.width, game.height, media.artworkWidth, media.artworkHeight].every(n => Number.isInteger(n) && n > 0), 'Image dimensions: ' + id);
  if (provider === '1games' && media.screenshots !== undefined) {
    assert.ok(Array.isArray(media.screenshots), 'Screenshot list: ' + id);
    const images = new Set([media.icon, media.artwork]);
    const sources = new Set([media.sources?.icon, media.sources?.artwork]);
    for (const { src, width, height, alt, source } of media.screenshots) {
      assert.ok(asset(src) && /^\/assets\/1games\/.+\.(?:png|jpg|webp)$/i.test(src), 'Local screenshot image: ' + id);
      assert.ok(URL.canParse(source) && new URL(source).protocol === 'https:', 'Screenshot source: ' + id);
      assert.ok([width, height].every(n => Number.isInteger(n) && n > 0) && isText(alt), 'Screenshot dimensions and description: ' + id);
      assert.ok(!images.has(src) && !sources.has(source), 'Distinct screenshot: ' + id);
      images.add(src);
      sources.add(source);
    }
  }
  for (const field of ['genres', 'tags', 'mobileReady', 'supportedLanguages']) {
    assert.ok(Array.isArray(metadata[field]) && metadata[field].every(isText), 'Catalogue ' + field + ': ' + id);
  }
  if (provider === 'playgama') {
    assert.ok(Array.isArray(metadata.gender) && metadata.gender.every(isText), 'Catalogue gender: ' + id);
  }
  if (provider === 'playgama' || metadata.inGamePurchases !== undefined) {
    assert.ok(['Yes', 'No'].includes(metadata.inGamePurchases), 'Catalogue in-app purchases: ' + id);
  }
  const localized = Object.fromEntries(Object.entries(partnerLocales).flatMap(([code, locale]) => {
    const copy = locale.games[id];
    return copy ? [[code, { ...copy, searchTitle: copy.searchTitle ?? locale.title.replace('{title}', () => game.title) }]] : [];
  }));
  const details = Object.fromEntries(Object.entries({ ...game.details, ...localized })
    .map(([lang, copy]) => [lang, addGameplayNote(game, lang, copy)]));
  const category = { ...game.category, ...Object.fromEntries(Object.entries(localized).map(([code, copy]) => [code, copy.category])) };
  for (const [lang, copy] of Object.entries(details)) {
    assert.ok(isText(category[lang]) && isText(copy.summary), 'Localized title and summary: ' + id + '/' + lang);
    assert.ok(copy.localizedName === undefined || isText(copy.localizedName), 'Localized game name: ' + id + '/' + lang);
    assert.ok(copy.searchTitle === undefined || isText(copy.searchTitle), 'Localized search title: ' + id + '/' + lang);
    assert.ok((copy.aboutTitle === undefined || isText(copy.aboutTitle)) && (copy.controls === undefined || isText(copy.controls)), 'Localized details headings: ' + id + '/' + lang);
    assert.ok(copy.about.length >= 2 && copy.about.every(isText) && copy.steps.length >= 2 && copy.steps.every(isPair) && copy.faq.length >= 1 && copy.faq.every(isPair), 'Complete localized details: ' + id + '/' + lang);
  }
  if (game.englishOnly === true) {
    assert.deepEqual(Object.keys(details), ['en'], 'English-only partner game: ' + id);
  } else {
    assert.ok(details.hi, 'Missing localized partner game: ' + id);
  }
  return { ...game, details, category, cover: media.icon, artwork: media.artwork, preview: media.preview ?? null };
});

for (const id of localizedIds) assert.ok(ids.has(id), `Unknown localized partner game: ${id}`);

export const partnerGamesFor = (lang, sharedOnly = false) =>
  lang === 'en' && !sharedOnly ? partnerGames : partnerGames.filter(game => game.details.hi);

export const partnerGamePath = (lang, game) => localPath(lang, `/${game.id}`);

export const partnerGameName = (lang, game) => game.details[lang]?.localizedName ?? game.title;
