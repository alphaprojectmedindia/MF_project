/* MOHAN Foundation — home page: India map and awareness calendar */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ---------------- Map ---------------- */
  var svg = $('#india'), panel = $('#state-panel'), tip = $('#map-tip'), sel = $('#state-select');
  var DATA = window.MF_STATES || {};
  function render(id) {
    var st = DATA[id]; if (!st || !panel) return;
    $$('path.sel', svg).forEach(function (p) { p.classList.remove('sel'); p.setAttribute('aria-pressed', 'false'); });
    var p = svg.querySelector('#st-' + id); if (p) { p.classList.add('sel'); p.setAttribute('aria-pressed', 'true'); }
    if (sel) sel.value = id;
    var offices = (st.offices || []).map(function (o) {
      return '<li><b>' + esc(o.city) + '</b>' + (o.addr ? esc(o.addr) + '<br>' : '') + (o.phone ? '<a href="tel:' + o.phone.replace(/[^0-9+]/g, '') + '">' + esc(o.phone) + '</a>' : '') + '</li>';
    }).join('');
    panel.innerHTML =
      '<h3>' + esc(st.name) + '</h3>' +
      '<p class="small">' + (st.offices && st.offices.length ? 'MOHAN Foundation has a team here.' : 'No MOHAN Foundation office here yet. The national helpline covers every state.') + '</p>' +
      '<dl class="facts"><div><dt>State transplant body</dt><dd>' + esc(st.nodal || 'See NOTTO for the regional and state organisation') + '</dd></div>' +
      '<div><dt>Helpline, any hour</dt><dd><a href="tel:18001037100">1800 103 7100</a></dd></div></dl>' +
      (offices ? '<ul class="office-list">' + offices + '</ul>' : '') +
      '<p style="display:flex;gap:.5rem;flex-wrap:wrap;margin-top:1rem">' +
      (st.activities ? '<a class="btn btn-primary" href="' + st.activities + '">Activities in ' + esc(st.short || st.name) + '</a>' : '') +
      '<a class="btn btn-line" href="transplant-centres.html">Transplant centres</a></p>';
  }
  if (svg) {
    var wrap = $('.map-wrap');
    $$('path', svg).forEach(function (p) {
      var id = p.id.replace('st-', ''), st = DATA[id] || {};
      p.addEventListener('click', function () { render(id); if (window.matchMedia('(max-width: 899.98px)').matches) panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); render(id); } });
      p.addEventListener('mousemove', function (e) {
        var r = wrap.getBoundingClientRect();
        tip.textContent = (st.name || p.getAttribute('aria-label')) + (st.offices && st.offices.length ? ' · MOHAN Foundation team' : '');
        tip.style.left = (e.clientX - r.left + 14) + 'px'; tip.style.top = (e.clientY - r.top + 10) + 'px'; tip.classList.add('on');
      });
      p.addEventListener('mouseleave', function () { tip.classList.remove('on'); });
    });
    if (sel) sel.addEventListener('change', function () { render(sel.value); });
    render('tn');
  }

  /* ---------------- Calendar ---------------- */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function nthWeekday(y, m, wd, n) { var d = new Date(y, m, 1); var add = (wd - d.getDay() + 7) % 7; return 1 + add + (n - 1) * 7; }
  // Observances relevant to organ, eye and tissue donation and the conditions that lead to transplant.
  function events(y) {
    return [
      { m: 2, d: nthWeekday(y, 2, 4, 2), t: 'World Kidney Day', n: 'Second Thursday of March. A day to talk about kidney health and chronic kidney disease.', link: 'dietandkidney.html' },
      { m: 3, d: 7, t: 'World Health Day', n: 'WHO observance; a good day for workplace and campus talks.', link: 'help-us-conduct-an-awareness-program.html' },
      { m: 5, d: 14, t: 'World Blood Donor Day', n: 'Pair blood donation camps with an organ donation information desk.', link: 'volunteer.html' },
      { m: 6, d: 28, t: 'World Hepatitis Day', n: 'Hepatitis is a major cause of liver failure and liver transplants.', link: 'organ-failure.html' },
      { m: 7, d: 13, t: 'World Organ Donation Day', n: 'Honouring donors and families worldwide, and encouraging pledges.', link: 'donorcard.html' },
      { m: 7, d: 25, end: 8, t: 'National Eye Donation Fortnight', n: '25 August to 8 September. Learn how eye donation works after any death.', link: 'eye-donation.html' },
      { m: 8, d: 25, t: 'World Lung Day', n: 'Lung health and end-stage lung disease.', link: 'organ-failure.html' },
      { m: 8, d: 29, t: 'World Heart Day', n: 'Heart health, and the patients who wait for a heart transplant.', link: 'organ-failure.html' },
      { m: 9, d: 17, t: 'World Trauma Day', n: 'Road safety; many brain-dead donors are road accident victims.', link: 'brain-death.html' },
      { m: 9, d: 29, t: 'World Stroke Day', n: 'Stroke is a leading cause of brain death in India.', link: 'brain-death.html' },
      { m: 10, d: 14, t: 'World Diabetes Day', n: 'Diabetes is the commonest cause of kidney failure.', link: 'diabetes-wallet-card.html' },
      { m: 10, d: 27, t: 'Organ donation remembrance', n: 'Observed as Indian Organ Donation Day until 2022; still marked by many hospitals.', link: 'donor-memorial.html' }
    ];
  }
  var cal = $('#cal'); if (!cal) return;
  var now = new Date(), y = now.getFullYear(), m = now.getMonth(), picked = null;
  var grid = $('.cal-grid', cal), title = $('#cal-title'), list = $('#cal-list'), listTitle = $('#cal-list-title');
  function dayEvents(yy, mm) {
    var out = {};
    events(yy).forEach(function (e) {
      if (e.m === mm) { var last = e.end && e.m === mm ? new Date(yy, mm + 1, 0).getDate() : e.d; for (var d = e.d; d <= last; d++) (out[d] = out[d] || []).push(Object.assign({ span: !!e.end }, e)); }
      if (e.end && e.m + 1 === mm) { for (var d2 = 1; d2 <= e.end; d2++) (out[d2] = out[d2] || []).push(Object.assign({ span: true }, e)); }
    });
    return out;
  }
  function draw() {
    title.textContent = MONTHS[m] + ' ' + y;
    var first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), ev = dayEvents(y, m);
    var h = DOW.map(function (d) { return '<span class="dow" aria-hidden="true">' + d + '</span>'; }).join('');
    for (var i = 0; i < first; i++) h += '<span class="cal-day blank"></span>';
    for (var d = 1; d <= days; d++) {
      var e = ev[d], cls = 'cal-day' + (e ? ' ev' + (e[0].span ? ' span' : '') : '') + (d === now.getDate() && m === now.getMonth() && y === now.getFullYear() ? ' today' : '') + (picked === d ? ' picked' : '');
      var lab = d + ' ' + MONTHS[m] + (e ? ': ' + e.map(function (x) { return x.t; }).join(', ') : '');
      h += '<button type="button" class="' + cls + '" data-d="' + d + '" aria-label="' + esc(lab) + '">' + d + '</button>';
    }
    grid.innerHTML = h;
    // list for the month
    var seen = {}, items = [];
    Object.keys(ev).map(Number).sort(function (a, b) { return a - b; }).forEach(function (d) {
      ev[d].forEach(function (e) { if (seen[e.t]) return; seen[e.t] = 1; items.push({ d: d, e: e }); });
    });
    listTitle.textContent = 'In ' + MONTHS[m];
    list.innerHTML = items.length ? items.map(function (it) {
      return '<li data-d="' + it.d + '"' + (picked && ev[picked] && ev[picked].some(function (x) { return x.t === it.e.t; }) ? ' class="hl"' : '') + '><span class="d">' + it.d + '<small>' + MONTHS[m].slice(0, 3) + '</small></span><div><b>' + esc(it.e.t) + '</b><p>' + esc(it.e.n) + ' <a href="' + it.e.link + '">Learn more</a></p></div></li>';
    }).join('') : '<li class="cal-empty" style="display:block">No observances listed this month. A good time to <a href="help-us-conduct-an-awareness-program.html">plan a session</a>.</li>';
  }
  grid.addEventListener('click', function (e) { var b = e.target.closest('.cal-day[data-d]'); if (!b) return; picked = +b.getAttribute('data-d'); draw(); var hl = $('#cal-list .hl'); if (hl && window.matchMedia('(max-width: 899.98px)').matches) hl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
  $('#cal-prev').addEventListener('click', function () { m--; if (m < 0) { m = 11; y--; } picked = null; draw(); });
  $('#cal-next').addEventListener('click', function () { m++; if (m > 11) { m = 0; y++; } picked = null; draw(); });
  draw();
})();
