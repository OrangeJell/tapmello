import { localPath } from './languages.mjs';
import { locales } from './locales.mjs';

const playFreeLabels = {
  en: 'Play Free',
  hi: 'मुफ़्त खेलें',
  'zh-CN': '免费开玩',
  ja: '無料でプレイ',
  fr: 'Jouer gratuitement',
  ko: '무료 플레이',
};

const featured = {
  'slope-2':'3D Neon Ball Run', 'wacky-flip':'Rooftop Parkour & Flip Game', 'brain-lines':'Draw to Solve Physics Puzzles',
  'traffic-road':'First-Person Motorbike Racing', 'slope-rider':'Snow Sled Obstacle Game', 'orbit-kick':'Long-Distance Soccer Kicks',
  'curve-rush':'Desert Dune Jumping Game', 'jetski-race':'Water Racing & Stunt Flips', 'dunk-dash':'Arcade Basketball',
  'snow-road-3d':'Mountain Sled Racing', 'bike-xtreme':'Mountain Bike Stunts', 'bricky-blast':'Block Placement Puzzle',
  'color-rush':'Color Switching Platform Game', 'astro-robot-clicker':'Robot Upgrade Game', 'wave-rider':'Endless Surfing Game',
  'tap-road':'Two-Lane Neon Ball Game', 'wacky-steps':'Sidewalk Balance Challenge', 'slope-rider-3d':'Winter Sled Run',
  'turbo-type-3d':'Typing Race Online', 'undead-corridor':'Zombie Survival Game', 'slope-rider-city':'Urban Sled Challenge',
  'farflung':'World Map Geography Quiz', 'noillirk':'Survey Guessing Game', 'crop-runner':'Harvest and Sell Crops',
  'long-leg-master':'Walking Balance Game', 'suzy-says':'Follow the Commands Horror Game', 'slide-down':'Rooftop Ball Run',
  'fish-it-online':'Fishing & Fish Collecting', 'golden-kitchen':'Cooking Time Management Game', 'street-rider':'Skateboard Tricks in Traffic',
  'golf-hit':'Long-Distance Golf Challenge', 'neon-tower':'Ball Drop Arcade Game', 'drift-rush':'Drift Racing Game',
  'orbit-beats':'Two-Planet Rhythm Game', 'challenge-rush':'Rhythm Platformer & Level Editor',
};
const originals = {
  en: ['Clock Out! – Color Sorting Bus Puzzle', 'Glass Twist – Free Screw Sorting Puzzle', 'Learn Mahjong Online – Free Beginner Practice'],
  hi: ['Clock Out! – बसों में रंग मिलाएँ', 'Glass Twist – रंगीन पेंचों की पहेली', 'माहजोंग सीखें – शुरुआती अभ्यास'],
  'zh-CN': ['Clock Out! 巴士乘客颜色分类游戏','Glass Twist 玻璃拆螺丝小游戏','麻将入门教学与在线练习'],
  ja: ['Clock Out! バスの色分けパズル','Glass Twist ネジ外しパズル','麻雀の基本を学ぶ初心者向け無料練習'],
  ko: ['Clock Out! 버스 색깔 분류 퍼즐','Glass Twist 나사 풀기 퍼즐','마작 초보자를 위한 무료 온라인 연습'],
  fr: ['Clock Out! – Jeu de tri de passagers','Glass Twist – Puzzle de vis colorées','Apprendre le mah-jong – Exercices gratuits'],
};
const localHighlights = {
  ja: {'slope-2':'スロープ2（Slope 2）無料3Dボールゲーム', 'tap-road':'タップロード（Tap Road）無料ボールゲーム', 'turbo-type-3d':'Turbo Type 3D タイピングレース'},
  ko: {'piece-of-cake-merge--bake':'피스 오브 케이크 – Piece of Cake 카페 머지 게임'},
  'zh-CN': {'slope-2':'Slope 2 斜坡滚球小游戏', 'tap-road':'Tap Road 霓虹滚球躲避游戏'},
};

export function gameDetailTitle(lang, name, game) {
  const id = game.id;
  const native = ['clock-out','glass-twist','mahjong'].indexOf(id);
  const category = game.category?.[lang];
  const custom = lang === 'en' && game.details?.en?.searchTitle;
  const topic = lang === 'en' && Object.hasOwn(featured,id) ? featured[id] : category;
  const descriptor = topic && !name.toLowerCase().includes(topic.toLowerCase()) ? topic : playFreeLabels[lang];
  const title = originals[lang][native] || localHighlights[lang]?.[id] || custom || name + ' – ' + descriptor;
  return title + ' | tapmelo';
}
export const marblePath = lang => localPath(lang, '/marble-sort');
export const mahjongPath = lang => localPath(lang, '/mahjong');

export function gamesFor(lang) {
  return [
    { id: 'clock-out', title: 'Clock Out!', titleLang: 'en', href: marblePath(lang), media: { artworkAsPosterOnly: true } },
    { id: 'glass-twist', title: 'Glass Twist', titleLang: 'en', href: locales[lang].game, media: { artworkAsPosterOnly: true } },
    { id: 'mahjong', title: lang === 'hi' ? 'माहजोंग' : 'Mahjong', titleLang: lang, originalTitle: lang === 'hi' ? 'Mahjong' : undefined, href: mahjongPath(lang), media: { artworkAsPosterOnly: true } },
  ].map(game => ({ ...game, cover: `/assets/logos/${game.id}.png`, width: 256, height: 256 }));
}
