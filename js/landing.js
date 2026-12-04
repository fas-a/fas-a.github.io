(function () {
  // language (EN default, remembered)
  var lang = localStorage.getItem('lang') === 'id' ? 'id' : 'en';
  var btn = document.getElementById('lang');
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-en]').forEach(function (el) { el.innerHTML = el.getAttribute('data-' + lang); });
    btn.textContent = lang === 'en' ? 'EN / ID' : 'ID / EN';
  }
  btn.onclick = function () { lang = lang === 'en' ? 'id' : 'en'; localStorage.setItem('lang', lang); applyLang(); };
  applyLang();

  // mobile menu
  var links = document.getElementById('navLinks');
  document.getElementById('menuBtn').onclick = function () { links.classList.toggle('open'); };
  links.addEventListener('click', function (e) { if (e.target.closest('a')) links.classList.remove('open'); });

  // active nav link
  var navA = [].slice.call(links.querySelectorAll('a'));
  var secs = navA.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  function onScroll() {
    var y = scrollY + innerHeight * 0.35, cur = -1;
    secs.forEach(function (s, i) { if (s && s.offsetTop <= y) cur = i; });
    navA.forEach(function (a, i) { a.classList.toggle('active', i === cur); });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // reveal on scroll
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(function (el, i) { el.style.transitionDelay = ((i % 4) * 80) + 'ms'; io.observe(el); });

  // project filter
  var filters = [].slice.call(document.querySelectorAll('.filter'));
  filters.forEach(function (f) {
    f.onclick = function () {
      filters.forEach(function (x) { x.classList.toggle('on', x === f); });
      var k = f.getAttribute('data-f');
      document.querySelectorAll('.proj').forEach(function (p) { p.classList.toggle('hide', k !== 'all' && p.getAttribute('data-cat') !== k); });
    };
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // count-up stats when they come into view
  var cio = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      var b = e.target, end = parseFloat(b.getAttribute('data-to')), dec = (b.getAttribute('data-to').split('.')[1] || '').length, t0 = performance.now();
      if (reduce) { b.textContent = end.toFixed(dec); return; }
      (function step(now) { var k = Math.min(1, (now - t0) / 1400), v = end * (1 - Math.pow(1 - k, 3)); b.textContent = v.toFixed(dec); if (k < 1) requestAnimationFrame(step); })(t0);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('.stat b').forEach(function (b) { b.setAttribute('data-to', b.textContent.trim()); b.textContent = '0'; cio.observe(b); });

  if (!fine || reduce) return;

  // soft tilt + light spot on cards
  document.querySelectorAll('.proj, .skill, .stat, .award, .tl-item').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      if (!c.classList.contains('in')) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      var max = c.classList.contains('tl-item') ? 2.5 : 7;
      c.style.transition = 'transform .12s ease-out, box-shadow .3s';
      c.style.transform = 'perspective(900px) rotateX(' + ((0.5 - y) * max) + 'deg) rotateY(' + ((x - 0.5) * max) + 'deg) translateY(-4px)';
      c.style.setProperty('--mx', (x * 100) + '%'); c.style.setProperty('--my', (y * 100) + '%');
      c.classList.add('lit');
    });
    c.addEventListener('pointerleave', function () {
      c.style.transition = 'transform .5s ease, box-shadow .3s'; c.style.transform = ''; c.classList.remove('lit');
    });
  });

  // magnetic buttons
  document.querySelectorAll('.btn, .icon-btn, .filter').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      b.style.transform = 'translate(' + (x * 0.22) + 'px,' + (y * 0.3 - 2) + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  // soft cursor
  var dot = document.createElement('div'), ring = document.createElement('div');
  dot.className = 'cur-dot'; ring.className = 'cur-ring'; document.body.appendChild(ring); document.body.appendChild(dot);
  var px = -100, py = -100, rx = -100, ry = -100;
  addEventListener('pointermove', function (e) {
    px = e.clientX; py = e.clientY;
    var t = e.target.closest && e.target.closest('a,button,.card');
    ring.classList.toggle('big', !!t && !t.classList.contains('card')); ring.classList.toggle('card', !!t && t.classList.contains('card'));
  }, { passive: true });
  addEventListener('pointerdown', function () { ring.classList.add('down'); });
  addEventListener('pointerup', function () { ring.classList.remove('down'); });
  document.addEventListener('mouseleave', function () { px = py = -100; });
  (function follow() {
    rx += (px - rx) * 0.18; ry += (py - ry) * 0.18;
    dot.style.transform = 'translate(' + px + 'px,' + py + 'px)'; ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
    requestAnimationFrame(follow);
  })();

  // hero hint reacts to the first poke
  var hint = document.getElementById('blobHint'), pokes = 0;
  addEventListener('blobpoke', function () {
    pokes++; if (!hint) return;
    var msgs = { en: ['Boing! Click again for a new color', 'Nice! Try dragging it too', 'You found the secret toy ✨'], id: ['Boing! Klik lagi untuk warna baru', 'Mantap! Coba digeser juga', 'Kamu menemukan mainan rahasia ✨'] };
    var l = document.documentElement.lang === 'id' ? 'id' : 'en', m = msgs[l][Math.min(pokes - 1, 2)];
    hint.removeAttribute('data-en'); hint.removeAttribute('data-id'); hint.textContent = m; hint.classList.remove('pop'); void hint.offsetWidth; hint.classList.add('pop');
  });
})();
