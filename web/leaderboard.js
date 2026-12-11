(function () {
  'use strict';

  var API = '/api/leaderboard';
  var GUEST_KEY = 'shushmor-boss-tree-guest';
  var modal = null;
  var list = null;
  var empty = null;
  var status = null;
  var youLine = null;
  var lastFocus = null;
  var request = 0;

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

  function playerId() {
    var vk = vkUserId();
    return vk ? 'vk:' + vk : 'guest:' + guestId();
  }

  function roundsWord(n) {
    var mod10 = n % 10;
    var mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'круг';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'круга';
    return 'кругов';
  }

  function makeButton() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--ghost lb-open-button';
    btn.textContent = 'Таблица лидеров';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.addEventListener('click', open);
    return btn;
  }

  function addMenuButton() {
    var menu = document.querySelector('.menu');
    if (!menu || menu.querySelector('.lb-open-button')) return;
    var tree = menu.querySelector('.bt-open-button');
    var help = Array.prototype.find.call(menu.querySelectorAll('button'), function (b) {
      return b.textContent.trim() === 'Как играть';
    });
    var anchor = tree || help;
    if (!anchor) return;
    anchor.insertAdjacentElement('afterend', makeButton());
  }

  function buildModal() {
    if (modal) return;
    modal = document.createElement('div');
    modal.className = 'lb-modal';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="lb-veil" data-lb-close></div>' +
      '<section class="lb-panel" role="dialog" aria-modal="true" aria-labelledby="lb-title">' +
        '<header class="lb-head">' +
          '<div><p class="lb-kicker">ПУТЬ ОХОТНИКОВ</p><h2 id="lb-title">Таблица лидеров</h2>' +
          '<p class="lb-sub">Кто прошёл дальше по кругам Шушмора.</p></div>' +
          '<button type="button" class="lb-close" aria-label="Закрыть таблицу лидеров">✕</button>' +
        '</header>' +
        '<div class="lb-body">' +
          '<div class="lb-cols" aria-hidden="true"><span>#</span><span>Охотник</span><span>Круги</span></div>' +
          '<ol class="lb-list" aria-live="polite"></ol>' +
          '<div class="lb-empty" hidden><strong>Пока пусто.</strong><span>Первый пройденный круг появится здесь.</span></div>' +
        '</div>' +
        '<footer class="lb-foot"><span class="lb-status"></span><span class="lb-you"></span></footer>' +
      '</section>';
    document.body.appendChild(modal);

    list = modal.querySelector('.lb-list');
    empty = modal.querySelector('.lb-empty');
    status = modal.querySelector('.lb-status');
    youLine = modal.querySelector('.lb-you');
    modal.querySelector('.lb-close').addEventListener('click', close);
    modal.querySelector('[data-lb-close]').addEventListener('click', close);
    document.addEventListener('keydown', onKeydown);
  }

  function openRow(entry) {
    var li = document.createElement('li');
    li.className = 'lb-row' + (entry.isYou ? ' is-you' : '') + (entry.rank <= 3 ? ' is-podium' : '');
    li.style.setProperty('--lb-rank', String(entry.rank));

    var place = document.createElement('span');
    place.className = 'lb-place';
    place.textContent = entry.rank < 10 ? '0' + entry.rank : String(entry.rank);

    var person = document.createElement('span');
    person.className = 'lb-person';
    var avatar = document.createElement('span');
    avatar.className = 'lb-avatar';
    if (entry.avatarUrl) {
      var image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      image.src = entry.avatarUrl;
      image.onerror = function () { avatar.textContent = (entry.name || 'И').trim().charAt(0).toUpperCase(); avatar.classList.add('is-fallback'); };
      avatar.appendChild(image);
    } else {
      avatar.textContent = (entry.name || 'И').trim().charAt(0).toUpperCase();
      avatar.classList.add('is-fallback');
    }
    var name = document.createElement('strong');
    name.textContent = entry.name || 'Игрок';
    person.appendChild(avatar);
    person.appendChild(name);
    if (entry.isYou) {
      var you = document.createElement('em');
      you.textContent = 'вы';
      person.appendChild(you);
    }

    var progress = document.createElement('span');
    progress.className = 'lb-progress';
    var dots = document.createElement('span');
    dots.className = 'lb-dots';
    dots.setAttribute('aria-hidden', 'true');
    for (var level = 1; level <= 5; level++) {
      var dot = document.createElement('i');
      if (entry.levels.indexOf(level) !== -1) dot.className = 'is-done';
      dots.appendChild(dot);
    }
    var count = document.createElement('b');
    count.textContent = entry.completed + '/5';
    progress.appendChild(dots);
    progress.appendChild(count);

    li.appendChild(place);
    li.appendChild(person);
    li.appendChild(progress);
    return li;
  }

  function render(data) {
    list.innerHTML = '';
    var entries = data && Array.isArray(data.entries) ? data.entries : [];
    entries.forEach(function (entry) {
      list.appendChild(openRow(entry));
    });
    empty.hidden = entries.length !== 0;
    status.textContent = entries.length ? 'Всего в таблице: ' + data.total : '';

    var you = data && data.you;
    if (you) {
      youLine.textContent = 'Ваш результат: ' + you.completed + ' ' + roundsWord(you.completed) + ' · ' + you.rank + '-е место';
    } else {
      youLine.textContent = 'Вы ещё не завершили ни одного круга.';
    }
  }

  function load() {
    if (!modal) return;
    var current = ++request;
    status.textContent = 'Загружаем таблицу…';
    youLine.textContent = '';
    empty.hidden = true;
    list.innerHTML = '';
    var user = window.__shushmorVkUser;
    var fullName = user ? [user.first_name, user.last_name].filter(Boolean).join(' ').trim() : '';
    var profileSync = fullName ? fetch('/api/progress/profile', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ playerId: playerId(), name: fullName, avatarUrl: user.photo_200 || user.photo_100 || '' }) }).catch(function () {}) : Promise.resolve();
    profileSync.then(function () { return fetch(API + '?playerId=' + encodeURIComponent(playerId()), { cache: 'no-store', credentials: 'same-origin' }); })
      .then(function (res) {
        if (!res.ok) throw new Error('leaderboard ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (current === request) render(data);
      })
      .catch(function () {
        if (current !== request) return;
        status.textContent = 'Не удалось загрузить таблицу.';
        empty.hidden = false;
        empty.querySelector('strong').textContent = 'Нет связи с сервером.';
        empty.querySelector('span').textContent = 'Закройте окно и попробуйте снова.';
      });
  }

  function open() {
    buildModal();
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.documentElement.classList.add('lb-no-scroll');
    requestAnimationFrame(function () {
      modal.classList.add('is-open');
      modal.querySelector('.lb-close').focus({ preventScroll: true });
    });
    load();
  }

  function close() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    modal.hidden = true;
    document.documentElement.classList.remove('lb-no-scroll');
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
    var focusable = modal.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])');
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

  window.addEventListener('shushmor:vk-profile', function () { if (modal && !modal.hidden) load(); });

  function boot() {
    buildModal();
    addMenuButton();
    new MutationObserver(addMenuButton).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
