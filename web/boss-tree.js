(function () {
  'use strict';

  var API = '/api/progress';
  var CACHE_PREFIX = 'shushmor-boss-tree-v2:';
  var GUEST_KEY = 'shushmor-boss-tree-guest';
  var BOSSES = [
    {
      level: 1,
      key: 'kikimora',
      rule: 'Топь: в начале вашего хода один ваш слуга теряет 1 атаку.',
      deckName: 'Топь и смерть',
      signature: [
        { id: 'tina', name: 'Тина' },
        { id: 'drowned', name: 'Утопленник' },
      ],
      name: 'Кикимора',
      title: 'Тина у порога',
      portrait: true,
      avatar: './art/avatars/boss-kikimora-avatar.webp',
      scene: './art/dialogue/boss-kikimora-dialogue.webp',
      desc: 'В Вязовке её не зовут по имени: назовёшь — услышит. Кикимора живёт под мостками, где вода не держит ни лодку, ни тело, и вяжет в узел вещи тех, кто уже перестал искать берег.',
      quote: 'Не зови огонь. В топи он тонет.'
    },
    {
      level: 2,
      key: 'bolotnik',
      rule: 'Плата за брод: каждое ваше заклинание стоит 1 здоровья героя.',
      deckName: 'Память и лёд',
      signature: [
        { id: 'brod', name: 'Плата за брод' },
        { id: 'pamyat', name: 'Память в корнях' },
      ],
      name: 'Болотник',
      title: 'Чёрная речка',
      avatar: './art/avatars/boss-bolotnik-avatar.webp',
      scene: './art/dialogue/boss-bolotnik-dialogue-wide.webp',
      desc: 'Чёрная речка течёт без берегов, и хозяин у брода один. За переправу Болотник берёт не монету, а воспоминание: что поярче — оставляет себе, что побледнее — отдаёт корням.',
      quote: 'Плата за брод — память.'
    },
    {
      level: 3,
      key: 'baba-yaga',
      rule: 'Три карты: Баба-Яга начинает бой с двумя лишними картами.',
      deckName: 'Карты и кости',
      signature: [
        { id: 'kostigla', name: 'Костяная игла' },
        { id: 'trikarty', name: 'Три карты' },
      ],
      name: 'Баба-Яга',
      title: 'Избушка на костях',
      portrait: true,
      avatar: './art/avatars/boss-baba-yaga-avatar.webp',
      scene: './art/dialogue/boss-baba-yaga-dialogue.webp',
      desc: 'Избушка стоит на курьих ногах там, где лес перестаёт быть лесом. Баба-Яга не гадает и не торопит: она раскладывает три карты и ждёт, пока гость сам назовёт цену ответа.',
      quote: 'Три карты за один ответ, охотник.'
    },
    {
      level: 4,
      key: 'koschei',
      rule: 'Игла в яйце: Кощей переживает первую смертельную атаку и призывает Иглу 0/8.',
      deckName: 'Камень и оберег',
      signature: [
        { id: 'igla', name: 'Игла в яйце' },
        { id: 'krug', name: 'Каменный круг' },
      ],
      name: 'Кощей Бессмертный',
      shortName: 'Кощей',
      title: 'Каменный круг',
      avatar: './art/avatars/boss-koschei-avatar.webp',
      scene: './art/dialogue/boss-koschei-dialogue-wide.webp',
      desc: 'В каменном круге нет эха — только дыхание Кощея. Смерть его упрятана в игле, игла — в яйце, яйцо — в утке; он давно привык, что до неё никто не доходит.',
      quote: 'Сломай тело — сердце спрятано глубже.'
    },
    {
      level: 5,
      key: 'ur',
      rule: 'Змеиный яд: в начале вашего хода герой получает 1 урона.',
      deckName: 'Яд и чешуя',
      signature: [
        { id: 'cheshuya', name: 'Чешуя Ура' },
        { id: 'ukus', name: 'Укус Ура' },
      ],
      name: 'УР!',
      title: 'Змеиное сердце',
      portrait: true,
      avatar: './art/avatars/boss-ur-avatar.webp',
      scene: './art/dialogue/boss-ur-dialogue.webp',
      desc: 'УР не спит под камнем. Он ждёт, когда вода станет тёплой от крови, и поднимает голову. В чешуе — имена тех, кто шёл за рассветом. Своё имя он оставил себе.',
      quote: 'Ты пришёл за рассветом. Рассвет — моя чешуя.'
    }
  ];

  var completedSets = { normal: new Set(), chthon: new Set() };
  var sentSets = { normal: new Set(), chthon: new Set() };
  var completed = completedSets.normal;
  var sent = sentSets.normal;
  var playerId = '';
  var detailLevel = null;
  var modal = null;
  var treeEl = null;
  var detailEl = null;
  var countEl = null;
  var statusEl = null;
  var lastFocus = null;
  var serverReady = false;
  var serverChthon = false;
  var serverChthonDone = false;
  var difficulty = (window.__shushmorDifficulty === 'chthon') ? 'chthon' : 'normal';
  function syncDifficulty() {
    var d = window.__shushmorDifficulty;
    if (d !== 'chthon' && d !== 'normal') {
      try { d = localStorage.getItem('shushmor-difficulty') === 'chthon' ? 'chthon' : 'normal'; } catch (_) { d = 'normal'; }
    }
    difficulty = (d === 'chthon') ? 'chthon' : 'normal';
    completed = completedSets[difficulty];
    sent = sentSets[difficulty];
    if (window.__shushmorDifficulty !== difficulty) window.__shushmorDifficulty = difficulty;
  }
  function setDifficulty(v) {
    if (typeof window.__shushmorSetDifficulty === 'function') window.__shushmorSetDifficulty(v);
    else if (typeof window.__setShushmorDifficulty === 'function') window.__setShushmorDifficulty(v);
    else window.__shushmorDifficulty = v === 'chthon' ? 'chthon' : 'normal';
    syncDifficulty();
    mergeProgress(readCache());
    render();
    requestProgress();
  }

  var hoverGuard = 0;

  function validLevel(n) {
    n = Number(n);
    return n >= 1 && n <= 5 ? n : null;
  }

  function cacheKey() {
    return CACHE_PREFIX + difficulty + ':' + playerId;
  }

  function readCache() {
    try {
      var v = JSON.parse(localStorage.getItem(cacheKey()) || '[]');
      return Array.isArray(v) ? v.map(validLevel).filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }

  function saveCache() {
    try {
      localStorage.setItem(cacheKey(), JSON.stringify(Array.from(completed).sort()));
    } catch (_) {}
  }

  function mergeProgress(levels) {
    if (!Array.isArray(levels)) return false;
    var changed = false;
    levels.forEach(function (level) {
      level = validLevel(level);
      if (level && !completed.has(level)) {
        completed.add(level);
        changed = true;
      }
    });
    if (changed) saveCache();
    return changed;
  }

  function vkUserId() {
    var id = null;
    try {
      var q = new URLSearchParams(location.search);
      id = q.get('vk_user_id');
      if (!id) {
        var h = new URLSearchParams(location.hash.replace(/^#/, ''));
        id = h.get('vk_user_id');
      }
    } catch (_) {}
    if (id && /^[0-9]+$/.test(id)) return id;
    var profile = window.__shushmorVkUser;
    return profile && Number.isInteger(profile.id) && profile.id > 0 ? String(profile.id) : null;
  }

  function guestId() {
    try {
      var id = localStorage.getItem(GUEST_KEY);
      if (!id) {
        id = 'g-' + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
        localStorage.setItem(GUEST_KEY, id);
      }
      return id;
    } catch (_) {
      return 'g-' + Date.now().toString(36);
    }
  }

  function vkProfile() { return window.__shushmorVkUser || null; }

  function currentAvatar() {
    var user = vkProfile();
    return user && (user.photo_200 || user.photo_100) || '';
  }

  function currentName() {
    var user = vkProfile();
    if (user) {
      var vkName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
      if (vkName) return vkName;
    }
    var note = document.querySelector('.menu__note');
    var m = note && note.textContent ? note.textContent.match(/Здравия,\s*([^·]+)/i) : null;
    if (m && m[1].trim()) return m[1].trim();
    return '';
  }

  function setupIdentity() {
    var vk = vkUserId();
    playerId = vk ? 'vk:' + vk : 'guest:' + guestId();
    mergeProgress(readCache());
  }

  function restoreLevel(data) {
    var stored = 0;
    try { stored = Number(sessionStorage.getItem('shushmor-level') || 0); } catch (_) {}
    if (stored >= 1 && stored <= 5) return;
    var done = difficulty === 'chthon' ? Number(data.chthonMax || 0) : Number(data.maxLevel || 0);
    var next = Math.max(1, Math.min(5, done + 1));
    try { sessionStorage.setItem('shushmor-level', String(next)); } catch (_) {}
    var tries = 0;
    (function apply() {
      var camp = window.__shushmorCampaign;
      if (camp && typeof camp.setLevel === 'function') {
        try { camp.setLevel(next); } catch (_) {}
        return;
      }
      if (tries++ < 24) setTimeout(apply, 250);
    })();
  }

  function requestProgress() {
    var diff = difficulty;
    var url = API + '?playerId=' + encodeURIComponent(playerId) + '&difficulty=' + diff;
    return fetch(url, { cache: 'no-store', credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok) throw new Error('progress ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (diff !== difficulty) return data;
        serverReady = true;
        if (data) {
          serverChthon = !!data.chthonUnlocked;
          serverChthonDone = !!data.chthonCompleted;
          restoreLevel(data);
        }
        if (data && Array.isArray(data.completed)) mergeProgress(data.completed);
        render();
        return data;
      })
      .catch(function () {
        if (diff !== difficulty) return null;
        serverReady = false;
        render();
        return null;
      });
  }

  var saveRetries = {};
  var noticeEl = null;
  function showSaveNotice(text) {
    if (!noticeEl) {
      noticeEl = document.createElement('div');
      noticeEl.id = 'bt-save-notice';
      noticeEl.setAttribute('role', 'status');
      document.body.appendChild(noticeEl);
    }
    noticeEl.textContent = text;
    noticeEl.classList.add('is-visible');
    clearTimeout(noticeEl._t);
    noticeEl._t = setTimeout(function () { noticeEl.classList.remove('is-visible'); }, 7000);
  }

  function sendCompletion(level) {
    var diff = difficulty;
    return fetch(API + '/complete', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: playerId, name: currentName(), avatarUrl: currentAvatar(), level: level, difficulty: diff })
    })
      .then(function (res) {
        if (!res.ok) {
          return res.json().catch(function () { return {}; }).then(function (body) {
            throw new Error((body && body.error) || ('complete ' + res.status));
          });
        }
        return res.json();
      })
      .then(function (data) {
        if (diff !== difficulty) return;
        serverReady = true;
        sent.delete(level);
        saveRetries[level] = 0;
        if (!completed.has(level)) {
          completed.add(level);
          saveCache();
        }
        if (data && Array.isArray(data.completed)) mergeProgress(data.completed);
        render();
      })
      .catch(function () {
        if (diff !== difficulty) return;
        sent.delete(level);
        serverReady = false;
        render();
        var tries = saveRetries[level] || 0;
        if (tries < 3) {
          saveRetries[level] = tries + 1;
          setTimeout(function () {
            if (difficulty === diff) markComplete(level);
          }, 4000 * (tries + 1));
          if (tries === 0) showSaveNotice('Сохраняем круг на сервере. Если связи нет, попробуем ещё раз.');
        } else {
          showSaveNotice('Круг не сохранён. Проверьте связь и откройте дерево боссов.');
        }
      });
  }

  function markComplete(level) {
    level = validLevel(level);
    if (!level || completed.has(level) || sent.has(level)) return;
    sent.add(level);
    sendCompletion(level);
  }

  function campaignLevel() {
    var api = window.__shushmorCampaign;
    var n = api && Number(api.level);
    if (!validLevel(n)) {
      try { n = Number(sessionStorage.getItem('shushmor-level') || 1); } catch (_) { n = 1; }
    }
    return validLevel(n) || 1;
  }

  function nextLevel() {
    for (var i = 1; i <= 5; i++) if (!completed.has(i)) return i;
    return 6;
  }

  function statusFor(level) {
    if (completed.has(level)) return { key: 'done', text: 'Круг пройден' };
    if (level === nextLevel()) return { key: 'current', text: 'Текущий круг' };
    return { key: 'ahead', text: 'Впереди' };
  }

  function nodeLabel(boss) {
    var status = statusFor(boss.level);
    return boss.name + ', ' + boss.title + ', ' + status.text;
  }

  function positionFor(level) {
    if (level === 1) return { x: '27%', y: '14%', side: 'left' };
    if (level === 2) return { x: '73%', y: '31%', side: 'right' };
    if (level === 3) return { x: '27%', y: '48%', side: 'left' };
    if (level === 4) return { x: '73%', y: '65%', side: 'right' };
    return { x: '50%', y: '85%', side: 'center' };
  }

  function createModal() {
    modal = document.createElement('div');
    modal.className = 'bt-modal';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="bt-veil" data-bt-close></div>' +
      '<section class="bt-panel" role="dialog" aria-modal="true" aria-labelledby="bt-title">' +
        '<header class="bt-head">' +
          '<p class="bt-eyebrow">ПУТЬ ОХОТНИКА</p>' +
          '<h2 class="bt-title" id="bt-title">Древо боссов</h2>' +
          '<p class="bt-sub">Пять кругов Шушмора. От первой топи до Змеиного сердца.</p>' +
          '<button class="bt-close" type="button" aria-label="Закрыть древо боссов" data-bt-close>✕</button>' +
        '</header>' +
        '<div class="bt-content">' +
          '<div class="bt-tree-wrap">' +
            '<svg class="bt-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
              '<path d="M50 0 C24 10 76 20 50 30 C24 40 76 50 50 60 C24 70 76 80 50 90 C40 96 46 99 50 100"/>' +
            '</svg>' +
            '<div class="bt-tree" data-bt-tree></div>' +
          '</div>' +
          '<aside class="bt-detail" aria-live="polite" aria-hidden="true">' +
            '<button class="bt-detail-close" type="button" aria-label="Закрыть описание">✕</button>' +
            '<div class="bt-detail-scene"><img alt=""><div class="bt-detail-scrim"></div><span class="bt-detail-check" aria-hidden="true">✓</span></div>' +
            '<div class="bt-detail-body">' +
              '<div class="bt-detail-kicker"><span class="bt-detail-level"></span><span class="bt-detail-status"></span></div>' +
              '<h3 class="bt-detail-name"></h3>' +
              '<p class="bt-detail-title"></p>' +
              '<p class="bt-detail-rule"></p>' +
              '<p class="bt-detail-desc"></p>' +
              '<blockquote class="bt-detail-quote"></blockquote>' +
              '<div class="bt-deck">' +
                '<div class="bt-deck-head"><span>Колода</span><b class="bt-deck-name"></b></div>' +
                '<div class="bt-deck-cards"></div>' +
              '</div>' +
            '</div>' +
          '</aside>' +
        '</div>' +
        '<footer class="bt-foot">' +
          '<span class="bt-count" data-bt-count></span>' +
          '<span class="bt-save" data-bt-save></span>' +
          '<button class="bt-diff" type="button" data-bt-diff hidden></button>' +
          '<button class="bt-fight" type="button" data-bt-fight hidden>Сразиться</button>' +
          '<p class="bt-fight-note" data-bt-fight-note hidden></p>' +
        '</footer>' +
      '</section>';
    document.body.appendChild(modal);
    treeEl = modal.querySelector('[data-bt-tree]');
    detailEl = modal.querySelector('.bt-detail');
    var sceneBox = detailEl.querySelector('.bt-detail-scene');
    var baseScene = sceneBox.querySelector('img');
    BOSSES.forEach(function (boss, index) {
      var img = index === 0 ? baseScene : document.createElement('img');
      img.alt = '';
      img.src = boss.scene;
      img.dataset.btScene = String(boss.level);
      if (index > 0) sceneBox.insertBefore(img, sceneBox.firstChild);
    });
    countEl = modal.querySelector('[data-bt-count]');
    statusEl = modal.querySelector('[data-bt-save]');
    var diffBtn = modal.querySelector('[data-bt-diff]');
    var fightBtn = modal.querySelector('[data-bt-fight]');
    if (diffBtn) diffBtn.addEventListener('click', function () {
      setDifficulty(difficulty === 'chthon' ? 'normal' : 'chthon');
    });
    if (fightBtn) fightBtn.addEventListener('click', function () {
      if (detailLevel == null) return;
      try { sessionStorage.setItem('shushmor-level', String(detailLevel)); } catch (_) {}
      if (window.__shushmorCampaign && typeof window.__shushmorCampaign.setLevel === 'function') window.__shushmorCampaign.setLevel(detailLevel);
      closeTree();
      setTimeout(function () {
        var startBtn = Array.prototype.find.call(document.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'Начать бой'; });
        if (startBtn) startBtn.click();
      }, 120);
    });
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-bt-close]')) closeTree();
      if (e.target.closest('.bt-detail-close')) hideDetail();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && !modal.hidden) closeTree();
    });
  }

  function renderNodes() {
    if (!treeEl) return;
    var next = nextLevel();
    treeEl.innerHTML = '';
    BOSSES.forEach(function (boss) {
      var pos = positionFor(boss.level);
      var state = statusFor(boss.level);
      var node = document.createElement('button');
      node.type = 'button';
      node.className = 'bt-node bt-node--' + pos.side +
        (completed.has(boss.level) ? ' is-complete' : '') +
        (boss.level === next ? ' is-current' : '') +
        (difficulty !== 'chthon' && boss.level > next ? ' is-locked' : '');
      node.style.setProperty('--x', pos.x);
      node.style.setProperty('--y', pos.y);
      node.dataset.btLevel = String(boss.level);
      node.setAttribute('aria-label', nodeLabel(boss));
      node.innerHTML =
        '<span class="bt-branch" aria-hidden="true"></span>' +
        '<span class="bt-avatar"><img alt="" src="' + boss.avatar + '" draggable="false"><span class="bt-check" aria-hidden="true">✓</span></span>' +
        '<span class="bt-label"><span class="bt-name"></span><span class="bt-node-title"></span></span>';
      node.querySelector('.bt-name').textContent = boss.shortName || boss.name;
      node.querySelector('.bt-node-title').textContent = boss.title;
      node.querySelector('.bt-check').title = 'Круг пройден';
      node.addEventListener('mouseenter', function () {
        if (performance.now() < hoverGuard) return;
        showDetail(boss.level);
      });
      node.addEventListener('focus', function () { showDetail(boss.level); });
      node.addEventListener('click', function () { showDetail(boss.level); });
      treeEl.appendChild(node);
    });
  }

  function showDetail(level, force) {
    level = validLevel(level);
    var boss = BOSSES[level - 1];
    if (!boss || !detailEl) return;
    if (!force && detailLevel === level && detailEl.classList.contains('is-open')) return;
    detailLevel = level;
    var state = statusFor(level);
    var sceneBox = detailEl.querySelector('.bt-detail-scene');
    sceneBox.classList.toggle('is-portrait', !!boss.portrait);
    Array.prototype.forEach.call(sceneBox.querySelectorAll('img'), function (img) {
      var active = Number(img.dataset.btScene) === level;
      img.classList.toggle('is-active', active);
      img.alt = active ? boss.name + ', ' + boss.title : '';
    });
    detailEl.querySelector('.bt-detail-level').textContent = 'КРУГ ' + level + ' ИЗ 5';
    detailEl.querySelector('.bt-detail-status').textContent = state.text;
    detailEl.querySelector('.bt-detail-name').textContent = boss.name;
    detailEl.querySelector('.bt-detail-title').textContent = boss.title;
    detailEl.querySelector('.bt-detail-rule').textContent = boss.rule ? 'Правило боя: ' + boss.rule : '';
    detailEl.querySelector('.bt-detail-desc').textContent = boss.desc;
    detailEl.querySelector('.bt-detail-quote').textContent = '«' + boss.quote + '»';
    detailEl.querySelector('.bt-deck-name').textContent = boss.deckName;
    var deckCards = detailEl.querySelector('.bt-deck-cards');
    while (deckCards.children.length < boss.signature.length) {
      var fig = document.createElement('figure');
      fig.className = 'bt-deck-card';
      fig.appendChild(document.createElement('img'));
      fig.appendChild(document.createElement('figcaption'));
      deckCards.appendChild(fig);
    }
    while (deckCards.children.length > boss.signature.length) {
      deckCards.removeChild(deckCards.lastElementChild);
    }
    boss.signature.forEach(function (card, index) {
      var fig = deckCards.children[index];
      var img = fig.querySelector('img');
      var src = './art/cards/' + card.id + '.webp';
      img.alt = '';
      if (img.getAttribute('src') !== src) img.src = src;
      fig.querySelector('figcaption').textContent = card.name;
    });
    detailEl.querySelector('.bt-detail-check').classList.toggle('is-visible', completed.has(level));
    var fb = modal && modal.querySelector('[data-bt-fight]');
    var note = modal && modal.querySelector('[data-bt-fight-note]');
    var replay = completed.has(level);
    if (fb) {
      var canFight = difficulty === 'chthon' || level === nextLevel() || completed.has(level);
      fb.hidden = !canFight;
      fb.textContent = replay ? 'Повторить круг' : 'Сразиться';
    }
    if (note) {
      note.hidden = !(fb && !fb.hidden);
      note.textContent = replay
        ? 'Повтор круга. Награда за победу выдаётся, но поход вернётся к этому кругу.'
        : 'Текущий круг похода. За победу — новая карта и реликвия.';
    }
    detailEl.dataset.status = state.key;
    detailEl.setAttribute('aria-hidden', 'false');
    detailEl.classList.add('is-open');
    treeEl.querySelectorAll('.bt-node').forEach(function (n) {
      n.classList.toggle('is-selected', Number(n.dataset.btLevel) === level);
    });
  }

  function hideDetail() {
    detailLevel = null;
    if (detailEl) {
      detailEl.classList.remove('is-open');
      detailEl.setAttribute('aria-hidden', 'true');
    }
    if (treeEl) treeEl.querySelectorAll('.bt-node').forEach(function (n) { n.classList.remove('is-selected'); });
  }

  function render() {
    if (!modal) return;
    renderNodes();
    var done = completed.size;
    if (countEl) {
      var countText = done >= 5 ? 'Путь пройден · 5 из 5' : 'Пройдено ' + done + ' из 5 кругов';
      if (serverChthonDone) countText += ' · Хтонь пройдена';
      countEl.textContent = countText;
    }
    if (statusEl) {
      if (!serverReady) statusEl.textContent = 'Локальные данные';
      else statusEl.textContent = 'Сохранено на сервере';
    }
    var diffBtnR = modal && modal.querySelector('[data-bt-diff]');
    if (diffBtnR) {
      var showDiff = completed.size >= 5 || difficulty === 'chthon' || serverChthon;
      diffBtnR.hidden = !showDiff;
      diffBtnR.textContent = difficulty === 'chthon' ? 'Сложность: Хтонь' : 'Сложность: Обычная';
    }
    if (detailLevel) showDetail(detailLevel, true);
  }

  function openTree() {
    syncDifficulty();
    setupIdentity();
    if (!modal) createModal();
    var narrow = window.matchMedia('(max-width: 760px)').matches;
    lastFocus = document.activeElement;
    hoverGuard = performance.now() + 420;
    modal.hidden = false;
    modal.classList.add('is-open');
    document.documentElement.classList.add('bt-no-scroll');
    render();
    if (narrow) hideDetail();
    else showDetail(nextLevel() <= 5 ? nextLevel() : 5);
    requestProgress();
    var focusTarget = narrow
      ? modal.querySelector('.bt-close')
      : (treeEl.querySelector('.bt-node.is-current') || treeEl.querySelector('.bt-node'));
    if (focusTarget) setTimeout(function () { focusTarget.focus({ preventScroll: true }); }, 40);
  }

  function closeTree() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    modal.hidden = true;
    hideDetail();
    document.documentElement.classList.remove('bt-no-scroll');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  }

  function addMenuButton() {
    var menu = document.querySelector('.menu');
    if (!menu || menu.querySelector('.bt-open-button')) return;
    var help = Array.prototype.find.call(menu.querySelectorAll('button'), function (b) {
      return b.textContent.trim() === 'Как играть';
    });
    if (!help) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--ghost bt-open-button';
    btn.textContent = 'Древо боссов';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.addEventListener('click', openTree);
    help.insertAdjacentElement('afterend', btn);
  }

  function preloadArt() {
    BOSSES.forEach(function (boss) {
      var scene = new Image();
      scene.src = boss.scene;
      boss.signature.forEach(function (card) {
        var art = new Image();
        art.src = './art/cards/' + card.id + '.webp';
      });
    });
  }

  function boot() {
    syncDifficulty();
    setupIdentity();
    requestProgress();
    preloadArt();
    window.addEventListener('shushmor:vk-profile', function (event) {
      var user = event && event.detail;
      if (!user || !Number.isInteger(user.id) || user.id <= 0) return;
      var nextId = 'vk:' + user.id;
      var changed = playerId !== nextId;
      if (changed) {
        playerId = nextId;
        mergeProgress(readCache());
      }
      var fullName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
      if (fullName) {
        fetch('/api/progress/profile', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId: playerId, name: fullName, avatarUrl: user.photo_200 || user.photo_100 || '' })
        }).catch(function () {}).then(function () { requestProgress(); });
      } else if (changed) requestProgress();
    });
    addMenuButton();
    new MutationObserver(addMenuButton).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('shushmor:combat', function (event) {
      var d = event && event.detail;
      if (!d) return;
      if (d.type === 'victory' && d.winner && d.winner !== 'player' && difficulty === 'chthon') {
        setTimeout(function () {
          if (window.confirm('Поражение на уровне «Хтонь». Вернуться на обычный уровень сложности?')) {
            setDifficulty('normal');
          }
        }, 400);
      }
      if (d.type === 'rewardAvailable') {
        var st = window.__shushmorGameState;
        if (st && st.winner && st.winner !== 'player') return;
        markComplete(campaignLevel());
        return;
      }
      if (d.type === 'victory' && d.winner === 'player') markComplete(campaignLevel());
    }, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
