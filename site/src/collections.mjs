import {localPath} from './languages.mjs';
const languages = ['en','hi','zh-CN','fr','ja','ko'];
const local = values => Object.fromEntries(languages.map((code,i)=>[code,values[i]]));
const originals = 'clock-out glass-twist mahjong';
export const collections = [
  ['one-hand', 'tap-road tap-drift curve-rush golf-hit orbit-rush long-leg-master',
    ['One-hand games','एक हाथ से खेलें','单手游戏','À une main','片手ゲーム','한 손 게임'],
    ['Time a single tap or hold. Start on a straight section and practise changing direction before the next bend.','एक बार टैप करें या दबाए रखें। मोड़ से पहले दिशा बदलने का अभ्यास करें।','只需点按或长按。先在直道上熟悉节奏，再试着在弯道前变向。','Touchez ou maintenez le doigt. Entraînez-vous à changer de direction avant le virage.','タップや長押しで操作。直線でリズムをつかみ、カーブの手前で方向転換を練習しましょう。','탭하거나 길게 누르세요. 직선에서 박자를 익히고 커브 전에 방향을 바꿔 보세요.']],
  ['portrait',g=>g.portrait,
    ['Portrait games','फ़ोन सीधा रखकर खेलें','竖屏游戏','Mode portrait','縦画面ゲーム','세로 화면 게임'],
    ['Keep your phone upright. Try a tile match or a sorting puzzle with the board stacked vertically.','फ़ोन सीधा रखें और खड़ी स्क्रीन पर टाइल मिलाएँ या रंग छाँटें।','手机不用横过来。试试纵向排列的消除棋盘和颜色分类谜题。','Gardez le téléphone à la verticale pour associer des tuiles ou trier des couleurs.','スマホを縦に持ったまま、タイル合わせや色分けを楽しめます。','휴대폰을 세로로 들고 타일을 맞추거나 색을 분류하세요.']],
  ['quick', 'tap-road curve-rush golf-hit slope-2 tap-drift mahjong',
    ['Quick games','छोटे राउंड','五分钟小游戏','Parties rapides','短時間ゲーム','짧은 게임'],
    ['Take a quick break with one run or one Mahjong exercise. Restart to improve your result.','एक दौड़ या माहजोंग का एक अभ्यास करें। फिर अपना रिकॉर्ड सुधारें।','休息时跑一局，或做一道麻将练习。再玩一次，看看能否超过上次的成绩。','Faites une course ou un exercice de mah-jong, puis essayez de faire mieux.','ひと走り、または麻雀の練習を一問。もう一度挑戦して記録を伸ばしましょう。','한 번 달리거나 마작 한 문제를 풀고 기록에 다시 도전하세요.']],
  ['touch',g=>!g.provider || g.tags.includes('touchscreen-games') || g.portrait,
    ['Touch games','टच गेम','触屏游戏','Jeux tactiles','タッチゲーム','터치 게임'],
    ['Tap tiles, drag pieces or swipe to move. Choose a puzzle to play without a keyboard.','टैप करें, खींचें या स्वाइप करें। बिना कीबोर्ड के पहेलियाँ खेलें।','点选方块、拖动拼图或滑动移动。不用键盘也能玩的触控精选。','Touchez, faites glisser et résolvez des puzzles sans clavier.','タップやスワイプで操作。キーボードなしでパズルを解きましょう。','탭하거나 밀어서 키보드 없이 퍼즐을 풀어 보세요.']],
  ['light',originals,
    ['Lightweight games','हल्के गेम','省流量游戏','Jeux légers','軽量ゲーム','가벼운 게임'],
    ['Try these three small browser games hosted by tapmelo. Enable data saver to skip automatic previews.','tapmelo के तीन हल्के गेम खेलें। अपने आप चलने वाले वीडियो रोकने के लिए डेटा सेवर चालू करें।','这三款小游戏由本站直接加载。开启省流量模式可跳过自动预览，适合低配置手机先试玩。','Trois petits jeux hébergés ici. Activez l’économie de données pour éviter les aperçus automatiques.','当サイト配信の小さなゲーム3本。データ節約モードで自動プレビューを控えられます。','직접 제공하는 작은 게임 세 가지입니다. 데이터 절약 모드로 자동 미리보기를 줄이세요.']],
  ['two-players',g=>g.id.startsWith('fireboy-and-watergirl'),
    ['Two players, one keyboard','एक कीबोर्ड पर दो खिलाड़ी','同屏双人游戏','Deux sur un clavier','キーボードで二人プレイ','키보드 하나로 둘이서'],
    ['Share a keyboard. Give each player one character and take turns holding switches to open the path.','एक कीबोर्ड बाँटें। दोनों एक-एक पात्र चलाएँ और बारी-बारी से स्विच दबाएँ।','两人共用一把键盘，各控制一个角色，轮流踩住机关给对方开路。','Partagez le clavier et activez les interrupteurs pour ouvrir la voie à votre partenaire.','キーボードを共有し、一人一役で交互にスイッチを押して道を開きます。','키보드를 함께 쓰고 한 명씩 스위치를 눌러 서로 길을 열어 주세요.']],
  ['like-slope','slope-2 slope-3 slope-xtreme slope-spooky slope-emoji tap-road',
    ['Games like Slope','Slope जैसे गेम','类似 Slope 的游戏','Comme Slope','Slope に似たゲーム','Slope와 비슷한 게임'],
    ['Steer a rolling ball past gaps at speed. Look ahead to the next platform and make small corrections.','तेज़ गेंद को गड्ढों से बचाएँ। अगले प्लेटफ़ॉर्म को देखकर दिशा थोड़ा बदलें।','控制高速滚动的小球躲过断层。看向下一个平台，用小幅变向保持平衡。','Évitez les trous à pleine vitesse. Visez la plateforme suivante et ajustez doucement la trajectoire.','高速で転がるボールを操作。次の足場を見て少しずつ軌道を修正します。','빠르게 구르는 공으로 틈을 피하세요. 다음 발판을 보며 방향을 조금씩 조절하세요.']],
].map(([slug,filter,titles,descriptions])=>({
  slug, title:local(titles), intro:local(descriptions),
  route:code=>localPath(code,'/collections/'+slug+'/'),
  matches:typeof filter==='function'?filter:g=>filter.split(' ').includes(g.id),
}));
export function collectionDictionary(code){
  return Object.fromEntries(collections.flatMap(({title,intro})=>[
    [title.en,title[code]],[title.en+' | tapmelo',title[code]+' | tapmelo'],[intro.en,intro[code]],
  ]));
}
