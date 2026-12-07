/* Internship page */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var D = window.INTERN || {};
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.getAttribute('data-motion') === 'reduce';

  /* ---------- Track explorer ---------- */
  var tabs = $$('[data-track]');
  function pickTrack(id, scroll) {
    tabs.forEach(function (t) { var on = t.getAttribute('data-track') === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    $$('[data-track-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-track-pane') !== id; });
    if (scroll) $('#tracks').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pickTrack(t.getAttribute('data-track')); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault(); var n = tabs[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); n.click();
    });
  });

  /* ---------- Degree matcher ---------- */
  var inp = $('#degree-q'), banner = $('#degree-result'), bt = $('#degree-title'), bs = $('#degree-sub'), go = $('#degree-go'), matched = null;
  function match(v) {
    var q = v.trim().toLowerCase();
    if (!q) { banner.hidden = true; matched = null; return; }
    var m = (D.degrees || []).filter(function (d) { return d.keys.some(function (k) { return q.indexOf(k) > -1 || (q.length >= 3 && k.indexOf(q) > -1); }); })[0];
    banner.hidden = false;
    if (m) { matched = m.track; bt.textContent = 'Matching track: ' + m.label; bs.textContent = 'Open it to see the work interns in this track do.'; }
    else { matched = 'health'; bt.textContent = 'Every background is welcome'; bs.textContent = 'There is no exact match, but you can explore all six tracks.'; }
  }
  if (inp) {
    inp.addEventListener('input', function () { match(inp.value); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); match(inp.value); if (matched) pickTrack(matched, true); } });
    go.addEventListener('click', function () { match(inp.value || 'x'); pickTrack(matched || 'health', true); });
    $$('[data-degree-chip]').forEach(function (c) { c.addEventListener('click', function () { inp.value = c.textContent; match(inp.value); }); });
  }

  /* ---------- Flip cards on a moving rail, with filter, arrows and play / pause ---------- */
  var S = D.stories || [], grid = $('#voices'), pagerEl = $('#voices-pager'), info = $('#voices-info'), pauseBtn = $('#voices-pause');
  var cat = 'all', timer = null, paused = still, hold = false;
  var list = function () { return cat === 'all' ? S : S.filter(function (s) { return s.category === cat; }); };
  var cut = function (t, n) { t = t.replace(/^[“"]|[”"]$/g, ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; };
  var ARW = function (d) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (d < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6') + '"/></svg>'; };
  var step = function () { var c = grid.querySelector('.flip'); return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(grid).columnGap || 16) : 300; };
  function where() {
    var L = list(), n = L.length, w = step(), first = Math.round(grid.scrollLeft / w), vis = Math.max(1, Math.round(grid.clientWidth / w));
    info.textContent = n ? 'Showing ' + Math.min(first + 1, n) + ' to ' + Math.min(first + vis, n) + ' of ' + n : 'No stories';
    var atEnd = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 4;
    $('[data-p="prev"]', pagerEl).disabled = grid.scrollLeft < 4;
    $('[data-p="next"]', pagerEl).disabled = atEnd && grid.scrollLeft < 4;
  }
  function move(d) {
    var atEnd = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 4;
    if (d > 0 && atEnd) grid.scrollTo({ left: 0, behavior: still ? 'auto' : 'smooth' });
    else grid.scrollBy({ left: d * step(), behavior: still ? 'auto' : 'smooth' });
  }
  function draw() {
    var items = list(); grid.scrollLeft = 0;
    grid.innerHTML = items.map(function (s, k) {
      var gi = S.indexOf(s);
      return '<div class="flip" tabindex="0" role="button" aria-label="' + esc(s.name) + ': flip card for more" data-i="' + gi + '"><div class="flip-in">' +
        '<div class="flip-f lift"><img src="' + esc(s.image) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><b>' + esc(s.name) + '</b><small>' + esc(s.college.replace(/[.,\s]+$/, '')) + '</small><span class="tagc">' + esc(s.category) + '</span><p>“' + esc(cut(s.review, 120)) + '”</p><span class="hint">Tap to flip</span></div>' +
        '<div class="flip-b"><p>“' + esc(cut(s.review, 330)) + '”</p><button type="button" class="btn btn-sun" data-open-story="' + gi + '">Read the full story</button></div>' +
        '</div></div>';
    }).join('');
    where();
  }
  function auto() {
    clearInterval(timer);
    if (!paused) timer = setInterval(function () { if (document.hidden || hold || grid.querySelector('.flip.flipped')) return; move(1); }, 3200);
  }
  function setPaused(p) {
    paused = p;
    pauseBtn.innerHTML = paused ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>Play' : '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>Pause';
    pauseBtn.setAttribute('aria-pressed', String(paused)); pauseBtn.setAttribute('aria-label', paused ? 'Play the stories' : 'Pause the stories');
    auto();
  }
  if (grid) {
    grid.classList.add('vrail'); grid.tabIndex = 0; grid.setAttribute('aria-label', 'Intern stories, scroll sideways');
    pagerEl.innerHTML = '<button type="button" data-p="prev" class="rail-arrow" aria-label="Previous stories">' + ARW(-1) + '</button><button type="button" data-p="next" class="rail-arrow" aria-label="Next stories">' + ARW(1) + '</button>';
    $$('[data-cat]').forEach(function (b) {
      b.addEventListener('click', function () { cat = b.getAttribute('data-cat'); $$('[data-cat]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); draw(); auto(); });
    });
    pagerEl.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-p]'); if (!b || b.disabled) return;
      move(b.getAttribute('data-p') === 'prev' ? -1 : 1); auto();
    });
    var st; grid.addEventListener('scroll', function () { clearTimeout(st); st = setTimeout(where, 80); }, { passive: true });
    grid.addEventListener('keydown', function (e) { if (e.target !== grid) return; if (e.key === 'ArrowRight') { e.preventDefault(); move(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); } });
    grid.addEventListener('focusin', function () { hold = true; }); grid.addEventListener('focusout', function () { hold = false; });
    grid.addEventListener('touchstart', function () { hold = true; }, { passive: true }); grid.addEventListener('touchend', function () { setTimeout(function () { hold = false; }, 2500); });
    window.addEventListener('resize', where); window.addEventListener('load', function () { setTimeout(where, 200); });
    grid.addEventListener('click', function (e) {
      var o = e.target.closest('[data-open-story]'); if (o) { e.stopPropagation(); openDrawer(+o.getAttribute('data-open-story')); return; }
      var f = e.target.closest('.flip'); if (f) f.classList.toggle('flipped');
    });
    grid.addEventListener('keydown', function (e) { var f = e.target.closest('.flip'); if (f && (e.key === 'Enter' || e.key === ' ') && e.target === f) { e.preventDefault(); f.classList.toggle('flipped'); } });
    grid.addEventListener('mouseenter', function () { hold = true; }); grid.addEventListener('mouseleave', function () { hold = false; });
    pauseBtn.addEventListener('click', function () { setPaused(!paused); });
    draw(); setPaused(paused);
  }

  /* ---------- Side drawer with the full story ---------- */
  var dr = $('#story-drawer'), cur = 0, lastFocus = null;
  function fill() {
    var s = S[cur];
    $('#sd-count').textContent = 'Intern ' + (cur + 1) + ' of ' + S.length;
    $('#sd-body').innerHTML = '<div class="sd-person"><img src="' + esc(s.image) + '" alt="" onerror="this.style.visibility=\'hidden\'"><div><b>' + esc(s.name) + '</b><small>' + esc(s.college.replace(/[.,\s]+$/, '')) + '</small><span class="tagc">' + esc(s.category) + '</span></div></div>' +
      s.review.split(/(?<=[.!?])\s+(?=[A-Z“"])/).reduce(function (acc, sent, i) { var k = Math.floor(i / 3); (acc[k] = acc[k] || []).push(sent); return acc; }, []).map(function (p) { return '<p>' + esc(p.join(' ')) + '</p>'; }).join('');
  }
  function openDrawer(i) { cur = i; fill(); lastFocus = document.activeElement; dr.hidden = false; requestAnimationFrame(function () { dr.classList.add('open'); }); document.body.classList.add('menu-open'); $('#sd-close').focus(); }
  function closeDrawer() { dr.classList.remove('open'); document.body.classList.remove('menu-open'); setTimeout(function () { dr.hidden = true; }, 250); if (lastFocus) lastFocus.focus(); }
  if (dr) {
    $('#sd-close').addEventListener('click', closeDrawer);
    $('#sd-prev').addEventListener('click', function () { cur = (cur - 1 + S.length) % S.length; fill(); });
    $('#sd-next').addEventListener('click', function () { cur = (cur + 1) % S.length; fill(); });
    dr.addEventListener('click', function (e) { if (e.target === dr) closeDrawer(); });
    document.addEventListener('keydown', function (e) { if (!dr.hidden && e.key === 'Escape') closeDrawer(); });
    var ob = $('#open-drawer'); if (ob) ob.addEventListener('click', function () { openDrawer(0); });
  }
})();
