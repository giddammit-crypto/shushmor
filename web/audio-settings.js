(function () {
  'use strict';
  if (window.__shushmorAudioSettings) return;
  window.__shushmorAudioSettings = true;

  var KEY = 'shushmor-audio-v1';
  var DIFF_KEY = 'shushmor-difficulty';
  var DEFAULTS = { music: 100, fx: 100, muted: false };
  var BASES = { menu: 0.11, battle: 0.14, intro: 0.14 };
  var state = readLocal();
  var serverLoaded = false;
  var pushTimer = 0;
  var overlay = null;
  var opener = null;

  function clamp(n) {
    if (!isFinite(n)) return 100;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  function readLocal() {
    var data = { music: DEFAULTS.music, fx: DEFAULTS.fx, muted: false, difficulty: null, ts: 0 };
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && typeof raw === 'object') {
        data.music = clamp(Number(raw.music));
        data.fx = clamp(Number(raw.fx));
        data.muted = !!raw.muted;
        data.ts = Number(raw.ts) || 0;
      }
    } catch (_) {}
    try {
      var diff = localStorage.getItem(DIFF_KEY);
      if (diff === 'chthon' || diff === 'normal') data.difficulty = diff;
    } catch (_) {}
    return data;
  }

  function saveLocal() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ music: state.music, fx: state.fx, muted: state.muted, ts: state.ts }));
    } catch (_) {}
  }

  function playerId() {
    try {
      if (typeof window.__shushmorCampPlayerId === 'function') {
        var id = window.__shushmorCampPlayerId();
        if (id) return id;
      }
    } catch (_) {}
    return null;
  }

  function musicGain() {
    return state.muted ? 0 : state.music / 100;
  }

  function fxGain() {
    return state.muted ? 0 : state.fx / 100;
  }

  function setElementVolume(el, base) {
    if (!el) return;
    try { el.volume = Math.max(0, Math.min(1, base * musicGain())); } catch (_) {}
  }

  function applyMusic() {
    setElementVolume(window.__shushmorMenuMusic, BASES.menu);
    setElementVolume(window.__shushmorBattleMusic, BASES.battle);
    setElementVolume(window.__shushmorIntroMusic, BASES.intro);
  }

  function applyFx() {
    try {
      var mix = window.__shushmorGetCombatMix && window.__shushmorGetCombatMix();
      if (mix && mix.fx) mix.fx.gain.value = fxGain();
      else if (mix && mix.input) mix.input.gain.value = 0.8 * fxGain();
    } catch (_) {}
  }

  function emit() {
    try {
      window.dispatchEvent(new CustomEvent('shushmor:audio', {
        detail: { music: state.music, fx: state.fx, muted: state.muted }
      }));
    } catch (_) {}
  }

  function apply() {
    applyMusic();
    applyFx();
    emit();
  }

  function schedulePush() {
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(function () {
      pushTimer = 0;
      push();
    }, 700);
  }

  function push() {
    var pid = playerId();
    if (!pid || typeof fetch !== 'function') return;
    var body = { playerId: pid, audio: { music: state.music, fx: state.fx, muted: state.muted } };
    if (state.difficulty) body.difficulty = state.difficulty;
    fetch('/api/economy/settings', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) throw new Error('settings');
      return res.json();
    }).then(function (data) {
      if (data && data.updatedAt) {
        state.ts = Date.parse(data.updatedAt) || state.ts;
        saveLocal();
      }
    }).catch(function () {});
  }

  function pull() {
    if (serverLoaded || typeof fetch !== 'function') return;
    var pid = playerId();
    if (!pid) {
      setTimeout(pull, 700);
      return;
    }
    fetch('/api/economy/settings?playerId=' + encodeURIComponent(pid), { cache: 'no-store', credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok) throw new Error('settings');
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.audio) return;
        var serverTs = Date.parse(data.updatedAt || '') || 0;
        if (serverTs > state.ts) {
          state.music = clamp(Number(data.audio.music));
          state.fx = clamp(Number(data.audio.fx));
          state.muted = !!data.audio.muted;
          state.difficulty = data.difficulty === 'chthon' ? 'chthon' : 'normal';
          state.ts = serverTs;
          saveLocal();
          syncUI();
          apply();
        } else if (state.ts > 0 && !pushTimer) {
          push();
        }
        if (data.difficulty === 'chthon' && !localDifficulty() && serverTs > 0) {
          setDifficulty('chthon', { silent: true });
        }
        serverLoaded = true;
      })
      .catch(function () {
        setTimeout(pull, 4000);
      });
  }

  function localDifficulty() {
    try { return localStorage.getItem(DIFF_KEY); } catch (_) { return null; }
  }

  function setDifficulty(value, options) {
    var diff = value === 'chthon' ? 'chthon' : 'normal';
    window.__shushmorDifficulty = diff;
    try { localStorage.setItem(DIFF_KEY, diff); } catch (_) {}
    state.difficulty = diff;
    try {
      window.dispatchEvent(new CustomEvent('shushmor:difficulty', { detail: { difficulty: diff } }));
    } catch (_) {}
    if (!options || !options.silent) {
      state.ts = Date.now();
      saveLocal();
      schedulePush();
    }
  }

  window.__shushmorSetDifficulty = setDifficulty;
  window.__setShushmorDifficulty = function (value) { setDifficulty(value); };
  window.__shushmorSettings = {
    get: function () {
      return { music: state.music, fx: state.fx, muted: state.muted, difficulty: state.difficulty };
    },
    apply: apply,
    push: push,
    setDifficulty: setDifficulty
  };

  /* --- panel UI --------------------------------------------------------- */
  function build() {
    overlay = document.createElement('div');
    overlay.className = 'sa-overlay';
    overlay.id = 'shushmor-audio';
    overlay.hidden = true;
    overlay.innerHTML =
      '<section class="sa-panel" role="dialog" aria-modal="true" aria-labelledby="sa-title">' +
        '<header class="sa-head">' +
          '<span class="sa-eyebrow">Настройки</span>' +
          '<h2 id="sa-title">Звук</h2>' +
          '<button class="sa-close" type="button" aria-label="Закрыть настройки звука">✕</button>' +
        '</header>' +
        '<div class="sa-row">' +
          '<img class="sa-icon" src="./art/ui/rune-music.webp" alt="" draggable="false">' +
          '<div class="sa-control">' +
            '<label for="sa-music">Музыка <output id="sa-music-val"></output></label>' +
            '<input id="sa-music" type="range" min="0" max="100" step="5">' +
          '</div>' +
        '</div>' +
        '<div class="sa-row">' +
          '<img class="sa-icon" src="./art/ui/rune-sound.webp" alt="" draggable="false">' +
          '<div class="sa-control">' +
            '<label for="sa-fx">Звуки <output id="sa-fx-val"></output></label>' +
            '<input id="sa-fx" type="range" min="0" max="100" step="5">' +
          '</div>' +
        '</div>' +
        '<div class="sa-foot">' +
          '<button class="sa-mute" type="button" aria-pressed="false">Выключить звук</button>' +
        '</div>' +
        '<p class="sa-hint">Настройки сохраняются в профиле.</p>' +
      '</section>';
    document.body.appendChild(overlay);

    var music = overlay.querySelector('#sa-music');
    var fx = overlay.querySelector('#sa-fx');
    var musicOut = overlay.querySelector('#sa-music-val');
    var fxOut = overlay.querySelector('#sa-fx-val');
    var mute = overlay.querySelector('.sa-mute');

    music.addEventListener('input', function () {
      state.music = clamp(Number(music.value));
      musicOut.textContent = state.music + '%';
      state.ts = Date.now();
      saveLocal(); apply(); schedulePush();
    });
    fx.addEventListener('input', function () {
      state.fx = clamp(Number(fx.value));
      fxOut.textContent = state.fx + '%';
      state.ts = Date.now();
      saveLocal(); apply(); schedulePush();
    });
    mute.addEventListener('click', function () {
      state.muted = !state.muted;
      state.ts = Date.now();
      saveLocal(); syncUI(); apply(); schedulePush();
      mute.focus();
    });
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay || event.target.closest('.sa-close')) close();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && overlay && !overlay.hidden) close();
    });
    syncUI();
  }

  function syncUI() {
    if (!overlay) return;
    var music = overlay.querySelector('#sa-music');
    var fx = overlay.querySelector('#sa-fx');
    var mute = overlay.querySelector('.sa-mute');
    music.value = String(state.music);
    fx.value = String(state.fx);
    overlay.querySelector('#sa-music-val').textContent = state.music + '%';
    overlay.querySelector('#sa-fx-val').textContent = state.fx + '%';
    mute.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
    mute.textContent = state.muted ? 'Включить звук' : 'Выключить звук';
  }

  function open() {
    if (!overlay) build();
    opener = document.activeElement;
    overlay.hidden = false;
    var closeBtn = overlay.querySelector('.sa-close');
    if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 30);
  }

  function close() {
    if (!overlay) return;
    overlay.hidden = true;
    if (opener && typeof opener.focus === 'function') opener.focus();
  }

  function addMenuButton() {
    var menu = document.querySelector('.menu');
    if (!menu || menu.querySelector('.sa-open-button')) return;
    var buttons = menu.querySelectorAll('.menu__frame button');
    var anchor = null;
    for (var i = 0; i < buttons.length; i++) {
      var text = (buttons[i].textContent || '').trim();
      if (text === 'Древо боссов') { anchor = buttons[i]; break; }
      if (text === 'Как играть') anchor = buttons[i];
    }
    if (!anchor) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--ghost sa-open-button';
    btn.textContent = 'Звук';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.addEventListener('click', open);
    anchor.insertAdjacentElement('afterend', btn);
  }

  function boot() {
    applyMusic();
    addMenuButton();
    new MutationObserver(addMenuButton).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('pointerdown', applyFx, { capture: true, passive: true });
    pull();
    window.addEventListener('shushmor:vk-profile', function () { setTimeout(pull, 400); });
    window.addEventListener('online', function () { if (state.ts) push(); });
    if (state.ts > 0) setTimeout(push, 2500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
