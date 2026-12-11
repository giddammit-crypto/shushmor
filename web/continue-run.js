(function () {
  'use strict';
  if (window.__shushmorContinueRun) return;
  window.__shushmorContinueRun = true;

  var RUN_KEY = 'shushmor-run-v2:';
  var BOSSES = ['Кикимора', 'Болотник', 'Баба-Яга', 'Кощей', 'УР!'];

  function difficulty() {
    var d = window.__shushmorDifficulty;
    if (d === 'chthon' || d === 'normal') return d;
    try { return localStorage.getItem('shushmor-difficulty') === 'chthon' ? 'chthon' : 'normal'; } catch (_) { return 'normal'; }
  }

  function getPlayerId() {
    if (typeof window.__shushmorCampPlayerId === 'function') {
      try {
        var pid = window.__shushmorCampPlayerId();
        if (pid) return pid;
      } catch (_) {}
    }
    var vk = window.__shushmorVkUser;
    if (vk && Number.isInteger(vk.id) && vk.id > 0) return 'vk:' + vk.id;
    try {
      var q = new URLSearchParams(location.search).get('vk_user_id');
      if (!q) q = new URLSearchParams(location.hash.replace(/^#/, '')).get('vk_user_id');
      if (q && /^[0-9]+$/.test(q)) return 'vk:' + q;
    } catch (_) {}
    try {
      var g = localStorage.getItem('shushmor-boss-tree-guest');
      if (g) return 'guest:' + g;
    } catch (_) {}
    return '';
  }

  function localRun() {
    try { return JSON.parse(localStorage.getItem(RUN_KEY + difficulty()) || 'null'); } catch (_) { return null; }
  }

  function normalize(run) {
    return {
      level: Number(run && run.level) || 0,
      difficulty: run && run.difficulty === 'chthon' ? 'chthon' : (run && run.difficulty === 'normal' ? 'normal' : difficulty()),
      cards: Array.isArray(run && run.cards) ? run.cards : [],
      relics: Array.isArray(run && run.relics) ? run.relics : [],
      maxManaBonus: Number(run && run.maxManaBonus) || 0
    };
  }

  function postRun(run) {
    var pid = getPlayerId();
    if (!pid) return;
    fetch('/api/economy/run', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: pid, run: run })
    }).catch(function () {});
  }

  function readRun() {
    var diff = difficulty();
    var local = localRun();
    var srv = window.__shushmorServerRun;
    var server = (srv && (!srv.difficulty || srv.difficulty === diff)) ? srv : null;
    var pick = (local && server && Number(server.level) > Number(local.level || 0)) ? server : (local || server);
    if (!pick || typeof pick !== 'object') return null;
    var level = Number(pick.level) || 0;
    if (!(level >= 1 && level <= 5)) return null;
    var cards = Array.isArray(pick.cards) ? pick.cards : [];
    var relics = Array.isArray(pick.relics) ? pick.relics : [];
    if (level === 1 && !cards.length && !relics.length) return null;
    return { level: level, cards: cards.length, relics: relics.length };
  }

  function syncServerRun() {
    var pid = getPlayerId();
    if (!pid) return;
    fetch('/api/economy?playerId=' + encodeURIComponent(pid), { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.run || typeof data.run !== 'object') return;
        var run = normalize(data.run);
        var srvDiff = run.difficulty === 'chthon' ? 'chthon' : 'normal';
        window.__shushmorServerRun = run;
        if (srvDiff !== difficulty() || !(run.level >= 1 && run.level <= 5)) { ensure(); return; }
        var cur = localRun();
        var camp = window.__shushmorCampaign;
        var campLevel = camp && Number(camp.level);
        if (camp && typeof camp.setLevel === 'function' && run.level > 1 && (!campLevel || campLevel < run.level)) {
          try { camp.setLevel(run.level); } catch (_) {}
        }
        if (!cur || run.level >= (Number(cur.level) || 0)) {
          try { localStorage.setItem(RUN_KEY + srvDiff, JSON.stringify(run)); } catch (_) {}
        } else if (Number(cur.level) > run.level) {
          // The server copy is older than the run on this device. Send the newer one.
          postRun(normalize({
            level: cur.level,
            difficulty: srvDiff,
            cards: cur.cards,
            relics: cur.relics,
            maxManaBonus: cur.maxManaBonus
          }));
        }
        ensure();
      })
      .catch(function () {});
  }

  function persistRunLevel(level) {
    level = Number(level) || 0;
    if (!(level >= 1 && level <= 5)) return;
    var diff = difficulty();
    var cur = localRun() || {};
    var srv = window.__shushmorServerRun || {};
    var base = Number(srv.level || 0) > Number(cur.level || 0) ? srv : cur;
    var nextRun = normalize({
      level: level,
      difficulty: diff,
      cards: base.cards,
      relics: base.relics,
      maxManaBonus: base.maxManaBonus
    });
    window.__shushmorServerRun = nextRun;
    try { localStorage.setItem(RUN_KEY + diff, JSON.stringify(nextRun)); } catch (_) {}
    postRun(nextRun);
  }

  function resetRun() {
    var diff = difficulty();
    try { localStorage.removeItem(RUN_KEY + diff); } catch (_) {}
    window.__shushmorServerRun = null;
    postRun(normalize({ level: 1, difficulty: diff, cards: [], relics: [], maxManaBonus: 0 }));
  }

  function watchDefeat() {
    var seen = '';
    window.addEventListener('shushmor:combat', function () {
      var st = window.__shushmorGameState;
      if (!st || st.winner !== 'enemy') return;
      if (seen === st.matchId) return;
      seen = st.matchId;
      resetRun();
      setTimeout(ensure, 60);
    });
  }

  function startButton() {
    var buttons = document.querySelectorAll('.menu button');
    for (var i = 0; i < buttons.length; i++) {
      if ((buttons[i].textContent || '').trim() === 'Начать бой') return buttons[i];
    }
    return null;
  }

  function build(level) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--ghost sr-continue';
    btn.setAttribute('aria-label', 'Продолжить поход с круга ' + level + ', ' + BOSSES[level - 1]);
    btn.innerHTML =
      '<img class="sr-continue__seal" src="./art/ui/seal-continue.webp" alt="" draggable="false">' +
      '<span class="sr-continue__text">Продолжить поход<b>Круг ' + level + ' · ' + BOSSES[level - 1] + '</b></span>';
    btn.addEventListener('click', function () {
      var run = readRun();
      if (!run) return;
      btn.disabled = true;
      try { sessionStorage.setItem('shushmor-level', String(run.level)); } catch (_) {}
      var camp = window.__shushmorCampaign;
      if (camp && typeof camp.setLevel === 'function') {
        try { camp.setLevel(run.level); } catch (_) {}
      }
      setTimeout(function () {
        var start = startButton();
        if (start) start.click();
        else btn.disabled = false;
      }, 120);
    });
    return btn;
  }

  function ensure() {
    var menu = document.querySelector('.menu');
    if (!menu) return;
    var frame = menu.querySelector('.menu__frame');
    if (!frame) return;
    var existing = menu.querySelector('.sr-continue');
    var run = readRun();
    if (!run) {
      if (existing) existing.remove();
      return;
    }
    if (existing) {
      var label = existing.querySelector('.sr-continue__text b');
      var want = 'Круг ' + run.level + ' · ' + BOSSES[run.level - 1];
      if (label && label.textContent !== want) label.textContent = want;
      existing.setAttribute('aria-label', 'Продолжить поход с круга ' + run.level + ', ' + BOSSES[run.level - 1]);
      return;
    }
    var start = startButton();
    if (!start || !start.parentNode) return;
    start.parentNode.insertBefore(build(run.level), start.nextSibling);
  }

  function boot() {
    ensure();
    syncServerRun();
    watchDefeat();
    new MutationObserver(ensure).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('shushmor:vk-profile', function () {
      syncServerRun();
      setTimeout(ensure, 400);
    });
    window.addEventListener('shushmor:combat', function () { setTimeout(ensure, 60); });
    window.addEventListener('shushmor:advance', function (e) {
      var lvl = e && e.detail && e.detail.level;
      if (lvl) persistRunLevel(lvl);
      setTimeout(ensure, 60);
    });
    window.addEventListener('shushmor:battle-start', function () {
      var camp = window.__shushmorCampaign;
      if (camp && camp.level) persistRunLevel(camp.level);
    });
    window.addEventListener('shushmor:identity', syncServerRun);
    setTimeout(function () { if (getPlayerId()) syncServerRun(); }, 4000);
    setTimeout(ensure, 2500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
