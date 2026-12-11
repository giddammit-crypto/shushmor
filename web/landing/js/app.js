(function () {
  'use strict';

  var VK = 'https://vk.ru/app54952268';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cards = window.SHUSHMOR_CARDS || {};

  var BOSSES = [
    {
      key: 'kikimora', num: '01', name: 'Кикимора', place: 'Тина у порога',
      scene: 'art/ui/shushmor-eerie-swamp-background.webp', char: 'art/heroes/kikimora.webp?v=2',
      alt: 'Кикимора, хранительница топи',
      quote: '«Не зови огонь. В топи он тонет.»',
      desc: 'В Вязовке её не зовут по имени: назовёшь — услышит. Кикимора живёт под мостками, где вода не держит ни лодку, ни тело, и вяжет в узел вещи тех, кто уже перестал искать берег.',
      rule: 'Топь: в начале вашего хода один ваш слуга теряет 1 атаку.',
      deck: 'Топь и смерть', sig: ['tina', 'drowned']
    },
    {
      key: 'bolotnik', num: '02', name: 'Болотник', place: 'Чёрная речка',
      scene: 'art/ui/bolotnik-battle-background.webp', char: 'art/heroes/bolotnik.webp',
      alt: 'Болотник, хозяин брода',
      quote: '«Плата за брод — память.»',
      desc: 'Чёрная речка течёт без берегов, и хозяин у брода один. За переправу Болотник берёт не монету, а воспоминание: что поярче — оставляет себе, что побледнее — отдаёт корням.',
      rule: 'Плата за брод: каждое ваше заклинание стоит 1 здоровья героя.',
      deck: 'Память и лёд', sig: ['brod', 'pamyat']
    },
    {
      key: 'baba-yaga', num: '03', name: 'Баба-Яга', place: 'Избушка на костях',
      scene: 'art/ui/baba-yaga-battle-background.webp', char: 'art/heroes/baba-yaga.webp',
      alt: 'Баба-Яга у избушки на костях',
      quote: '«Три карты за один ответ, охотник.»',
      desc: 'Избушка стоит на курьих ногах там, где лес перестаёт быть лесом. Баба-Яга не гадает и не торопит: она раскладывает три карты и ждёт, пока гость сам назовёт цену ответа.',
      rule: 'Три карты: Баба-Яга начинает бой с двумя лишними картами.',
      deck: 'Карты и кости', sig: ['kostigla', 'trikarty']
    },
    {
      key: 'koschei', num: '04', name: 'Кощей', place: 'Каменный круг',
      scene: 'art/ui/koschei-battle-background.webp', char: 'art/heroes/koschei.webp',
      alt: 'Кощей Бессмертный в каменном кругу',
      quote: '«Сломай тело — сердце спрятано глубже.»',
      desc: 'В каменном круге нет эха — только дыхание Кощея. Смерть его упрятана в игле, игла — в яйце, яйцо — в утке; он давно привык, что до неё никто не доходит.',
      rule: 'Игла в яйце: Кощей переживает первую смертельную атаку и призывает Иглу 0/8.',
      deck: 'Камень и оберег', sig: ['igla', 'krug']
    },
    {
      key: 'ur', num: '05', name: 'УР!', place: 'Змеиное сердце',
      scene: 'art/ui/ur-battle-background.webp', char: 'art/heroes/ur-hero.webp?v=2',
      alt: 'Ур, змеиное сердце',
      quote: '«Ты пришёл за рассветом. Рассвет — моя чешуя.»',
      desc: 'УР не спит под камнем. Он ждёт, когда вода станет тёплой от крови, и поднимает голову. В чешуе — имена тех, кто шёл за рассветом. Своё имя он оставил себе.',
      rule: 'Змеиный яд: в начале вашего хода герой получает 1 урона.',
      deck: 'Яд и чешуя', sig: ['cheshuya', 'ukus']
    }
  ];

  var KEYWORDS = {
    taunt: 'Оборона', divine: 'Оберег', charge: 'Наскок', freeze: 'Заморозка',
    poison: 'Яд', provoke: 'Провокация'
  };
  var RARITY = { common: 'Обычная', rare: 'Редкая', epic: 'Эпическая', legend: 'Легендарная' };
  var FEATURED = ['gordey', 'koshchey', 'zmey', 'baba', 'ilya', 'chernayamater'];

  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function cardArt(id) { return 'art/cards/' + id + '.webp' + (id === 'baba' || id === 'gordey' ? '?v=2' : ''); }

  /* ---------------- hero chthonic apparition (8s cycle) ---------------- */
  var hero = q('.hero');
  var media = q('.hero__media');
  var heroScene = q('#heroScene');
  var heroFigure = q('#heroFigure');
  var heroChar = q('#heroChar');
  var heroQuote = q('#heroQuote');
  var heroSlide = 0;
  var fogSurge = 0;
  var fogSurgeTarget = 0;
  var HERO_CYCLE_MS = 8000;
  var HERO_TIMINGS = {
    banishDelay: 180,
    sceneDelay: 900,
    swapDelay: 1750,
    appearDelay: 100,
    fogCalmDelay: 2150,
    quoteDelay: 2450,
    sceneCleanupDelay: 3300
  };

  BOSSES.forEach(function (b, idx) {
    if (idx === 0) return;
    var i1 = new Image(); i1.src = b.char;
    var i2 = new Image(); i2.src = b.scene;
  });

  function cycleHeroBoss() {
    if (document.hidden || !heroChar) return;
    heroSlide = (heroSlide + 1) % BOSSES.length;
    var b = BOSSES[heroSlide];

    if (hero) hero.classList.add('is-fog-surge');
    if (heroFigure) heroFigure.classList.add('is-chthonic');
    if (heroQuote) heroQuote.classList.add('is-fading');
    if (heroScene) heroScene.classList.add('is-drowning');
    fogSurgeTarget = 1;

    setTimeout(function () {
      heroChar.classList.remove('is-on');
      heroChar.classList.add('is-banish');
    }, reduced ? 0 : HERO_TIMINGS.banishDelay);

    var pre = new Image();
    var swapped = false;
    var finishSwap = function () {
      if (swapped) return;
      swapped = true;
      if (heroScene) heroScene.style.backgroundImage = 'url("' + b.scene + '")';
      heroChar.src = b.char;
      heroChar.alt = b.alt;
      heroChar.classList.remove('is-banish');
      void heroChar.offsetWidth;

      setTimeout(function () {
        requestAnimationFrame(function () {
          if (heroScene) heroScene.classList.remove('is-drowning');
          heroChar.classList.add('is-on');
        });
      }, reduced ? 0 : HERO_TIMINGS.appearDelay);

      setTimeout(function () {
        if (heroFigure) heroFigure.classList.remove('is-chthonic');
        if (hero) hero.classList.remove('is-fog-surge');
        fogSurgeTarget = 0;
      }, reduced ? 0 : HERO_TIMINGS.fogCalmDelay - HERO_TIMINGS.swapDelay);

      if (heroQuote) {
        setTimeout(function () {
          heroQuote.textContent = b.quote;
          heroQuote.classList.remove('is-fading');
        }, reduced ? 0 : HERO_TIMINGS.quoteDelay - HERO_TIMINGS.swapDelay);
      }
    };
    pre.onload = function () { setTimeout(finishSwap, reduced ? 0 : HERO_TIMINGS.swapDelay); };
    pre.onerror = function () { setTimeout(finishSwap, reduced ? 0 : HERO_TIMINGS.swapDelay); };
    pre.src = b.char;
  }

  setInterval(cycleHeroBoss, HERO_CYCLE_MS);

  /* ---------------- bosses ---------------- */
  var tabs = q('#bossTabs');
  var bossChar = q('#bossChar');
  var bossName = q('#bossName');
  var bossPlace = q('#bossPlace');
  var bossDesc = q('#bossDesc');
  var bossRule = q('#bossRule');
  var bossDeck = q('#bossDeck');
  var bossPlateName = q('#bossPlateName');
  var bossWindow = q('#bossWindow');
  var bossCards = q('#bossCards');
  var bossIndex = 0;

  BOSSES.forEach(function (b, i) {
    var t = el('button', 'boss__tab');
    t.type = 'button';
    t.setAttribute('role', 'tab');
    t.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    t.innerHTML = '<span>' + b.name + '</span>';
    t.addEventListener('click', function () { showBoss(i); });
    tabs.appendChild(t);
  });
  var tabButtons = qa('.boss__tab', tabs);

  function showBoss(i) {
    bossIndex = i;
    var b = BOSSES[i];
    tabButtons.forEach(function (t, n) { t.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
    bossChar.classList.remove('is-on');
    bossName.textContent = b.name;
    bossPlace.textContent = b.place;
    bossDesc.textContent = b.desc;
    bossRule.textContent = b.rule;
    bossDeck.textContent = b.deck;
    bossPlateName.textContent = b.name;
    bossWindow.style.setProperty('--scene', 'url("../' + b.scene + '")');
    bossChar.alt = b.alt;
    bossCards.textContent = '';
    b.sig.forEach(function (id) {
      var c = cards[id];
      if (!c) return;
      var btn = el('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Карта ' + c.name);
      var img = el('img');
      img.src = cardArt(id);
      img.alt = c.name;
      img.loading = 'lazy';
      img.width = 118; img.height = 157;
      btn.appendChild(img);
      btn.appendChild(el('span', null, c.name));
      btn.addEventListener('click', function () { openCard(id); });
      bossCards.appendChild(btn);
    });
    setTimeout(function () {
      bossChar.src = b.char;
      requestAnimationFrame(function () { bossChar.classList.add('is-on'); });
    }, reduced ? 0 : 200);
  }

  /* ---------------- cards ---------------- */
  var grid = q('#cardGrid');
  var filters = q('#filters');
  var count = q('#cardCount');
  var filter = 'all';

  var FILTERS = [
    ['all', 'Все'], ['minion', 'Слуги'], ['spell', 'Заклинания'],
    ['legend', 'Легендарные'], ['epic', 'Эпические'], ['rare', 'Редкие'], ['common', 'Обычные']
  ];
  FILTERS.forEach(function (f) {
    var c = el('button', 'chip', f[1]);
    c.type = 'button';
    c.setAttribute('aria-pressed', f[0] === 'all' ? 'true' : 'false');
    c.dataset.filter = f[0];
    c.addEventListener('click', function () {
      filter = f[0];
      qa('.chip', filters).forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
      renderGrid();
    });
    filters.appendChild(c);
  });

  function matches(c) {
    if (filter === 'all') return true;
    if (filter === 'minion' || filter === 'spell') return c.kind === filter;
    return c.rarity === filter;
  }

  function cardButton(id, featured) {
    var c = cards[id];
    if (!c) return null;
    var btn = el('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', c.name + ', ' + RARITY[c.rarity] + ', нажмите для подробностей');
    var img = el('img');
    img.src = cardArt(id);
    img.alt = '';
    img.width = 168; img.height = 224;
    img.loading = featured ? 'eager' : 'lazy';
    img.decoding = 'async';
    btn.appendChild(img);
    btn.addEventListener('click', function () { openCard(id); });
    return btn;
  }

  var featuredBox = q('#featured');
  FEATURED.forEach(function (id) {
    var b = cardButton(id, true);
    if (b) {
      b.className = 'tilt';
      featuredBox.appendChild(b);
    }
  });

  function renderGrid() {
    var list = Object.keys(cards).map(function (k) { return cards[k]; })
      .filter(matches)
      .sort(function (a, b) { return (a.cost - b.cost) || a.name.localeCompare(b.name, 'ru'); });
    grid.textContent = '';
    var frag = document.createDocumentFragment();
    list.forEach(function (c) {
      var b = cardButton(c.id, false);
      if (b) { b.className = 'tilt'; frag.appendChild(b); }
    });
    grid.appendChild(frag);
    count.textContent = list.length + ' карт';
  }
  renderGrid();

  /* ---------------- modal ---------------- */
  var modal = q('#cardModal');
  var modalArt = q('#modalArt');
  var modalName = q('#modalName');
  var modalKind = q('#modalKind');
  var modalStats = q('#modalStats');
  var modalText = q('#modalText');
  var modalKeys = q('#modalKeys');
  var lastFocus = null;

  function openCard(id) {
    var c = cards[id];
    if (!c) return;
    lastFocus = document.activeElement;
    modalArt.src = cardArt(id);
    modalArt.alt = c.name;
    modalName.textContent = c.name;
    modalKind.textContent = (c.kind === 'spell' ? 'Заклинание' : 'Слуга') + ' · ' + RARITY[c.rarity];
    modalStats.textContent = '';
    modalStats.appendChild(el('span', null, 'Мана: ' + c.cost));
    if (c.kind === 'minion') modalStats.appendChild(el('span', null, 'Атака: ' + c.attack));
    if (c.kind === 'minion') modalStats.appendChild(el('span', null, 'Здоровье: ' + c.health));
    modalText.textContent = c.text || '';
    modalKeys.textContent = '';
    (c.keywords || []).forEach(function (k) {
      if (KEYWORDS[k]) modalKeys.appendChild(el('span', null, KEYWORDS[k]));
    });
    modal.hidden = false;
    document.body.classList.add('is-locked');
    requestAnimationFrame(function () { modal.classList.add('is-open'); });
    q('#modalClose').focus();
  }
  function closeCard() {
    modal.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    setTimeout(function () { modal.hidden = true; }, 200);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  q('#modalClose').addEventListener('click', closeCard);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeCard(); });
  document.addEventListener('keydown', function (e) { if (!modal.hidden && e.key === 'Escape') closeCard(); });

  showBoss(0);

  /* ---------------- chrome ---------------- */
  var hdr = q('.hdr');
  function onScroll() {
    hdr.classList.toggle('is-scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var burger = q('#burger');
  var nav = q('#nav');
  burger.addEventListener('click', function () {
    var open = burger.getAttribute('aria-expanded') === 'true';
    burger.setAttribute('aria-expanded', open ? 'false' : 'true');
    nav.classList.toggle('is-open', !open);
  });
  qa('a', nav).forEach(function (a) {
    a.addEventListener('click', function () {
      burger.setAttribute('aria-expanded', 'false');
      nav.classList.remove('is-open');
    });
  });

  /* ---------------- reveal ---------------- */
  var revealItems = qa('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px 80px 0px', threshold: 0.01 });
    revealItems.forEach(function (n) { io.observe(n); });
  } else {
    revealItems.forEach(function (n) { n.classList.add('is-in'); });
  }

  /* ---------------- sticky cta ---------------- */
  var sticky = q('#stickyCta');
  var foot = q('.foot');
  if ('IntersectionObserver' in window && sticky) {
    var heroOut = false, footIn = false;
    var syncSticky = function () { sticky.classList.toggle('is-on', heroOut && !footIn); };
    new IntersectionObserver(function (entries) {
      heroOut = !entries[0].isIntersecting;
      syncSticky();
    }, { threshold: 0.15 }).observe(hero);
    if (foot) {
      new IntersectionObserver(function (entries) {
        footIn = entries[0].isIntersecting;
        syncSticky();
      }, { threshold: 0.05 }).observe(foot);
    }
  }

  /* ---------------- volumetric 3D fog ---------------- */
  var fogCanvas = q('#heroFog');
  if (fogCanvas && !reduced) {
    var ctx = fogCanvas.getContext('2d');
    var makeCloud = function (size, rCol, gCol, bCol, alphaMax) {
      var c = document.createElement('canvas');
      c.width = size; c.height = size;
      var cctx = c.getContext('2d');
      var img = cctx.createImageData(size, size);
      var half = size * 0.5;
      for (var i = 0; i < size * size; i++) {
        var x = i % size, y = (i / size) | 0;
        var dx = (x - half) / half, dy = (y - half) / half;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var radial = Math.max(0, 1 - dist);
        radial = radial * radial * (3 - 2 * radial);
        // Multi-octave organic cloud turbulence (no straight lines)
        var n1 = Math.sin(x * .038 + Math.cos(y * .031) * 1.4) + Math.cos(y * .042 - Math.sin(x * .027) * 1.2);
        var n2 = Math.sin((x + y) * .065 + 1.1) * 0.5 + Math.cos((x - y) * .078) * 0.5;
        var n3 = Math.sin(x * .14 + y * .11) * 0.25;
        var fbm = (n1 * 0.55 + n2 * 0.35 + n3 * 0.1) * 0.5 + 0.5;
        var a = Math.max(0, Math.min(1, fbm)) * radial;
        img.data[i * 4] = rCol;
        img.data[i * 4 + 1] = gCol;
        img.data[i * 4 + 2] = bCol;
        img.data[i * 4 + 3] = a * alphaMax;
      }
      cctx.putImageData(img, 0, 0);
      return c;
    };

    var cloudFar = makeCloud(256, 130, 165, 148, 175);
    var cloudNear = makeCloud(256, 172, 202, 180, 220);

    var visible = true;
    var last = 0;
    var mouseX = 0, mouseY = 0;
    hero.addEventListener('pointermove', function (e) {
      mouseX = (e.clientX / (window.innerWidth || 1) - 0.5);
      mouseY = (e.clientY / (window.innerHeight || 1) - 0.5);
    }, { passive: true });

    var resize = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = fogCanvas.clientWidth || window.innerWidth;
      var h = fogCanvas.clientHeight || 420;
      fogCanvas.width = Math.round(w * dpr);
      fogCanvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    var puffs = [
      { depth: 0.45, lane: 0.14, scaleW: 0.62, scaleH: 0.65, speed: 0.010, alpha: 0.32, cloud: cloudFar, phase: 0.0 },
      { depth: 0.55, lane: 0.26, scaleW: 0.68, scaleH: 0.70, speed: 0.013, alpha: 0.36, cloud: cloudFar, phase: 2.1 },
      { depth: 0.75, lane: 0.36, scaleW: 0.78, scaleH: 0.80, speed: 0.018, alpha: 0.44, cloud: cloudNear, phase: 4.2 },
      { depth: 0.85, lane: 0.44, scaleW: 0.84, scaleH: 0.86, speed: 0.022, alpha: 0.48, cloud: cloudNear, phase: 1.4 },
      { depth: 1.00, lane: 0.52, scaleW: 0.94, scaleH: 0.92, speed: 0.028, alpha: 0.52, cloud: cloudNear, phase: 3.3 },
      { depth: 1.15, lane: 0.60, scaleW: 1.02, scaleH: 0.96, speed: 0.034, alpha: 0.46, cloud: cloudNear, phase: 5.1 }
    ];

    var motes = [];
    for (var m = 0; m < 28; m++) {
      var z = 0.25 + Math.random() * 0.95;
      motes.push({
        x: Math.random(), y: 0.15 + Math.random() * 0.82,
        z: z, r: 0.8 + z * 1.9,
        vx: (Math.random() - 0.3) * 0.000018 * z,
        vy: -(0.000012 + Math.random() * 0.00002) * z,
        phase: Math.random() * 6.28
      });
    }

    var draw = function (t) {
      requestAnimationFrame(draw);
      if (!visible || document.hidden) return;
      if (t - last < 33) return;
      var dt = Math.min((t - last) || 33, 100) / 1000;
      last = t;
      var rate = fogSurgeTarget > fogSurge ? 2.1 : 1.15;
      fogSurge += (fogSurgeTarget - fogSurge) * (1 - Math.exp(-rate * dt));
      var w = fogCanvas.clientWidth, h = fogCanvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'screen';
      for (var k = 0; k < puffs.length; k++) {
        var p = puffs[k];
        var pw = Math.max(w * p.scaleW, 480);
        var ph = Math.max(h * p.scaleH, 280);
        var span = w + pw;
        var px = ((t * p.speed + k * (span / puffs.length)) % span) - pw + mouseX * -42 * p.depth;
        var py = h * p.lane + Math.sin(t * 0.00055 + p.phase) * (18 * p.depth) + mouseY * -20 * p.depth;
        ctx.globalAlpha = Math.min(0.92, p.alpha * (1 + fogSurge * 0.68));
        ctx.drawImage(p.cloud, px, py, pw, ph);
      }
      for (var j = 0; j < motes.length; j++) {
        var mt = motes[j];
        var mx = ((mt.x + t * mt.vx) % 1 + 1) % 1 * w + mouseX * -55 * mt.z;
        var my = ((mt.y + t * mt.vy) % 1 + 1) % 1 * h + mouseY * -28 * mt.z;
        var pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.0018 + mt.phase));
        ctx.globalAlpha = Math.min(0.85, 0.28 * mt.z * pulse * (1 + fogSurge * 0.85));
        ctx.fillStyle = '#d7e6c3';
        ctx.beginPath();
        ctx.arc(mx, my, mt.r, 0, 6.283);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };
    requestAnimationFrame(draw);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    }
  }

  /* ---------------- parallax + 3D tilt ---------------- */
  if (!reduced) {
    var secBgs = qa('.sec-bg');
    var heroMist = q('.hero__mist');
    var bossArt = q('.boss__art');
    var finalEmblem = q('.final__emblem');
    var ticking = false;
    var scene = function () {
      var y = window.scrollY;
      var vh = window.innerHeight || 800;
      if (y < vh * 1.25) {
        qa('.hero__scene', media).forEach(function (n) {
          n.style.transform = 'translate3d(0,' + Math.min(y * 0.24, 140) + 'px,0) scale(1.04)';
        });
        heroFigure.style.transform = 'translate3d(0,' + Math.min(y * 0.11, 70) + 'px,0)';
        if (fogCanvas) fogCanvas.style.transform = 'translate3d(0,' + Math.max(-y * 0.06, -40) + 'px,0)';
        if (heroMist) heroMist.style.transform = 'translate3d(0,' + Math.max(-y * 0.08, -52) + 'px,0)';
      }
      secBgs.forEach(function (bg) {
        var sec = bg.parentElement;
        if (!sec) return;
        var r = sec.getBoundingClientRect();
        if (r.bottom < -160 || r.top > vh + 160) return;
        var center = (r.top + r.height * 0.5) - vh * 0.5;
        var shift = Math.max(-96, Math.min(96, -center * 0.18));
        bg.style.setProperty('--py', shift.toFixed(1) + 'px');
      });
      if (window.innerWidth >= 900) {
        if (bossArt) {
          var br = bossArt.getBoundingClientRect();
          if (br.bottom > 0 && br.top < vh) {
            var bc = (br.top + br.height * 0.5) - vh * 0.5;
            bossArt.style.transform = 'translate3d(0,' + Math.max(-18, Math.min(18, bc * 0.04)).toFixed(1) + 'px,0)';
          }
        }
        if (finalEmblem) {
          var fr = finalEmblem.getBoundingClientRect();
          if (fr.bottom > 0 && fr.top < vh) {
            var fc = (fr.top + fr.height * 0.5) - vh * 0.5;
            finalEmblem.style.transform = 'translate3d(0,' + Math.max(-16, Math.min(16, fc * 0.05)).toFixed(1) + 'px,0)';
          }
        }
      }
      ticking = false;
    };
    scene();
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(scene); }
    }, { passive: true });

    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine) {
      hero.addEventListener('pointermove', function (e) {
        var nx = (e.clientX / window.innerWidth - .5);
        var ny = (e.clientY / window.innerHeight - .5);
        q('.hero__content').style.transform = 'translate3d(' + (nx * -10) + 'px,' + (ny * -6) + 'px,0)';
        heroFigure.style.marginRight = (nx * -22) + 'px';
      });
      hero.addEventListener('pointerleave', function () {
        q('.hero__content').style.transform = '';
        heroFigure.style.marginRight = '';
      });

      var bossCard = q('.boss__card');
      if (bossCard) {
        bossCard.addEventListener('pointermove', function (e) {
          var r = bossCard.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width - .5;
          var py = (e.clientY - r.top) / r.height - .5;
          bossCard.style.transform = 'rotateY(' + (px * 9).toFixed(2) + 'deg) rotateX(' + (-py * 9).toFixed(2) + 'deg)';
        });
        bossCard.addEventListener('pointerleave', function () { bossCard.style.transform = ''; });
      }

      [featuredBox, grid].forEach(function (box) {
        if (!box) return;
        box.addEventListener('pointermove', function (e) {
          var btn = e.target.closest('button.tilt');
          if (!btn) return;
          var r = btn.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width;
          var py = (e.clientY - r.top) / r.height;
          btn.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
          btn.style.setProperty('--my', (py * 100).toFixed(1) + '%');
          btn.style.transform = 'perspective(750px) rotateY(' + ((px - .5) * 11).toFixed(2) + 'deg) rotateX(' + ((.5 - py) * 11).toFixed(2) + 'deg) translateY(-4px) scale(1.02)';
        });
        box.addEventListener('pointerout', function (e) {
          var btn = e.target.closest('button.tilt');
          if (btn && !btn.contains(e.relatedTarget)) btn.style.transform = '';
        });
      });
    }
  }

  /* ---------------- drag the atmosphere rail ---------------- */
  var rail = q('#atmoRail');
  if (rail) {
    var down = false, captured = false, startX = 0, startLeft = 0, moved = 0;
    rail.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      down = true; captured = false; moved = 0;
      startX = e.clientX; startLeft = rail.scrollLeft;
    });
    rail.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      if (moved > 6 && !captured) {
        captured = true;
        rail.setPointerCapture(e.pointerId);
      }
      if (captured) rail.scrollLeft = startLeft - dx;
    });
    rail.addEventListener('pointerup', function (e) {
      down = false;
      if (captured && rail.hasPointerCapture(e.pointerId)) rail.releasePointerCapture(e.pointerId);
      captured = false;
    });
    rail.addEventListener('click', function (e) { if (moved > 6) e.preventDefault(); }, true);
    rail.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { rail.scrollBy({ left: 340, behavior: 'smooth' }); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { rail.scrollBy({ left: -340, behavior: 'smooth' }); e.preventDefault(); }
    });

    /* ---------------- fullscreen scene lightbox ---------------- */
    var items = qa('.atmo__item', rail);
    var lb = q('#sceneModal');
    var lbImg = q('#lightboxImg');
    var lbCap = q('#lightboxCaption');
    var lbIdx = 0;
    var lbFocus = null;

    function showScene(idx) {
      lbIdx = (idx + items.length) % items.length;
      var fig = items[lbIdx];
      var im = q('img', fig);
      var cap = q('figcaption', fig);
      lbImg.src = im ? im.src : '';
      lbImg.alt = im ? im.alt : '';
      lbCap.textContent = cap ? cap.textContent : '';
    }
    function openScene(idx) {
      if (!lb) return;
      lbFocus = document.activeElement;
      showScene(idx);
      lb.hidden = false;
      document.body.classList.add('is-locked');
      requestAnimationFrame(function () { lb.classList.add('is-open'); });
      q('#lightboxClose').focus();
    }
    function closeScene() {
      if (!lb) return;
      lb.classList.remove('is-open');
      document.body.classList.remove('is-locked');
      setTimeout(function () { lb.hidden = true; }, 200);
      if (lbFocus && lbFocus.focus) lbFocus.focus({ preventScroll: true });
    }

    items.forEach(function (fig, idx) {
      fig.setAttribute('tabindex', '0');
      fig.setAttribute('role', 'button');
      fig.addEventListener('click', function () {
        if (moved > 6) return;
        openScene(idx);
      });
      fig.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openScene(idx); }
      });
    });
    if (lb) {
      q('#lightboxClose').addEventListener('click', closeScene);
      q('#lightboxPrev').addEventListener('click', function () { showScene(lbIdx - 1); });
      q('#lightboxNext').addEventListener('click', function () { showScene(lbIdx + 1); });
      lb.addEventListener('click', function (e) { if (e.target === lb || e.target === q('.lightbox__box', lb)) closeScene(); });
      document.addEventListener('keydown', function (e) {
        if (lb.hidden) return;
        if (e.key === 'Escape') closeScene();
        if (e.key === 'ArrowRight') showScene(lbIdx + 1);
        if (e.key === 'ArrowLeft') showScene(lbIdx - 1);
      });
    }
  }

  /* ---------------- tracking-free link sanity ---------------- */
  qa('a[href="' + VK + '"]').forEach(function (a) {
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener');
  });
})();
