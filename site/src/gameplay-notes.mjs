import notes from './gameplay-notes.json' with { type: 'json' };

const byGame = new Map(Object.values(notes).flatMap(({ games, text }) =>
  games.map(id => [id, text])));

export const gameplayNoteFor = (id, language) => byGame.get(id)?.[language];

// Pages without a dedicated locale record pass through the English text dictionary.
export const gameplayTranslations = language => Object.fromEntries(
  Object.values(notes).map(({ text }) => [text.en, text[language]])
);

const practiceLabels = {
  en: 'Practice tip', hi: 'अभ्यास की तरकीब', 'zh-CN': '练习提示',
  ja: '練習のコツ', fr: 'Conseil de jeu', ko: '연습 요령',
};

const launchFAQ = {
  en: ['Where does the game open?', 'Select the play button to open the game in a new tab. This guide stays open in the original tab.', 'Select the play button above. The game loads in the player on this page.'],
  hi: ['खेल कहाँ खुलेगा?', 'खेलने का बटन दबाएँ। खेल नए टैब में खुलेगा और यह गाइड पहले टैब में रहेगी।', 'ऊपर खेलने का बटन दबाएँ। खेल इसी पन्ने के प्लेयर में खुलेगा।'],
  'zh-CN': ['点开始后在哪里玩？', '点击开始按钮，游戏会在新标签页打开。想回来看玩法时，切回原来的标签页就行。', '点击上方的开始按钮，游戏会在当前页面的游戏区加载。'],
  ja: ['ゲームはどこで開きますか？', 'プレイボタンを押すと新しいタブでゲームが開きます。遊び方は元のタブで確認できます。', '上のプレイボタンを押すと、このページのプレイヤーでゲームが開きます。'],
  fr: ['Où le jeu s’ouvre-t-il ?', 'Le bouton de jeu ouvre un nouvel onglet. Ce guide reste accessible dans l’onglet initial.', 'Appuyez sur le bouton de jeu ci-dessus. Le jeu se charge dans le lecteur de cette page.'],
  ko: ['게임은 어디에서 열리나요?', '플레이 버튼을 누르면 새 탭에서 게임이 열려요. 설명은 원래 탭에서 다시 볼 수 있어요.', '위의 플레이 버튼을 누르면 이 페이지의 게임 영역에서 열려요.'],
};

const placeholderStep = {
  en: 'Read the on-screen controls before starting.',
  hi: 'शुरू करने से पहले स्क्रीन पर दिए नियंत्रण देखें।',
  'zh-CN': '开始前先看屏幕上的操作说明。',
  ja: '始める前に画面の操作案内を確認します。',
  fr: 'Consultez les commandes à l’écran avant de commencer.',
  ko: '시작 전에 화면의 조작 안내를 확인하세요.',
};

export function addGameplayNote(game, language, copy) {
  const note = gameplayNoteFor(game.id, language);
  if (!note) return copy;
  if (copy.steps.length !== 2 || copy.steps[0][1] !== placeholderStep[language]) {
    return { ...copy, about: [...copy.about, note] };
  }

  const openingMove = copy.steps[1][1];
  const [question, newTab, embedded] = launchFAQ[language];
  return {
    ...copy,
    steps: [[copy.steps[0][0], openingMove], [practiceLabels[language], note]],
    faq: copy.faq.map(pair => pair[1] === openingMove
      ? [question, game.externalPlay ? newTab : embedded] : pair),
  };
}
