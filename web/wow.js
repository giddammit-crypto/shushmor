(function () {
  'use strict';

  var reduce = false;
  try {
    reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (_) {}

  var layer = null;
  var seen = new WeakSet();
  var turnNode = null;
  var lastTurn = '';

  function fxLayer() {
    if (layer && document.documentElement.contains(layer)) return layer;
    layer = document.createElement('div');
    layer.className = 'wow-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    return layer;
  }

  function burst(x, y, kind, heavy) {
    if (reduce) return;
    var host = fxLayer();
    var el = document.createElement('span');
    el.className = 'wow-impact wow-impact--' + kind + (heavy ? ' is-heavy' : '');
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    for (var i = 0; i < (heavy ? 10 : 7); i++) {
      var ray = document.createElement('i');
      ray.style.setProperty('--a', i * (360 / (heavy ? 10 : 7)) + 'deg');
      el.appendChild(ray);
    }
    host.appendChild(el);
    window.setTimeout(function () {
      if (el.parentNode) el.remove();
    }, 900);
  }

  function flash(kind, heavy) {
    if (reduce) return;
    var host = fxLayer();
    var el = document.createElement('span');
    el.className = 'wow-flash wow-flash--' + kind + (heavy ? ' is-heavy' : '');
    host.appendChild(el);
    window.setTimeout(function () {
      if (el.parentNode) el.remove();
    }, 380);
  }

  function floaterPoint(f) {
    var parent = f.parentElement;
    var anchor = parent && parent.querySelector ? parent.querySelector('.hero__orb, .minion__portrait') : null;
    var r = (anchor || parent || f).getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /* ---------- turn banner: ember smoke on desktop ---------- */

  var puffWarm = null, puffGold = null, puffDark = null, puffShade = null, smokeRun = 0;

  function makePuff(rgb) {
    var size = 192, s = document.createElement('canvas'), c, i, r, x, y, g, edge;
    var blobs = [[10, 36, 68, .40], [14, 16, 34, .28], [12, 6, 15, .20]];
    s.width = s.height = size;
    c = s.getContext('2d');
    for (var group = 0; group < blobs.length; group++) {
      for (i = 0; i < blobs[group][0]; i++) {
        r = blobs[group][1] + Math.random() * (blobs[group][2] - blobs[group][1]);
        x = size / 2 + (Math.random() - .5) * size * .72;
        y = size / 2 + (Math.random() - .5) * size * .72;
        g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,' + blobs[group][3] + ')');
        g.addColorStop(.55, 'rgba(255,255,255,' + (blobs[group][3] * .42) + ')');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, r, 0, 6.2832);
        c.fill();
      }
    }
    edge = c.createRadialGradient(size / 2, size / 2, size * .34, size / 2, size / 2, size * .5);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = edge;
    c.fillRect(0, 0, size, size);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = 'rgb(' + rgb + ')';
    c.fillRect(0, 0, size, size);
    return s;
  }

  function fieldCenter() {
    var top = document.querySelector('.topbar'), hand = document.querySelector('.hand');
    var a = top ? top.getBoundingClientRect().bottom : 0;
    var b = hand ? hand.getBoundingClientRect().top : window.innerHeight;
    if (!(b > a)) return window.innerHeight / 2;
    return a + (b - a) / 2;
  }

  /* The banner is a full-window grid, so padding moves its text to the felt centre. */
  function placeBanner(el) {
    if (window.innerWidth <= 760) return;
    var y = fieldCenter();
    el.style.paddingBottom = Math.max(0, Math.round(window.innerHeight - y * 2)) + 'px';
  }

  function turnSmoke(el) {
    placeBanner(el);
    if (reduce || window.innerWidth <= 760) return;
    el.classList.add('turn-banner--ember');
    if (!puffWarm) {
      puffWarm = makePuff('255,138,62');
      puffGold = makePuff('255,206,142');
      puffDark = makePuff('104,84,64');
      puffShade = makePuff('22,15,10');
    }

    var run = ++smokeRun;
    // a new turn can cut the previous banner short: drop its leftover layer
    Array.prototype.forEach.call(document.querySelectorAll('.turn-smoke-layer'), function (n) {
      n.remove();
    });
    var W = Math.min(620, Math.round(window.innerWidth * .5));
    var H = 48;
    var cy = fieldCenter();
    var fs = parseFloat(window.getComputedStyle(el).fontSize) || 40;
    var layer = document.createElement('div');
    layer.className = 'turn-smoke-layer';
    layer.style.width = W + 'px';
    layer.style.height = H + 'px';
    layer.style.left = Math.round((window.innerWidth - W) / 2) + 'px';
    layer.style.top = Math.round(cy + fs * .46 + 26) + 'px';

    var cv = document.createElement('canvas');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr;
    cv.height = H * dpr;
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    layer.appendChild(cv);
    el.appendChild(layer);

    var c = cv.getContext('2d');
    c.scale(dpr, dpr);

    var embers = [], spawnAt = 0, born = performance.now(), prev = born;
    var DUR = 1400;
    var baseY = H * .62;

    function spawn() {
      if (embers.length > 14) return;
      embers.push({
        x: W * .5 + (Math.random() - .5) * W * .72,
        y: baseY - 1,
        vx: (Math.random() - .5) * 9,
        vy: -(10 + Math.random() * 16),
        r: .5 + Math.random() * .9,
        life: 0
      });
    }

    function draw(time) {
      if (run !== smokeRun) return;
      var dt = Math.min(.05, (time - prev) / 1000);
      prev = time;
      var age = time - born;
      if (age < 900 && time - spawnAt > 40) {
        spawnAt = time;
        spawn();
      }
      c.clearRect(0, 0, W, H);

      var inOut = Math.max(0, Math.min(1, age / 150)) * Math.max(0, 1 - Math.max(0, age - 800) / 600);
      var flick = .86 + .14 * Math.sin(time / 47) * Math.sin(time / 113);
      var t = time / 1000;
      var x, nx, taper, h, g;

      c.globalCompositeOperation = 'lighter';

      // a thin flame line: small tongues of fire right under the words
      var step = 4;
      for (x = 0; x <= W; x += step) {
        nx = (x / W - .5) * 2;
        taper = Math.max(0, 1 - Math.abs(nx));
        taper *= taper;
        var wave = Math.sin(x * .05 + t * 6.4) * .5 + Math.sin(x * .021 - t * 3.7) * .5;
        h = (4 + 9 * (0.55 + 0.45 * wave)) * taper + 1;
        g = c.createLinearGradient(0, baseY - h, 0, baseY + 2);
        g.addColorStop(0, 'rgba(255,110,26,0)');
        g.addColorStop(.5, 'rgba(255,136,40,' + (.34 * inOut * flick * taper) + ')');
        g.addColorStop(.85, 'rgba(255,190,96,' + (.6 * inOut * flick * taper) + ')');
        g.addColorStop(1, 'rgba(255,230,175,' + (.8 * inOut * flick * taper) + ')');
        c.fillStyle = g;
        c.fillRect(x, baseY - h, step + 1, h + 3);
      }

      // hot core of the line
      c.globalAlpha = .5 * inOut * flick;
      c.strokeStyle = 'rgba(255,214,150,1)';
      c.lineWidth = 1.3;
      c.lineCap = 'round';
      c.beginPath();
      for (x = W * .1; x <= W * .9; x += 8) {
        nx = (x / W - .5) * 2;
        taper = Math.max(0, 1 - Math.abs(nx));
        var yy = baseY + Math.sin(x * .06 + t * 5.2) * 1.4 * taper;
        if (x === W * .1) c.moveTo(x, yy); else c.lineTo(x, yy);
      }
      c.stroke();

      // a few sparks, low and short
      for (var e = 0; e < embers.length; e++) {
        var m = embers[e];
        m.life += dt;
        if (m.life > .9) continue;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.vy += 10 * dt;
        var ea = Math.max(0, 1 - m.life / .9) * inOut;
        c.globalAlpha = ea * .6;
        c.fillStyle = 'rgba(255,214,150,1)';
        c.beginPath();
        c.arc(m.x, m.y, m.r, 0, 6.2832);
        c.fill();
      }

      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';

      if (age < DUR) {
        requestAnimationFrame(draw);
      } else {
        layer.style.opacity = '0';
        window.setTimeout(function () {
          if (layer.parentNode) layer.remove();
        }, 260);
      }
    }

    requestAnimationFrame(draw);
  }

  function inspectFloaters(root) {
    if (!root || root.nodeType !== 1) return;
    var found = [];
    if (root.classList && root.classList.contains('floater')) found.push(root);
    if (root.querySelectorAll) found = found.concat(Array.prototype.slice.call(root.querySelectorAll('.floater')));
    found.forEach(function (f) {
      if (seen.has(f)) return;
      seen.add(f);
      var damage = f.classList.contains('floater--damage');
      var heal = f.classList.contains('floater--heal');
      if (!damage && !heal) return;
      var amount = Math.abs(parseInt((f.textContent || '').replace(/[^0-9]/g, ''), 10) || 1);
      var p = floaterPoint(f);
      burst(p.x, p.y, damage ? 'damage' : 'heal', damage && amount >= 4);
      if (damage && amount >= 4) flash('damage', amount >= 7);
    });
  }

  function turnPulse() {
    if (reduce) return;
    flash('turn', false);
    var table = document.querySelector('.table');
    if (!table) return;
    table.classList.remove('wow-turn-sweep');
    void table.offsetWidth;
    table.classList.add('wow-turn-sweep');
    window.setTimeout(function () {
      table.classList.remove('wow-turn-sweep');
    }, 900);
  }

  function watchTurn() {
    var node = document.querySelector('.topbar__turn');
    if (!node) return;
    if (node !== turnNode) {
      turnNode = node;
      lastTurn = node.textContent.replace(/\s+/g, ' ').trim();
      return;
    }
    var text = node.textContent.replace(/\s+/g, ' ').trim();
    if (!text || text === lastTurn) return;
    lastTurn = text;
    turnPulse();
  }

  function watchMutations(mutations) {
    mutations.forEach(function (mutation) {
      Array.prototype.forEach.call(mutation.addedNodes || [], function (node) {
        inspectFloaters(node);
        if (node.nodeType === 1) {
          if (node.classList && node.classList.contains('banner')) turnSmoke(node);
          else if (node.querySelector) {
            Array.prototype.forEach.call(node.querySelectorAll('.banner'), turnSmoke);
          }
        }
      });
    });
    watchTurn();
  }

  function onPointerDown(event) {
    if (reduce) return;
    var card = event.target.closest && event.target.closest('.card');
    if (!card || !card.classList.contains('is-playable')) return;
    burst(event.clientX, event.clientY, 'card', false);
  }

  function onClick(event) {
    if (reduce) return;
    var power = event.target.closest && event.target.closest('.hero__power');
    if (!power || power.disabled) return;
    var r = power.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 'power', true);
    flash('power', false);
  }

  function boot() {
    fxLayer();
    new MutationObserver(watchMutations).observe(document.body, { childList: true, subtree: true, characterData: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('click', onClick);
    watchTurn();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
