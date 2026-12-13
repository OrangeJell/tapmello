import { parseFragment } from 'parse5';
import { origin } from './game.mjs';
import { pageLanguage, basePath } from './languages.mjs';

// Same inventory, no unique guide and no recorded search demand in the audit.
// Stop excluding a tag when its selection diverges from its sibling.
export const duplicatePairs = new Map([
  ['minecraft-challenges','minecraft-zombie'], ['mom-games','pregnancy-games'],
  ['angry-games','blow-up-games'], ['multiplayer-horror','2-player-survival'],
  ['fighter-jet-games','air-games'], ['survivors-likes','sci-fi-games'],
  ['fire-games','apocalypse-games'], ['mine-games','digging-games'],
]);
export function redundantTag(id, byTag) {
  const sibling = byTag.get(duplicatePairs.get(id));
  const games = byTag.get(id);
  return !!sibling && games.length === sibling.length && games.every(game => sibling.includes(game));
}

const home = {
  en: ['Free Online Games for Mobile & Desktop', n => `Play ${n} free browser games without downloading an app. Sort colorful puzzles, race on winding roads or learn Mahjong with short practice rounds.`],
  hi: ['मोबाइल और कंप्यूटर पर मुफ़्त ऑनलाइन गेम', n => `बिना ऐप डाउनलोड किए ब्राउज़र में ${n} गेम खेलें। रंगों की पहेली सुलझाएँ, रेस लगाएँ या छोटे अभ्यासों से माहजोंग सीखें।`],
  'zh-CN': ['免费在线小游戏，手机和电脑都能玩', n => `在浏览器里畅玩 ${n} 款免费小游戏，无需下载。试试颜色分类、赛车和街机挑战，或通过短练习学会麻将。另有操作说明和过关攻略。`],
  ja: ['スマホ・PCで遊べる無料ブラウザゲーム', n => `ダウンロード不要の無料ゲームが${n}本。色分けパズルやレース、アーケードゲームを楽しんだり、短い練習問題で麻雀の基本を学んだりできます。`],
  ko: ['모바일과 PC에서 즐기는 무료 온라인 게임', n => `설치 없이 브라우저에서 무료 게임 ${n}개를 즐기세요. 색깔 분류 퍼즐과 레이싱에 도전하거나 짧은 연습으로 마작을 배워 보세요.`],
  fr: ['Jeux gratuits en ligne sur mobile et ordinateur', n => `Jouez à ${n} jeux gratuits sans téléchargement. Triez des couleurs, lancez une course ou apprenez le mah-jong avec de courts exercices.`],
};
const directory = {
  en: [name => (/games$/i.test(name) ? name : name + ' Games').replace(/\b[a-z]/g, letter => letter.toUpperCase()), 'Free Online Games', 'Play Free Online', 'Page'],
  hi: [name => name.endsWith('गेम') ? name : name + ' गेम', 'सभी मुफ़्त ऑनलाइन गेम', 'मुफ़्त खेलें', 'पेज'],
  ja: [name => name.endsWith('ゲーム') ? name : name + 'ゲーム', '無料ゲーム一覧', '無料で遊ぶ', 'ページ'],
  ko: [name => name.endsWith('게임') ? name : name + ' 게임', '무료 게임 목록', '무료 플레이', '페이지'],
  fr: [name => name, 'Tous les jeux gratuits en ligne', 'Jeux gratuits en ligne', 'Page'],
  'zh-CN': [name => name.endsWith('游戏') ? name : name + '小游戏', '全部免费在线游戏', '免费在线玩', '第'],
};
const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const decode = value => value ? parseFragment(value).childNodes[0]?.value || '' : '';
const json = data => JSON.stringify(data).replaceAll('<','\\u003c');
const script = data => `  <script type="application/ld+json">${json({ '@context':'https://schema.org', ...data })}</script>\n`;

// Read the final translated labels, so the result agrees with the visible links.
export function optimizePage(route, html, page) {
  const code = pageLanguage(route);
  const url = origin + route;
  const path = basePath(code, route);
  let title, description, extra = '';
  if (page.kind === 'home') {
    title = home[code][0];
    description = home[code][1](page.count.toLocaleString(code));
    html = html.replace(/<script type="application\/ld\+json">(.*?)<\/script>/, (_, data) =>
      script({ ...JSON.parse(data), description }));
  }
  if (page.listing) {
    const label = code === 'zh-CN' && path.startsWith('/games/category/puzzle/') ? '益智' : decode(html.match(/class="browse-local-tag">([^<]+)/)?.[1] || html.match(/<h1[^>]*>([^<]+)/)[1]);
    const [gameTitle, all, action, pageLabel] = directory[code];
    const allGames = /^\/games\/(page\/\d+\/)?$/.test(path);
    const topic = allGames ? all : path.startsWith('/collections/') ? label : gameTitle(label);
    const suffix = page.number > 1 ? (code === 'zh-CN' ? `第${page.number}页` : `${pageLabel} ${page.number}`) : '';
    title = [topic, !allGames && action, suffix].filter(Boolean).join(' – ');
    const items = [...html.matchAll(/class="tile-link" href="([^"]+)"[^>]*>[\s\S]*?class="game-tile-title"[^>]*>([^<]+)/g)]
      .map(([,href,name],i) => ({ '@type':'ListItem', position:i+1, url:origin+href, name:decode(name) }));
    const intro = decode(html.match(/class="browse-intro">([^<]+)/)?.[1]);
    const examples = items.slice(0,4).map(item => item.name).join(', ');
    description = intro && page.number === 1 ? intro : title + ' · ' + examples;
    extra += script({ '@type':'CollectionPage', name:title, description, url, inLanguage:code,
      mainEntity:{ '@type':'ItemList', numberOfItems:items.length, itemListElement:items } });
  }
  if (page.gameName && page.kind !== 'game') {
    const nav = html.match(/<nav class="discovery-breadcrumb"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
    const itemListElement = [...nav.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(([,href,name],i) =>
      ({ '@type':'ListItem', position:i+1, name:decode(name), item:href === '#play' ? url : origin + href }));
    extra += script({ '@type':'BreadcrumbList', itemListElement });
  }
  if (title) {
    const text = escape(title + ' | tapmelo');
    html = html.replace(/<title>.*?<\/title>/, () => '<title>'+text+'</title>')
      .replace(/(<meta property="og:title" content=")[^"]*/, (_, prefix) => prefix+text)
      .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, (_,prefix) => prefix+escape(description));
  }
  return html.replace('</head>', () => extra+'</head>');
}
