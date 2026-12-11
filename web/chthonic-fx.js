/* Chthonic combat FX.
   Sounds are synthesized live with WebAudio (no AI samples, no external files).
   Visuals are built from DOM/SVG at the target card. */
(function () {
  'use strict';
  if (window.__shushmorChthonicFx) return;
  window.__shushmorChthonicFx = true;

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var A = null, buses = null, noiseBuf = null, voices = 0, last = {};
  var CHARGE_WINDOW = 2500;
  var pendingCharge = { player: 0, enemy: 0 };
  var lastSound = { ward: 0, defense: 0 };
  var lastDefenseDrop = 0, lastShake = 0;
  var lastPointer = null, shieldDrop = null;

  /* ---------- audio ---------- */

  function ensureAudio() {
    if (A) {
      if (A.state === 'suspended') A.resume().catch(function () {});
      return A;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    A = new AC();
    var comp = A.createDynamicsCompressor();
    comp.threshold.value = -13;
    comp.knee.value = 8;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    var master = A.createGain();
    master.gain.value = 1.0;
    var dry = A.createGain();
    dry.gain.value = 0.95;
    var conv = A.createConvolver();
    conv.buffer = makeIR(A, 3.1, 2.35);
    var wet = A.createGain();
    wet.gain.value = 0.34;
    dry.connect(master);
    conv.connect(wet);
    wet.connect(master);
    master.connect(comp);
    comp.connect(A.destination);
    buses = { dry: dry, wetIn: conv };
    noiseBuf = makeNoise(A, 3);
    return A;
  }

  function makeNoise(c, sec) {
    var n = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function makeIR(c, sec, decay) {
    var rate = c.sampleRate, n = Math.floor(rate * sec), b = c.createBuffer(2, n, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = b.getChannelData(ch), lp = 0;
      for (var i = 0; i < n; i++) {
        var x = Math.random() * 2 - 1;
        lp = lp * 0.74 + x * 0.26;
        d[i] = lp * Math.pow(1 - i / n, decay);
      }
      for (var k = 1; k <= 7; k++) {
        var idx = Math.floor(rate * (0.011 + k * 0.023) + (ch ? rate * 0.004 : 0));
        if (idx < n) d[idx] += (k % 2 ? 1 : -1) * (0.5 / k);
      }
    }
    return b;
  }

  function bus(wetAmt) {
    var g = A.createGain();
    g.gain.value = 1;
    g.connect(buses.dry);
    if (wetAmt) {
      var w = A.createGain();
      w.gain.value = wetAmt;
      g.connect(w);
      w.connect(buses.wetIn);
    }
    return g;
  }

  function noiseSrc() {
    var s = A.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    return s;
  }

  function tone(type, f0, f1, t, dur, peak, out, glide) {
    var o = A.createOscillator(), g = A.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + (glide || dur * 0.6));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function puff(t, dur, type, freq, q, peak, out, atk) {
    var s = noiseSrc(), f = A.createBiquadFilter(), g = A.createGain();
    f.type = type || 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q || 1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + (atk || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t);
    s.stop(t + dur + 0.03);
    return f;
  }

  function shaper() {
    var n = 1024, curve = new Float32Array(n), k = 2.6;
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * k) / Math.tanh(k);
    }
    var w = A.createWaveShaper();
    w.curve = curve;
    w.oversample = '2x';
    return w;
  }

  function ready() {
    if (document.hidden) return null;
    var ctx = ensureAudio();
    if (!ctx) return null;
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    if (voices > 9) return null;
    voices++;
    setTimeout(function () { voices = Math.max(0, voices - 1); }, 2600);
    return ctx;
  }

  function throttled(name, ms) {
    var now = performance.now();
    if (now - (last[name] || 0) < ms) return false;
    last[name] = now;
    return true;
  }

  /* Heavy mass hitting wet wood: low thump, short cracks, body ring, long echo. */
  function woodImpact() {
    if (!throttled('wood', 160) || !ready()) return false;
    var t = A.currentTime + 0.012;
    var out = bus(0.5), sh = shaper();
    sh.connect(out);

    tone('sine', 152, 46, t, 0.46, 0.95, sh, 0.17);
    tone('triangle', 208, 118, t, 0.14, 0.3, sh, 0.09);

    var bursts = [0, 0.019, 0.043, 0.072];
    for (var i = 0; i < bursts.length; i++) {
      puff(t + bursts[i], 0.055, 'bandpass', 1900 + Math.random() * 2100, 1.2, 0.34 - i * 0.05, sh, 0.003);
    }
    puff(t, 0.62, 'bandpass', 470, 11, 0.2, sh, 0.006);
    puff(t + 0.004, 0.42, 'bandpass', 760, 8, 0.13, sh, 0.005);
    puff(t, 0.09, 'highpass', 3400, 0.9, 0.14, sh, 0.002);

    var d = A.createDelay(0.7), fb = A.createGain(), wet = A.createGain();
    d.delayTime.value = 0.19;
    fb.gain.value = 0.3;
    wet.gain.value = 0.42;
    out.connect(d);
    d.connect(fb);
    fb.connect(d);
    d.connect(wet);
    wet.connect(out);
    return true;
  }

  /* Fast gust of wind: swept noise, low body, delay echo, stereo drift. */
  function windRush() {
    if (!throttled('wind', 170) || !ready()) return false;
    var t = A.currentTime + 0.008;
    var out = bus(0.5);

    var src = noiseSrc(), bp = A.createBiquadFilter(), g = A.createGain();
    bp.type = 'bandpass';
    bp.Q.value = 0.85;
    bp.frequency.setValueAtTime(240, t);
    bp.frequency.exponentialRampToValueAtTime(1500, t + 0.27);
    bp.frequency.exponentialRampToValueAtTime(330, t + 1.15);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.68, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    src.connect(bp);
    bp.connect(g);

    if (A.createStereoPanner) {
      var pan = A.createStereoPanner();
      pan.pan.setValueAtTime(-0.55, t);
      pan.pan.linearRampToValueAtTime(0.55, t + 0.9);
      g.connect(pan);
      pan.connect(out);
    } else {
      g.connect(out);
    }
    src.start(t);
    src.stop(t + 1.3);

    var d = A.createDelay(0.7), fb = A.createGain(), wet = A.createGain();
    d.delayTime.value = 0.26;
    fb.gain.value = 0.33;
    wet.gain.value = 0.5;
    g.connect(d);
    d.connect(fb);
    fb.connect(d);
    d.connect(wet);
    wet.connect(out);

    puff(t, 1.0, 'lowpass', 430, 0.6, 0.22, out, 0.12);
    puff(t, 0.19, 'bandpass', 1850, 1.4, 0.42, out, 0.004);
    return true;
  }

  /* Chthonic ward: sub drone, stone drop, inharmonic gong, indrawn breath, whisper. */
  function wardSeal() {
    if (!throttled('ward', 220) || !ready()) return false;
    var t = A.currentTime + 0.01;
    var out = bus(0.62);

    tone('sine', 215, 52, t, 0.34, 0.55, out, 0.07);
    puff(t, 0.13, 'bandpass', 1450, 1.2, 0.3, out, 0.002);
    tone('sine', 46, 44, t, 2.6, 0.22, out, 2.2);
    tone('sine', 47.6, 45.2, t, 2.6, 0.16, out, 2.2);
    tone('sine', 112, 36, t, 0.58, 0.62, out, 0.3);
    puff(t, 0.52, 'lowpass', 300, 0.7, 0.3, out, 0.01);

    var ratios = [1, 2.37, 3.43, 4.71, 5.94, 7.12];
    for (var i = 0; i < ratios.length; i++) {
      var dur = 1.45 + i * 0.3;
      var o = A.createOscillator(), gn = A.createGain();
      o.type = i < 2 ? 'sine' : 'triangle';
      o.frequency.value = 92 * ratios[i] * (1 + (Math.random() - 0.5) * 0.007);
      gn.gain.setValueAtTime(0.0001, t + 0.01);
      gn.gain.exponentialRampToValueAtTime(0.16 / (1 + i * 0.55), t + 0.03 + i * 0.012);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(gn);
      gn.connect(out);
      o.start(t);
      o.stop(t + dur + 0.05);
    }

    var s1 = noiseSrc(), f1 = A.createBiquadFilter(), g1 = A.createGain();
    f1.type = 'bandpass';
    f1.Q.value = 1.1;
    f1.frequency.setValueAtTime(260, t);
    f1.frequency.exponentialRampToValueAtTime(2300, t + 0.42);
    g1.gain.setValueAtTime(0.0001, t);
    g1.gain.exponentialRampToValueAtTime(0.3, t + 0.42);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.64);
    s1.connect(f1);
    f1.connect(g1);
    g1.connect(out);
    s1.start(t);
    s1.stop(t + 0.72);

    var s2 = noiseSrc(), f2 = A.createBiquadFilter(), g2 = A.createGain();
    f2.type = 'highpass';
    f2.frequency.value = 1900;
    g2.gain.setValueAtTime(0.0001, t + 0.18);
    g2.gain.exponentialRampToValueAtTime(0.07, t + 0.5);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    s2.connect(f2);
    f2.connect(g2);
    g2.connect(out);
    s2.start(t + 0.18);
    s2.stop(t + 1.7);
    return true;
  }

  /* ---------- visuals ---------- */

  function layer() {
    var l = document.getElementById('chthonic-fx-layer');
    if (!l) {
      l = document.createElement('div');
      l.id = 'chthonic-fx-layer';
      l.setAttribute('aria-hidden', 'true');
      document.body.appendChild(l);
    }
    if (l.childElementCount > 120) l.innerHTML = '';
    return l;
  }

  function rectOf(el) {
    if (!el || !el.getBoundingClientRect) return null;
    var r = el.getBoundingClientRect();
    return r.width && r.height ? r : null;
  }

  function byUid(uid) {
    if (uid == null) return null;
    return document.querySelector('.minion[data-uid="' + String(uid) + '"]');
  }

  function later(el, ms) {
    setTimeout(function () {
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }, ms);
  }

  function dashFx(el) {
    var r = rectOf(el);
    if (!r) return;
    var L = layer();
    var n = reduced ? 3 : 9;
    for (var i = 0; i < n; i++) {
      var st = document.createElement('i');
      st.className = 'cfx-streak';
      var len = Math.max(30, r.width * (0.8 + Math.random() * 1.6));
      st.style.left = (r.left - len * 0.55) + 'px';
      st.style.top = (r.top + r.height * (0.12 + Math.random() * 0.76)) + 'px';
      st.style.width = len + 'px';
      st.style.setProperty('--cfx-dx', (len * 0.85).toFixed(0) + 'px');
      st.style.transform = 'rotate(' + ((Math.random() - 0.5) * 5).toFixed(1) + 'deg)';
      st.style.animationDelay = (Math.random() * 70).toFixed(0) + 'ms';
      L.appendChild(st);
      later(st, 1000);
    }
    var g = document.createElement('span');
    g.className = 'cfx-gust';
    g.style.left = (r.left + r.width * 0.5 - r.width * 0.9) + 'px';
    g.style.top = (r.top - r.height * 0.35) + 'px';
    g.style.width = (r.width * 1.8) + 'px';
    g.style.height = (r.height * 1.7) + 'px';
    L.appendChild(g);
    later(g, 800);

    el.classList.add('cfx-dash-glow');
    setTimeout(function () { el.classList.remove('cfx-dash-glow'); }, 460);
  }

  function wardFx(el) {
    var r = rectOf(el);
    if (!r) return;
    var L = layer();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var size = Math.max(r.width, r.height) * 1.9;

    var outer = document.createElement('div');
    outer.className = 'cfx-rune cfx-rune--outer';
    outer.style.left = cx + 'px';
    outer.style.top = cy + 'px';
    outer.style.width = size + 'px';
    outer.style.height = size + 'px';
    outer.innerHTML = runeSvg(size, true);
    L.appendChild(outer);
    later(outer, 1600);

    var inner = document.createElement('div');
    inner.className = 'cfx-rune';
    inner.style.left = cx + 'px';
    inner.style.top = cy + 'px';
    inner.style.width = size + 'px';
    inner.style.height = size + 'px';
    inner.innerHTML = runeSvg(size, false);
    L.appendChild(inner);
    later(inner, 1700);

    el.classList.add('cfx-ward-glow');
    setTimeout(function () { el.classList.remove('cfx-ward-glow'); }, 1560);
  }

  function defenseFx(el) {
    var r = rectOf(el);
    if (!r) return;
    var L = layer();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var size = Math.max(r.width, r.height) * 1.7;

    var svg = document.createElement('div');
    svg.className = 'cfx-crack';
    svg.style.left = cx + 'px';
    svg.style.top = cy + 'px';
    svg.style.width = size + 'px';
    svg.style.height = size + 'px';
    svg.innerHTML = crackSvg(size, reduced ? 3 : 6);
    L.appendChild(svg);
    later(svg, 1200);

    el.classList.add('cfx-quake');
    setTimeout(function () { el.classList.remove('cfx-quake'); }, 380);
  }

  function defenseSvg() {
    return '<svg viewBox="0 0 64 76" width="100%" height="100%" aria-hidden="true">' +
      '<path d="M32 2 60 10v26c0 20-14 30-28 38C18 66 4 56 4 36V10z" fill="rgba(46,30,14,.95)" stroke="rgba(210,175,110,.95)" stroke-width="2.4"/>' +
      '<path d="M32 14v42M16 30h32" stroke="rgba(180,140,80,.7)" stroke-width="2"/>' +
      '<circle cx="32" cy="34" r="10" fill="none" stroke="rgba(230,200,140,.55)" stroke-width="1.2" stroke-dasharray="3 4"/>' +
      '<rect x="24" y="28" width="16" height="12" rx="2" fill="rgba(90,60,28,.7)" stroke="rgba(210,175,110,.6)" stroke-width="1"/>' +
      '</svg>';
  }

  function startDefenseDrop(x, y, target) {
    var L = layer();
    var size = 150;
    var d = document.createElement('div');
    d.className = 'cfx-defense-drop';
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    d.style.width = size + 'px';
    d.style.height = (size * 1.16) + 'px';
    d.style.animationDuration = '0.9s';
    var di = document.createElement('img');
    di.src = './art/vfx/defense.png';
    di.className = 'cfx-raster-fx';
    di.style.width = '100%';
    di.style.height = '100%';
    di.style.mixBlendMode = 'screen';
    d.appendChild(di);
    L.appendChild(d);
    var trails = reduced ? 1 : 3;
    for (var tr = 1; tr <= trails; tr++) {
      var t = document.createElement('div');
      t.className = 'cfx-defense-drop';
      t.style.left = x + 'px';
      t.style.top = y + 'px';
      t.style.width = size + 'px';
      t.style.height = (size * 1.16) + 'px';
      t.style.opacity = '0.16';
      t.style.filter = 'blur(4px)';
      t.style.animationDelay = (tr * 70) + 'ms';
      t.style.animationDuration = '1.8s';
      var ti = document.createElement('img');
      ti.src = './art/vfx/defense.png';
      ti.className = 'cfx-raster-fx';
      ti.style.width = '100%';
      ti.style.height = '100%';
      ti.style.mixBlendMode = 'screen';
      t.appendChild(ti);
      L.appendChild(t);
      later(t, 1040);
    }
    setTimeout(function () {
      if (d.parentNode) d.parentNode.removeChild(d);
      var tbl = document.querySelector('.table');
      if (tbl) { tbl.classList.add('cfx-shake'); setTimeout(function () { tbl.classList.remove('cfx-shake'); }, 320); }
      var r = target ? rectOf(target) : null;
      var cx = r ? r.left + r.width / 2 : x;
      var cy = r ? r.top + r.height / 2 : y;
      if (woodImpact()) lastSound.defense = performance.now();
      crackBurstAt(cx, cy, r ? r.width : 72, target);
    }, 1800);
  }

  function crackBurstAt(cx, cy, width, el) {
    var L = layer();
    var size = Math.max(100, width * 1.8);
    var img = document.createElement('img');
    img.src = './art/vfx/crack.png';
    img.className = 'cfx-raster-fx';
    img.style.left = cx + 'px';
    img.style.top = cy + 'px';
    img.style.width = size + 'px';
    img.style.height = size + 'px';
    img.style.margin = (-(size/2)) + 'px 0 0 ' + (-(size/2)) + 'px';
    img.style.mixBlendMode = 'screen';
    L.appendChild(img);
    later(img, 2400);

    var shock = document.createElement('div');
    shock.className = 'cfx-shock';
    shock.style.left = cx + 'px';
    shock.style.top = cy + 'px';
    shock.style.width = size + 'px';
    shock.style.height = (size * 0.62) + 'px';
    L.appendChild(shock);
    later(shock, 700);

    if (el) {
      el.classList.add('cfx-quake');
      setTimeout(function () { el.classList.remove('cfx-quake'); }, 380);
    }
  }

  function startShieldDrop(x, y) {
    var L = layer();
    var size = 120;
    var d = document.createElement('div');
    d.className = 'cfx-shield-drop';
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    d.style.width = size + 'px';
    d.style.height = (size * 1.16) + 'px';
    for (var tr = 1; tr <= 3; tr++) {
      var t = document.createElement('div');
      t.className = 'cfx-shield-drop';
      t.style.left = x + 'px';
      t.style.top = y + 'px';
      t.style.width = size + 'px';
      t.style.height = (size * 1.16) + 'px';
      t.style.opacity = '0.18';
      t.style.filter = 'blur(4px)';
      t.style.animationDelay = (tr * 60) + 'ms';
      t.style.animationDuration = '0.84s';
      var ti = document.createElement('img');
      ti.src = './art/vfx/ward.png';
      ti.className = 'cfx-raster-fx';
      ti.style.width = '100%';
      ti.style.height = '100%';
      ti.style.mixBlendMode = 'screen';
      t.appendChild(ti);
      L.appendChild(t);
      later(t, 1040);
    }
    d.style.animationDuration = '0.84s';
    var di = document.createElement('img');
    di.src = './art/vfx/ward.png';
    di.className = 'cfx-raster-fx';
    di.style.width = '100%';
    di.style.height = '100%';
    di.style.mixBlendMode = 'screen';
    d.appendChild(di);
    L.appendChild(d);
    var drop = { at: performance.now(), el: null };
    shieldDrop = drop;
    setTimeout(function () {
      if (d.parentNode) d.parentNode.removeChild(d);
      var tbl = document.querySelector('.table');
      if (tbl) { tbl.classList.add('cfx-shake'); setTimeout(function(){tbl.classList.remove('cfx-shake');},320); }
      var target = drop.el;
      var r = target ? rectOf(target) : null;
      var cx = r ? r.left + r.width / 2 : x;
      var cy = r ? r.top + r.height / 2 : y;
      crackBurstAt(cx, cy, r ? r.width : 72, target);
      setTimeout(function () { if (target) wardFx(target); }, 110);
      shieldDrop = null;
    }, 840);
  }

  function impactSlam() {
    if (!throttled('slam', 120) || !ready()) return false;
    var t = A.currentTime + 0.004;
    var out = bus(0.65), sh = shaper();
    sh.connect(out);
    tone('sine', 118, 32, t, 0.78, 1.0, sh, 0.2);
    tone('sine', 58, 27, t + 0.008, 0.98, 0.62, sh, 0.45);
    var bursts = [0, 0.013, 0.029, 0.049, 0.078];
    for (var i = 0; i < bursts.length; i++) {
      puff(t + bursts[i], 0.06, 'bandpass', 1700 + Math.random() * 2400, 1.25, 0.44 - i * 0.05, sh, 0.002);
    }
    puff(t, 0.82, 'bandpass', 390, 12, 0.27, sh, 0.005);
    puff(t, 0.52, 'bandpass', 680, 8, 0.19, sh, 0.004);
    puff(t, 0.12, 'highpass', 3100, 0.8, 0.24, sh, 0.002);
    var d = A.createDelay(0.7), fb = A.createGain(), wet = A.createGain();
    d.delayTime.value = 0.19;
    fb.gain.value = 0.32;
    wet.gain.value = 0.5;
    out.connect(d);
    d.connect(fb);
    fb.connect(d);
    d.connect(wet);
    wet.connect(out);
    setTimeout(function () { wardSeal(); }, 130);
    return true;
  }

  function shieldDropSound() {
    if (!throttled('drop', 300) || !ready()) return false;
    var t = A.currentTime + 0.005;
    var out = bus(0.55);
    var s = noiseSrc(), f = A.createBiquadFilter(), g = A.createGain();
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(2300, t);
    f.frequency.exponentialRampToValueAtTime(240, t + 0.28);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.29);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t);
    s.stop(t + 0.31);
    tone('sine', 240, 38, t, 0.3, 0.4, out, 0.22);
    setTimeout(function () { impactSlam(); }, 420);
    return true;
  }

  function runeSvg(size, outer) {
    var ticks = '', i, a, x1, y1, x2, y2, r1 = outer ? 74 : 84, r2 = outer ? 92 : 96;
    for (i = 0; i < 12; i++) {
      a = (i * Math.PI) / 6;
      x1 = (Math.cos(a) * r1).toFixed(1);
      y1 = (Math.sin(a) * r1).toFixed(1);
      x2 = (Math.cos(a) * r2).toFixed(1);
      y2 = (Math.sin(a) * r2).toFixed(1);
      ticks += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="rgba(150,230,190,.6)" stroke-width="1.4"/>';
    }
    var tri = outer
      ? '<path d="M0,-62 L54,31 L-54,31 Z" fill="none" stroke="rgba(96,190,146,.28)" stroke-width="1"/>'
      : '<path d="M0,-70 L60,35 L-60,35 Z M0,70 L-60,-35 L60,-35 Z" fill="none" stroke="rgba(126,220,178,.38)" stroke-width="1.1"/>';
    return '<svg viewBox="-100 -100 200 200" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<circle r="' + (outer ? 92 : 87) + '" fill="none" stroke="rgba(110,200,158,.34)" stroke-width="1" stroke-dasharray="2 6"/>' +
      '<circle r="64" fill="none" stroke="rgba(90,180,140,.22)" stroke-width=".8"/>' +
      tri + ticks + '</svg>';
  }

  function crackSvg(size, count) {
    var paths = '', i, j, x, y, d, a;
    for (i = 0; i < count; i++) {
      a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      x = 0; y = 0; d = 'M0,0';
      for (j = 0; j < 4; j++) {
        var step = 12 + Math.random() * 10;
        a += (Math.random() - 0.5) * 0.55;
        x += Math.cos(a) * step;
        y += Math.sin(a) * step;
        d += ' L' + x.toFixed(1) + ',' + y.toFixed(1);
      }
      paths += '<path d="' + d + '" stroke-width="' + (1.6 - i * 0.12).toFixed(2) + '" style="--cfx-len:110"/>';
    }
    return '<svg viewBox="-60 -60 120 120" width="' + size + '" height="' + size + '" aria-hidden="true">' + paths + '</svg>';
  }

  /* ---------- wiring ---------- */

  function cardDef(cardId) {
    var list = window.__shushmorCards;
    return (list && list[cardId]) || null;
  }

  function isCharge(cardId) {
    var def = cardDef(cardId);
    return !!(def && def.keywords && def.keywords.indexOf('charge') >= 0);
  }

  function effectOf(cardId) {
    var def = cardDef(cardId);
    return (def && (def.spell || def.battlecry)) || null;
  }

  function onCardPlay(event) {
    var d = (event && event.detail) || {};
    if (isCharge(d.cardId)) pendingCharge[d.side === 'enemy' ? 'enemy' : 'player'] = performance.now();
    var eff = effectOf(d.cardId);
    if (eff && eff.type === 'divineShield') {
      var pt = dropPoint();
      startShieldDrop(pt.x, pt.y);
      if (shieldDropSound()) lastSound.ward = performance.now();
    } else if (eff && eff.type === 'buffTaunt') {
      if (performance.now() - lastDefenseDrop > 1200) {
        lastDefenseDrop = performance.now();
        var pt = dropPoint();
        startDefenseDrop(pt.x, pt.y, null);
      }
    }
  }

  function watchClass(uid, cls, done) {
    var started = performance.now();
    (function step() {
      var el = byUid(uid);
      if (el && el.classList.contains(cls)) { done(el); return; }
      if (performance.now() - started < 1400) setTimeout(step, 55);
    })();
  }

  function stripFx(kind, x, y, angle, scale) {
    var L = layer();
    var wrap = document.createElement('div');
    wrap.className = 'cfx-strip-wrap';
    wrap.style.left = Math.round(x) + 'px';
    wrap.style.top = Math.round(y) + 'px';
    wrap.style.transform = 'rotate(' + (angle || 0) + 'deg) scale(' + (scale || 1) + ')';
    var pop = document.createElement('div');
    pop.className = 'cfx-strip-pop cfx-strip-pop--' + kind;
    var strip = document.createElement('div');
    strip.className = 'cfx-strip cfx-strip--' + kind;
    if (reduced) {
      strip.classList.add('cfx-strip--still');
      pop.style.animation = 'none';
    }
    pop.appendChild(strip);
    wrap.appendChild(pop);
    L.appendChild(wrap);
    later(wrap, reduced ? 240 : (kind === 'attack' ? 460 : 500));
  }

  function heroOrb(side) {
    return document.querySelector('.hero--' + side + ' .hero__orb') || document.querySelector('.hero--' + side);
  }

  function targetNode(t) {
    if (!t) return null;
    if (t.uid != null) {
      var m = byUid(t.uid);
      if (m) return m;
    }
    return heroOrb(t.side === 'enemy' ? 'enemy' : 'player');
  }

  function rasterAttack(attacker, target) {
    var tr = rectOf(target);
    if (!tr) return;
    var ar = rectOf(attacker);
    var tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2;
    var angle = 0;
    if (ar) {
      var ax = ar.left + ar.width / 2, ay = ar.top + ar.height / 2;
      angle = Math.atan2(ty - ay, tx - ax) * 180 / Math.PI;
    }
    var ix = tx, iy = ty;
    if (ar) {
      var rad = angle * Math.PI / 180;
      ix -= Math.cos(rad) * tr.width * 0.16;
      iy -= Math.sin(rad) * tr.height * 0.16;
    }
    stripFx('attack', ix, iy, angle, 1.0);
    if (performance.now() - lastShake > 180) {
      lastShake = performance.now();
      var tbl = document.querySelector('.table');
      if (tbl) {
        tbl.classList.add('cfx-shake');
        setTimeout(function () { tbl.classList.remove('cfx-shake'); }, 200);
      }
    }
  }

  function onCombat(event) {
    var d = (event && event.detail) || {};
    var side = d.side === 'enemy' ? 'enemy' : 'player';

    if (d.type === 'attack') {
      var atkEl = d.attacker != null ? byUid(d.attacker) : null;
      var tgtSide = d.target && d.target.side ? d.target.side : (side === 'player' ? 'enemy' : 'player');
      var tgtEl = d.target ? targetNode(d.target) : heroOrb(tgtSide);
      if (tgtEl) rasterAttack(atkEl, tgtEl);
      return;
    }

    if (d.type === 'summon' && d.uid != null && pendingCharge[side] && performance.now() - pendingCharge[side] < CHARGE_WINDOW) {
      pendingCharge[side] = 0;
      windRush();
      var target = byUid(d.uid);
      if (target) setTimeout(function () { dashFx(byUid(d.uid)); }, 50);
      else setTimeout(function () { dashFx(byUid(d.uid)); }, 180);
      return;
    }

    if (d.type === 'buff' && d.uid != null) {
      var node = byUid(d.uid);
      var hadShield = !!(node && node.classList.contains('has-shield'));
      var hadTaunt = !!(node && node.classList.contains('has-taunt'));
      if (!hadShield && shieldDrop && performance.now() - shieldDrop.at < 1600) shieldDrop.el = node || shieldDrop.el;
      if (!hadShield) {
        watchClass(d.uid, 'has-shield', function (el) {
          if (shieldDrop && performance.now() - shieldDrop.at < 1600) { shieldDrop.el = el; return; }
          if (performance.now() - lastSound.ward > 1200) { if (wardSeal()) lastSound.ward = performance.now(); }
          wardFx(el);
        });
      }
      if (!hadTaunt) {
        watchClass(d.uid, 'has-taunt', function (el) {
          if (performance.now() - lastDefenseDrop <= 1200) { defenseFx(el); return; }
          lastDefenseDrop = performance.now();
          var r = rectOf(el);
          var x = r ? r.left + r.width / 2 : window.innerWidth / 2;
          var y = r ? r.top + r.height / 2 : window.innerHeight / 2;
          startDefenseDrop(x, y, el);
        });
      }
    }
  }

  window.addEventListener('shushmor:card-play', onCardPlay);
  window.addEventListener('shushmor:combat', onCombat);

  function unlock() {
    if (!A) ensureAudio();
    else if (A.state === 'suspended') A.resume().catch(function () {});
  }
  document.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  document.addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('touchstart', unlock, { capture: true, passive: true });
  window.addEventListener('pointerup', function (e) { lastPointer = { x: e.clientX, y: e.clientY, at: performance.now() }; }, { capture: true, passive: true });

  /* Watch the DOM for minions gaining Taunt, since combat events are not emitted for normal play. */
  try {
    var tauntObserver = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        if (m.type !== 'attributes' || m.attributeName !== 'class') return;
        var el = m.target;
        if (!el || !el.classList || !el.classList.contains('minion')) return;
        if (el.classList.contains('has-taunt')) {
          if (el.dataset.cfxTaunt) return;
          el.dataset.cfxTaunt = '1';
          if (performance.now() - lastDefenseDrop <= 1200) return;
          lastDefenseDrop = performance.now();
          var r = rectOf(el);
          var x = r ? r.left + r.width / 2 : window.innerWidth / 2;
          var y = r ? r.top + r.height / 2 : window.innerHeight / 2;
          startDefenseDrop(x, y, el);
        } else {
          delete el.dataset.cfxTaunt;
        }
      });
    });
    tauntObserver.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });
  } catch (_) {}


  function summonBurst(x, y) {
    stripFx('summon', x, y, 0, 1.15);
    if (!ready() || !A) return;
    try {
      var t = A.currentTime + 0.004;
      var out = bus(0.38);
      var buf = A.createBuffer(1, A.sampleRate * 0.35, A.sampleRate);
      var d = buf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; d[i] = (last + 0.02 * w) / 1.02; last = d[i]; d[i] *= 0.6; }
      var src = A.createBufferSource(); src.buffer = buf;
      var lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1200, t); lp.frequency.exponentialRampToValueAtTime(200, t + 0.35);
      var g = A.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      src.connect(lp); lp.connect(g); g.connect(out);
      src.start(t); src.stop(t + 0.36);
      var o = A.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.25);
      var og = A.createGain(); og.gain.setValueAtTime(0.6, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.31);
    } catch (_) {}
  }

  function arcaneTrail(x, y) {
    stripFx('summon', x, y, 0, 0.88);
    if (!ready() || !A) return;
    try {
      var t = A.currentTime + 0.004;
      var out = bus(0.3);
      var o1 = A.createOscillator(); o1.type = 'triangle'; o1.frequency.setValueAtTime(400, t); o1.frequency.exponentialRampToValueAtTime(1400, t + 0.25);
      var o2 = A.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(405, t); o2.frequency.exponentialRampToValueAtTime(1410, t + 0.25);
      var g = A.createGain(); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      var bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.2;
      o1.connect(bp); o2.connect(bp); bp.connect(g); g.connect(out);
      o1.start(t); o2.start(t); o1.stop(t + 0.41); o2.stop(t + 0.41);
      var buf = A.createBuffer(1, A.sampleRate * 0.25, A.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.3;
      var ns = A.createBufferSource(); ns.buffer = buf;
      var hpf = A.createBiquadFilter(); hpf.type = 'highpass'; hpf.frequency.value = 2000;
      var ng = A.createGain(); ng.gain.setValueAtTime(0.15, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      ns.connect(hpf); hpf.connect(ng); ng.connect(out);
      ns.start(t); ns.stop(t + 0.26);
    } catch (_) {}
  }

  var lastPtr = null;
  window.addEventListener('pointermove', function (e) { lastPtr = { x: e.clientX, y: e.clientY }; }, { passive: true });

  var lastCardPlayFx = 0;
  window.addEventListener('shushmor:card-play', function (e) {
    var d = e.detail || {};
    if (performance.now() - lastCardPlayFx < 120) return;
    lastCardPlayFx = performance.now();
    var kind = 'minion';
    try {
      var cards = window.__shushmorCards;
      if (cards && cards[d.cardId]) kind = cards[d.cardId].kind || kind;
    } catch (_) {}
    var x = (lastPtr && lastPtr.x) ? lastPtr.x : (window.innerWidth / 2);
    var y = (lastPtr && lastPtr.y) ? lastPtr.y : (window.innerHeight / 2);
    if (kind === 'spell') arcaneTrail(x, y); else summonBurst(x, y);
  });

  window.__shushmorChthonicFx = {
    charge: function (uid) { windRush(); dashFx(byUid(uid)); },
    ward: function (uid) { wardSeal(); wardFx(byUid(uid)); },
    defense: function (uid) { woodImpact(); defenseFx(byUid(uid)); },
    defenseDrop: function (x, y, uid) { startDefenseDrop(x, y, uid ? byUid(uid) : null); },
    shieldDrop: function (x, y) { startShieldDrop(x, y); },
    strip: function (kind, x, y, angle, scale) { stripFx(kind, x, y, angle, scale); }
  };
})();
window.__shushmorLevelsChthon={1:{name:`Кикимора`,title:`Тина у порога`,art:`../avatars/boss-kikimora-avatar`,deck:[[`kikimora`,3],[`drowned`,3],[`bannik`,3],[`bolotnik`,3],[`domovoi`,3],[`tina`,3],[`blackriver`,3],[`lights`,3],[`sglaz`,2],[`nagovor`,2],[`vodyanoy`,2],[`bezmolvie`,2],[`kostyanayarat`,2]]},2:{name:`Болотник`,title:`Чёрная речка`,art:`../avatars/boss-bolotnik-avatar`,deck:[[`bolotnik`,3],[`pamyat`,2],[`vodyanoy`,2],[`bannik`,2],[`kotbayun`,2],[`blackriver`,2],[`brod`,2],[`stuzha`,2],[`morok`,1],[`iznan`,1],[`sadko`,1],[`tina`,2],[`drowned`,2],[`bannik`,1],[`kotbayun`,1],[`blackriver`,1],[`stuzha`,1],[`brod`,1],[`pamyat`,1],[`morok`,1],[`iznan`,1],[`sadko`,1],[`sglaz`,1],[`nagovor`,1],[`gnilayalikhoradka`,1],[`bezmolvie`,1]]},3:{name:`Баба-Яга`,title:`Избушка на костях`,art:`../avatars/boss-baba-yaga-avatar`,deck:[[`baba`,4],[`vedma`,3],[`morok`,3],[`nagovor`,3],[`porcha`,2],[`kostigla`,2],[`trikarty`,2],[`sglaz`,1],[`grom`,1],[`domovoi`,1],[`bannik`,1],[`leshy`,1],[`trikarty`,1],[`kostigla`,1],[`vedma`,1],[`porcha`,1],[`morok`,1],[`nagovor`,1],[`baba`,1],[`kikimora`,1],[`drowned`,1],[`tina`,1],[`bannik`,1],[`leshy`,1],[`domovoi`,1],[`sglaz`,1],[`grom`,1],[`obrereg`,1],[`kostyanayarat`,2],[`gnilayalikhoradka`,2],[`prakh`,2]]},4:{name:`Кощей Бессмертный`,title:`Каменный круг`,art:`../avatars/boss-koschei-avatar`,deck:[[`koshchey`,5],[`megalith`,3],[`poloz`,3],[`leshy`,3],[`dobrynya`,3],[`obrereg`,3],[`igla`,2],[`krug`,2],[`snakeheart`,1],[`chudo`,1],[`grom`,1],[`koshchey`,1],[`megalith`,1],[`poloz`,1],[`obrereg`,1],[`igla`,1],[`krug`,1],[`leshy`,1],[`dobrynya`,1],[`snakeheart`,1],[`chudo`,1],[`grom`,1],[`priest`,1],[`znahar`,1],[`chudo`,1],[`krug`,1],[`megalith`,1],[`obrereg`,1],[`igla`,1],[`prakh`,2],[`kostyanayarat`,2]]},5:{name:`УР!`,title:`Змеиное сердце`,art:`../avatars/boss-ur-avatar`,deck:[[`zmey`,5],[`poloz`,3],[`priest`,3],[`snakeheart`,3],[`sanctuary`,3],[`iznan`,3],[`cheshuya`,3],[`ukus`,3],[`grom`,2],[`vodyanoy`,1],[`megalith`,1],[`zmey`,2],[`sanctuary`,1],[`cheshuya`,1],[`ukus`,1],[`snakeheart`,1],[`iznan`,1],[`poloz`,1],[`priest`,1],[`grom`,1],[`megalith`,1],[`vodyanoy`,1],[`obrereg`,1],[`krug`,1],[`chudo`,1],[`koshchey`,1],[`baba`,1],[`vedma`,1],[`morok`,1],[`sglaz`,1],[`gnilayalikhoradka`,2],[`prakh`,2]]}};
  // Difficulty state (normal | chthon)
  (function () {
    var d = 'normal';
    try { d = localStorage.getItem('shushmor-difficulty') === 'chthon' ? 'chthon' : 'normal'; } catch (_) {}
    window.__shushmorDifficulty = d;
    window.__setShushmorDifficulty = function (v) {
      window.__shushmorDifficulty = (v === 'chthon') ? 'chthon' : 'normal';
      try { localStorage.setItem('shushmor-difficulty', window.__shushmorDifficulty); } catch (_) {}
    };
  })();

