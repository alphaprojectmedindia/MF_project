/* Internship page extras: photo collage background, pop-ups and pop-ins */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var isStill = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.getAttribute('data-motion') === 'reduce'; };

  /* ---------- Background collage: the intern photos from mohanfoundation.org/internships.asp ---------- */
  var BASE = 'https://www.mohanfoundation.org/interns/images/rad';
  var IDS = ('499E5 063D6 25F05 D3103 1E851 CF78F 5D0D9 5852C 23DAE 43799 01DBC 33704 988EE 22D94 9CECB 62E7B F7EDC 38D2E EE77F BA832 8BE43 0F924 EC7F4 95CD9 FDB3A 072C8 927E6 C2BD0 59D13 55862 F3998 FA0FE A90B0 538D0 52C25 8804B E05FD 4E78E E5920 C92D0 CBD1C 06C10 93715 65167 BD876 B6E11 CB4D6 E8867 53DF6 3EEE3 60F04 8389F B573F 17CCD 39AC8 B1F68 D74B2 17272 3DD5D C7566 C6707 3D77C 531FB 8E858 A4322 1BFC9 0A7A4 60812 1BDCD 6CE99 2C17D D3365 A06D3 71F10 3D430 D71BE AC89C 82166 E4489 D37BA FA778 B52A9 1BAC9 A4719 71659 E9EE6 B13A8 3DD66 6E008 3DEE3 0A20D E831D 6073D A444B 2045B 7D6FA 7D22F D722C 71CF8 1F916 C6BCB 5F986 75AB3 F91AD 0AFF6 0A6A2 C6B9A 82165 B569D 1B369 4E0DE').split(' ');
  /* the larger originals get a double-size tile */
  var BIG = { '0A20D': 1, '6073D': 1, '7D22F': 1, 'D722C': 1, '71CF8': 1, '1F916': 1, 'F91AD': 1, 'B569D': 1, '4E0DE': 1 };

  var art = document.createElement('div'); art.className = 'int-art'; art.setAttribute('aria-hidden', 'true');
  var grid = document.createElement('div'); grid.className = 'int-art-grid'; art.appendChild(grid);
  document.body.insertBefore(art, document.body.firstChild);
  function paint() {
    var small = window.innerWidth < 900, w = small ? 78 : 118, h = small ? 88 : 130;
    /* enough tiles to fill the screen, and always at least one of every photo */
    var need = Math.max(IDS.length, Math.ceil((window.innerWidth + 160) / w) * Math.ceil((window.innerHeight + 200) / h));
    for (var i = grid.children.length; i < need; i++) {
      var id = IDS[i % IDS.length], im = document.createElement('img');
      im.alt = ''; im.decoding = 'async'; if (BIG[id]) im.className = 'big';
      im.onerror = function () { this.remove(); };
      im.src = BASE + id + '.jpg';
      grid.appendChild(im);
    }
  }
  paint();
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(paint, 300); });

  /* ---------- Track panes: balance the two columns so there is no empty gap ----------
     left: what interns do + relevant backgrounds; right: "In action", the intern quote and an apply button */
  var APPLY = 'https://www.mohanfoundation.org/internships.asp';
  $$('.trk-pane').forEach(function (p) {
    var cols = $('.cols', p); if (!cols || cols.children.length < 2) return;
    var left = cols.children[0], right = cols.children[1], h4s = $$('h4', right), q = $('.voice-q', p);
    h4s.forEach(function (h) { var ul = h.nextElementSibling; h.style.marginTop = '1.2rem'; left.appendChild(h); if (ul && ul.tagName === 'UL') left.appendChild(ul); });
    if (q) right.appendChild(q);
    right.insertAdjacentHTML('beforeend', '<p class="trk-apply"><a class="btn btn-primary" href="' + APPLY + '">Apply for an internship</a></p>');
  });
  /* put the apply button under whichever column is shorter, so both columns end close together */
  function balance() {
    var p = $('.trk-pane:not([hidden])'); if (!p) return;
    var cols = $('.cols', p), btn = $('.trk-apply', p); if (!cols || !btn) return;
    var L = cols.children[0], R = cols.children[1];
    if (getComputedStyle(cols).gridTemplateColumns.split(' ').length < 2) { R.appendChild(btn); return; }
    var end = function (c) { return c.lastElementChild.getBoundingClientRect().bottom; };
    L.appendChild(btn); var dl = Math.abs(end(L) - end(R));
    R.appendChild(btn); var dr = Math.abs(end(L) - end(R));
    if (dl < dr) L.appendChild(btn);
  }
  $$('[data-track]').forEach(function (t) { t.addEventListener('click', function () { setTimeout(balance, 0); }); t.addEventListener('keydown', function () { setTimeout(balance, 0); }); });
  var bt; window.addEventListener('resize', function () { clearTimeout(bt); bt = setTimeout(balance, 200); });
  window.addEventListener('load', balance); balance();

  /* ---------- Floating "Apply" button, shown when no other apply button is on screen ---------- */
  var fab = document.createElement('a'); fab.className = 'int-apply-fab'; fab.href = APPLY;
  fab.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg><span class="l-long">Apply for an internship</span><span class="l-short">Apply now</span>';
  document.body.appendChild(fab);
  if ('IntersectionObserver' in window) {
    var seen = new Set();
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      var show = seen.size === 0 && window.scrollY > 300;
      fab.classList.toggle('on', show); document.body.classList.toggle('apply-on', show);
    });
    $$('a[href="' + APPLY + '"]').forEach(function (a) { if (a !== fab) io.observe(a); });
    var ft = $('footer.footer'); if (ft) io.observe(ft);
    /* on a phone, also step aside while the story rail and its arrows are on screen */
    if (window.matchMedia('(max-width: 899.98px)').matches) $$('#voices, .vmeta').forEach(function (el) { io.observe(el); });
    window.addEventListener('scroll', function () { if (window.scrollY <= 300 && fab.classList.contains('on')) { fab.classList.remove('on'); document.body.classList.remove('apply-on'); } else if (window.scrollY > 300 && seen.size === 0 && !fab.classList.contains('on')) { fab.classList.add('on'); document.body.classList.add('apply-on'); } }, { passive: true });
  }

  /* ---------- Slide-in as you scroll ----------
     Headings rise up, side-by-side blocks come in from their side, card groups follow one after another. */
  if ('IntersectionObserver' in window && !isStill()) {
    var mark = function (sel, cls, stagger) {
      $$(sel).forEach(function (el, i) {
        if (el.closest('#voices')) return; /* the story rail moves on its own */
        el.classList.add('rv'); if (cls) el.classList.add(cls);
        if (stagger) el.style.setProperty('--rv-d', ((i % 4) * 0.09) + 's');
      });
    };
    mark('.int-page main .sec-head, .int-page main .sec.deep .wrap > *:not(.btn)', '', false);
    mark('.int-hero > div:first-child, .who > div:first-child, .req > div:first-child', 'rv-left', false);
    mark('.int-hero > .xp-card, .who > .finder, .req > .apply-card', 'rv-right', false);
    mark('.ess > div, .pillars > .pillar, .beyond > .lift, .trio > .lift', '', true);
    mark('.trk-tabs', 'rv-left', false); mark('.trk-pane', 'rv-right', false);
    mark('.faq details, .vfilter, .vmeta, #gift-of-life .cta-row, #gift-of-life > .wrap > h3', '', false);
    document.documentElement.classList.add('int-reveal');
    var rio = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.rv').forEach(function (el) { rio.observe(el); });
    /* safety: never leave anything hidden (e.g. when jumping with the tour or a link) */
    window.addEventListener('hashchange', function () { $$('.rv').forEach(function (el) { el.classList.add('in'); }); });
    document.addEventListener('click', function (e) { if (e.target.closest('[data-start-tour], [data-tour-now], [data-nudge-tour]')) $$('.rv').forEach(function (el) { el.classList.add('in'); }); });
  }

  /* ---------- "At a glance" cards open a pop-up ---------- */
  var GLANCE = [
    { t: 'Locations and modes', lede: 'You can intern from an office or from home.',
      list: ['<b>On-site:</b> offices in Chennai, Mumbai, Delhi and more.', '<b>Online:</b> remote internships are available.', '<b>International:</b> applications are accepted from Indian citizens and foreign nationals.'] },
    { t: 'Who can apply', lede: 'There is no single kind of intern. All disciplines are welcome.',
      list: ['Medicine, biomedical engineering, public health and life sciences.', 'Technology, data and design.', 'Law, journalism, communications and the social sciences.'], go: ['#who-can-apply', 'Find your track'] },
    { t: 'Duration and terms', lede: 'Applications are reviewed on a rolling basis.',
      list: ['Stipends depend on the internship terms and performance.', 'Internships of two months or less are not paid.', 'Interns arrange their own accommodation and local travel.'], go: ['#requirements', 'See all requirements'] },
    { t: 'Before you start', lede: 'All interns complete the Organ Donation Ambassador training first.',
      list: ['It explains organ donation and transplantation.', 'It prepares you to talk about it responsibly.', 'The current training fee is ₹500.'], go: ['organ-donation-ambassador.html', 'About the training'] }
  ];
  var cards = $$('.ess > div'), dlg = $('#int-dlg'), cur = 0, last = null;
  function draw(i) {
    cur = (i + GLANCE.length) % GLANCE.length;
    var g = GLANCE[cur];
    $('#int-dlg-body').innerHTML = '<h3 id="int-dlg-title">' + g.t + '</h3><p class="lede-s">' + g.lede + '</p><ul>' +
      g.list.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      (g.go ? '<p style="margin:1rem 0 0"><a class="textlink" data-int-go href="' + g.go[0] + '">' + g.go[1] + '</a></p>' : '');
    $('#int-dlg-count').textContent = (cur + 1) + ' of ' + GLANCE.length;
  }
  if (dlg && dlg.showModal && cards.length === GLANCE.length) {
    cards.forEach(function (c, i) {
      c.setAttribute('data-glance', i); c.setAttribute('role', 'button'); c.setAttribute('tabindex', '0'); c.setAttribute('aria-haspopup', 'dialog');
      c.insertAdjacentHTML('beforeend', '<em class="glance-more" style="font-style:normal">Tap for details</em>');
      var openIt = function () { last = c; draw(i); dlg.showModal(); };
      c.addEventListener('click', openIt);
      c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIt(); } });
    });
    $$('[data-int-step]', dlg).forEach(function (b) { b.addEventListener('click', function () { draw(cur + (+b.getAttribute('data-int-step'))); }); });
    $('[data-int-close]', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) dlg.close();
      if (e.target.closest('[data-int-go]')) { last = null; dlg.close(); }
    });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') draw(cur + 1); if (e.key === 'ArrowLeft') draw(cur - 1); });
    dlg.addEventListener('close', function () { if (last) last.focus(); });
  }

  /* ---------- Pop-ins: ribbon burst on apply buttons and gentle fact toasts ---------- */
  var RIB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5c-2.4 0-4.3 1.9-4.3 4.3 0 1.7.7 3.4 1.8 5L3.6 20.3l2.9 2.2 5.5-7.6 5.5 7.6 2.9-2.2-5.9-9.5c1.1-1.6 1.8-3.3 1.8-5 0-2.4-1.9-4.3-4.3-4.3zm0 2.6c1 0 1.7.8 1.7 1.7 0 1-.5 2.2-1.7 3.9-1.2-1.7-1.7-2.9-1.7-3.9 0-.9.7-1.7 1.7-1.7z"/></svg>';
  var XIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var toast = document.createElement('div'); toast.className = 'int-toast'; toast.setAttribute('role', 'status'); toast.hidden = true; document.body.appendChild(toast);
  var toastT;
  function hideToast() { toast.classList.remove('on'); setTimeout(function () { if (!toast.classList.contains('on')) toast.hidden = true; }, 600); }
  function showToast(html, ms) {
    toast.innerHTML = '<span class="int-toast-rib">' + RIB + '</span><div>' + html + '</div><button type="button" aria-label="Dismiss">' + XIC + '</button>';
    toast.hidden = false; void toast.offsetWidth; toast.classList.add('on');
    toast.querySelector('button').onclick = hideToast;
    clearTimeout(toastT); toastT = setTimeout(hideToast, ms || 9000);
  }
  function burst(x, y) {
    if (isStill()) return;
    var b = document.createElement('div'); b.className = 'int-burst'; b.setAttribute('aria-hidden', 'true');
    var h = '';
    for (var i = 0; i < 14; i++) {
      var a = (Math.PI * 2 * i) / 14 + Math.random() * .4, d = 70 + Math.random() * 90;
      h += '<i style="left:' + x + 'px;top:' + y + 'px;--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d).toFixed(0) + 'px;--r:' + (Math.random() * 360 | 0) + 'deg">' + RIB + '</i>';
    }
    b.innerHTML = h; document.body.appendChild(b); setTimeout(function () { b.remove(); }, 1500);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href="https://www.mohanfoundation.org/internships.asp"], a[href="organ-donation-ambassador-register.html"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || isStill()) return;
    e.preventDefault();
    var r = a.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2);
    showToast(/register/.test(a.getAttribute('href')) ? '<b>Good first step.</b> Opening registration…' : '<b>All the best.</b> Opening the application…', 1600);
    setTimeout(function () { location.href = a.href; }, 900);
  });

  var FACTS = [
    '<b>All disciplines are welcome.</b> Find the track that fits you. <a href="#who-can-apply">Find your track</a>',
    '<b>Interns can work on-site or online.</b> International applicants are welcome too. <a href="#faq">Read the questions</a>',
    '<b>Have an idea?</b> A campaign, a research question or a video can become your project. <a href="#ideas">See how</a>',
    '<b>Hear it from past interns.</b> Flip a card or open the full story. <a href="#testimonials">Intern stories</a>'
  ];
  var fi = 0, timer;
  function busy() {
    var n = $('#ask-nudge'), d = document.body.classList;
    return document.hidden || $('dialog[open]') || (n && !n.hidden) || d.contains('touring') || d.contains('ask-open') || d.contains('menu-open');
  }
  function tick() {
    if (busy()) return;
    if (fi >= FACTS.length) { clearInterval(timer); return; }
    showToast(FACTS[fi++]);
  }
  setTimeout(function () { tick(); timer = setInterval(tick, 45000); }, 15000);
})();
