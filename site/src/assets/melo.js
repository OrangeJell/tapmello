// Small entry points for the extended library.
(() => {
  const $ = (s) => document.querySelector(s),
    root = document.documentElement;
  const lang = root.lang.split('-')[0],
    home = $('.quick-topics'),
    player = $('.detail-player'),
    fox = $('.home-games-heading .melo') || $('.melo-hub .melo');
  const key = 'tapmelo.';
  const get = (name, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key + name)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const put = (name, value) => {
    try {
      localStorage.setItem(key + name, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };
  const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  const motion = matchMedia('(prefers-reduced-motion:reduce)');
  const limitMotion = () => motion.matches || navigator.connection?.saveData || navigator.deviceMemory <= 2;
  const lite = () => limitMotion() || /2g|3g/.test(navigator.connection?.effectiveType);
  const [mood, personal, more, offline, portrait, wide, fail, award] = {
    en: [
      'By mood',
      'My games',
      'Switch games',
      'Offline',
      'Portrait',
      'Try landscape',
      'Try again',
      'Stamp earned',
    ],
    zh: ['按心情选', '个人中心', '换个游戏', '网络已断开', '竖屏玩', '建议横屏', '再试一次', '新印章'],
    fr: [
      'Envies',
      'Mes jeux',
      'Changer de jeu',
      'Hors ligne',
      'Portrait',
      'En paysage',
      'Réessayer',
      'Nouveau tampon',
    ],
    hi: ['मूड', 'मेरे गेम', 'गेम बदलें', 'ऑफ़लाइन', 'सीधा', 'फ़ोन घुमाएँ', 'फिर कोशिश करें', 'नई मुहर'],
    ja: [
      '気分で選ぶ',
      'マイページ',
      'ゲームを切替',
      'オフライン',
      '縦向き',
      '横向き推奨',
      '再試行',
      'スタンプ獲得',
    ],
    ko: ['기분별', '내 게임', '게임 전환', '오프라인', '세로', '가로 권장', '다시 시도', '새 도장'],
  }[lang];
  let audio;
  function tone(freq = 630) {
    if (!get('chime', false) || !window.AudioContext || document.hidden) return;
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    const o = audio.createOscillator(),
      v = audio.createGain(),
      t = audio.currentTime;
    o.frequency.value = freq;
    o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.1);
    v.gain.value = 0.035;
    v.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    o.connect(v).connect(audio.destination);
    o.start();
    o.stop(t + 0.18);
  }
  const notice = (msg) => {
    $('.melo-toast')?.remove();
    const n = document.createElement('div');
    n.className = 'melo-toast';
    n.role = 'status';
    n.textContent = msg;
    (document.querySelector('dialog[open].club') || document.body).append(n);
    setTimeout(() => n.remove(), 2400);
  };
  const hidden = (window.meloHidden = new Set(get('hidden', [])));
  function filter() {
    for (const a of document.querySelectorAll(
      '#games [data-game-tile],.detail-rail [data-game-tile],.library-panel [data-game-tile]',
    )) {
      if (a.closest('.library-panel') && $('[data-mode="1"][aria-pressed=true]')) {
        a.parentElement.classList.remove('melo-hidden');
        continue;
      }
      if (hidden.has(a.dataset.game)) (a.closest('.collection-game') || a).classList.add('melo-hidden');
    }
  }
  if (hidden.size) filter();
  document.addEventListener('hidden-games-changed', filter);
  document.addEventListener('game-tiles-added', () => {
    if (hidden.size) filter();
  });
  const ctx = { lang, day, get, put, tone, notice, player, hidden, lite, limitMotion, fail, fox };
  // Snapshot the old unlock rules once. New launches no longer grant paid items.
  if (!get('wardrobe', null)) {
    const n = Object.keys(get('launches', {})).length;
    const owned = n || root.hasAttribute('data-returning') ? ['stars', 'candy'] : [];
    for (const [item, limit] of Object.entries({
      blue: 2,
      rose: 5,
      pixel: 3,
      sea: 5,
      neon: 8,
      sakura: 10,
      crown: 20,
    }))
      if (n >= limit) owned.push(item);
    if (get('prize', false)) owned.push('specs');
    if (get('visit', {}).best >= 7) owned.push('crown');
    put('wardrobe', {
      balance: 0,
      owned: [...new Set([...owned, get('hat', 'auto'), get('fur', 'orange'), root.dataset.world || ''])],
      claimed: [],
    });
  }
  if (home || player) {
    const stamp = () => {
      const seen = get('stamps', []);
      const badges = [
        get('favorites', []).length >= 20,
        get('rolls', 0) >= 10,
        get('wardrobe', {}).owned?.includes('crown') && get('visit', {}).run >= 7,
        get('night', false),
      ];
      const next = badges.flatMap((ok, i) => (ok && !seen.includes(i) ? [i] : []));
      if (next.length && put('stamps', seen.concat(next))) {
        notice(award);
        tone(860);
      }
    };
    document.addEventListener('heart-change', () => queueMicrotask(stamp));
    document.addEventListener('melo-roll', () => queueMicrotask(stamp));
    window.addEventListener('pageshow', stamp);
  }
  // Fetch the static imports and stylesheet in parallel without opening the dialog.
  let clubPromise;
  function prepareClub() {
    if (clubPromise) return clubPromise;
    for (const file of ['profile.js', 'words.js', 'looks.js', 'rewards.js', 'club.css']) {
      const link = document.createElement('link');
      link.href = '/assets/melo/' + file;
      link.rel = file.endsWith('.css') ? 'preload' : 'modulepreload';
      if (link.rel === 'preload') link.as = 'style';
      document.head.append(link);
    }
    clubPromise = import('/assets/melo/club.js');
    clubPromise.catch(() => { clubPromise = null; });
    return clubPromise;
  }
  async function open(page, id) {
    try {
      const club = await prepareClub();
      await club.show(ctx, page, id);
    } catch (error) {
      console.error(error);
      notice(navigator.onLine ? fail : offline);
    }
  }
  function entry(parent, label, page) {
    const b = document.createElement('button');
    b.className = 'melo-entry';
    b.textContent = label;
    b.type = 'button';
    b.onclick = () => open(page);
    parent.prepend(b);
    return b;
  }
  let timer;
  function animate(node, frames, duration = 450) {
    if (!limitMotion()) node?.animate?.(frames, { duration, easing: 'cubic-bezier(.24,.75,.33,1)' });
  }
  function dress() {
    const hat = get('hat', 'auto');
    root.dataset.hat =
      hat === 'auto'
        ? get('wardrobe', {}).owned?.includes('crown') && get('visit', {}).run >= 7
          ? 'crown'
          : new Date().getMonth() === 11
            ? 'snow'
            : 'auto'
        : hat;
    root.dataset.fur = get('fur', 'orange');
    const outfit = root.dataset.hat;
    if (!['none', 'snow', 'auto', 'specs', 'helmet', 'crown'].includes(outfit) || $('.melo-extra')) {
      import('/assets/melo/looks.js')
        .then(({ wear }) => {
          if (root.dataset.hat !== outfit) return;
          for (const svg of document.querySelectorAll('.melo:not(.portrait)')) wear(svg, outfit);
        })
        .catch(() => {});
    }
  }
  dress();
  function playful(node) {
    let count = 0,
      reset;
    node.removeAttribute('aria-hidden');
    node.setAttribute('role', 'button');
    node.setAttribute('tabindex', '0');
    node.setAttribute('aria-label', 'Melo');
    node.style.cursor = 'pointer';
    const smile = document.createElementNS(node.namespaceURI, 'path');
    smile.setAttribute('class', 'melo-smile');
    node.querySelector('.melo-smile')?.remove();
    node.querySelector('.melo-love').after(smile);
    node.removeAttribute('data-react');
    node.onkeydown = (event) => {
      if (!['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      if (!event.repeat) node.onclick();
    };
    node.onclick = () => {
      clearTimeout(reset);
      node.classList.remove('asleep');
      const pose = count++ % 3;
      node.dataset.react = ['joy', 'love', 'squeeze'][pose];
      smile.setAttribute('d', pose ? 'M43 49l11 5-11 5m46-10-11 5 11 5' : 'M42 56q7-12 14 0m20 0q7-12 14 0');
      animate(
        node.querySelector('.melo-head'),
        [
          { transform: 'none' },
          {
            transform: ['translateY(-6px) rotate(-10deg)', 'rotate(13deg) scale(1.07)', 'rotate(300deg)'][
              pose
            ],
          },
          { transform: pose === 2 ? 'rotate(360deg)' : 'none' },
        ],
        520,
      );
      reset = setTimeout(() => node.removeAttribute('data-react'), 950);
    };
  }
  function pet() {
    $('.melo-pet')?.remove();
    if (!home || !get('pet', false) || !fox) return;
    const pet = fox.cloneNode(true);
    pet.classList.add('melo-pet');
    if (motion.matches || navigator.deviceMemory <= 2) pet.style.animation = 'none';
    pet.onpointerenter = () => pet.classList.add('loved');
    pet.onpointerleave = () => pet.classList.remove('loved');
    document.body.append(pet);
    playful(pet);
  }
  ctx.pet = () => {
    dress();
    pet();
  };
  const hub = $('.melo-hub');
  if (hub) {
    hub.ariaLabel = hub.title = personal;
    hub.hidden = false;
    const warmClub = () => navigator.onLine && prepareClub();
    hub.addEventListener('pointerenter', warmClub, { once: true });
    hub.addEventListener('focus', warmClub, { once: true });
    if (!navigator.connection?.saveData) {
      if (window.requestIdleCallback) requestIdleCallback(warmClub, { timeout: 1500 });
      else setTimeout(warmClub, 500);
    }
    hub.onclick = async () => {
      if (hub.ariaBusy === 'true') return;
      hub.ariaBusy = 'true';
      try {
        await open('main');
      } finally {
        hub.removeAttribute('aria-busy');
      }
    };
    if (home && fox) hub.replaceChildren(fox.cloneNode(true));
    ctx.hub = hub;
  }
  // A small reaction in the header stays visible when search covers the larger fox.
  const buddy = hub?.querySelector('.melo');
  if (buddy) {
    const react = (state) => {
      buddy.dataset.scene = state;
      animate(buddy, [{ scale: '1' }, { scale: '1.12 .89' }, { scale: '.97 1.08' }, { scale: '1' }], 370);
    };
    document.addEventListener('melo-search', (e) => {
      if (buddy.dataset.scene !== e.detail) react(e.detail);
    });
    player?.addEventListener('player-phase', (e) => {
      react(['timeout', 'error'].includes(e.detail) ? 'lost' : e.detail);
    });
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) react('');
    });
  }
  if (home) {
    entry(home, mood, 'mood');
    playful(fox);
    // Let Melo peek toward the player's next pick, including keyboard navigation.
    const peek = (e) => {
      if (limitMotion()) return;
      const card = e.target.closest('[data-game-tile]');
      const head = fox.querySelector('.melo-head');
      if (!card) {
        head.style.rotate = '';
        return;
      }
      const rect = card.getBoundingClientRect();
      head.style.rotate = (rect.left + rect.width / 2 < innerWidth / 2 ? -9 : 9) + 'deg';
    };
    const resetPeek = () => {
      fox.querySelector('.melo-head').style.rotate = '';
    };
    motion.addEventListener('change', resetPeek);
    document.addEventListener('pointerover', peek);
    document.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse') resetPeek();
    });
    document.addEventListener('pointercancel', resetPeek);
    document.addEventListener('focusin', peek);
    window.addEventListener('pageshow', (e) => {
      if (e.persisted)
        animate(
          fox,
          [
            { rotate: '0deg' },
            { rotate: '-15deg', translate: '0 -7px' },
            { rotate: '12deg' },
            { rotate: '0deg' },
          ],
          560,
        );
    });
    let pullY;
    home.parentElement.addEventListener(
      'touchstart',
      (e) => {
        pullY = scrollY === 0 ? e.touches[0].clientY : null;
      },
      { passive: true },
    );
    home.parentElement.addEventListener(
      'touchmove',
      (e) => {
        if (pullY == null || lite()) return;
        const dy = Math.min(85, Math.max(0, e.touches[0].clientY - pullY));
        fox.style.scale = '1 ' + (1 + dy / 310);
      },
      { passive: true },
    );
    const release = () => {
      pullY = null;
      fox.style.scale = '';
    };
    window.addEventListener('touchend', release);
    window.addEventListener('touchcancel', release);
    const search = $('.site-game-search input');
    search.addEventListener('input', () => {
      if (!lite())
        fox
          .querySelector('.melo-eyes')
          .setAttribute('transform', 'translate(' + Math.min(3, search.value.length - 3) + ' -2)');
    });
    search.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Enter' && search.value.trim().toLowerCase() === 'melo') {
          e.preventDefault();
          e.stopImmediatePropagation();
          search.value = '';
          search.blur();
          open('catch');
        }
      },
      true,
    );
    animate(
      fox,
      [
        { rotate: '-14deg', translate: '0 5px' },
        { rotate: '8deg', translate: '0 -4px' },
        { rotate: '0deg', translate: '0 0' },
      ],
      620,
    );
    pet();
    motion.addEventListener('change', pet);

    document.addEventListener('melo-roll', () => {
      put('rolls', get('rolls', 0) + 1);
      tone(350);
      animate(fox, [
        { rotate: '0deg' },
        { rotate: '-20deg', translate: '0 -8px' },
        { rotate: '8deg' },
        { rotate: '0deg' },
      ]);
    });
    if (location.hash.startsWith('#mix=')) open('mix');
    if (location.hash === '#daily') open('daily');
    const count = () => {
      const tab = $('[data-mode="1"]');
      const n = get('favorites', []).length;
      if (tab) tab.dataset.count = n || '';
    };
    count();
    window.addEventListener('pageshow', count);
    window.addEventListener('storage', count);
    document.addEventListener('heart-change', () => queueMicrotask(count));
  }
  let clicks = 0;
  $('.site-header .brand')?.addEventListener('click', (e) => {
    if (
      !home ||
      scrollY > 0 ||
      location.hash ||
      e.metaKey ||
      e.ctrlKey ||
      !$('[data-mode="0"][aria-pressed=true]')
    )
      return;
    e.preventDefault();
    clearTimeout(timer);
    timer = setTimeout(() => (clicks = 0), 1700);
    if (++clicks === 5) {
      clicks = 0;
      if (!lite())
        for (let i = 0; i < 12; i++) {
          const candy = document.createElement('i');
          candy.className = 'candy-drop';
          candy.style.left = Math.random() * 95 + 'vw';
          candy.style.background = ['#ffdf5b', '#f95487', '#5bcef1', '#ae8cff'][i % 4];
          document.body.append(candy);
          candy.animate([{ transform: 'none' }, { transform: 'translateY(105dvh) rotate(520deg)' }], {
            duration: 700 + i * 50,
            delay: i * 35,
            easing: 'ease-in',
          }).onfinish = () => candy.remove();
        }
      animate(fox, [{ rotate: '0deg' }, { rotate: '360deg' }], 580);
      open('catch');
    }
  });
  document.addEventListener('heart-change', ({ detail: { button, added } }) => {
    tone(added ? 800 : 420);
    if (lite()) return;
    const tab = $('[data-mode="1"]'),
      end = tab?.getBoundingClientRect(),
      start = button.getBoundingClientRect();
    if (!added) {
      animate(button.querySelector('svg'), [{ scale: 1 }, { scale: 0.4, opacity: 0.25 }, { scale: 1 }], 260);
      return;
    }
    if (added && fox) {
      fox.classList.add('loved');
      setTimeout(() => fox.classList.remove('loved'), 900);
    }
    if (!end || end.top < 0 || end.left >= innerWidth || end.right < 0) return;
    for (const dx of [-18, 0, 18]) {
      const star = document.createElement('i');
      star.className = 'heart-spark';
      star.style.left = start.x + start.width / 2 + 'px';
      star.style.top = start.y + 'px';
      document.body.append(star);
      star.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'translate(' + dx + 'px,-28px) scale(.2)' },
        ],
        { duration: 410 },
      ).onfinish = () => star.remove();
    }
    const icon = button.querySelector('svg').cloneNode(true);
    icon.classList.add('heart-flight');
    document.body.append(icon);
    const x = start.x + start.width / 2 - 11,
      y = start.y + start.height / 2 - 11;
    const dx = Math.min(innerWidth - 27, end.x + 7) - x,
      dy = end.y + 8 - y;
    icon.style.left = x + 'px';
    icon.style.top = y + 'px';
    icon.animate(
      [
        { transform: 'none' },
        { transform: 'translate(' + dx * 0.45 + 'px,' + (dy * 0.6 - 54) + 'px) scale(1.4) rotate(-18deg)' },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.6)' },
      ],
      { duration: 460, easing: 'ease-in-out' },
    ).onfinish = () => {
      icon.remove();
      animate(tab, [{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], 250);
    };
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('.library-tools button,.quick-topics button,.club button')) tone(450);
  });
  // Measure the stable link, never its transformed child. Coalesce rapid pointer events.
  let frame, activeTile;
  function lightTile(tile, { clientX, clientY }) {
    if (activeTile !== tile) releaseTile();
    activeTile = tile;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const r = tile.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      const y = Math.min(1, Math.max(0, (clientY - r.top) / r.height));
      tile.style.setProperty('--pitch', (0.5 - y) * 13 + 'deg');
      tile.style.setProperty('--tilt', (x - 0.5) * 15 + 'deg');
      tile.style.setProperty('--spot', x * 100 + '%');
      tile.style.setProperty('--shine-y', y * 100 + '%');
      tile.classList.add('lit-tile');
    });
  }
  function releaseTile() {
    cancelAnimationFrame(frame);
    activeTile?.classList.remove('lit-tile');
    activeTile = null;
  }
  document.addEventListener('pointerout', (e) => {
    if (activeTile && !activeTile.contains(e.relatedTarget)) releaseTile();
  });
  document.addEventListener('pointercancel', releaseTile);
  window.addEventListener('blur', releaseTile);
  motion.addEventListener('change', releaseTile);
  document.addEventListener('pointerdown', (e) => {
    const tile = e.target.closest('[data-game-tile]');
    if (!tile || limitMotion() || e.button !== 0) return;
    if (e.pointerType !== 'mouse') lightTile(tile, e);
  });
  document.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') releaseTile();
  });
  let hold, held, x, y, preview;
  if (home)
    document.addEventListener('pointerover', (e) => {
      if (root.dataset.hat !== 'auto' || !fox || lite()) return;
      const card = e.target.closest('.collection-game');
      if (card) fox.dataset.genre = card.dataset.genre || '';
    });

  const cancel = () => {
    clearTimeout(hold);
    hold = undefined;
    if (preview) {
      stopPreview(preview);
      preview = null;
    }
  };
  document.addEventListener('pointerdown', (e) => {
    cancel();
    held = null;
    const tile = e.target.closest('.collection-game .tile-link');
    if (!tile || !home || e.button !== 0) return;
    x = e.clientX;
    y = e.clientY;
    hold = setTimeout(() => {
      held = tile;
      if (tile.dataset.preview && !lite()) {
        preview = tile;
        schedulePreview(tile);
      } else open('tile', tile.dataset.game);
    }, 430);
  });
  document.addEventListener(
    'pointermove',
    (e) => {
      if ((hold || preview) && Math.hypot(e.clientX - x, e.clientY - y) > 12) cancel();
      if (e.pointerType !== 'mouse' || limitMotion()) return;
      const tile = e.target.closest('[data-game-tile]');
      if (tile) lightTile(tile, e);
    },
    { passive: true },
  );
  document.addEventListener('pointerup', () => {
    if (preview) open('tile', preview.dataset.game);
    cancel();
  });
  document.addEventListener('pointercancel', cancel);
  document.addEventListener('contextmenu', (e) => {
    const a = e.target.closest('.collection-game .tile-link');
    if (home && a && e.pointerType !== 'mouse') e.preventDefault();
  });
  document.addEventListener(
    'click',
    (e) => {
      if (held?.contains(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        held = null;
      }
    },
    true,
  );
  document.addEventListener('keydown', (e) => {
    if (home && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) {
      const a = e.target.closest('.tile-link');
      if (a) {
        e.preventDefault();
        open('tile', a.dataset.game);
      }
    }
  });
  if (home && !lite() && matchMedia('(pointer:coarse)').matches) {
    const tile = $('.daily [data-preview]');
    if (
      tile &&
      navigator.connection?.type !== 'cellular' &&
      tile.dataset.preview.startsWith('/assets/previews/')
    ) {
      const watch = new IntersectionObserver(
        ([v]) => {
          if (!v.isIntersecting || v.intersectionRatio < 0.8) {
            stopPreview(tile);
            return;
          }
          if (!lite() && !document.querySelector('dialog[open]') && !activePreview && !document.hidden) {
            schedulePreview(tile);
            setTimeout(() => {
              stopPreview(tile);
              watch.disconnect();
            }, 3500);
          }
        },
        { threshold: 0.8 },
      );
      const start = () => setTimeout(() => watch.observe(tile), 1800);
      if (document.readyState === 'complete') start();
      else window.addEventListener('load', start, { once: true });
    }
  }
  if (!player) return;
  // Use a tiny sample of an already decoded local cover. No additional image request.
  const cover = $('.detail-launch-content img');
  function tint() {
    if (!cover.naturalWidth || !cover.src.startsWith(location.origin + '/')) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 16;
      const c = canvas.getContext('2d');
      c.drawImage(cover, 0, 0, 16, 16);
      const pixels = c.getImageData(0, 0, 16, 16).data;
      // Weight colourful pixels on each side so highlights and black outlines don't muddy the light.
      const sides = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ];
      for (let i = 0; i < pixels.length; i += 4) {
        const rgb = pixels.subarray(i, i + 3);
        const weight = pixels[i + 3] * (Math.max(...rgb) - Math.min(...rgb)) ** 2;
        const side = sides[i % 64 < 32 ? 0 : 1];
        rgb.forEach((v, j) => (side[j] += v * weight));
        side[3] += weight;
      }
      sides.forEach(([r, g, b, n], i) => {
        if (!n) return;
        const mean = (r + g + b) / (3 * n);
        const rgb = [r, g, b].map((v) => Math.round(mean + (v / n - mean) * 1.55));
        player.style.setProperty(i ? '--rim' : '--cover-tint', 'rgb(' + rgb.join(' ') + ')');
      });
    } catch {}
  }
  const launch = $('.detail-launch');
  if (launch) {
    const watch = new IntersectionObserver(([item]) => {
      launch.classList.toggle('illuminated', item.isIntersecting && !limitMotion());
    });
    watch.observe(launch);
  }
  if (cover?.complete) tint();
  else cover?.addEventListener('load', tint, { once: true });
  const id = player.dataset.game;
  entry($('.detail-info-title').parentNode, more, 'switch').classList.add('switch-game');
  entry($('.detail-help-drawer header').parentNode, more, 'switch');
  const title = $('.detail-bar-title strong');
  title.tabIndex = 0;
  title.role = 'button';
  title.title = more;
  title.ariaLabel = title.textContent + ' · ' + more;
  title.onclick = () => open('switch');
  title.onkeydown = (e) => {
    if (['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      open('switch');
    }
  };
  const hint = document.createElement('small');
  hint.className = 'orientation-hint';
  hint.textContent = player.dataset.orientation === 'portrait' ? portrait : wide;
  if (player.dataset.orientation) $('.detail-launch-content')?.append(hint);
  let since = 0,
    playing = false;
  function log(start) {
    const list = get('week', []).filter((item) => item.day > day() - 7);
    let row = list.find((item) => item.day === day() && item.id === id);
    if (!row) list.push((row = { id, day: day(), ms: 0, n: 0 }));
    if (start) {
      row.n++;
      if (new Date().getHours() < 5) put('night', true);
    }
    if (since) {
      const elapsed = Math.round(performance.now() - since);
      const midnight = new Date().setHours(0, 0, 0, 0);
      const prior = Math.max(0, elapsed - (Date.now() - midnight));
      row.ms += elapsed - prior;
      if (prior) {
        const yesterday = list.find((item) => item.day === day() - 1 && item.id === id);
        if (yesterday) yesterday.ms += prior;
      }
    }
    since = 0;
    put('week', list);
  }
  function pause() {
    if (since) log(false);
  }
  function resume() {
    if (playing && !document.hidden && !$('.club[open]') && !since) since = performance.now();
  }
  player.addEventListener('game-played', () => {
    log(true);
    const n = Object.keys(get('launches', {})).length;
    if ([1, 10, 20, 50, 100].includes(n) && get('launches', {})[id] === 1) {
      notice(award + ' · ' + n);
      tone(880);
    }
  });
  player.addEventListener('player-phase', (e) => {
    pause();
    playing = e.detail === 'ready';
    resume();
    if (e.detail === 'loading')
      player
        .querySelectorAll('.game-loader .melo-entry,.detail-partner-status .melo-entry')
        .forEach((n) => n.remove());
    if (['error', 'timeout'].includes(e.detail)) {
      const host = $('.detail-partner-status') || $('.game-loader');
      if (host && !host.querySelector('.melo-entry'))
        entry(host, navigator.onLine ? more : offline + ' · ' + more, 'switch');
    }
  });
  new MutationObserver(() => {
    if (!player.classList.contains('detail-is-playing')) {
      playing = false;
      clearInterval(heartbeat);
      pause();
    }
  }).observe(player, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()));
  // Bound the loss on a mobile tab eviction without running a timer in the background.
  let heartbeat;
  function syncTimer() {
    clearInterval(heartbeat);
    if (playing && !document.hidden && !$('.club[open]'))
      heartbeat = setInterval(() => {
        pause();
        resume();
      }, 15000);
  }
  ctx.pause = () => {
    pause();
    clearInterval(heartbeat);
  };
  ctx.resume = () => {
    resume();
    syncTimer();
  };
  player.addEventListener('player-phase', syncTimer);
  document.addEventListener('visibilitychange', syncTimer);
  window.addEventListener('pagehide', ctx.pause);
  window.addEventListener('pageshow', syncTimer);
  window.addEventListener('pageshow', resume);
})();
