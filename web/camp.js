(function () {
  'use strict';

  var API = '/api/economy';
  var GUEST_KEY = 'shushmor-boss-tree-guest';
  var VK_KEY = 'shushmor-vk-id';
  var NEW_CARDS = {
  "firebird": {
    "id": "firebird",
    "name": "Жар-птица",
    "cost": 5,
    "kind": "minion",
    "attack": 4,
    "health": 4,
    "keywords": [
      "charge"
    ],
    "rarity": "epic",
    "text": "Наскок.",
    "target": "none"
  },
  "livingwater": {
    "id": "livingwater",
    "name": "Живая вода",
    "cost": 3,
    "kind": "spell",
    "rarity": "rare",
    "text": "Восстановите 6 здоровья герою.",
    "target": "none",
    "spell": {
      "type": "healHero",
      "amount": 6
    }
  },
  "candle": {
    "id": "candle",
    "name": "Свеча-двойник",
    "cost": 4,
    "kind": "minion",
    "attack": 3,
    "health": 3,
    "keywords": [
      "divine"
    ],
    "rarity": "epic",
    "text": "Оберег.",
    "target": "none"
  },
  "mirror": {
    "id": "mirror",
    "name": "Зеркало судеб",
    "cost": 3,
    "kind": "spell",
    "rarity": "rare",
    "text": "Возьмите 2 карты.",
    "target": "none",
    "spell": {
      "type": "draw",
      "amount": 2
    }
  },
  "swamphost": {
    "id": "swamphost",
    "name": "Хозяин трясины",
    "cost": 6,
    "kind": "minion",
    "attack": 5,
    "health": 6,
    "keywords": [
      "taunt"
    ],
    "rarity": "epic",
    "text": "Оборона.",
    "target": "none"
  },
  "zarnitsa": {
    "id": "zarnitsa",
    "name": "Зарница",
    "cost": 2,
    "kind": "minion",
    "attack": 2,
    "health": 2,
    "rarity": "common",
    "text": "Наскок.",
    "target": "none",
    "keywords": [
      "charge"
    ]
  },
  "lesnoydozorny": {
    "id": "lesnoydozorny",
    "name": "Лесной дозорный",
    "cost": 2,
    "kind": "minion",
    "attack": 1,
    "health": 4,
    "rarity": "common",
    "text": "Провокация.",
    "target": "none",
    "keywords": [
      "taunt"
    ]
  },
  "rybakperekat": {
    "id": "rybakperekat",
    "name": "Рыбак на перекате",
    "cost": 3,
    "kind": "minion",
    "attack": 2,
    "health": 3,
    "rarity": "common",
    "text": "Заклятье: возьмите карту.",
    "target": "none",
    "keywords": [],
    "battlecry": {
      "type": "draw",
      "amount": 1
    }
  },
  "lunapryakha": {
    "id": "lunapryakha",
    "name": "Лунная пряха",
    "cost": 3,
    "kind": "minion",
    "attack": 2,
    "health": 4,
    "rarity": "rare",
    "text": "Заклятье: заморозьте вражеского слугу.",
    "target": "enemyMinion",
    "keywords": [],
    "battlecry": {
      "type": "freeze"
    }
  },
  "zmeyosemen": {
    "id": "zmeyosemen",
    "name": "Змеиное семя",
    "cost": 1,
    "kind": "spell",
    "attack": 0,
    "health": 0,
    "rarity": "common",
    "text": "Нанесите 2 урона слуге.",
    "target": "enemyMinion",
    "keywords": [],
    "spell": {
      "type": "damage",
      "amount": 2
    }
  },
  "toplyak": {
    "id": "toplyak",
    "name": "Топляк",
    "cost": 4,
    "kind": "minion",
    "attack": 3,
    "health": 5,
    "rarity": "common",
    "text": "Провокация.",
    "target": "none",
    "keywords": [
      "taunt"
    ]
  },
  "chugunnyvedun": {
    "id": "chugunnyvedun",
    "name": "Чугунный ведун",
    "cost": 4,
    "kind": "minion",
    "attack": 4,
    "health": 4,
    "rarity": "rare",
    "text": "Заклятье: дайте своему слуге +0/+2 и Оборону.",
    "target": "friendlyMinion",
    "keywords": [],
    "battlecry": {
      "type": "buffTaunt",
      "attack": 0,
      "health": 2
    }
  },
  "rusalkakolokol": {
    "id": "rusalkakolokol",
    "name": "Русалка-колокольчик",
    "cost": 3,
    "kind": "minion",
    "attack": 2,
    "health": 3,
    "rarity": "rare",
    "text": "Заклятье: восстановите герою 2 здоровья.",
    "target": "none",
    "keywords": [],
    "battlecry": {
      "type": "healHero",
      "amount": 2
    }
  },
  "morokobor": {
    "id": "morokobor",
    "name": "Морокобор",
    "cost": 4,
    "kind": "minion",
    "attack": 3,
    "health": 4,
    "rarity": "rare",
    "text": "Божественный щит.",
    "target": "none",
    "keywords": [
      "divine"
    ]
  },
  "bereginya": {
    "id": "bereginya",
    "name": "Берегиня",
    "cost": 5,
    "kind": "minion",
    "attack": 3,
    "health": 6,
    "rarity": "epic",
    "text": "Заклятье: восстановите 1 здоровье всем своим слугам.",
    "target": "none",
    "keywords": [],
    "battlecry": {
      "type": "healAllFriendlyMinions",
      "amount": 1
    }
  },
  "volkdruzhinnik": {
    "id": "volkdruzhinnik",
    "name": "Волк-дружинник",
    "cost": 3,
    "kind": "minion",
    "attack": 3,
    "health": 2,
    "rarity": "common",
    "text": "Рывок.",
    "target": "none",
    "keywords": [
      "charge"
    ]
  },
  "vetrogon": {
    "id": "vetrogon",
    "name": "Ветрогон",
    "cost": 2,
    "kind": "minion",
    "attack": 2,
    "health": 1,
    "rarity": "common",
    "text": "Заклятье: возьмите карту.",
    "target": "none",
    "keywords": [],
    "battlecry": {
      "type": "draw",
      "amount": 1
    }
  },
  "kolodeznik": {
    "id": "kolodeznik",
    "name": "Колодезник",
    "cost": 4,
    "kind": "minion",
    "attack": 2,
    "health": 5,
    "rarity": "rare",
    "text": "Заклятье: нанесите 1 урон вражескому слуге и восстановите герою 1 здоровье.",
    "target": "enemyMinion",
    "keywords": [],
    "battlecry": {
      "type": "drain",
      "amount": 1
    }
  },
  "klenovik": {
    "id": "klenovik",
    "name": "Кленовик",
    "cost": 3,
    "kind": "minion",
    "attack": 2,
    "health": 4,
    "rarity": "common",
    "text": "Заклятье: дайте своему слуге +1/+1 и Оборону.",
    "target": "friendlyMinion",
    "keywords": [],
    "battlecry": {
      "type": "buffTaunt",
      "attack": 1,
      "health": 1
    }
  },
  "sokolperuna": {
    "id": "sokolperuna",
    "name": "Сокол Перуна",
    "cost": 5,
    "kind": "minion",
    "attack": 4,
    "health": 4,
    "rarity": "rare",
    "text": "Рывок.",
    "target": "none",
    "keywords": [
      "charge"
    ]
  },
  "krovyanyzmey": {
    "id": "krovyanyzmey",
    "name": "Кровяной змей",
    "cost": 5,
    "kind": "spell",
    "attack": 0,
    "health": 0,
    "rarity": "epic",
    "text": "Заклятье: нанесите 2 урона слуге и восстановите герою 2 здоровья.",
    "target": "anyMinion",
    "keywords": [],
    "spell": {
      "type": "drain",
      "amount": 2
    }
  },
  "smorodinka": {
    "id": "smorodinka",
    "name": "Смородинка",
    "cost": 1,
    "kind": "minion",
    "attack": 1,
    "health": 2,
    "rarity": "common",
    "text": "Заклятье: восстановите герою 1 здоровье.",
    "target": "none",
    "keywords": [],
    "battlecry": {
      "type": "healHero",
      "amount": 1
    }
  },
  "letnica": {
    "id": "letnica",
    "name": "Летница",
    "cost": 4,
    "kind": "minion",
    "attack": 3,
    "health": 3,
    "rarity": "rare",
    "text": "Заклятье: примените случайное заклинание.",
    "target": "none",
    "keywords": [],
    "battlecry": {
      "type": "randomSpell"
    }
  },
  "chernayamater": {
    "id": "chernayamater",
    "name": "Чёрная мать",
    "cost": 6,
    "kind": "minion",
    "attack": 4,
    "health": 7,
    "rarity": "epic",
    "text": "Заклятье: нанесите 1 урон всем вражеским слугам.",
    "target": "none",
    "keywords": [],
    "battlecry": {
      "type": "damageAllEnemyMinions",
      "amount": 1
    }
  },
  "perepoloh": {
    "id": "perepoloh",
    "name": "Переполох",
    "cost": 2,
    "kind": "spell",
    "attack": 0,
    "health": 0,
    "rarity": "common",
    "text": "Верните выбранного вражеского слугу в руку владельца.",
    "target": "enemyMinion",
    "keywords": [],
    "spell": {
      "type": "returnToHand"
    }
  },
  "raskatperuna": {
    "id": "raskatperuna",
    "name": "Раскат Перуна",
    "cost": 6,
    "kind": "spell",
    "attack": 0,
    "health": 0,
    "rarity": "epic",
    "text": "Нанесите 2 урона всем вражеским слугам.",
    "target": "none",
    "keywords": [],
    "spell": {
      "type": "damageAllEnemyMinions",
      "amount": 2
    }
  },
  "zovkolodtsa": {
    "id": "zovkolodtsa",
    "name": "Зов колодца",
    "cost": 3,
    "kind": "spell",
    "attack": 0,
    "health": 0,
    "rarity": "rare",
    "text": "Возьмите 2 карты.",
    "target": "none",
    "keywords": [],
    "spell": {
      "type": "draw",
      "amount": 2
    }
  },
  "pelenadomovogo": {
    "id": "pelenadomovogo",
    "name": "Пелена домового",
    "cost": 2,
    "kind": "spell",
    "attack": 0,
    "health": 0,
    "rarity": "rare",
    "text": "Заморозьте выбранного вражеского слугу.",
    "target": "enemyMinion",
    "keywords": [],
    "spell": {
      "type": "freeze"
    }
  },
  "solnechnydvor": {
    "id": "solnechnydvor",
    "name": "Солнечный двор",
    "cost": 5,
    "kind": "minion",
    "attack": 3,
    "health": 6,
    "rarity": "epic",
    "text": "Заклятье: восстановите 2 здоровья всем своим слугам.",
    "target": "none",
    "keywords": [],
    "battlecry": {
      "type": "healAllFriendlyMinions",
      "amount": 2
    }
  },
  "ognennyobrok": {
    "id": "ognennyobrok",
    "name": "Огненный оброк",
    "cost": 4,
    "kind": "spell",
    "attack": 0,
    "health": 0,
    "rarity": "rare",
    "text": "Нанесите вражескому герою 4 урона.",
    "target": "none",
    "keywords": [],
    "spell": {
      "type": "damageEnemyHero",
      "amount": 4
    }
  }
};
  var FALLBACK_SHOP = [
    { id: 'firebird', price: 120 },
    { id: 'livingwater', price: 90 },
    { id: 'candle', price: 130 },
    { id: 'mirror', price: 150 },
    { id: 'swamphost', price: 180 }
  ];
  var RARITY = {
    common: 'Обычная',
    rare: 'Редкая',
    epic: 'Эпическая',
    legend: 'Легендарная'
  };
  var state = {
    data: null,
    deck: [],
    deckReady: false,
    tab: 'quests',
    filter: 'all',
    busy: false,
    loading: false,
    error: '',
    status: ''
  };
  var modal = null;
  var lastFocus = null;
  var resetTicker = 0;
  var questTimers = {};
  var questPending = {};
  var profilePromise = null;
  var profilePromiseIdentity = null;
  var loadedIdentity = null;

  function rememberVk(id) {
    if (!id || !/^[0-9]+$/.test(id)) return;
    try { sessionStorage.setItem(VK_KEY, JSON.stringify({ id: id, ts: Date.now() })); } catch (_) {}
  }

  function storedVk() {
    try {
      var raw = sessionStorage.getItem(VK_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !data.id || !/^[0-9]+$/.test(String(data.id))) return null;
      if (Date.now() - Number(data.ts || 0) > 12 * 60 * 60 * 1000) return null;
      return String(data.id);
    } catch (_) { return null; }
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
    if (id && /^[0-9]+$/.test(id)) { rememberVk(id); return id; }
    var profile = window.__shushmorVkUser;
    if (profile && Number.isInteger(profile.id) && profile.id > 0) { rememberVk(String(profile.id)); return String(profile.id); }
    return storedVk();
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

  function playerId() {
    var vk = vkUserId();
    if (vk) return 'vk:' + vk;
    try { var q = new URLSearchParams(location.search); var h = new URLSearchParams(location.hash.replace(/^#/, '')); if (q.has('vk_app_id') || q.has('vk_user_id') || h.has('vk_app_id') || h.has('vk_user_id')) return null; } catch (_) {}
    return 'guest:' + guestId();
  }

  window.__shushmorCampPlayerId = playerId;

  function catalog() {
    var cards = window.__shushmorCards;
    if (cards && typeof cards === 'object') return cards;
    return {};
  }

  function registerNewCards() {
    var cards = window.__shushmorCards;
    if (!cards || typeof cards !== 'object') return false;
    Object.keys(NEW_CARDS).forEach(function (id) {
      if (!cards[id]) cards[id] = NEW_CARDS[id];
    });
    return true;
  }

  function cardArt(id) {
    return './art/cards/' + id + '.webp?v=20261209-unique25';
  }

  function fetchProfile() {
    var identity = playerId();
    if (!identity) return Promise.reject(new Error('vk_identity_pending'));
    if (profilePromise && profilePromiseIdentity === identity) return profilePromise;
    profilePromiseIdentity = identity;
    var request = fetch(API + '?playerId=' + encodeURIComponent(identity), {
      cache: 'no-store', credentials: 'same-origin'
    }).then(function (res) {
      if (!res.ok) throw new Error('profile ' + res.status);
      return res.json();
    }).then(function (data) {
      if (identity !== playerId()) return null;
      if (data.playerId !== identity || !Array.isArray(data.deck) || data.deck.length !== 30) throw new Error('invalid_profile');
      loadedIdentity = identity;
      var note = document.getElementById('camp-deck-loading-status');
      if (note) note.remove();
      applyData(data, { resetDeck: !state.deckReady });
      return data;
    }).catch(function (error) {
      if (identity === playerId()) {
        state.error = 'Сервер недоступен. Проверьте связь и попробуйте снова.';
        if (modal && !modal.hidden) render();
      }
      throw error;
    }).finally(function () {
      if (profilePromise === request) { profilePromise = null; profilePromiseIdentity = null; }
    });
    profilePromise = request;
    return request;
  }

  function post(path, body) {
    var identity = playerId();
    if (!identity || loadedIdentity !== identity) return Promise.reject(new Error('profile_not_ready'));
    return fetch(API + path, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ playerId: identity }, body))
    }).then(function (res) {
      return res.json().catch(function () {
        return {};
      }).then(function (data) {
        if (identity !== playerId()) throw new Error('identity_changed');
        if (!res.ok || data.error) {
          var error = new Error(data.error || 'request ' + res.status);
          error.code = data.error || 'request_' + res.status;
          throw error;
        }
        return data;
      });
    });
  }

  function achievementToast(item) {
    var host = document.getElementById('ach-toast');
    if (!host) {
      host = document.createElement('div');
      host.id = 'ach-toast';
      host.setAttribute('role', 'status');
      document.body.appendChild(host);
    }
    var card = document.createElement('div');
    card.className = 'ach-toast__item';
    var img = document.createElement('img');
    img.src = './art/achievements/' + encodeURIComponent(item.icon) + '.webp';
    img.alt = '';
    var copy = document.createElement('div');
    var kicker = document.createElement('span');
    kicker.textContent = 'Новое звание';
    var title = document.createElement('strong');
    title.textContent = item.title;
    var points = document.createElement('em');
    points.textContent = '+' + item.points + ' очков';
    copy.appendChild(kicker);
    copy.appendChild(title);
    copy.appendChild(points);
    card.appendChild(img);
    card.appendChild(copy);
    host.appendChild(card);
    setTimeout(function () { card.classList.add('is-out'); }, 4200);
    setTimeout(function () { if (card.parentNode) card.parentNode.removeChild(card); }, 4800);
  }

  function watchAchievements(data) {
    if (!Array.isArray(data.achievements)) return;
    var unlocked = data.achievements.filter(function (item) { return item.unlocked; });
    if (!state.achSeen) {
      state.achSeen = {};
      unlocked.forEach(function (item) { state.achSeen[item.id] = true; });
      return;
    }
    unlocked.forEach(function (item) {
      if (state.achSeen[item.id]) return;
      state.achSeen[item.id] = true;
      achievementToast(item);
    });
  }

  function applyData(data, options) {
    if (!data || typeof data !== 'object') return;
    try { window.__shushmorServerRun = data.run || null; } catch (_) {}
    watchAchievements(data);
    state.data = data;
    state.error = '';
    if (!state.deckReady || (options && options.resetDeck)) {
      state.deck = Array.isArray(data.deck) ? data.deck.slice(0, 30) : [];
      state.deckReady = true;
      setActiveDeck(state.deck);
    }
    updateBadge();
    if (modal && !modal.hidden) render();
  }

  function setActiveDeck(deck) {
    if (!Array.isArray(deck) || deck.length !== 30) return;
    window.__shushmorActiveDeck = deck.slice();
  }

  function updateBadge() {
    var badge = document.querySelector('.camp-open__points');
    if (!badge) return;
    badge.textContent = state.data ? String(state.data.points) : '—';
    badge.title = state.data ? 'Очки охотника' : 'Очки загрузятся';
  }

  function makeMenuButton() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--ghost camp-open-button';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.innerHTML = '<img class="camp-open__icon" src="./art/ui/camp-icon.webp" alt="" draggable="false"><span class="camp-open__label">Лагерь охотника</span>';
    btn.addEventListener('click', function () {
      open('quests');
    });
    return btn;
  }

  function addMenuButton() {
    var menu = document.querySelector('.menu');
    if (!menu || menu.querySelector('.camp-open-button')) return;
    var anchor = menu.querySelector('.bt-open-button');
    if (!anchor) {
      anchor = Array.prototype.find.call(menu.querySelectorAll('button'), function (b) {
        return b.textContent.indexOf('Древо боссов') !== -1;
      });
    }
    if (!anchor) return;
    anchor.insertAdjacentElement('afterend', makeMenuButton());
    updateBadge();
  }

  function tabButton(id, label) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'camp-tab';
    btn.dataset.tab = id;
    btn.innerHTML = '<span class="camp-tab__label"></span><span class="camp-tab__dot" aria-hidden="true"></span>';
    btn.querySelector('.camp-tab__label').textContent = label;
    btn.setAttribute('role', 'tab');
    btn.addEventListener('click', function () {
      state.tab = id;
      render();
    });
    return btn;
  }

  function buildModal() {
    if (modal) return;
    modal = document.createElement('div');
    modal.className = 'camp-modal';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="camp-veil" data-camp-close></div>' +
      '<section class="camp-panel" role="dialog" aria-modal="true" aria-labelledby="camp-title">' +
        '<header class="camp-head">' +
          '<span class="camp-head__mark" aria-hidden="true"><span class="camp-head__sigil"></span></span>' +
          '<div class="camp-head__copy">' +
            '<p class="camp-kicker">ПРИВАЛ ОХОТНИКА</p>' +
            '<h2 id="camp-title">Лагерь</h2>' +
            '<p class="camp-sub">Задания, добыча и снаряжение колоды.</p>' +
          '</div>' +
          '<div class="camp-wallet" aria-label="Очки охотника">' +
            '<span class="camp-wallet__coin" aria-hidden="true"></span>' +
            '<span class="camp-wallet__label">Очки охотника</span>' +
            '<strong class="camp-wallet__value">0</strong>' +
          '</div>' +
          '<button class="camp-close" type="button" aria-label="Закрыть лагерь"></button>' +
        '</header>' +
        '<nav class="camp-tabs" role="tablist" aria-label="Разделы лагеря"></nav>' +
        '<div class="camp-body">' +
          '<section class="camp-view" data-camp-view="quests"></section>' +
          '<section class="camp-view" data-camp-view="shop"></section>' +
          '<section class="camp-view" data-camp-view="deck"></section>' +
          '<section class="camp-view" data-camp-view="achievements"></section>' +
        '</div>' +
        '<footer class="camp-foot"><span class="camp-status" aria-live="polite"></span></footer>' +
      '</section>';
    document.body.appendChild(modal);

    var tabs = modal.querySelector('.camp-tabs');
    tabs.appendChild(tabButton('quests', 'Задания'));
    tabs.appendChild(tabButton('shop', 'Магазин'));
    tabs.appendChild(tabButton('deck', 'Колода'));
    tabs.appendChild(tabButton('achievements', 'Достижения'));
    modal.querySelector('.camp-close').addEventListener('click', close);
    modal.querySelector('[data-camp-close]').addEventListener('click', close);
    document.addEventListener('keydown', onKeydown);
  }

  function claimable() {
    if (!state.data) return false;
    var quests = state.data.quests || [];
    var weekly = state.data.weekly;
    return quests.some(function (q) { return q.complete && !q.claimed; }) ||
      !!(weekly && weekly.complete && !weekly.claimed);
  }

  function render() {
    if (!modal) return;
    var value = modal.querySelector('.camp-wallet__value');
    if (value) value.textContent = state.data ? String(state.data.points) : '—';
    var dot = claimable();
    Array.prototype.forEach.call(modal.querySelectorAll('.camp-tab'), function (tab) {
      var active = tab.dataset.tab === state.tab;
      tab.classList.toggle('is-active', active);
      tab.classList.toggle('has-dot', !active && tab.dataset.tab === 'quests' && dot);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    Array.prototype.forEach.call(modal.querySelectorAll('[data-camp-view]'), function (view) {
      view.hidden = view.dataset.campView !== state.tab;
      view.classList.toggle('is-active', view.dataset.campView === state.tab);
    });
    if (state.tab === 'quests') renderQuests();
    if (state.tab === 'shop') renderShop();
    if (state.tab === 'deck') renderDeck();
    if (state.tab === 'achievements') renderAchievements();
    var status = modal.querySelector('.camp-status');
    if (status) status.textContent = state.status || state.error || '';
    modal.classList.toggle('is-busy', state.busy);
  }

  function emptyLine(text) {
    var p = document.createElement('p');
    p.className = 'camp-empty';
    p.textContent = text;
    return p;
  }

  function coin(className) {
    return '<span class="camp-coin' + (className ? ' ' + className : '') + '" aria-hidden="true"></span>';
  }

  function rarityOf(card) {
    return card && card.rarity ? card.rarity : 'common';
  }

  function rarityName(card) {
    return RARITY[rarityOf(card)] || 'Карта';
  }

  function cardKind(card) {
    return card && card.kind === 'spell' ? 'Заклинание' : 'Слуга';
  }

  function plural(n, one, few, many) {
    var m10 = n % 10;
    var m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  }

  function manaLabel(cost) {
    var n = Number(cost) || 0;
    return n + ' ' + plural(n, 'мана', 'маны', 'маны');
  }

  function resetText() {
    var now = new Date();
    var next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
    var ms = Math.max(0, next - now.getTime());
    var h = Math.floor(ms / 3600000);
    var m = Math.floor((ms % 3600000) / 60000);
    if (h <= 0) return m + ' мин';
    return h + ' ч ' + m + ' мин';
  }

  function startResetTicker() {
    stopResetTicker();
    resetTicker = setInterval(function () {
      if (!modal) return;
      Array.prototype.forEach.call(modal.querySelectorAll('[data-camp-reset]'), function (node) {
        node.textContent = resetText();
      });
    }, 30000);
  }

  function stopResetTicker() {
    if (resetTicker) clearInterval(resetTicker);
    resetTicker = 0;
  }

  function questIcon(event) {
    var map = { win: 'win', play: 'play', spell: 'spell', kill: 'kill', flawless: 'flawless', fast: 'fast', chthonwin: 'chthon' };
    return './art/quests/' + (map[event] || 'win') + '.webp';
  }

  function questCard(quest, weekly) {
    var item = document.createElement('article');
    item.className = 'camp-quest' + (weekly ? ' camp-quest--weekly' : '') +
      (quest.claimed ? ' is-claimed' : '') +
      (quest.complete && !quest.claimed ? ' is-ready' : '');
    var pct = Math.max(0, Math.min(100, Math.round((quest.progress / quest.target) * 100)));

    var top = document.createElement('div');
    top.className = 'camp-quest__top';
    var medal = document.createElement('span');
    medal.className = 'camp-quest__medal';
    var icon = document.createElement('img');
    icon.src = weekly ? './art/quests/weekly.webp' : questIcon(quest.icon || quest.event);
    icon.alt = '';
    icon.loading = 'lazy';
    medal.appendChild(icon);
    var copy = document.createElement('div');
    copy.className = 'camp-quest__copy';
    var title = document.createElement('h3');
    title.textContent = quest.title;
    var text = document.createElement('p');
    text.textContent = quest.text;
    copy.appendChild(title);
    copy.appendChild(text);
    var reward = document.createElement('span');
    reward.className = 'camp-reward';
    reward.innerHTML = coin() + '<b>+' + quest.reward + '</b><i>очков</i>';
    top.appendChild(medal);
    top.appendChild(copy);
    top.appendChild(reward);
    item.appendChild(top);

    var bar = document.createElement('div');
    bar.className = 'camp-quest__bar';
    var track = document.createElement('div');
    track.className = 'camp-progress';
    var fill = document.createElement('span');
    fill.style.width = pct + '%';
    track.appendChild(fill);
    var percent = document.createElement('span');
    percent.className = 'camp-quest__pct';
    percent.textContent = pct + '%';
    bar.appendChild(track);
    bar.appendChild(percent);
    item.appendChild(bar);

    var foot = document.createElement('div');
    foot.className = 'camp-quest__foot';
    var count = document.createElement('span');
    count.className = 'camp-quest__count';
    count.innerHTML = '<b>' + quest.progress + '</b> / ' + quest.target;
    var action = document.createElement('button');
    action.type = 'button';
    action.className = 'camp-action camp-action--claim';
    if (quest.claimed) {
      action.textContent = 'Получено';
      action.disabled = true;
    } else if (quest.complete) {
      action.textContent = 'Забрать ' + quest.reward;
      action.disabled = state.busy;
      action.addEventListener('click', function () {
        claimQuest(quest);
      });
    } else {
      action.textContent = 'В процессе';
      action.disabled = true;
    }
    foot.appendChild(count);
    foot.appendChild(action);
    item.appendChild(foot);
    return item;
  }

  function sectionTitle(text) {
    var h = document.createElement('h3');
    h.className = 'camp-section-title';
    h.textContent = text;
    return h;
  }

  function renderQuests() {
    var view = modal.querySelector('[data-camp-view="quests"]');
    view.innerHTML = '';
    if (!state.data) {
      view.appendChild(emptyLine(state.error || 'Загружаем задания…'));
      return;
    }
    var quests = state.data.quests || [];
    var weekly = state.data.weekly;
    var claimed = quests.filter(function (q) { return q.claimed; }).length;
    if (weekly && weekly.claimed) claimed += 1;
    var total = quests.length + (weekly ? 1 : 0);
    var ready = quests.filter(function (q) { return q.complete && !q.claimed; }).length;
    if (weekly && weekly.complete && !weekly.claimed) ready += 1;

    var intro = document.createElement('p');
    intro.className = 'camp-view__intro';
    intro.textContent = 'Три задания обновляются каждый день. Недельный обет ждёт семь побед. Заберите награду, когда полоса заполнится.';
    view.appendChild(intro);

    var summary = document.createElement('div');
    summary.className = 'camp-quest-summary';
    summary.innerHTML =
      '<span class="camp-reset">Сброс через <b data-camp-reset>' + resetText() + '</b></span>' +
      '<span class="camp-quest-summary__done">Награды получены: <b>' + claimed + '</b> из ' + total +
      (ready ? ' · Готово к награде: <b>' + ready + '</b>' : '') + '</span>';
    view.appendChild(summary);

    if (weekly) {
      view.appendChild(sectionTitle('Обет недели'));
      view.appendChild(questCard(weekly, true));
    }

    view.appendChild(sectionTitle('Задания дня'));
    var list = document.createElement('div');
    list.className = 'camp-quest-list';
    quests.forEach(function (quest) {
      list.appendChild(questCard(quest, false));
    });
    if (!quests.length) list.appendChild(emptyLine('На сегодня заданий нет.'));
    view.appendChild(list);
  }

  function claimQuest(quest) {
    if (state.busy) return;
    state.busy = true;
    state.status = 'Забираем награду…';
    render();
    post('/claim', { questId: quest.id })
      .then(function (data) {
        state.status = 'Награда получена: +' + quest.reward + ' очков.';
        applyData(data);
      })
      .catch(function (error) {
        state.status = errorApi(error, 'Не удалось забрать награду.');
      })
      .finally(function () {
        state.busy = false;
        render();
      });
  }

  function renderAchievements() {
    var view = modal.querySelector('[data-camp-view="achievements"]');
    view.innerHTML = '';
    if (!state.data) {
      view.appendChild(emptyLine(state.error || 'Загружаем звания…'));
      return;
    }
    var list = state.data.achievements || [];
    var unlocked = list.filter(function (item) { return item.unlocked; }).length;
    var intro = document.createElement('p');
    intro.className = 'camp-view__intro';
    intro.textContent = 'Достижения открываются за подвиги в походе. Открыто ' + unlocked + ' из ' + list.length + '.';
    view.appendChild(intro);
    var grid = document.createElement('div');
    grid.className = 'camp-achievements';
    list.forEach(function (item) {
      var card = document.createElement('article');
      card.className = 'camp-ach' + (item.unlocked ? ' is-unlocked' : ' is-locked');
      card.innerHTML =
        '<img class="camp-ach__icon" alt="" loading="lazy">' +
        '<div class="camp-ach__body"><h3></h3><p></p><span class="camp-ach__points"></span></div>';
      card.querySelector('img').src = './art/achievements/' + encodeURIComponent(item.icon) + '.webp';
      card.querySelector('h3').textContent = item.title;
      card.querySelector('p').textContent = item.text;
      card.querySelector('.camp-ach__points').textContent = item.unlocked ? 'Открыто · +' + item.points : '+' + item.points + ' очков';
      grid.appendChild(card);
    });
    view.appendChild(grid);
  }

  function renderShop() {
    var view = modal.querySelector('[data-camp-view="shop"]');
    view.innerHTML = '';
    if (!state.data) {
      view.appendChild(emptyLine(state.error || 'Загружаем магазин…'));
      return;
    }
    var intro = document.createElement('p');
    intro.className = 'camp-view__intro';
    intro.textContent = 'Новые карты сказок, мистики и Шушмора. Купленная карта попадает в рюкзак.';
    view.appendChild(intro);

    var grid = document.createElement('div');
    grid.className = 'camp-shop-grid';
    var cards = catalog();
    var shop = Array.isArray(state.data.shop) && state.data.shop.length ? state.data.shop : FALLBACK_SHOP;
    shop.forEach(function (entry) {
      var card = cards[entry.id];
      if (!card) return;
      var item = document.createElement('article');
      item.className = 'camp-shop-card rarity-' + rarityOf(card) + (entry.owned ? ' is-owned' : '');
      item.innerHTML =
        '<div class="camp-shop-card__art">' +
          '<img alt="" loading="lazy" decoding="async">' +
          '<span class="camp-shop-card__rarity"><i></i></span>' +
          '<span class="camp-shop-card__stamp">В рюкзаке</span>' +
        '</div>' +
        '<div class="camp-shop-card__body">' +
          '<h3></h3><p></p>' +
          '<div class="camp-shop-card__meta"><span></span><b>' + manaLabel(card.cost) + '</b></div>' +
        '</div>' +
        '<div class="camp-shop-card__foot">' +
          '<span class="camp-shop-card__price">' + coin() + '<b>' + entry.price + '</b><i>очков</i></span>' +
          '<button type="button" class="camp-action camp-action--buy"></button>' +
        '</div>';
      var art = item.querySelector('img');
      art.src = cardArt(card.id);
      art.alt = card.name;
      item.querySelector('.camp-shop-card__rarity').appendChild(document.createTextNode(rarityName(card)));
      item.querySelector('h3').textContent = card.name;
      item.querySelector('p').textContent = card.text || 'Без способности.';
      item.querySelector('.camp-shop-card__meta span').textContent = cardKind(card);
      var button = item.querySelector('.camp-action--buy');
      if (entry.owned) {
        button.textContent = 'В рюкзаке';
        button.disabled = true;
      } else if (state.data.points < entry.price) {
        button.textContent = 'Не хватает очков';
        button.disabled = true;
      } else {
        button.textContent = 'Купить';
        button.disabled = state.busy;
        button.addEventListener('click', function () {
          buyCard(entry);
        });
      }
      grid.appendChild(item);
    });
    if (!grid.children.length) grid.appendChild(emptyLine('Магазин пуст.'));
    view.appendChild(grid);
  }

  function buyCard(entry) {
    if (state.busy) return;
    var card = catalog()[entry.id];
    state.busy = true;
    state.status = 'Покупаем «' + (card ? card.name : entry.id) + '»…';
    render();
    post('/buy', { cardId: entry.id })
      .then(function (data) {
        state.status = 'Карта «' + (card ? card.name : entry.id) + '» теперь в рюкзаке.';
        applyData(data);
      })
      .catch(function (error) {
        state.status = errorApi(error, 'Не удалось купить карту.');
      })
      .finally(function () {
        state.busy = false;
        render();
      });
  }

  function deckCounts() {
    var counts = {};
    state.deck.forEach(function (id) {
      counts[id] = (counts[id] || 0) + 1;
    });
    return counts;
  }

  function deckStats(cards) {
    var minions = 0;
    var spells = 0;
    var cost = 0;
    var total = 0;
    state.deck.forEach(function (id) {
      var card = cards[id];
      if (!card) return;
      total += 1;
      cost += Number(card.cost) || 0;
      if (card.kind === 'spell') spells += 1;
      else minions += 1;
    });
    return {
      minions: minions,
      spells: spells,
      avg: total ? (cost / total).toFixed(1).replace('.', ',') : '0'
    };
  }

  function keepDeckScroll(fn) {
    var chosen = modal && modal.querySelector('.camp-chosen .camp-pane__scroll');
    var pool = modal && modal.querySelector('.camp-pool .camp-pane__scroll');
    var chosenTop = chosen ? chosen.scrollTop : 0;
    var poolTop = pool ? pool.scrollTop : 0;
    fn();
    render();
    chosen = modal.querySelector('.camp-chosen .camp-pane__scroll');
    pool = modal.querySelector('.camp-pool .camp-pane__scroll');
    if (chosen) chosen.scrollTop = chosenTop;
    if (pool) pool.scrollTop = poolTop;
  }

  var KEYWORD_NAMES = { taunt: 'Оборона', charge: 'Наскок', divine: 'Оберег', windfury: 'Ветер', venom: 'Яд', frozen: 'Заморозка' };
  var RARITY_NAMES = { common: 'Обычная', rare: 'Редкая', epic: 'Эпическая', legend: 'Легендарная' };
  var cardTipEl = null;

  function cardTip() {
    if (cardTipEl && document.body.contains(cardTipEl)) return cardTipEl;
    cardTipEl = document.createElement('div');
    cardTipEl.id = 'camp-card-tip';
    cardTipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(cardTipEl);
    return cardTipEl;
  }

  function placeCardTip(x, y) {
    if (!cardTipEl) return;
    var pad = 14;
    var rect = cardTipEl.getBoundingClientRect();
    var left = x + 18;
    var top = y + 16;
    if (left + rect.width > window.innerWidth - pad) left = x - rect.width - 18;
    if (left < pad) left = pad;
    if (top + rect.height > window.innerHeight - pad) top = y - rect.height - 16;
    if (top < pad) top = pad;
    cardTipEl.style.left = left + 'px';
    cardTipEl.style.top = top + 'px';
  }

  function showCardTip(card, x, y) {
    var el = cardTip();
    var kind = cardKind(card);
    var rarity = RARITY_NAMES[rarityOf(card)] || RARITY_NAMES.common;
    var stats = (card.kind || 'minion') === 'minion'
      ? '<span><b>' + (card.attack || 0) + '</b> атака</span><span><b>' + (card.health || 0) + '</b> здоровье</span>'
      : '<span>Заклинание</span>';
    var keys = (card.keywords || []).map(function (key) { return KEYWORD_NAMES[key] || key; }).filter(Boolean).join(' · ');
    el.innerHTML =
      '<strong></strong>' +
      '<span class="camp-tip__meta">' + rarity + ' · ' + kind + ' · ' + manaLabel(card.cost) + '</span>' +
      '<div class="camp-tip__stats">' + stats + '</div>' +
      (keys ? '<div class="camp-tip__keys">' + keys + '</div>' : '') +
      '<p class="camp-tip__text"></p>';
    el.querySelector('strong').textContent = card.name;
    el.querySelector('.camp-tip__text').textContent = card.text || 'Карта без особого свойства.';
    el.classList.add('is-visible');
    placeCardTip(x, y);
  }

  function hideCardTip() {
    if (cardTipEl) cardTipEl.classList.remove('is-visible');
  }

  function attachCardTip(node, card) {
    node.addEventListener('mouseenter', function (event) {
      showCardTip(card, event.clientX, event.clientY);
    });
    node.addEventListener('mousemove', function (event) {
      placeCardTip(event.clientX, event.clientY);
    });
    node.addEventListener('mouseleave', hideCardTip);
    node.addEventListener('focusin', function () {
      var rect = node.getBoundingClientRect();
      showCardTip(card, rect.left + rect.width / 2, rect.top + rect.height / 2);
    });
    node.addEventListener('focusout', hideCardTip);
  }

  function renderDeck() {
    var view = modal.querySelector('[data-camp-view="deck"]');
    view.innerHTML = '';
    if (!state.data) {
      view.appendChild(emptyLine(state.error || 'Загружаем колоду…'));
      return;
    }
    var cards = catalog();
    var counts = deckCounts();
    var owned = {};
    (state.data.owned || []).forEach(function (id) {
      owned[id] = true;
    });
    var stats = deckStats(cards);
    var pct = Math.round(state.deck.length / 30 * 100);

    var head = document.createElement('div');
    head.className = 'camp-deck-head';
    head.innerHTML =
      '<div class="camp-deck-head__copy">' +
        '<p class="camp-kicker">РАТИБОР · ОХОТНИК</p>' +
        '<h3>Колода</h3>' +
        '<p>Одна карта — не больше двух копий. В колоде ровно 30 карт.</p>' +
        '<div class="camp-deck-stats">' +
          '<span><b>' + stats.minions + '</b> ' + plural(stats.minions, 'слуга', 'слуги', 'слуг') + '</span>' +
          '<span><b>' + stats.spells + '</b> ' + plural(stats.spells, 'заклинание', 'заклинания', 'заклинаний') + '</span>' +
          '<span><b>' + stats.avg + '</b> средняя мана</span>' +
        '</div>' +
      '</div>' +
      '<div class="camp-deck-ring" style="--pct:' + pct + '" role="img" aria-label="Собрано ' + state.deck.length + ' из 30 карт">' +
        '<span>' + state.deck.length + '<small>/30</small></span>' +
      '</div>';
    view.appendChild(head);

    var layout = document.createElement('div');
    layout.className = 'camp-deck-layout';

    var chosen = document.createElement('div');
    chosen.className = 'camp-pane camp-chosen';
    var chosenHead = document.createElement('div');
    chosenHead.className = 'camp-pane__head';
    chosenHead.innerHTML = '<h4>В колоде <em>' + Object.keys(counts).length + '</em></h4>';
    chosen.appendChild(chosenHead);
    var chosenBody = document.createElement('div');
    chosenBody.className = 'camp-pane__scroll';
    if (!state.deck.length) {
      chosenBody.appendChild(emptyLine('Добавьте карты из рюкзака.'));
    } else {
      Object.keys(counts).sort(function (a, b) {
        var ca = cards[a] || { cost: 99, name: a };
        var cb = cards[b] || { cost: 99, name: b };
        return ca.cost - cb.cost || ca.name.localeCompare(cb.name);
      }).forEach(function (id) {
        var card = cards[id] || { id: id, name: id, cost: '?' };
        var row = document.createElement('div');
        row.className = 'camp-chosen__row';
        row.innerHTML =
          '<img src="' + cardArt(id) + '" alt="" loading="lazy">' +
          '<div><strong></strong><span>' + cardKind(card) + ' · ' + manaLabel(card.cost) + '</span></div>' +
          '<b>×' + counts[id] + '</b><button type="button" class="camp-minus" aria-label="Убрать копию">−</button>';
        row.querySelector('strong').textContent = card.name;
        row.querySelector('.camp-minus').addEventListener('click', function () {
          removeCard(id);
        });
        attachCardTip(row, card);
        chosenBody.appendChild(row);
      });
    }
    chosen.appendChild(chosenBody);
    layout.appendChild(chosen);

    var pool = document.createElement('div');
    pool.className = 'camp-pane camp-pool';
    var poolHead = document.createElement('div');
    poolHead.className = 'camp-pane__head';
    var filter = state.filter || 'all';
    var filters = [['all', 'Все'], ['minion', 'Слуги'], ['spell', 'Заклинания']];
    poolHead.innerHTML = '<h4>Рюкзак <em id="camp-pool-count">0</em></h4><div class="camp-filters" role="group" aria-label="Фильтр рюкзака"></div>';
    var filterBox = poolHead.querySelector('.camp-filters');
    filters.forEach(function (pair) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'camp-filter' + (filter === pair[0] ? ' is-active' : '');
      btn.dataset.filter = pair[0];
      btn.textContent = pair[1];
      btn.setAttribute('aria-pressed', filter === pair[0] ? 'true' : 'false');
      btn.addEventListener('click', function () {
        if (state.filter === pair[0]) return;
        state.filter = pair[0];
        render();
      });
      filterBox.appendChild(btn);
    });
    pool.appendChild(poolHead);

    var poolBody = document.createElement('div');
    poolBody.className = 'camp-pane__scroll';
    var poolGrid = document.createElement('div');
    poolGrid.className = 'camp-card-grid';
    var available = Object.keys(owned).filter(function (id) {
      if (!cards[id]) return false;
      if (filter === 'all') return true;
      return (cards[id].kind || 'minion') === filter;
    }).sort(function (a, b) {
      var ca = cards[a];
      var cb = cards[b];
      return ca.cost - cb.cost || ca.name.localeCompare(cb.name);
    });
    var poolCount = poolHead.querySelector('#camp-pool-count');
    if (poolCount) poolCount.textContent = String(available.length);

    if (!available.length) {
      poolBody.appendChild(emptyLine(filter === 'all' ? 'В рюкзаке пока нет карт.' : 'В этой категории нет карт.'));
    } else {
      available.forEach(function (id) {
        var card = cards[id];
        var count = counts[id] || 0;
        var item = document.createElement('article');
        item.className = 'camp-pick rarity-' + rarityOf(card) + (count ? ' is-chosen' : '');
        item.innerHTML =
          '<div class="camp-pick__art">' +
            '<img src="' + cardArt(id) + '" alt="" loading="lazy">' +
            '<span class="camp-pick__count">' + count + '/2</span>' +
          '</div>' +
          '<div class="camp-pick__copy"><strong></strong><span>' + cardKind(card) + '</span></div>' +
          '<button type="button" class="camp-plus" aria-label="Добавить копию">+</button>';
        item.querySelector('strong').textContent = card.name;
        attachCardTip(item, card);
        if (id === 'domovoi' && state.data.inventory && state.data.inventory.domovoi) {
          var badge = document.createElement('span');
          badge.textContent = 'Награда за босса';
          item.querySelector('.camp-pick__copy').appendChild(badge);
        }
        var add = item.querySelector('.camp-plus');
        add.disabled = state.busy || count >= 2 || state.deck.length >= 30;
        add.addEventListener('click', function () {
          addCard(id);
        });
        poolGrid.appendChild(item);
      });
      poolBody.appendChild(poolGrid);
    }
    pool.appendChild(poolBody);
    layout.appendChild(pool);
    view.appendChild(layout);

    var foot = document.createElement('div');
    foot.className = 'camp-deck-foot';
    var hint = document.createElement('span');
    hint.innerHTML = state.deck.length === 30
      ? 'Колода готова. Она заменит текущую в следующем бою.'
      : 'Нужно ещё <b>' + (30 - state.deck.length) + '</b> карт.';
    var save = document.createElement('button');
    save.type = 'button';
    save.className = 'camp-action camp-action--save';
    save.textContent = 'Сохранить колоду';
    save.disabled = state.busy || state.deck.length !== 30;
    save.addEventListener('click', saveDeck);
    foot.appendChild(hint);
    foot.appendChild(save);
    view.appendChild(foot);
  }

  function addCard(id) {
    var counts = deckCounts();
    if ((counts[id] || 0) >= 2 || state.deck.length >= 30) return;
    keepDeckScroll(function () {
      state.deck.push(id);
    });
  }

  function removeCard(id) {
    var index = state.deck.lastIndexOf(id);
    if (index === -1) return;
    keepDeckScroll(function () {
      state.deck.splice(index, 1);
    });
  }

  function saveDeck() {
    if (state.busy || state.deck.length !== 30) return;
    state.busy = true;
    state.status = 'Сохраняем колоду…';
    render();
    post('/deck', { cards: state.deck })
      .then(function (data) {
        state.status = 'Колода сохранена. Она будет использована в следующем бою.';
        applyData(data, { resetDeck: true });
      })
      .catch(function (error) {
        state.status = errorApi(error, 'Не удалось сохранить колоду.');
      })
      .finally(function () {
        state.busy = false;
        render();
      });
  }

  function errorApi(error, fallback) {
    var code = error && error.code;
    if (code === 'not_enough_points') return 'Не хватает очков. Выполните задания.';
    if (code === 'already_owned') return 'Эта карта уже есть в рюкзаке.';
    if (code === 'already_claimed') return 'Награда уже получена.';
    if (code === 'quest_incomplete') return 'Сначала заполните полосу задания.';
    if (code === 'too_many_copies') return 'Одну карту можно взять не больше двух раз.';
    if (code === 'card_not_owned') return 'В колоде есть карта, которой нет в рюкзаке.';
    if (code === 'invalid_deck_size') return 'В колоде должно быть ровно 30 карт.';
    if (code === 'invalid_player') return 'Не удалось определить игрока.';
    return fallback;
  }

  function queueQuest(event) {
    if (questPending[event]) {
      questPending[event] += 1;
    } else {
      questPending[event] = 1;
    }
    if (questTimers[event]) clearTimeout(questTimers[event]);
    questTimers[event] = setTimeout(function send() {
      var amount = Math.min(20, questPending[event] || 1);
      if (loadedIdentity !== playerId()) {
        questTimers[event] = setTimeout(send, 450);
        return;
      }
      questPending[event] = 0;
      questTimers[event] = 0;
      post('/quest-progress', { event: event, amount: amount })
        .then(function (data) {
          applyData(data);
        })
        .catch(function () {});
    }, 450);
  }

  function bindGameEvents() {
    window.addEventListener('shushmor:card-play', function (event) {
      var detail = event.detail || {};
      if (detail.side !== 'player') return;
      queueQuest('play');
      var cards = window.__shushmorCards;
      var def = cards && cards[detail.cardId];
      if (def && def.kind === 'spell') queueQuest('spell');
    });
    window.addEventListener('shushmor:combat', function (event) {
      var detail = event.detail || {};
      if (detail.type === 'death' && detail.side === 'enemy') queueQuest('kill');
      if (detail.type === 'victory' && detail.winner === 'player') {
        queueQuest('win');
        var st = window.__shushmorGameState;
        if (st && st.player && st.player.hero) {
          if (st.player.hero.hp >= st.player.hero.maxHp) queueQuest('flawless');
          if (Number(st.turn) > 0 && Number(st.turn) <= 8) queueQuest('fast');
        }
        if (window.__shushmorDifficulty === 'chthon') queueQuest('chthonwin');
      }
    });
  }

  function open(tab) {
    buildModal();
    lastFocus = document.activeElement;
    state.tab = tab || 'quests';
    state.status = '';
    modal.hidden = false;
    document.documentElement.classList.add('camp-no-scroll');
    startResetTicker();
    requestAnimationFrame(function () {
      modal.classList.add('is-open');
      render();
      var active = modal.querySelector('.camp-tab.is-active');
      if (active) active.focus({ preventScroll: true });
    });
    if (!state.data && !state.loading) {
      state.loading = true;
      render();
      fetchProfile().catch(function () {}).finally(function () {
        state.loading = false;
        render();
      });
    }
  }

  function close() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    modal.hidden = true;
    document.documentElement.classList.remove('camp-no-scroll');
    stopResetTicker();
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  }

  function onKeydown(event) {
    if (!modal || modal.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    var focusable = modal.querySelectorAll('button:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function syncVkIdentity() {
    var identity = playerId();
    if (!identity || identity === loadedIdentity) return;
    loadedIdentity = null;
    state.data = null;
    state.deck = [];
    state.deckReady = false;
    state.error = '';
    delete window.__shushmorActiveDeck;
    fetchProfile().catch(function () {});
  }

  function guardBattleStart(event) {
    var button = event.target && event.target.closest && event.target.closest('.menu .btn--primary');
    if (!button || button.textContent.trim() !== 'Начать бой') return;
    var identity = playerId();
    if (identity && identity === loadedIdentity && state.deckReady) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    var note = document.getElementById('camp-deck-loading-status');
    if (!note) { note = document.createElement('div'); note.id = 'camp-deck-loading-status'; note.setAttribute('role', 'status'); note.style.cssText = 'position:fixed;z-index:2000;left:50%;bottom:16px;transform:translateX(-50%);width:min(90vw,440px);padding:10px 14px;background:#1a1911;border:1px solid #a98d55;color:#efe6cf;text-align:center;border-radius:6px'; document.body.appendChild(note); }
    note.textContent = identity ? 'Загружаем сохранённую колоду. При ошибке связи нажмите «Начать бой» ещё раз.' : 'Ожидаем данные профиля ВКонтакте.';
    if (identity) fetchProfile().catch(function () {});
  }

  function boot() {
    window.addEventListener('shushmor:vk-profile', syncVkIdentity);
    window.addEventListener('click', guardBattleStart, true);
    registerNewCards();
    // The gameplay module is deferred; retry once after it exposes its card table.
    setTimeout(registerNewCards, 120);
    addMenuButton();
    bindGameEvents();
    fetchProfile().catch(function () {});
    new MutationObserver(addMenuButton).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