/* Carved oak frame around the battle field. */
(function () {
  'use strict';
  if (window.__shushmorFieldFrame) return;
  window.__shushmorFieldFrame = true;

  var pending = false;

  function place(table, frame) {
    var enemy = table.querySelector('.side--enemy');
    var player = table.querySelector('.side--player');
    if (!enemy || !player) return;
    var tr = table.getBoundingClientRect();
    var er = enemy.getBoundingClientRect();
    var pr = player.getBoundingClientRect();
    var left = Math.min(er.left, pr.left) - tr.left;
    var top = er.top - tr.top;
    var right = Math.max(er.right, pr.right) - tr.left;
    var bottom = pr.bottom - tr.top;
    if (right <= left || bottom <= top) return;
    frame.style.left = Math.round(left) + 'px';
    frame.style.top = Math.round(top) + 'px';
    frame.style.width = Math.round(right - left) + 'px';
    frame.style.height = Math.round(bottom - top) + 'px';
  }

  function build() {
    var table = document.querySelector('.table');
    if (!table) return;
    var frame = table.querySelector('.field-frame');
    if (!frame) {
      frame = document.createElement('div');
      frame.className = 'field-frame';
      frame.setAttribute('aria-hidden', 'true');
      frame.innerHTML =
        '<i class="field-frame__h field-frame__h--top"></i>' +
        '<i class="field-frame__h field-frame__h--bottom"></i>' +
        '<i class="field-frame__v field-frame__v--left"></i>' +
        '<i class="field-frame__v field-frame__v--right"></i>' +
        '<i class="field-frame__c field-frame__c--tl"></i>' +
        '<i class="field-frame__c field-frame__c--tr"></i>' +
        '<i class="field-frame__c field-frame__c--br"></i>' +
        '<i class="field-frame__c field-frame__c--bl"></i>';
      table.appendChild(frame);
    }
    place(table, frame);
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      build();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
  else schedule();
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  try {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  } catch (_) {}
})();


/* Volumetric smoke around a hero portrait when the hero is healed. */
(function () {
  'use strict';
  if (window.__shushmorHealSmoke) return;
  window.__shushmorHealSmoke = true;

  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}

  var active = 0;

  function puff(wrap, d, index, total) {
    var angle = (index / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
    var dist = d * (0.58 + Math.random() * 0.4);
    var rise = d * (0.12 + Math.random() * 0.22);
    var size = 0.46 + Math.random() * 0.44;
    var depth = (Math.random() * 2 - 1) * d * 0.28;
    var el = document.createElement('i');
    el.style.setProperty('--x', (Math.cos(angle) * dist).toFixed(1) + 'px');
    el.style.setProperty('--y', (Math.sin(angle) * dist * 0.7 - rise).toFixed(1) + 'px');
    el.style.setProperty('--z', depth.toFixed(1) + 'px');
    el.style.setProperty('--sz', size.toFixed(2));
    el.style.setProperty('--rot', ((Math.random() * 2 - 1) * 90).toFixed(0) + 'deg');
    el.style.setProperty('--blur', (d * (0.02 + Math.random() * 0.03)).toFixed(1) + 'px');
    el.style.setProperty('--delay', (Math.random() * 0.32).toFixed(2) + 's');
    el.style.setProperty('--dur', (1.2 + Math.random() * 0.45).toFixed(2) + 's');
    wrap.appendChild(el);
  }

  function smokeAround(side) {
    var hero = document.querySelector('.hero--' + side);
    var orb = hero && hero.querySelector('.hero__orb');
    if (!orb) return;
    var r = orb.getBoundingClientRect();
    if (!r.width) return;
    var d = Math.max(r.width, r.height);
    var wrap = document.createElement('div');
    wrap.className = 'hero-smoke';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.left = (r.left + r.width / 2).toFixed(1) + 'px';
    wrap.style.top = (r.top + r.height / 2).toFixed(1) + 'px';
    wrap.style.setProperty('--d', d.toFixed(1) + 'px');
    var total = 14;
    for (var i = 0; i < total; i++) puff(wrap, d, i, total);
    document.body.appendChild(wrap);
    active++;
    setTimeout(function () {
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      active = Math.max(0, active - 1);
    }, 2000);
  }

  window.addEventListener('shushmor:combat', function (event) {
    var d = event && event.detail;
    if (!d || String(d.type || '').toLowerCase() !== 'heal') return;
    if (reduced || active > 2) return;
    var target = d.target || {};
    if (target.uid != null) return;
    smokeAround(target.side === 'enemy' ? 'enemy' : 'player');
  }, { passive: true });
})();

/* Volumetric 3D hit effects for minion cards. Four hand-built variants. */
(function () {
  'use strict';
  if (window.__shushmorCardHits) return;
  window.__shushmorCardHits = true;

  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}

  var KINDS = ['crack', 'splinter', 'wave', 'ash'];
  var DURATION = { crack: 780, splinter: 720, wave: 640, ash: 900 };
  var turn = 0;

  function rng(seed) {
    var s = (seed >>> 0) || 88675123;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function hash(value) {
    var str = String(value), h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h;
  }

  function svgEl(name, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]);
    return el;
  }

  function buildCracks(wrap, s, rand) {
    var svg = svgEl('svg', { viewBox: '0 0 100 100', class: 'chit-cracks', 'aria-hidden': 'true' });
    var cx = 36 + rand() * 28;
    var cy = 34 + rand() * 30;
    var arms = 5 + Math.floor(rand() * 3);
    for (var a = 0; a < arms; a++) {
      var angle = (a / arms) * Math.PI * 2 + (rand() - 0.5) * 0.8;
      var length = 30 + rand() * 30;
      var pts = [[cx, cy]];
      var steps = 3;
      for (var k = 1; k <= steps; k++) {
        var t = k / steps;
        var jitter = (rand() - 0.5) * 14;
        pts.push([
          cx + Math.cos(angle) * length * t + Math.cos(angle + Math.PI / 2) * jitter,
          cy + Math.sin(angle) * length * t + Math.sin(angle + Math.PI / 2) * jitter
        ]);
      }
      var d = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
      var deep = svgEl('path', { d: d, class: 'chit-crack chit-crack--deep', pathLength: '1' });
      var line = svgEl('path', { d: d, class: 'chit-crack', pathLength: '1' });
      deep.style.animationDelay = (a * 14) + 'ms';
      line.style.animationDelay = (a * 14 + 22) + 'ms';
      svg.appendChild(deep);
      svg.appendChild(line);
    }
    var pit = svgEl('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: '3.4', class: 'chit-pit' });
    svg.appendChild(pit);
    wrap.appendChild(svg);
  }

  function buildSplinters(wrap, s, rand) {
    var burst = document.createElement('i');
    burst.className = 'chit-impact';
    wrap.appendChild(burst);
    var count = 16;
    for (var i = 0; i < count; i++) {
      var angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.5;
      var dist = s * (0.55 + rand() * 0.6);
      var shard = document.createElement('i');
      shard.className = 'chit-wood';
      shard.style.setProperty('--tx', (Math.cos(angle) * dist).toFixed(1) + 'px');
      shard.style.setProperty('--ty', (Math.sin(angle) * dist * 0.78 + s * 0.18).toFixed(1) + 'px');
      shard.style.setProperty('--tz', (s * (0.1 + rand() * 0.42)).toFixed(1) + 'px');
      shard.style.setProperty('--rz', ((rand() * 2 - 1) * 140).toFixed(0) + 'deg');
      shard.style.setProperty('--rx', ((rand() * 2 - 1) * 40).toFixed(0) + 'deg');
      shard.style.setProperty('--w', (s * (0.05 + rand() * 0.045)).toFixed(1) + 'px');
      shard.style.setProperty('--h', (s * (0.16 + rand() * 0.2)).toFixed(1) + 'px');
      shard.style.setProperty('--delay', (rand() * 0.05).toFixed(2) + 's');
      wrap.appendChild(shard);
    }
  }

  function buildWave(wrap, s, rand) {
    var core = document.createElement('i');
    core.className = 'chit-core';
    wrap.appendChild(core);
    for (var i = 0; i < 3; i++) {
      var ring = document.createElement('i');
      ring.className = 'chit-ring';
      ring.style.animationDelay = (i * 80) + 'ms';
      wrap.appendChild(ring);
    }
    var sparks = 8;
    for (var k = 0; k < sparks; k++) {
      var angle = (k / sparks) * Math.PI * 2 + rand() * 0.5;
      var spark = document.createElement('i');
      spark.className = 'chit-spark';
      spark.style.setProperty('--tx', (Math.cos(angle) * s * (0.55 + rand() * 0.4)).toFixed(1) + 'px');
      spark.style.setProperty('--ty', (Math.sin(angle) * s * (0.4 + rand() * 0.3)).toFixed(1) + 'px');
      spark.style.setProperty('--delay', (rand() * 0.06).toFixed(2) + 's');
      wrap.appendChild(spark);
    }
  }

  function buildAsh(wrap, s, rand) {
    var heat = document.createElement('i');
    heat.className = 'chit-heat';
    wrap.appendChild(heat);
    var puffs = 6;
    for (var i = 0; i < puffs; i++) {
      var angle = (i / puffs) * Math.PI * 2 + (rand() - 0.5) * 0.7;
      var puff = document.createElement('i');
      puff.className = 'chit-puff';
      puff.style.setProperty('--tx', (Math.cos(angle) * s * (0.55 + rand() * 0.6)).toFixed(1) + 'px');
      puff.style.setProperty('--ty', (Math.sin(angle) * s * 0.3 - s * (0.5 + rand() * 0.5)).toFixed(1) + 'px');
      puff.style.setProperty('--tz', (s * (rand() * 0.3 - 0.1)).toFixed(1) + 'px');
      puff.style.setProperty('--sz', (s * (0.28 + rand() * 0.24)).toFixed(1) + 'px');
      puff.style.setProperty('--delay', (0.02 + rand() * 0.12).toFixed(2) + 's');
      wrap.appendChild(puff);
    }
    var specks = 22;
    for (var k = 0; k < specks; k++) {
      var a2 = rand() * Math.PI * 2;
      var speck = document.createElement('i');
      speck.className = 'chit-speck';
      speck.style.setProperty('--tx', (Math.cos(a2) * s * (0.35 + rand() * 0.7)).toFixed(1) + 'px');
      speck.style.setProperty('--ty', (Math.sin(a2) * s * 0.3 - s * (0.25 + rand() * 0.55)).toFixed(1) + 'px');
      speck.style.setProperty('--delay', (rand() * 0.16).toFixed(2) + 's');
      speck.style.opacity = (0.45 + rand() * 0.5).toFixed(2);
      wrap.appendChild(speck);
    }
  }

  function play(node, ref) {
    var r = node.getBoundingClientRect();
    if (!r.width) return;
    var s = Math.round(Math.min(r.width, r.height));
    var kind = KINDS[turn % KINDS.length];
    turn++;
    var rand = rng(hash(String(ref.uid || '') + ':' + turn));
    var wrap = document.createElement('div');
    wrap.className = 'chit-hit chit-hit--' + kind;
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.left = r.left.toFixed(1) + 'px';
    wrap.style.top = r.top.toFixed(1) + 'px';
    wrap.style.width = r.width.toFixed(1) + 'px';
    wrap.style.height = r.height.toFixed(1) + 'px';
    wrap.style.setProperty('--s', s + 'px');
    if (kind === 'crack') buildCracks(wrap, s, rand);
    else if (kind === 'splinter') buildSplinters(wrap, s, rand);
    else if (kind === 'wave') buildWave(wrap, s, rand);
    else buildAsh(wrap, s, rand);
    document.body.appendChild(wrap);
    node.classList.remove('chit-recoil');
    void node.offsetWidth;
    node.classList.add('chit-recoil');
    setTimeout(function () { node.classList.remove('chit-recoil'); }, 560);
    setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, DURATION[kind]);
  }

  window.addEventListener('shushmor:combat', function (event) {
    var d = event && event.detail;
    if (!d || String(d.type || '').toLowerCase() !== 'damage') return;
    if (reduced) return;
    var target = d.target || {};
    if (target.uid == null) return;
    var side = target.side === 'enemy' ? 'enemy' : 'player';
    var uid = String(target.uid).replace(/"/g, '');
    var node = null;
    try {
      node = document.querySelector('.board--' + side + ' .minion[data-uid="' + uid + '"]');
    } catch (_) { node = null; }
    if (!node) {
      var pool = document.querySelectorAll('.board--' + side + ' .minion');
      for (var i = 0; i < pool.length; i++) {
        if (pool[i].getAttribute('data-uid') === String(target.uid)) { node = pool[i]; break; }
      }
    }
    if (!node) return;
    play(node, target);
  }, { passive: true });
})();
