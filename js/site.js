/* MOHAN Foundation — shared behaviour for every page */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* Logo: local file first, then the live site's copies, then a text mark */
  $$('.brand img').forEach(function (img) {
    var alts = (img.getAttribute('data-fallback') || '').split('|').filter(Boolean);
    var fail = function () { if (alts.length) { img.src = alts.shift(); } else { img.closest('.brand').classList.add('noimg'); } };
    img.addEventListener('error', fail);
    if (img.complete && img.naturalWidth === 0) fail();
  });

  /* Hide broken photos so layouts never show a broken-image icon */
  $$('img[data-soft]').forEach(function (img) {
    var fail = function () { var f = img.closest('figure') || img; f.style.background = 'var(--sky)'; img.style.visibility = 'hidden'; };
    if (img.complete && img.naturalWidth === 0) fail(); else img.addEventListener('error', fail);
  });

  /* ---------- Desktop mega menu ---------- */
  var items = $$('.megabar li.has-panel');
  var closeAll = function (except) { items.forEach(function (li) { if (li !== except) { li.classList.remove('open'); $('.top', li).setAttribute('aria-expanded', 'false'); } }); };
  items.forEach(function (li) {
    var btn = $('.top', li), t;
    btn.addEventListener('click', function () {
      var open = !li.classList.contains('open');
      closeAll(li); li.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open));
    });
    li.addEventListener('mouseenter', function () { if (window.matchMedia('(hover: hover)').matches) { clearTimeout(t); t = setTimeout(function () { closeAll(li); li.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }, 120); } });
    li.addEventListener('mouseleave', function () { clearTimeout(t); t = setTimeout(function () { li.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }, 180); });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.megabar')) closeAll(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); closeDrawer(); } });

  /* ---------- Phone menu ---------- */
  var drawer = $('#drawer');
  function openDrawer() { if (!drawer) return; drawer.classList.add('open'); document.body.classList.add('menu-open'); $$('[data-open-menu]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); }); var c = $('[data-close-menu]', drawer); if (c) c.focus(); }
  function closeDrawer() { if (!drawer || !drawer.classList.contains('open')) return; drawer.classList.remove('open'); document.body.classList.remove('menu-open'); $$('[data-open-menu]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); }
  $$('[data-open-menu]').forEach(function (b) { b.addEventListener('click', openDrawer); });
  $$('[data-close-menu]').forEach(function (b) { b.addEventListener('click', closeDrawer); });

  /* ---------- Search ---------- */
  var dlg = $('#search'), input = $('#search-q'), list = $('#search-results'), empty = $('#search-empty');
  var norm = function (s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  function runSearch() {
    var idx = window.MF_INDEX || [];
    var q = norm(input.value.trim());
    list.innerHTML = '';
    if (!q) { empty.textContent = 'Type a topic, for example “brain death”, “eye banks” or “courses”.'; empty.hidden = false; return; }
    var words = q.split(/\s+/);
    var hits = idx.map(function (p) {
      var t = norm(p.t), d = norm(p.d + ' ' + p.s), score = 0;
      words.forEach(function (w) { if (t.indexOf(w) > -1) score += 3; else if (d.indexOf(w) > -1) score += 1; else score -= 5; });
      return { p: p, score: score };
    }).filter(function (h) { return h.score > 0; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 20);
    if (!hits.length) { empty.textContent = 'No pages match “' + input.value + '”. Try a shorter word, or call the helpline on 1800 103 7100.'; empty.hidden = false; return; }
    empty.hidden = true;
    list.innerHTML = hits.map(function (h) { return '<li><a href="' + h.p.u + '"><b>' + h.p.t + '</b><span>' + h.p.s + '</span></a></li>'; }).join('');
  }
  $$('[data-open-search]').forEach(function (b) {
    b.addEventListener('click', function () { closeDrawer(); if (dlg && dlg.showModal) { dlg.showModal(); input.focus(); runSearch(); } else { location.href = 'sitemap.html'; } });
  });
  if (input) {
    input.addEventListener('input', runSearch);
    $('#search-form').addEventListener('submit', function (e) { e.preventDefault(); var a = $('a', list); if (a) location.href = a.getAttribute('href'); });
    $('[data-close-search]').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  /* ---------- Forms (prototype: not yet connected to a server) ---------- */
  $$('form[data-proto]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var s = $('.form-status', f);
      if (s) { s.textContent = f.getAttribute('data-done') || 'Received.'; s.classList.add('show'); s.focus && s.setAttribute('tabindex', '-1'); s.focus(); }
    });
  });

  /* ---------- Tabs ---------- */
  $$('[role="tablist"]').forEach(function (tl) {
    var tabs = $$('[role="tab"]', tl);
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (o) { var on = o === t; o.setAttribute('aria-selected', String(on)); var p = document.getElementById(o.getAttribute('aria-controls')); if (p) p.hidden = !on; });
      });
    });
  });

  /* ---------- Directory filter ---------- */
  $$('[data-dir-filter]').forEach(function (inp) {
    var table = document.getElementById(inp.getAttribute('data-dir-filter'));
    var sel = $('select[data-dir-state]');
    var apply = function () {
      var q = norm(inp.value), st = sel ? sel.value : '';
      $$('tbody tr', table).forEach(function (tr) { var txt = norm(tr.textContent); tr.hidden = (q && txt.indexOf(q) < 0) || (st && tr.getAttribute('data-state') !== st); });
    };
    inp.addEventListener('input', apply); if (sel) sel.addEventListener('change', apply);
  });

  /* ---------- Donor card builder (pledge page) ---------- */
  var builder = $('#card-builder');
  if (builder) {
    var nameEl = $('#dc-name'), organsEl = $('#dc-organs'), bloodEl = $('#dc-blood');
    var update = function () {
      var n = $('#f-name').value.trim();
      nameEl.textContent = n || 'Your name';
      var b = $('#f-blood').value; bloodEl.textContent = b ? 'Blood group ' + b : '';
      var o = $$('input[name="organ"]:checked', builder).map(function (c) { return c.value; });
      organsEl.textContent = o.length ? 'I wish to donate: ' + o.join(', ') : 'Choose the organs and tissues you wish to donate';
    };
    builder.addEventListener('input', update); builder.addEventListener('change', update); update();
  }


  /* ---------- Display preferences (theme, text size, spacing) ---------- */
  var store = {
    get: function (k) { try { return localStorage.getItem('mf-' + k); } catch (e) { return null; } },
    set: function (k, v) { try { if (v == null) localStorage.removeItem('mf-' + k); else localStorage.setItem('mf-' + k, v); } catch (e) {} }
  };
  var root = document.documentElement;
  var PREFS = { theme: 'classic', size: '0', spacing: 'normal', links: 'auto', motion: 'auto' };
  function applyPref(k, v) {
    if (v == null || v === PREFS[k]) { root.removeAttribute('data-' + k); store.set(k, null); }
    else { root.setAttribute('data-' + k, v); store.set(k, v); }
    syncPanel();
  }
  var a11y = $('#a11y');
  function syncPanel() {
    if (!a11y) return;
    var cur = function (k) { return root.getAttribute('data-' + k) || PREFS[k]; };
    $$('[data-set-theme]', a11y).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-set-theme') === cur('theme'))); });
    $$('[data-set-size]', a11y).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-set-size') === cur('size'))); });
    var t = function (id, on) { var e = $(id, a11y); if (e) e.checked = on; };
    t('#p-spacing', cur('spacing') === 'wide'); t('#p-links', cur('links') === 'underline'); t('#p-motion', cur('motion') === 'reduce');
  }
  if (a11y) {
    $$('[data-open-a11y]').forEach(function (b) { b.addEventListener('click', function () { closeDrawer(); syncPanel(); a11y.showModal(); }); });
    $('[data-close-a11y]', a11y).addEventListener('click', function () { a11y.close(); });
    a11y.addEventListener('click', function (e) { if (e.target === a11y) a11y.close(); });
    $$('[data-set-theme]', a11y).forEach(function (b) { b.addEventListener('click', function () { applyPref('theme', b.getAttribute('data-set-theme')); }); });
    $$('[data-set-size]', a11y).forEach(function (b) { b.addEventListener('click', function () { applyPref('size', b.getAttribute('data-set-size')); }); });
    $('#p-spacing', a11y).addEventListener('change', function (e) { applyPref('spacing', e.target.checked ? 'wide' : null); });
    $('#p-links', a11y).addEventListener('change', function (e) { applyPref('links', e.target.checked ? 'underline' : null); });
    $('#p-motion', a11y).addEventListener('change', function (e) { applyPref('motion', e.target.checked ? 'reduce' : null); });
    $('[data-reset-a11y]', a11y).addEventListener('click', function () { ['theme', 'size', 'spacing', 'links', 'motion'].forEach(function (k) { applyPref(k, null); }); });
  }
  window.MF_STORE = store;

  /* ---------- Ribbon (dismissible) ---------- */
  $$('.ribbon[data-id]').forEach(function (r) {
    var id = 'ribbon-' + r.getAttribute('data-id');
    if (store.get(id)) { r.classList.add('gone'); return; }
    var b = $("button[aria-label^=\"Dismiss\"]", r); if (b) b.addEventListener('click', function () { r.classList.add('gone'); store.set(id, '1'); });
  });

  /* ---------- Rails ---------- */
  $$('[data-rail]').forEach(function (rail) {
    var track = $('.rail-track', rail), prev = $('[data-rail-prev]', rail), next = $('[data-rail-next]', rail), bar = $('.rail-progress i', rail);
    if (!track) return;
    var step = function () { var c = track.firstElementChild; return c ? c.getBoundingClientRect().width + 16 : 300; };
    var upd = function () {
      var max = track.scrollWidth - track.clientWidth;
      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = track.scrollLeft >= max - 4;
      if (bar) { var w = Math.max(12, track.clientWidth / track.scrollWidth * 100); bar.style.width = w + '%'; bar.style.transform = 'translateX(' + (max > 0 ? track.scrollLeft / max * (100 / w * 100 - 100) : 0) + '%)'; }
    };
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    track.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  });

  /* ---------- On this page (built from h2 headings) ---------- */
  var prose = $('.prose[data-toc]');
  if (prose) {
    var hs = $$(':scope > h2', prose);
    if (hs.length >= 3) {
      var tocItems = hs.map(function (h, i) { if (!h.id) h.id = 's-' + (i + 1); return '<li><a href="#' + h.id + '">' + h.textContent + '</a></li>'; }).join('');
      var d = document.createElement('details');
      d.className = 'toc'; if (window.matchMedia('(min-width: 900px)').matches) d.open = true;
      d.innerHTML = '<summary>On this page <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><ol>' + items + '</ol>';
      prose.insertBefore(d, prose.firstChild);
    }
  }

  /* ---------- Header that steps aside while reading, and back to top ---------- */
  var lastY = window.scrollY, toTop = $('#to-top'), ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY, down = y > lastY && y > 320;
      if (!document.body.classList.contains('menu-open') && !document.body.classList.contains('touring')) document.body.classList.toggle('scrolled-down', down);
      if (y < lastY - 4 || y < 200) document.body.classList.remove('scrolled-down');
      if (toTop) toTop.classList.toggle('on', y > 900);
      lastY = y; ticking = false;
    });
  }, { passive: true });
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------- Curved photo carousel ---------- */
  $$('[data-carousel]').forEach(function (box) {
    var strip = $('.slides', box), dotsEl = $('.dots', box); if (!strip) return;
    var n = strip.children.length, i = 0, timer, sx = null, dx = 0;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || root.getAttribute('data-motion') === 'reduce';
    dotsEl.innerHTML = Array.prototype.map.call(strip.children, function (_, k) { return '<button type="button" aria-label="Show slide ' + (k + 1) + '"></button>'; }).join('');
    var go = function (k) { i = (k + n) % n; strip.style.transform = 'translateX(-' + i * 100 + '%)'; $$('button', dotsEl).forEach(function (b, j) { b.setAttribute('aria-current', String(j === i)); }); };
    var play = function () { clearInterval(timer); if (!still) timer = setInterval(function () { if (!document.hidden) go(i + 1); }, 6000); };
    dotsEl.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { go($$('button', dotsEl).indexOf(b)); play(); } });
    box.addEventListener('pointerdown', function (e) { sx = e.clientX; dx = 0; });
    box.addEventListener('pointermove', function (e) { if (sx !== null) dx = e.clientX - sx; });
    box.addEventListener('pointerup', function () { if (sx !== null && Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); play(); } sx = null; });
    box.addEventListener('mouseenter', function () { clearInterval(timer); }); box.addEventListener('mouseleave', play);
    go(0); play();
  });

  /* ---------- Year ---------- */
  $$('[data-year]').forEach(function (e) { e.textContent = new Date().getFullYear(); });
})();
