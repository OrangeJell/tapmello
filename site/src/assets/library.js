(() => {
  const lang = document.documentElement.lang.split('-')[0];
  const words = {
    en: ['Explore','Favorites','New','Most played','My stats',"Today’s pick",'Open a game and tap the heart to save it here.','Start a game to see it here.','Games played','Day streak','First game','10 games','3 days in a row','Level','Completed','Mute','Rotate','Top category','This tab only'],
    zh: ['精选','我的收藏','最近上新','我的常玩','我的足迹','今日推荐','在游戏详情页点一下爱心，就能收藏到这里。','开始游戏后，这里会显示你的常玩游戏。','玩过的游戏','连续访问天数','首次开玩','玩过 10 款','连续来玩 3 天','关卡','已完成','静音','旋转屏幕','最常玩的类型','仅本页有效'],
    hi: ['चुनिंदा','पसंदीदा','नए गेम','सबसे ज़्यादा खेले','मेरे आँकड़े','आज का गेम','गेम के पेज पर दिल दबाकर उसे यहाँ सहेजें।','गेम शुरू करने पर वह यहाँ दिखेगा।','खेले गए गेम','लगातार दिन','पहला गेम','10 गेम','लगातार 3 दिन','लेवल','पूरे किए','म्यूट','स्क्रीन घुमाएँ','पसंदीदा श्रेणी','सिर्फ़ इस टैब में'],
    fr: ['Découvrir','Favoris','Nouveautés','Mes jeux préférés','Mon bilan','Jeu du jour','Sur la page du jeu, touche le cœur pour l’ajouter ici.','Lance un jeu pour le retrouver ici.','Jeux essayés','Jours de suite','Premier jeu','10 jeux','3 jours de suite','Niveau','Terminés','Couper le son','Pivoter','Catégorie préférée','Cet onglet uniquement'],
    ja: ['おすすめ','お気に入り','新着','よく遊ぶ','プレイ記録','今日のゲーム','ゲームの詳細ページでハートを押すと、ここに保存できます。','遊んだゲームがここに表示されます。','遊んだゲーム数','連続訪問日数','初プレイ','10種類プレイ','3日連続','レベル','クリア数','ミュート','画面を回転','よく遊ぶジャンル','このタブのみ'],
    ko: ['추천','즐겨찾기','새 게임','자주 하는 게임','내 기록','오늘의 게임','게임 상세 페이지에서 하트를 누르면 여기에 저장돼요.','게임을 시작하면 여기에 표시돼요.','플레이한 게임','연속 방문 일수','첫 게임','게임 10개','3일 연속','레벨','완료','음소거','화면 회전','좋아하는 장르','이 탭에서만 유지'],
  };
  const [explore, favorites, recent, frequent, stats, today, empty, unplayed, played, streak, first, ten, three, level, completed, mute, rotate, category, ephemeral] = words[lang] || words.en;
  const el = (tag, text = '') => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }
  const key = 'tapmelo.favorites';
  const load = () => {
    const ids = read(key);
    return new Set(Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : []);
  };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let saved = load();
  let temporary = false;
  const player = document.querySelector('.detail-player');
  const tools = document.querySelector('.library-tools');
  const track = (name,id,fields) => window.tapmeloAnalytics?.catalogue(name,id,fields);
  function placement(link) {
    const group=link.closest('.detail-rail,.detail-discovery,[data-played-games],.library-panel,#games');
    return { placement:group?.id || group?.classList[0] || 'other',
      position:group ? [...group.querySelectorAll('[data-game-tile]')].indexOf(link)+1 : 0 };
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-game-tile]');
    if (!link) return;
    track('game_select',link.dataset.game,placement(link));
    if(player) track('game_switch',link.dataset.game, {from_game:player.dataset.game});
  });
  if(tools && window.tapmeloAnalytics) {
    const seen = new Set();
    const observer = new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.intersectionRatio>=.5) {
        const link=entry.target;
        observer.unobserve(link);
        if(!link.isConnected || seen.has(link.dataset.game)) continue;
        seen.add(link.dataset.game);
        track('game_impression',link.dataset.game,placement(link));
      }
    },{threshold:.5});
    document.querySelectorAll('[data-game-tile]').forEach(link=>observer.observe(link));
    document.addEventListener('game-tiles-added',e=>e.detail.forEach(link=>observer.observe(link)));
    document.addEventListener('game-tiles-removed',e=>e.detail.forEach(link=>observer.unobserve(link)));
  }
  const countsKey = 'tapmelo.launches';
  const getCounts = () => Object.entries(read(countsKey) || {}).filter(([, n]) => Number.isSafeInteger(n) && n > 0);
  const now = new Date();
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  const stored = read('tapmelo.visit');
  if(stored)document.documentElement.dataset.returning='';
  const visit = Number.isInteger(stored?.run) && Number.isInteger(stored.best) ? stored : null;
  const days = visit?.day === day ? visit : {
    day, run: visit?.day === day - 1 ? visit.run + 1 : 1, best: visit?.best || 0,
  };
  if (days !== visit) {
    days.best = Math.max(days.run, days.best);
    if (write('tapmelo.visit', days)) {
      window.tapmeloAnalytics?.catalogue('visit_day');
      if (days.run > 1) window.tapmeloAnalytics?.catalogue('return_next_day');
    }
  }

  const heartIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C8 17 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-6 9-10 13Z"/></svg>';
  function updateBadge(link) {
    const badge = link.querySelector('.favorite-badge');
    if (!saved.has(link.dataset.game)) {
      badge?.remove();
    } else if (!badge) {
      const mark = el('span');
      mark.className = 'favorite-badge';
      mark.setAttribute('role', 'img');
      mark.setAttribute('aria-label', favorites);
      mark.innerHTML = heartIcon;
      link.querySelector('.game-tile-art').append(mark);
    }
  }
  function heart(container, id, title) {
    if (container.querySelector('.save-game')) return;
    const button = el('button');
    button.type = 'button';
    button.className = 'save-game';
    button.dataset.saveGame = id;
    button.title = favorites + ' · ' + title;
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', saved.has(id));
    button.innerHTML = heartIcon;
    container.append(button);
  }
  function decorate(link) {
    updateBadge(link);
    const card = link.parentElement;
    if (!card.matches('.collection-game')) return;
    const id = link.dataset.game;
    const title = link.querySelector('.game-tile-title').textContent;
    link.title = title;
    if (!card.closest('[data-played-games]')) return;
    let amount;
    if (id === 'glass-twist') amount = read('screw-sort.glass.v1.round')?.levelId ?? read('screw-sort.glass.v1')?.unlocked;
    if (id === 'clock-out') amount = read('marble-sort.level');
    if (id === 'mahjong') amount = read('mahjong-tutor.v2')?.completed?.length;
    card.querySelector('.progress-note')?.remove();
    if (Number.isInteger(amount) && amount > 0) {
      const note = el('span', (id === 'mahjong' ? completed : level) + ' ' + amount);
      note.className = 'progress-note';
      card.append(note);
    }
  }
  document.querySelectorAll('[data-game-tile]').forEach(decorate);
  document.addEventListener('game-tiles-added', event => event.detail.forEach(decorate));
  const favoritesHash = '#favorites';
  let mode = location.hash === favoritesHash ? 1 : 0;
  let refreshPanel = () => {};
  function sync() {
    if (!temporary) saved = load();
    document.querySelectorAll('.save-game').forEach(button => button.setAttribute('aria-pressed', saved.has(button.dataset.saveGame)));
    document.querySelectorAll('[data-game-tile]').forEach(decorate);
    if (modeIsPersonal()) refreshPanel();
  }
  function modeIsPersonal() { return tools && (mode === 1 || mode === 3 || mode === 4); }
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', event => {
    if ([null, key, countsKey, 'marble-sort.level', 'screw-sort.glass.v1', 'mahjong-tutor.v2'].includes(event.key)) sync();
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('.save-game');
    if (!button) return;
    const id = button.dataset.saveGame;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    track(saved.has(id)?'favorite_add':'favorite_remove',id);
    temporary = !write(key, [...saved]);
    if (temporary) {
      const note = el('span', ephemeral);
      note.className = 'save-warning';
      note.role = 'status';
      document.body.append(note);
      setTimeout(() => note.remove(), 2400);
    }
    document.dispatchEvent(new CustomEvent('heart-change',{detail:{button,added:saved.has(id),count:saved.size}}));
    sync();
    if (saved.has(id) && button.isConnected && !motion.matches && button.animate) {
      button.querySelector('svg').animate([
        { transform: 'scale(1)' }, { transform: 'scale(1.45) rotate(-12deg)' },
        { transform: 'scale(.9)' }, { transform: 'scale(1)' }
      ], { duration: 340, easing: 'ease-out' });
      button.animate([
        { outline: '3px solid #ff527e', outlineOffset: '-4px' },
        { outline: '1px solid transparent', outlineOffset: '7px' }
      ], { duration: 360, easing: 'ease-out' });
    }
  });

  if (player) {
    const id = player.dataset.game;
    const bar = player.querySelector('.detail-bar-controls');
    heart(bar, id, player.querySelector('h1').textContent);
    player.addEventListener('game-played', () => {
      const counts = new Map(getCounts());
      track('play_request',id,{repeat_play:Number(counts.has(id))});
      const genre = document.querySelector('.detail-rail')?.dataset.categories.split(' ')[0];
      if(genre){
        const history=genreHistory();
        for(const [key,n] of history) history.set(key,n*.9);
        history.set(genre,(history.get(genre)||0)+1);
        write('tapmelo.genres',Object.fromEntries(history));
      }
      counts.set(id, (counts.get(id) || 0) + 1);
      write(countsKey, Object.fromEntries(counts));
    });
    player.dispatchEvent(new CustomEvent('player-controls', { detail: { mute, rotate } }));
  }
  if (!tools) return;

  window.meloHidden=new Set(read('tapmelo.hidden')||[]);
  const grid = document.getElementById('games');
  const panel = document.querySelector('.library-panel');
  const results = panel.querySelector('.game-collection');
  const record = panel.querySelector('.play-record');
  const modes = tools.querySelector('.library-modes');
  const catalogue = gameLibrary.tiles;
  function clone(id) {
    const card = catalogue.get(id).cloneNode(true);
    card.removeAttribute('id');
    card.classList.remove('melo-hidden');
    card.querySelector('.tile-link').classList.remove('is-previewing');
    card.querySelector('video')?.removeAttribute('src');
    card.querySelector('img').loading = 'lazy';
    return card;
  }
  function mount(root, cards) {
    root.append(...cards);
    document.dispatchEvent(new CustomEvent('game-tiles-added', { detail: cards.map(card => card.querySelector('.tile-link')) }));
  }

  // Rotate a curated selection by local calendar day, without reshuffling on reload.
  const history=genreHistory();
  const signals=new Map(tools.dataset.signals.split(' ').map(entry=>{
    const [id,fit,quality]=entry.split(':');
    const card=catalogue.get(id);
    return [id,preferenceScore({fit:+fit,quality:+quality,categories:[card?.dataset.genre]},history)];
  }));
  const cards=[...grid.querySelectorAll(':scope > .collection-game')];
  grid.prepend(...cards.sort((a,b)=>signals.get(b.dataset.game)-signals.get(a.dataset.game)));
  const picks = tools.dataset.daily.split(' ').filter(id => !window.meloHidden.has(id) && catalogue.has(id) && !grid.querySelector('#' + CSS.escape(id)));
  if (picks.length) {
    const special = clone(picks[day % picks.length]);
    special.classList.add('daily');
    const featuredCover = special.querySelector('.game-cover');
    featuredCover.fetchPriority = 'high';
    featuredCover.loading = 'eager';
    if (featuredCover.dataset.cover) {
      featuredCover.src = featuredCover.dataset.cover;
      delete featuredCover.dataset.cover;
    }
    const badge = el('span', today);
    badge.className = 'daily-label';
    special.append(badge);
    grid.prepend(special);
    document.dispatchEvent(new CustomEvent('game-tiles-added', { detail: [special.querySelector('.tile-link')] }));
  }
  const paths = [
    'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    'M12 21C8 17 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-6 9-10 13Z',
    'M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3ZM19 2v6m-3-3h6',
    'M4 21V11h4v10zm6 0V4h4v17zm6 0v-7h4v7z',
    'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 6 4 6m12-6h4q0 6-4 6m-6 4v6m-5 0h10',
  ];
  const [personal,instant,trending] = ({
    en:['For you','Quick start','Top 7 days'],zh:['为你推荐','快速开玩','七日热门'],
    hi:['आपके लिए','तुरंत खेलें','पिछले 7 दिन'],ja:['あなた向け','すぐ遊べる','週間人気'],
    fr:['Pour vous','Accès rapide','Top 7 jours'],ko:['맞춤 추천','바로 시작','주간 인기']
  })[lang];
  paths.push(paths[2],paths[0],paths[3]);
  const tabs=[explore,favorites,recent,frequent,stats,personal,instant];
  if(tools.dataset.top) tabs.push(trending);
  tabs.forEach((title, i) => {
    const button = el('button');
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[i] + '"/></svg>';
    button.append(title);
    button.addEventListener('click', () => {
      if (i === 1 || location.hash === favoritesHash) {
        window.history.replaceState(window.history.state, '', location.pathname + location.search + (i === 1 ? favoritesHash : ''));
      }
      mode = i;
      refreshPanel().then(() => {
        if (mode !== i || motion.matches || !panel.animate || !i) return;
        panel.animate([{ opacity: .6, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }],
          { duration: 180, easing: 'ease-out' });
      });
      button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    button.dataset.mode=i;
    if(i>=5) modes.insertBefore(button,modes.querySelector('[data-mode="1"]'));
    else modes.append(button);
  });
  tools.hidden = false;
  // Only fade edges that have more choices beyond them.
  for (const row of document.querySelectorAll('.library-tools, .quick-topics')) {
    const updateEdges = () => {
      row.classList.toggle('more-left', row.scrollLeft > 1);
      row.classList.toggle('more-right', row.scrollWidth - row.clientWidth - row.scrollLeft > 1);
    };
    row.addEventListener('scroll', updateEdges, { passive: true });
    new ResizeObserver(updateEdges).observe(row);
    document.fonts.ready.then(updateEdges);
  }
  function showRecord(ranking) {
    const genres = new Map();
    const labels = new Map([...document.querySelectorAll('#discovery-nav a[href*="/category/"]')].map(a => [a.pathname.split('/').at(-2), a.textContent.trim()]));
    for (const [id, n] of ranking) {
      const slug = catalogue.get(id).dataset.genre;
      const genre = labels.get(slug);
      if (genre) genres.set(genre, (genres.get(genre) || 0) + n);
    }
    const top = [...genres].sort((a,b) => b[1] - a[1])[0]?.[0];
    record.querySelector('h2').textContent = stats;
    record.querySelector('p').replaceChildren(...[[played, ranking.length], [streak, days.run], [category, top]]
      .filter(([,value]) => value !== undefined)
      .map(([name,value]) => {
        const field = el('span', name);
        field.prepend(el('strong', value));
        return field;
      }));
    record.querySelector('ul').replaceChildren(...[[first, ranking.length > 0], [ten, ranking.length >= 10], [three, days.best >= 3]].map(([name, earned]) => {
      const item = el('li', (earned ? '★ ' : '☆ ') + name);
      item.classList.toggle('earned', earned);
      return item;
    }));
  }
  const homeLink = document.querySelector('.discovery-nav-start a:first-of-type');
  const favoritesLink = document.querySelector('.discovery-nav-start a[href$="#favorites"]');
  let revision = 0;
  refreshPanel = async () => {
    const current = ++revision;
    (mode === 1 ? homeLink : favoritesLink).removeAttribute('aria-current');
    (mode === 1 ? favoritesLink : homeLink).setAttribute('aria-current', 'page');
    [...modes.children].forEach((button) => button.setAttribute('aria-pressed', +button.dataset.mode === mode));
    grid.hidden = mode !== 0;
    panel.hidden = !grid.hidden;
    record.hidden = mode !== 4;
    document.dispatchEvent(new CustomEvent('game-tiles-removed', { detail: results.querySelectorAll('.tile-link') }));
    results.replaceChildren();
    panel.querySelector('[role=status]').textContent = '';
    if (!mode) return;
    let curated;
    if(mode===5) {
      const status=panel.querySelector('[role=status]');
      const search=document.querySelector('.site-game-search');
      status.textContent=search.dataset.loading;
      const entries=await gameLibrary.load();
      if(revision!==current) return;
      if(!entries.size){status.textContent=search.dataset.error;return;}
      status.textContent='';
      const counts=new Map(getCounts());
      const score=g=>preferenceScore(g,history)*(counts.has(g.id)?.4:1);
      curated=[...entries.values()].sort((a,b)=>score(b)-score(a)).slice(0,24).map(g=>g.id);
    } else if(mode===6 || mode===7) curated=(mode===6?tools.dataset.fast:tools.dataset.top).split(' ');
    const wanted = curated || (mode === 1 ? [...saved] : mode === 2 ? [] : getCounts().map(([id]) => id));
    if (wanted.some(id => !catalogue.has(id))) {
      panel.querySelector('[role=status]').textContent = document.querySelector('.site-game-search').dataset.loading;
      await gameLibrary.ensure(wanted);
      if (revision !== current) return;
      panel.querySelector('[role=status]').textContent = '';
    }
    const ranking = getCounts().filter(([id]) => catalogue.has(id)).sort((a,b) => b[1] - a[1]);
    if (mode === 4) return showRecord(ranking);
    const ids = curated || (mode === 1 ? [...saved].reverse() : mode === 2 ? tools.dataset.newGames.split(' ') : ranking.map(([id]) => id));
    const cards = ids.filter(id => catalogue.has(id)).map(clone);
    mount(results, cards);
    if (!cards.length) panel.querySelector('[role=status]').textContent = mode === 1 ? empty : unplayed;
  };
  function openFromLocation() {
    mode = location.hash === favoritesHash ? 1 : 0;
    refreshPanel();
    if (mode === 1) {
      modes.querySelector('[data-mode="1"]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  openFromLocation();
  window.addEventListener('hashchange', openFromLocation);

  const fox = document.querySelector('.melo');
  const eyes = fox.querySelector('.melo-eyes');
  const light = () => motion.matches || navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType) || navigator.deviceMemory <= 2;
  const surprise = document.querySelector('.surprise');
  const roll = el('dialog');
  roll.className = 'roll';
  roll.setAttribute('aria-label', surprise.textContent.trim());
  const cover = el('img');
  cover.alt = '';
  const label = el('strong');
  roll.append(fox.cloneNode(true), cover, label);
  document.body.append(roll);
  let timer;
  function cancelRoll() {
    clearTimeout(timer);
    roll.close();
    roll.classList.remove('winner');
    surprise.disabled = false;
  }
  roll.addEventListener('cancel', cancelRoll);
  roll.addEventListener('click', cancelRoll);
  window.addEventListener('pagehide', cancelRoll);
  surprise.hidden = false;
  surprise.addEventListener('click', async () => {
    surprise.disabled = true;
    document.dispatchEvent(new Event('melo-roll'));
    const pick = await gameLibrary.random();
    if (!surprise.disabled) return;
    const launch = () => {
      cancelRoll();
      window.tapmeloAnalytics?.catalogue('game_select', pick.dataset.game);
      location.assign(pick.querySelector('a').getAttribute('href'));
    };
    if (light() || !cover.animate) return launch();
    surprise.disabled = true;
    roll.showModal();
    // Use already decoded covers for the reel. Fetch only the winner.
    const visible = [...document.querySelectorAll('.collection-game')].filter(card => card.querySelector('img').naturalWidth);
    const winner = new Image();
    const pickedImage = pick.querySelector('img');
    winner.src = pickedImage.dataset.cover || pickedImage.src;
    function spin(i) {
      const card = i && visible.length ? visible[Math.floor(Math.random() * visible.length)] : pick;
      cover.src = card === pick ? winner.src : card.querySelector('img').src;
      label.textContent = card.querySelector('.game-tile-title').textContent;
      if (i) {
        cover.animate([{ transform: 'translateY(-8px) rotate(-3deg)' }, { transform: 'none' }], { duration: 80 });
      } else {
        roll.classList.add('winner');
      }
      timer = setTimeout(i ? () => spin(i - 1) : launch, i ? 170 - i * 18 : 520);
    }
    spin(5);
  });

  fox.addEventListener('pointerdown', () => {
    if (!light() && fox.animate) fox.animate([{scale:'1'}, {scale:'1.13 .9', rotate:'-6deg'}, {scale:'.94 1.1',rotate:'6deg'}, {scale:'1'}], { duration:420 });
  });
  const searchBox = document.querySelector('.site-game-search');
  const input = searchBox.querySelector('input');
  const popup = searchBox.querySelector('.site-search-popup');
  const puzzled = fox.cloneNode(true);
  puzzled.classList.add('puzzled');
  const lens = document.createElementNS(puzzled.namespaceURI, 'g');
  lens.setAttribute('class', 'melo-lens');
  lens.innerHTML = `<path d="M98 67l15 17" stroke="#452152" stroke-width="12" stroke-linecap="round"/>
    <path d="M98 67l15 17" stroke="#ffcc42" stroke-width="6" stroke-linecap="round"/>
    <circle cx="84" cy="53" r="19" fill="#57e4ff" fill-opacity=".3" stroke="#452152" stroke-width="5"/>
    <path d="M73 49q2-7 10-8" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="111" cy="81" rx="10" ry="9" fill="#ff8500"/><path d="M106 78v4m5-5v5" stroke="#ffe6b9" stroke-width="2" stroke-linecap="round"/>`;
  puzzled.append(lens);
  popup.append(puzzled);
  function searchFace() {
    fox.classList.toggle('reading', document.activeElement === input);
    puzzled.style.display = popup.querySelector('[role=status]').textContent === searchBox.dataset.empty ? 'block' : 'none';
  }
  input.addEventListener('focus', searchFace);
  input.addEventListener('blur', searchFace);
  new MutationObserver(searchFace).observe(popup.querySelector('[role=status]'), {childList:true});
  searchFace();

  let idle, frame;
  function wake() {
    clearTimeout(idle);
    if (fox.classList.contains('asleep') && !light()) {
      fox.animate?.([{scale:'1'}, {scale:'1.09 .86'}, {scale:'.94 1.09',rotate:'-6deg'}, {scale:'1'}], {duration:460,easing:'ease-out'});
    }
    fox.classList.remove('asleep');
    if (!light()) idle = setTimeout(() => fox.classList.add('asleep'), 30000);
  }
  wake();
  motion.addEventListener('change', wake);
  for (const event of ['pointerdown','keydown','scroll']) window.addEventListener(event, wake, { passive:true });
  document.addEventListener('pointermove', event => {
    if (light() || event.pointerType !== 'mouse' || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      wake();
      const bounds = fox.getBoundingClientRect();
      if (bounds.bottom > 0) {
        const angle = Math.atan2(event.clientY - bounds.top - bounds.height / 2, event.clientX - bounds.left - bounds.width / 2);
        eyes.setAttribute('transform', 'translate(' + 2.4 * Math.cos(angle) + ' ' + 1.8 * Math.sin(angle) + ')');
      }
    });
  });
})();
