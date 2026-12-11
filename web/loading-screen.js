(function () {
  'use strict';
  if (window.__shushmorLoadingScreen) return;
  window.__shushmorLoadingScreen = true;

  var MIN_MS = 650;
  var MAX_MS = 8000;
  var started = (window.performance && performance.now()) || Date.now();
  var BOSSES = [
    { scene: 'boss-kikimora-dialogue.webp', avatar: 'boss-kikimora-avatar.webp' },
    { scene: 'boss-bolotnik-dialogue-wide.webp', avatar: 'boss-bolotnik-avatar.webp' },
    { scene: 'boss-baba-yaga-dialogue.webp', avatar: 'boss-baba-yaga-avatar.webp' },
    { scene: 'boss-koschei-dialogue-wide.webp', avatar: 'boss-koschei-avatar.webp' },
    { scene: 'boss-ur-dialogue.webp', avatar: 'boss-ur-avatar.webp' }
  ];

  var level = 1;
  try {
    level = Math.max(1, Math.min(5, Number(sessionStorage.getItem('shushmor-level') || 1)));
  } catch (_) {}
  var boss = BOSSES[level - 1];

  var items = [
    { url: './art/ui/shushmor-level' + level + '-splash.webp', weight: 3 },
    { url: './art/dialogue/' + boss.scene, weight: 3 },
    { url: './art/avatars/' + boss.avatar, weight: 0.2 },
    { url: './art/audio/intro-atmosphere.mp3', weight: 1.3 }
  ];
  var totalWeight = 0;
  var loaded = [];
  var finished = false;

  items.forEach(function (item) {
    totalWeight += item.weight;
    loaded.push(0);
  });

  var root = document.createElement('div');
  root.id = 'shushmor-load';
  root.setAttribute('role', 'status');
  root.setAttribute('aria-live', 'polite');
  root.setAttribute('aria-label', 'Загрузка игры');
  root.innerHTML =
    '<div class="sl-art" aria-hidden="true" style="background-image:url(\'./art/ui/shushmor-level' + level + '-splash.webp\')"></div>' +
    '<div class="sl-veil" aria-hidden="true"></div>' +
    '<div class="sl-inner">' +
      '<div class="sl-emblem-wrap">' +
        '<img class="sl-emblem" src="./art/ui/load-emblem.webp" alt="" draggable="false">' +
      '</div>' +
      '<p class="sl-kicker">Шушмор</p>' +
      '<p class="sl-sub">Змеиное сердце</p>' +
      '<div class="sl-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>' +
      '<p class="sl-status">Готовим сцену… <b>0%</b></p>' +
      '<button class="sl-skip" type="button">Начать сразу</button>' +
    '</div>';
  (document.body || document.documentElement).appendChild(root);

  var bar = root.querySelector('.sl-bar');
  var fill = root.querySelector('.sl-bar i');
  var status = root.querySelector('.sl-status');
  var skip = root.querySelector('.sl-skip');

  function percent() {
    var sum = 0;
    for (var i = 0; i < items.length; i++) sum += items[i].weight * loaded[i];
    return Math.max(0, Math.min(100, Math.round(sum / totalWeight * 100)));
  }

  function statusText(p) {
    if (p < 62) return 'Готовим сцену…';
    if (p < 92) return 'Настраиваем звук…';
    return 'Собираем колоду…';
  }

  function paint() {
    var p = percent();
    fill.style.width = p + '%';
    bar.setAttribute('aria-valuenow', String(p));
    status.innerHTML = statusText(p) + ' <b>' + p + '%</b>';
    if (p >= 100) finish();
  }

  function setProgress(index, fraction) {
    loaded[index] = Math.max(loaded[index], Math.min(1, fraction));
    paint();
  }

  function fetchWithProgress(item, index) {
    if (typeof fetch !== 'function') return Promise.resolve();
    return fetch(item.url, { cache: 'force-cache', credentials: 'same-origin' }).then(function (res) {
      if (!res.ok) throw new Error('load');
      var total = Number(res.headers.get('content-length')) || 0;
      if (!res.body || !res.body.getReader || !total) {
        return res.arrayBuffer().then(function () { setProgress(index, 1); });
      }
      var reader = res.body.getReader();
      var got = 0;
      return new Promise(function (resolve) {
        function step() {
          reader.read().then(function (chunk) {
            if (chunk.done) { setProgress(index, 1); resolve(); return; }
            got += chunk.value ? chunk.value.length : 0;
            setProgress(index, Math.min(0.99, got / total));
            step();
          }).catch(function () { setProgress(index, 1); resolve(); });
        }
        step();
      });
    }).catch(function () { setProgress(index, 1); });
  }

  function finish() {
    if (finished) return;
    finished = true;
    var elapsed = ((window.performance && performance.now()) || Date.now()) - started;
    var wait = Math.max(0, MIN_MS - elapsed);
    setTimeout(function () {
      root.classList.add('is-done');
      document.documentElement.classList.remove('shushmor-loading');
      setTimeout(function () {
        if (root.parentNode) root.parentNode.removeChild(root);
      }, 650);
    }, wait);
  }

  document.documentElement.classList.add('shushmor-loading');
  items.forEach(function (item, index) { fetchWithProgress(item, index); });
  paint();

  setTimeout(function () { root.classList.add('is-slow'); }, 1400);
  setTimeout(finish, MAX_MS);
  skip.addEventListener('click', finish);
  root.addEventListener('click', function (event) {
    if (event.target === root) finish();
  });
})();
