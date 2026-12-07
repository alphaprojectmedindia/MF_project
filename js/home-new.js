/* MOHAN Foundation, new home page behaviour.
   Banner, page search + Ask MOHAN, activities rail, programme calendar, donor memorial salute,
   India map of transplant centres, rolling figures, side panel, green-ribbon moments, tour steps. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var root = document.documentElement;
  var still = function () { return root.getAttribute('data-motion') === 'reduce' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  var isPhone = function () { return matchMedia('(max-width: 899.98px)').matches; };
  var store = {
    get: function (k) { try { return localStorage.getItem('mf-' + k); } catch (e) { return null; } },
    set: function (k, v) { try { if (v == null) localStorage.removeItem('mf-' + k); else localStorage.setItem('mf-' + k, v); } catch (e) {} },
    sget: function (k) { try { return sessionStorage.getItem('mf-' + k); } catch (e) { return null; } },
    sset: function (k, v) { try { sessionStorage.setItem('mf-' + k, v); } catch (e) {} }
  };
  var ICON = function (id) { return '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>'; };

  /* ---------- Opening intro: skip, finish, replay ---------- */
  var splash = $('#hx-splash'), afterQ = [];
  // Run things (count-ups, reveals) only once the intro is out of the way
  var afterSplash = function (fn) { if (root.getAttribute('data-splash') === 'on') afterQ.push(fn); else fn(); };
  var endSplash = function () {
    if (!splash) return;
    root.setAttribute('data-splash', 'off');
    var s = splash; splash = null; setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 450);
    setTimeout(function () { afterQ.splice(0).forEach(function (f) { f(); }); }, 300);
    stopSound();
  };

  /* Intro sound: a soft heartbeat and a gentle chime, synthesised (no audio file).
     Browsers only allow sound after a tap, so it plays on its own where allowed,
     otherwise the "Sound on" button starts it from the current moment. */
  var AC = window.AudioContext || window.webkitAudioContext, actx = null, master = null, soundT0 = performance.now(), soundOn = false;
  var CUES = [[1.55, 'beat'], [2.25, 'chime'], [2.65, 'beat'], [3.75, 'beat']];
  function thump(at, vol) {
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(78, at); o.frequency.exponentialRampToValueAtTime(42, at + .22);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .02); g.gain.exponentialRampToValueAtTime(0.0001, at + .32);
    o.connect(g); g.connect(master); o.start(at); o.stop(at + .35);
  }
  function chime(at) {
    [[523.25, .05], [783.99, .035], [1046.5, .025]].forEach(function (p, k) {
      var o = actx.createOscillator(), g = actx.createGain(), t = at + k * .09;
      o.type = 'sine'; o.frequency.value = p[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p[1], t + .03); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 2.3);
    });
  }
  function playCues() {
    if (soundOn || !actx) return; soundOn = true;
    var el = (performance.now() - soundT0) / 1000, now = actx.currentTime;
    CUES.forEach(function (c) {
      var d = c[0] - el; if (d < -0.05) return;
      var at = now + Math.max(0, d);
      if (c[1] === 'chime') chime(at); else { thump(at, .5); thump(at + .24, .32); }
    });
  }
  function stopSound() { if (master && actx) { try { master.gain.setTargetAtTime(0, actx.currentTime, .4); } catch (e) {} } }
  function setupSound() {
    if (!AC || !splash) return;
    try { actx = new AC(); master = actx.createGain(); master.gain.value = .8; master.connect(actx.destination); } catch (e) { return; }
    var btn = $('[data-splash-sound]', splash);
    var tryPlay = function () { if (actx.state === 'running') { playCues(); if (btn) btn.hidden = true; } };
    if (store.get('sound') !== 'off') { var p = actx.resume(); if (p && p.then) p.then(tryPlay, function () {}); setTimeout(tryPlay, 120); }
    if (btn) btn.addEventListener('click', function (e) {
      e.stopPropagation(); store.set('sound', 'on');
      actx.resume().then(function () { playCues(); btn.hidden = true; });
    });
  }

  if (splash) {
    if (root.getAttribute('data-splash') !== 'on') { splash.remove(); splash = null; }
    else {
      setupSound();
      var skip = function () { if (splash) { splash.classList.add('gone'); endSplash(); } };
      splash.addEventListener('click', skip);
      document.addEventListener('keydown', function onK(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { skip(); document.removeEventListener('keydown', onK); } });
      splash.addEventListener('animationend', function (e) { if (e.target === splash && e.animationName === 'hx-sp-out') endSplash(); });
      setTimeout(endSplash, 5200); // safety net
    }
  }
  $$('[data-replay-intro]').forEach(function (b) {
    b.addEventListener('click', function () { try { sessionStorage.removeItem('mf-splash'); } catch (e) {} location.href = location.pathname + '?splash=1'; });
  });

  /* ---------- Generic modal ---------- */
  var modal = $('#hx-modal'), modalBody = $('#hx-modal-body');
  function openModal(html, cls) {
    modalBody.innerHTML = html; modal.className = 'hx-modal' + (cls ? ' ' + cls : '');
    if (modal.showModal) modal.showModal(); else modal.setAttribute('open', '');
  }
  $$('dialog.hx-modal').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close-modal]')) d.close(); });
  });

  /* ---------- Green ribbon: burst + toast ---------- */
  var burst = $('#hx-burst');
  function ribbonBurst(x, y) {
    if (still() || !burst) return;
    var n = 14, html = '';
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * 2 * i) / n + Math.random() * .4, d = 70 + Math.random() * 90;
      html += '<i style="left:' + x + 'px;top:' + y + 'px;--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d - 40).toFixed(0) + 'px;--r:' + (Math.random() * 360 | 0) + 'deg;--s:' + (.6 + Math.random() * .7).toFixed(2) + '">' + ICON('ribbon') + '</i>';
    }
    html += '<b class="big" style="left:' + x + 'px;top:' + y + 'px">' + ICON('ribbon') + '</b>';
    burst.innerHTML = html; topLayer(burst); burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go');
    clearTimeout(ribbonBurst.t); ribbonBurst.t = setTimeout(function () { burst.innerHTML = ''; burst.classList.remove('go'); if (burst.hidePopover) try { burst.hidePopover(); } catch (e) {} }, 1500);
  }
  // Re-show as a popover so it sits above any open dialog
  function topLayer(el) {
    if (!el.showPopover) return;
    if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual');
    try { el.hidePopover(); } catch (e) {} try { el.showPopover(); } catch (e) {}
  }
  window.MF_RIBBON = ribbonBurst;

  var toast = $('#hx-toast'), toastT;
  function showToast(html, ms) {
    if (!toast) return;
    toast.innerHTML = '<span class="hx-toast-rib">' + ICON('ribbon') + '</span><div>' + html + '</div><button type="button" aria-label="Dismiss">' + ICON('close') + '</button>';
    toast.hidden = false; topLayer(toast); toast.classList.remove('on'); void toast.offsetWidth; toast.classList.add('on');
    $('button', toast).onclick = hideToast;
    clearTimeout(toastT); toastT = setTimeout(hideToast, ms || 9000);
  }
  function hideToast() { toast.classList.remove('on'); setTimeout(function () { toast.hidden = true; if (toast.hidePopover) try { toast.hidePopover(); } catch (e) {} }, 400); }

  // Pledge / donor-card links: a green ribbon unfurls before we go
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-ribbon-go], a[href="donorcard.html"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (still() || a.closest('.hx-salute')) return;
    e.preventDefault();
    var r = a.getBoundingClientRect();
    ribbonBurst(r.left + r.width / 2, r.top + r.height / 2);
    showToast('<b>Thank you for choosing to pledge.</b> Opening the donor card…', 1600);
    setTimeout(function () { location.href = a.href; }, 900);
  });

  // A gentle green ribbon now and then, with a fact
  var FACTS = [
    '<b>One donor can save up to eight lives</b> and improve many more through tissue donation. <a href="donorcard.html">Pledge</a>',
    '<b>Eyes can be donated after any death,</b> at home too, within 6 to 8 hours. <a href="eye-donation.html">How it works</a>',
    '<b>Brain death is death.</b> It is not a coma, and it is certified by a panel of doctors. <a href="brain-death.html">Learn more</a>',
    '<b>Your family gives consent</b> at the time of donation. Tell them about your pledge tonight. <a href="faqs.html">Common questions</a>',
    '<b>All major religions support organ donation</b> as an act of giving. <a href="faqs.html">Read more</a>'
  ];
  var fi = 0, ribbonTimer;
  function ribbonTick() {
    if (document.hidden || document.body.classList.contains('touring') || document.querySelector('dialog[open]') || document.body.classList.contains('ask-open')) return;
    var shown = +(store.sget('ribbons') || 0); if (shown >= 4) { clearInterval(ribbonTimer); return; }
    store.sset('ribbons', shown + 1);
    showToast(FACTS[fi++ % FACTS.length]);
  }
  setTimeout(function () { ribbonTick(); ribbonTimer = setInterval(ribbonTick, 75000); }, 20000);

  /* ---------- Newsletter pop-up ---------- */
  var news = $('#hx-news');
  window.MF_OPEN_NEWS = function () { openNews(true); };
  function openNews(force) {
    if (!news || (news.open)) return;
    if (!force && (store.get('news-seen') || document.querySelector('dialog[open]') || document.body.classList.contains('touring'))) return;
    store.set('news-seen', String(Date.now()));
    news.showModal();
    var r = $('.hx-news-rib', news).getBoundingClientRect(); setTimeout(function () { ribbonBurst(r.left + r.width / 2, r.top + r.height / 2); }, 250);
  }
  (function () {
    var seen = +(store.get('news-seen') || 0);
    if (seen && Date.now() - seen < 7 * 864e5) return;
    store.set('news-seen', null);
    var fired = false, fire = function () { if (!fired) { fired = true; openNews(); } };
    setTimeout(fire, 45000);
    window.addEventListener('scroll', function onS() { if (scrollY > document.body.scrollHeight * .55) { window.removeEventListener('scroll', onS); fire(); } }, { passive: true });
  })();

  /* ---------- Explore menu ---------- */
  var ex = $('.hx-explore');
  if (ex) {
    var exb = $('button', ex), exm = $('.hx-explore-menu', ex);
    var setEx = function (on) { exm.hidden = !on; exb.setAttribute('aria-expanded', String(on)); };
    exb.addEventListener('click', function () { setEx(exm.hidden); });
    document.addEventListener('click', function (e) { if (!ex.contains(e.target)) setEx(false); });
    ex.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setEx(false); exb.focus(); } });
  }

  /* ---------- Easy reading (for older eyes) ---------- */
  var EASY = { size: '2', spacing: 'wide', links: 'underline', motion: 'reduce' };
  function easyOn() { return root.getAttribute('data-easy') === '1'; }
  function setEasy(on) {
    Object.keys(EASY).forEach(function (k) {
      if (on) { root.setAttribute('data-' + k, EASY[k]); store.set(k, EASY[k]); }
      else { root.removeAttribute('data-' + k); store.set(k, null); }
    });
    if (on) { root.setAttribute('data-easy', '1'); store.set('easy', '1'); } else { root.removeAttribute('data-easy'); store.set('easy', null); }
    $$('[data-easy-read]').forEach(function (b) { b.setAttribute('aria-pressed', String(on)); });
  }
  if (store.get('easy')) root.setAttribute('data-easy', '1');
  $$('[data-easy-read]').forEach(function (b) { b.setAttribute('aria-pressed', String(easyOn())); b.addEventListener('click', function () { setEasy(!easyOn()); }); });
  var a11y = $('#a11y');
  if (a11y) {
    var easyBox = document.createElement('div');
    easyBox.className = 'hx-easybox';
    easyBox.innerHTML = '<div><b>Easy reading</b><span>Larger text, more space, underlined links and no moving parts. Made for older eyes.</span></div><button type="button" class="btn hx-btn-green" data-easy-read aria-pressed="' + easyOn() + '">Turn on</button>';
    var hdr = $('header', a11y); hdr.parentNode.insertBefore(easyBox, hdr.nextSibling);
    var eb = $('button', easyBox);
    var syncEb = function () { eb.textContent = easyOn() ? 'Turn off' : 'Turn on'; eb.setAttribute('aria-pressed', String(easyOn())); };
    eb.addEventListener('click', function () { setEasy(!easyOn()); syncEb(); });
    syncEb();
    var reset = $('[data-reset-a11y]', a11y); if (reset) reset.addEventListener('click', function () { root.removeAttribute('data-easy'); store.set('easy', null); syncEb(); $$('[data-easy-read]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); });
  }

  /* ---------- Banner carousel ---------- */
  var box = $('[data-hx-slider]');
  if (box) {
    var slides = $$('.hx-slide', box), dots = $('.hx-dots'), idx = 0, timer = null, paused = false, pauseBtn = $('[data-hx-pause]');
    slides.forEach(function (s, i) {
      s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide'); s.setAttribute('aria-label', (i + 1) + ' of ' + slides.length);
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Show announcement ' + (i + 1));
      b.addEventListener('click', function () { go(i); restart(); }); dots.appendChild(b);
    });
    var dotBtns = $$('button', dots);
    // Phone shows banners as swipeable cards; each gets a readable caption from its alt text
    slides.forEach(function (s) {
      var alt = ($('img', s) || {}).alt || '';
      var cap = document.createElement('span'); cap.className = 'hx-slide-cap'; cap.setAttribute('aria-hidden', 'true');
      cap.innerHTML = '<b>' + esc(alt.split(/[.,:]/)[0]) + '</b><i>' + ICON('right') + '</i>';
      s.appendChild(cap);
    });
    var syncing = false;
    var go = function (i) {
      idx = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { var on = k === idx; s.classList.toggle('is-on', on); s.setAttribute('aria-hidden', isPhone() ? 'false' : String(!on)); s.tabIndex = (on || isPhone()) ? 0 : -1; });
      dotBtns.forEach(function (d, k) { d.setAttribute('aria-current', String(k === idx)); });
      if (isPhone() && !syncing) { syncing = true; box.scrollTo({ left: slides[idx].offsetLeft - 16, behavior: still() ? 'auto' : 'smooth' }); setTimeout(function () { syncing = false; }, 700); }
    };
    var sT;
    box.addEventListener('scroll', function () {
      if (!isPhone() || syncing) return;
      clearTimeout(sT); sT = setTimeout(function () {
        var c = box.scrollLeft + 16, best = 0;
        slides.forEach(function (s, k) { if (Math.abs(s.offsetLeft - c) < Math.abs(slides[best].offsetLeft - c)) best = k; });
        if (best !== idx) { syncing = true; go(best); syncing = false; restart(); }
      }, 120);
    }, { passive: true });
    var restart = function () { clearInterval(timer); if (!paused && !still()) timer = setInterval(function () { if (!document.hidden) go(idx + 1); }, 6500); };
    $('[data-hx-prev]').addEventListener('click', function () { go(idx - 1); restart(); });
    $('[data-hx-next]').addEventListener('click', function () { go(idx + 1); restart(); });
    pauseBtn.addEventListener('click', function () {
      paused = !paused; pauseBtn.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
      pauseBtn.innerHTML = ICON(paused ? 'play' : 'pause'); restart();
    });
    box.addEventListener('mouseenter', function () { clearInterval(timer); }); box.addEventListener('mouseleave', restart);
    box.addEventListener('focusin', function () { clearInterval(timer); }); box.addEventListener('focusout', restart);
    swipe(box, function (dir) { if (!isPhone()) { go(idx + dir); restart(); } }, 'x');
    // On phones, once someone touches the banners they stay where the visitor left them
    box.addEventListener('touchstart', function () { if (isPhone() && !paused) { paused = true; clearInterval(timer); } }, { passive: true });
    go(0); restart();
  }

  function swipe(el, fn, axis) {
    var sx = null, sy = null;
    el.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      var d = axis === 'y' ? (Math.abs(dy) > Math.abs(dx) ? dy : (Math.abs(dx) > 40 ? dx : 0)) : dx;
      if (Math.abs(d) > 40) fn(d < 0 ? 1 : -1);
      sx = sy = null;
    });
  }

  /* ---------- Page search + Ask MOHAN ---------- */
  var fForm = $('#hx-find'), fIn = $('#hx-q'), fRes = $('#hx-find-res');
  if (fForm) {
    var norm = function (s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    var run = function () {
      var q = norm(fIn.value.trim()); if (!q) { fRes.hidden = true; fIn.setAttribute('aria-expanded', 'false'); return; }
      var words = q.split(/\s+/), idxs = window.MF_INDEX || [];
      var hits = idxs.map(function (p) {
        var t = norm(p.t), d = norm((p.d || '') + ' ' + (p.s || '')), s = 0;
        words.forEach(function (w) { if (t.indexOf(w) > -1) s += 3; else if (d.indexOf(w) > -1) s += 1; else s -= 4; });
        return { p: p, s: s };
      }).filter(function (h) { return h.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 6);
      fRes.innerHTML = hits.map(function (h) { return '<a role="option" href="' + h.p.u + '"><b>' + esc(h.p.t) + '</b><span>' + esc(h.p.s || '') + '</span></a>'; }).join('') +
        '<button type="button" role="option" class="hx-askopt" data-ask-q>' + ICON('search') + '<span>Ask MOHAN: <b>“' + esc(fIn.value.trim()) + '”</b><small>Answers from our website, with sources</small></span></button>';
      fRes.hidden = false; fIn.setAttribute('aria-expanded', 'true');
    };
    var ask = function () { var q = fIn.value.trim(); fRes.hidden = true; if (window.MF_ASK) window.MF_ASK(q); };
    fIn.addEventListener('input', run); fIn.addEventListener('focus', run);
    fRes.addEventListener('click', function (e) { if (e.target.closest('[data-ask-q]')) ask(); });
    fForm.addEventListener('submit', function (e) {
      e.preventDefault(); var q = fIn.value.trim(); if (!q) { fIn.focus(); return; }
      var first = $('a', fRes);
      if (/\?$|^(how|what|why|when|where|who|can|is|do|does|should)\b/i.test(q) || !first) ask(); else location.href = first.getAttribute('href');
    });
    fForm.addEventListener('keydown', function (e) {
      var opts = $$('[role=option]', fRes); if (!opts.length || fRes.hidden) return;
      var i = opts.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); opts[Math.min(i + 1, opts.length - 1)].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0) fIn.focus(); else opts[i - 1].focus(); }
      else if (e.key === 'Escape') { fRes.hidden = true; fIn.focus(); }
    });
    document.addEventListener('click', function (e) { if (!fForm.contains(e.target)) fRes.hidden = true; });
    $$('.hx-try [data-q]').forEach(function (b) { b.addEventListener('click', function () { fIn.value = b.getAttribute('data-q'); fIn.focus(); run(); }); });
  }

  /* ---------- Count-up stats ---------- */
  function countUp(el, to, dur) {
    if (still()) { el.textContent = to.toLocaleString('en-IN'); return; }
    var t0 = null;
    var step = function (t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e).toLocaleString('en-IN'); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  // Fires once the element is properly on screen, and never while the intro is still playing
  function onView(el, fn, th) {
    if (!el) return;
    afterSplash(function () {
      if (!('IntersectionObserver' in window)) { fn(); return; }
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); setTimeout(fn, 150); } }); }, { threshold: th || .5 });
      io.observe(el);
    });
  }
  // Numbers sit at 0 until you reach them, so the count-up is actually seen
  if (!still()) $$('[data-count]').forEach(function (b) { b.textContent = '0'; });
  onView($('.hx-stats'), function () { $$('.hx-stats [data-count]').forEach(function (b) { countUp(b, +b.getAttribute('data-count'), 1600); }); }, .6);

  /* ---------- Activities: slow vertical rail with pop-up ---------- */
  var ACTS = [
    { place: 'Rishikesh, Uttarakhand', date: '18 Nov 2026', tag: 'Helpline', t: 'Helpline stickers on auto-rickshaws across Rishikesh', s: 'On 16 November the Uttarakhand team put the 24×7 helpline number on autos around the city, so the next family that needs it has already seen it.', img: 'https://www.mohanfoundation.org/images/activity_slideshow/13336-1.jpeg', img2: 'https://www.mohanfoundation.org/images/activity_slideshow/13336-2.jpeg', u: 'https://www.mohanfoundation.org/activities/MOHAN-Foundation-24x7-Organ-Donation-and-Transplant-Helpline-Awareness-Activity-Through-Auto-Stickers-in-Rishikesh-13336.htm' },
    { place: 'Bastora, Goa', date: '18 Nov 2026', tag: 'Community', t: 'Organ donation talk at St. Cajetan Church, Bastora', s: 'A talk on organ donation was given during two Sunday Mass services at the church on 15 November.', img: 'https://www.mohanfoundation.org/images/activity_slideshow/13333-Bastora11.jpg', u: 'https://www.mohanfoundation.org/activities/Building-Awareness-Inspiring-Hope-Organ-Donation-Talk-at-St-Cajetan-Church-Bastora-Goa-13333.htm' },
    { place: 'Goa', date: '18 Nov 2026', tag: 'Ambassador', t: 'Helpline number reaches 1,000 people through Konkani theatre', s: 'An organ donation ambassador used a Konkani theatre performance on 15 November to share the helpline with about 1,000 people.', img: 'https://www.mohanfoundation.org/images/activity_slideshow/13334-Helpline1.jpg', u: 'https://www.mohanfoundation.org/activities/Organ-Donation-Transplant-Helpline-Number-Reaches-1000-People-Through-Konkani-Theatre-in-Goa-13334.htm' },
    { place: 'Agartala, Tripura', date: '18 Nov 2026', tag: 'Hospital', t: 'Awareness at the Neurology OPD, AGMC & GBP Hospital', s: 'On 16 November, patients and families at the Neurology OPD learnt about organ and tissue donation.', img: 'https://www.mohanfoundation.org/images/activity_slideshow/13332-1.jpeg', u: 'https://www.mohanfoundation.org/activities/Awareness-Programme-on-Organ-Donation-at-the-Neurology-OPD-AGMC-GBP-Hospital-Agartala-13332.htm' },
    { place: 'Chennai, Tamil Nadu', date: '17 Nov 2026', tag: 'Students', t: "Rotaract Club of Women's Christian College holds an awareness session", s: "An organ and cornea donation awareness programme with the Rotaract Club of Women's Christian College, for fellow students.", img: 'https://www.mohanfoundation.org/images/activity_slideshow/13335-WCC1.jpg', u: 'https://www.mohanfoundation.org/activities/Rotaract-Club-of-Womens-Christian-College-organises-an-awareness-for-fellow-students-13335.htm' },
    { place: 'Imphal, Manipur', date: '16 Nov 2026', tag: 'Hospital', t: 'Awareness session at the RIMS Eye OPD', s: 'On 6 November, with RIMS Imphal, the team held an organ donation talk at the Eye OPD.', img: 'https://www.mohanfoundation.org/images/activity_slideshow/13329-1.jpg', u: 'https://www.mohanfoundation.org/activities/MOHAN-Foundation-Conducts-Awareness-Session-on-Organ-Donation-at-RIMS-Eye-OPD-13329.htm' },
    { place: 'Langol, Manipur', date: '16 Nov 2026', tag: 'Community', t: 'Awareness talk at Itocha Block with SHRI, Langol', s: 'On 7 November, with Shija Hospital and Research Institute, the team held an awareness session in Itocha Block.', img: 'https://www.mohanfoundation.org/images/activity_slideshow/13328-1.jpg', u: 'https://www.mohanfoundation.org/activities/Awareness-talk-on-organ-donation-conducted-at-Itocha-Block-SHRI-Langol-13328.htm' },
    { place: 'Agartala, Tripura', date: '16 Nov 2026', tag: 'Hospital', t: 'Awareness at the Nephrology OPD, AGMC & GBP Hospital', s: 'On 13 November, the Tripura team spoke with patients and families at the Nephrology OPD.', img: 'https://www.mohanfoundation.org/images/activity_slideshow/13326-1.jpeg', u: 'https://www.mohanfoundation.org/activities/Awareness-Programme-on-Organ-Donation-at-the-Nephrology-OPD-AGMC-GBP-Hospital-Agartala-West-Tripura-13326.htm' }
  ];
  var rail = $('#act-rail'), aDots = $('#act-dots');
  if (rail) {
    // Desktop: the rail stretches to the height of the programmes column, and fits as many cards as that allows
    var vis = 3;
    var fitRail = function () {
      if (isPhone()) { vis = 1; rail.style.removeProperty('--h'); return; }
      var H = rail.clientHeight, gap = 14, minH = 118, maxH = 150;
      var n = Math.max(1, Math.floor((H + gap) / (minH + gap)));
      var h = Math.min(maxH, (H - gap * (n - 1)) / n);
      vis = n; rail.style.setProperty('--h', h + 'px');
    };
    var VIS = function () { return vis; };
    // Phone: story circles
    var stories = $('#act-stories');
    if (stories) {
      stories.innerHTML = ACTS.map(function (a, i) {
        return '<button type="button" data-act="' + i + '" class="hx-story"><span class="ring"><img src="' + a.img + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"></span><small>' + esc(a.place.split(',')[0]) + '</small></button>';
      }).join('');
      stories.addEventListener('click', function (e) { var c = e.target.closest('[data-act]'); if (c) { var i = +c.getAttribute('data-act'); setTimeout(function () { c.classList.add('seen'); openAct(i); }, still() ? 0 : 320); } });
    }
    // Phone: the three latest as a tidy list under the stories
    var alist = $('#act-list');
    if (alist) {
      // Phones: three rows that slowly cycle through all reports (fixed row height, so nothing jumps)
      var ao = 0, aHold = 0;
      var rowHtml = function (i) {
        var a = ACTS[i];
        return '<li><button type="button" data-act="' + i + '"><img src="' + a.img + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><span><small>' + esc(a.place) + ' · ' + esc(a.date) + '</small><b>' + esc(a.t) + '</b></span></button>' +
          '<button type="button" class="hx-shbtn" data-share-t="' + esc(a.t) + '" data-share-u="' + a.u + '" aria-label="Share: ' + esc(a.t) + '">' + ICON('share') + '</button></li>';
      };
      var drawAL = function (anim) {
        var h = ''; for (var k = 0; k < 3; k++) h += rowHtml((ao + k) % ACTS.length);
        alist.innerHTML = h + '<li class="all"><a href="activities.html">All activity reports</a></li>';
        if (anim) alist.classList.remove('cycle'), void alist.offsetWidth, alist.classList.add('cycle');
      };
      drawAL(false);
      alist.addEventListener('click', function (e) { var c = e.target.closest('[data-act]'); if (c) openAct(+c.getAttribute('data-act')); });
      alist.addEventListener('touchstart', function () { aHold = Date.now() + 12000; }, { passive: true });
      setInterval(function () {
        if (!isPhone() || still() || document.hidden || Date.now() < aHold || alist.offsetParent === null) return;
        var r = alist.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        ao = (ao + 1) % ACTS.length; drawAL(true);
      }, 5000);
    }
    // Phone: switch between activities and upcoming programmes
    var hap = $('.hx-hap-seg');
    if (hap) {
      var hapSet = function (k) {
        $$('button', hap).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-hap') === k)); });
        hap.parentNode.setAttribute('data-hap', k);
        if (k === 'up') document.dispatchEvent(new Event('hx-up-shown'));
      };
      hap.addEventListener('click', function (e) { var b = e.target.closest('[data-hap]'); if (b) hapSet(b.getAttribute('data-hap')); });
      hapSet('acts');
      $$('a[href="#happening"]').forEach(function (a) { a.addEventListener('click', function () { hapSet('up'); }); });
    }
    var ai = 0, aTimer, aPaused = false, aPauseBtn = $('[data-act-pause]');
    rail.innerHTML = ACTS.map(function (a, i) {
      return '<button type="button" class="hx-actcard" data-act="' + i + '"><span class="hx-actimg"><img src="' + a.img + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"></span>' +
        '<span class="hx-acttxt"><small><i class="hx-tag">' + esc(a.tag) + '</i>' + esc(a.place) + ' · ' + esc(a.date) + '</small><b>' + esc(a.t) + '</b><span>' + esc(a.s) + '</span></span></button>';
    }).join('');
    aDots.innerHTML = ACTS.map(function () { return '<i></i>'; }).join('');
    var cards = $$('.hx-actcard', rail);
    var drawA = function () {
      var v = VIS();
      cards.forEach(function (c, k) {
        var pos = (k - ai + ACTS.length) % ACTS.length;
        c.classList.toggle('on', pos < v);
        c.style.setProperty('--pos', pos < v ? pos : (pos >= ACTS.length - 1 ? -1 : v));
        c.tabIndex = pos < v ? 0 : -1; c.setAttribute('aria-hidden', String(pos >= v));
      });
      $$('i', aDots).forEach(function (d, k) { d.classList.toggle('on', k === ai); });
    };
    var moveA = function (d) { ai = (ai + d + ACTS.length) % ACTS.length; drawA(); };
    var playA = function () { clearInterval(aTimer); if (!aPaused && !still()) aTimer = setInterval(function () { if (!document.hidden) moveA(1); }, 4800); };
    $('[data-act-next]').addEventListener('click', function () { moveA(1); playA(); });
    $('[data-act-prev]').addEventListener('click', function () { moveA(-1); playA(); });
    aPauseBtn.addEventListener('click', function () { aPaused = !aPaused; aPauseBtn.innerHTML = ICON(aPaused ? 'play' : 'pause'); aPauseBtn.setAttribute('aria-label', aPaused ? 'Play activities' : 'Pause activities'); playA(); });
    rail.addEventListener('mouseenter', function () { clearInterval(aTimer); }); rail.addEventListener('mouseleave', playA);
    rail.addEventListener('focusin', function () { clearInterval(aTimer); }); rail.addEventListener('focusout', playA);
    rail.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); moveA(1); } if (e.key === 'ArrowUp') { e.preventDefault(); moveA(-1); } });
    rail.addEventListener('wheel', function (e) { if (Math.abs(e.deltaY) < 30 || rail.dataset.wl) return; e.preventDefault(); rail.dataset.wl = 1; moveA(e.deltaY > 0 ? 1 : -1); setTimeout(function () { delete rail.dataset.wl; }, 650); }, { passive: false });
    swipe(rail, function (d) { moveA(d); playA(); }, 'y');
    rail.addEventListener('click', function (e) {
      var c = e.target.closest('[data-act]'); if (!c) return;
      openAct(+c.getAttribute('data-act'));
    });
    function openAct(i) {
      var a = ACTS[i];
      openModal('<figure class="hx-pop-img"><img src="' + a.img + '" alt="" onerror="this.parentNode.remove()">' + (a.img2 ? '<img src="' + a.img2 + '" alt="" onerror="this.remove()">' : '') + '</figure>' +
        '<div class="hx-pop-txt"><p class="hx-meta"><i class="hx-tag">' + esc(a.tag) + '</i>' + ICON('pin') + esc(a.place) + ' · ' + esc(a.date) + '</p><h2 id="hx-modal-title">' + esc(a.t) + '</h2><p>' + esc(a.s) + '</p>' +
        '<p class="hx-pop-cta"><a class="btn btn-primary" href="' + a.u + '" target="_blank" rel="noopener">Read the full report</a><button type="button" class="btn btn-line" data-share-t="' + esc(a.t) + '" data-share-u="' + a.u + '">' + ICON('share') + 'Share</button></p></div>', 'hx-pop-act');
    }
    var refit = function () { fitRail(); drawA(); };
    if ('ResizeObserver' in window) new ResizeObserver(refit).observe(rail); else window.addEventListener('resize', refit);
    refit(); playA();
  }

  /* ---------- Upcoming programmes calendar ---------- */
  var PROGS = [
    { s: '2026-11-23', e: '2026-11-26', city: 'Chennai', time: 'All day', t: 'Observation visit by Arul Migu Meenakshi College of Nursing, Kanchipuram', where: 'MOHAN Foundation, Chennai office' },
    { s: '2026-11-27', city: 'Chennai', time: 'All day', t: 'Information desk', where: 'Mehta Hospital, Chetpet' },
    { s: '2026-11-29', city: 'Goa', time: '6.30 am, 8 am and 10 am', t: "Organ donation awareness talk for the parishioners of St. Michael's Church", where: "St. Michael's Church, Anjuna" },
    { s: '2026-11-30', city: 'Delhi-NCR', time: '12 noon', t: 'Organ donation awareness session for students', where: 'Gurugram University' }
  ];
  var CITYC = { 'Chennai': 'c1', 'Goa': 'c2', 'Delhi-NCR': 'c3' };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var d0 = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  var calGrid = $('#up-cal-grid'), calTitle = $('#up-cal-title'), upList = $('#up-list');
  if (calGrid) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var cy = today.getFullYear(), cm = today.getMonth(), pick = null;
    var on = function (p, dt) { var a = d0(p.s), b = p.e ? d0(p.e) : a; return dt >= a && dt <= b; };
    var drawCal = function () {
      calTitle.textContent = MON[cm] + ' ' + cy;
      var first = (new Date(cy, cm, 1).getDay() + 6) % 7, days = new Date(cy, cm + 1, 0).getDate();
      var h = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (d) { return '<span class="dow" aria-hidden="true">' + d + '</span>'; }).join('');
      for (var i = 0; i < first; i++) h += '<span></span>';
      for (var d = 1; d <= days; d++) {
        var dt = new Date(cy, cm, d), ev = PROGS.filter(function (p) { return on(p, dt); });
        var cls = (ev.length ? ' has ' + ev.map(function (p) { return CITYC[p.city] || 'c1'; }).join(' ') : '') + (+dt === +today ? ' today' : '') + (pick && +pick === +dt ? ' pick' : '') + (dt < today ? ' past' : '');
        h += '<button type="button" class="cd' + cls + '" data-d="' + d + '" aria-label="' + d + ' ' + MON[cm] + (ev.length ? ', ' + ev.length + ' programme' + (ev.length > 1 ? 's' : '') : '') + '"' + (ev.length ? '' : ' tabindex="-1"') + '>' + d + (ev.length ? '<i></i>' : '') + '</button>';
      }
      calGrid.innerHTML = h; drawList(); drawStrip();
    };
    // Phone: a swipeable strip of the dates that have programmes
    // Phone: a month header plus a swipeable strip of every day; programme days carry coloured dots
    var strip = $('#up-strip'), dsHead = null;
    if (strip) {
      dsHead = document.createElement('div'); dsHead.className = 'hx-ds-head';
      dsHead.innerHTML = '<button type="button" data-ds-prev aria-label="Previous month">' + ICON('left') + '</button><b aria-live="polite"></b><button type="button" data-ds-next aria-label="Next month">' + ICON('right') + '</button>';
      strip.parentNode.insertBefore(dsHead, strip);
      $('[data-ds-prev]', dsHead).addEventListener('click', function () { cm--; if (cm < 0) { cm = 11; cy--; } pick = null; drawCal(); });
      $('[data-ds-next]', dsHead).addEventListener('click', function () { cm++; if (cm > 11) { cm = 0; cy++; } pick = null; drawCal(); });
    }
    var drawStrip = function () {
      if (!strip) return;
      var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], days = new Date(cy, cm + 1, 0).getDate(), h = '';
      $('b', dsHead).textContent = MON[cm] + ' ' + cy;
      h += '<button type="button" class="ds-all" aria-pressed="' + !pick + '"><b>All</b><small>upcoming</small></button>';
      for (var d = 1; d <= days; d++) {
        var dt = new Date(cy, cm, d), ev = PROGS.filter(function (p) { return on(p, dt); });
        var dots = ev.map(function (p) { return '<i class="' + (CITYC[p.city] || 'c1') + '"></i>'; }).join('');
        var cls = (ev.length ? 'has' : '') + (+dt === +today ? ' today' : '') + (dt < today ? ' past' : '');
        h += '<button type="button" data-k="' + (+dt) + '" class="' + cls + '" aria-pressed="' + (!!pick && +pick === +dt) + '" aria-label="' + d + ' ' + MON[cm] + (ev.length ? ', ' + ev.length + ' programme' + (ev.length > 1 ? 's' : '') : '') + '"><small>' + DOW[dt.getDay()] + '</small><b>' + d + '</b><span class="dots">' + dots + '</span></button>';
      }
      strip.innerHTML = h;
      centerStrip();
    };
    // bring the chosen day, or today, into view (re-run when the Upcoming tab is opened)
    var centerStrip = function () {
      if (!strip || !strip.clientWidth) return;
      var target = $('[aria-pressed="true"]:not(.ds-all)', strip) || $('.today', strip);
      var prev = strip.style.scrollBehavior; strip.style.scrollBehavior = 'auto';
      strip.scrollLeft = target ? Math.max(0, target.offsetLeft - strip.clientWidth / 2 + target.offsetWidth / 2) : 0;
      strip.style.scrollBehavior = prev;
    };
    document.addEventListener('hx-up-shown', function () { setTimeout(centerStrip, 30); });
    if (strip) strip.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ds-all')) pick = null;
      else { var dt = new Date(+b.getAttribute('data-k')); pick = pick && +pick === +dt ? null : dt; }
      drawCal();
    });
    var whenTxt = function (p) {
      var a = d0(p.s), b = p.e ? d0(p.e) : a, n = Math.round((a - today) / 864e5);
      if (a <= today && b >= today) return a < today ? 'Ongoing' : 'Today';
      if (n === 1) return 'Tomorrow';
      if (n > 1) return 'In ' + n + ' days';
      return '';
    };
    var drawList = function () {
      var list = PROGS.filter(function (p) {
        if (pick) return on(p, pick);
        var b = p.e ? d0(p.e) : d0(p.s); return b >= today;
      });
      upList.innerHTML = list.length ? list.map(function (p) {
        var a = d0(p.s), b = p.e ? d0(p.e) : null;
        var w = whenTxt(p);
        return '<li class="' + (CITYC[p.city] || 'c1') + '"><time datetime="' + p.s + '"><b>' + a.getDate() + '</b>' + MON[a.getMonth()].slice(0, 3) + '</time><div><small>' + esc(p.city) + ' · ' + esc(p.time) + (b ? ' · to ' + b.getDate() + ' ' + MON[b.getMonth()].slice(0, 3) : '') + '</small>' + (w ? '<em class="hx-when' + (w === 'Today' || w === 'Ongoing' ? ' now' : '') + '">' + w + '</em>' : '') + '<p>' + esc(p.t) + '</p><span>' + ICON('pin') + esc(p.where) + '</span></div>' +
          '<button type="button" class="hx-shbtn" data-share-t="' + esc(p.t + ', ' + p.where) + '" data-share-u="upcoming-programmes.html" aria-label="Share this programme">' + ICON('share') + '</button></li>';
      }).join('') : '<li class="none">No programmes on this day. <a href="help-us-conduct-an-awareness-program.html">Ask us to hold one</a>.</li>';
    };
    calGrid.addEventListener('click', function (e) { var b = e.target.closest('.cd.has'); if (!b) return; var dt = new Date(cy, cm, +b.getAttribute('data-d')); pick = pick && +pick === +dt ? null : dt; drawCal(); });
    $('[data-cal-prev]').addEventListener('click', function () { cm--; if (cm < 0) { cm = 11; cy--; } pick = null; drawCal(); });
    $('[data-cal-next]').addEventListener('click', function () { cm++; if (cm > 11) { cm = 0; cy++; } pick = null; drawCal(); });
    drawCal();
  }

  /* ---------- Donor memorial: rise, glow, salute ---------- */
  // Names, ages and photos as published on mohanfoundation.org's donor memorial. Add a line to add a donor.
  var PH = 'https://www.mohanfoundation.org/donor-memorial/images/', PR = 'https://www.mohanfoundation.org/donor-memorial/donor-profile.asp?tid=';
  var DONORS = [
    ['Master Shivhari', '10 years', 'Son of Ananta Rajput and Alka, who worked as farm labourers.', 'radEB93E', 115],
    ['Mr. Tilak Raj Middha', '81 years', 'His family in Rishikesh reached out to MOHAN Foundation after his passing in August 2026.', 'rad10479', 158],
    ['Mrs. Jacinta Joseph Dabre', '71 years', 'Remembered by her family as friendly, smart and warm-hearted.', 'rad53675', 159],
    ['Mr. Premananda Dhar', '78 years', 'From Dhalai, Tripura. A commerce graduate devoted to social work, with a passion for teaching and cooking.', 'radDFB0A', 161],
    ['Shri Dahyabhai Patel', '96 years', 'Remembered for his fitness, discipline, simplicity and unwavering faith.', 'rad70430', 162],
    ['Mr. Subrata Chowdhury', '69 years', 'From West Tripura. He served as a headmaster in the Department of Education.', 'radE2397', 163],
    ['Mrs. Krishna Chakraborti', '73 years', 'A devoted homemaker and the beloved heart of her family.', 'radCD16A', 164],
    ['Mr. Ratan Acharjee', '64 years', 'From Dhalai, Tripura. He served as a teacher in the Department of Education.', 'rad19A64', 165],
    ['Ms. Kamlesh Rani', '76 years', 'Her son in Rishikesh contacted MOHAN Foundation after her passing in October 2026.', 'rad0AC23', 166],
    ['Shri Jaikrishin Motwani', '80 years', 'Remembered as hardworking, humble and helpful. He worked as a purchase manager in an engineering company.', 'rad6CA43', 167],
    ['Mr. Ravindra Kumar Mehrotra', '81 years', 'Remembered on the MOHAN Foundation donor memorial.', 'radD49BE', 148],
    ['Mr. Matilal Sinha', '86 years', 'A resident of Dhaleswar.', 'radF4D73', 154],
    ['Shri Sardar Joginder Singh', '78 years', 'Born on 20 April 1945.', 'rad098F9', 105]
  ].map(function (d) { return { n: d[0], age: d[1], s: d[2], img: PH + d[3] + '.jpg', u: PR + d[4] }; });
  var donorRail = $('#donors');
  if (donorRail) donorRail.innerHTML = DONORS.map(function (d, i) {
    return '<button type="button" class="hx-donor" data-donor="' + i + '"><span class="hx-portrait"><img src="' + d.img + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><i class="hx-glow" aria-hidden="true"></i></span><b>' + esc(d.n) + '</b><small>' + d.age + '</small><em>Salute &amp; read story</em></button>';
  }).join('');
  var mem = $('#memorial');
  onView(mem, function () { mem.classList.add('in'); }, .25);
  if (donorRail) donorRail.addEventListener('click', function (e) {
      var b = e.target.closest('[data-donor]'); if (!b) return;
      var i = +b.getAttribute('data-donor'), d = DONORS[i], saluted = store.get('salute-' + i);
      openModal('<div class="hx-salute"><div class="hx-sal-shower" aria-hidden="true"></div><div class="hx-sal-wrap"><div class="hx-sal-ring"><img src="' + d.img + '" alt="' + esc(d.n) + '" onerror="this.style.visibility=\'hidden\'"></div></div><span class="hx-sal-rib">' + ICON('ribbon') + '</span>' +
        '<p class="kicker">In grateful memory</p><h2 id="hx-modal-title">' + esc(d.n) + '</h2><p class="hx-sal-age">' + esc(d.age) + '</p><p>' + esc(d.s) + '</p>' +
        '<p class="hx-sal-msg" aria-live="polite">' + (saluted ? 'You have saluted ' + esc(d.n) + '. Thank you.' : '') + '</p>' +
        '<p class="hx-pop-cta"><button type="button" class="btn hx-btn-green" data-salute="' + i + '">' + ICON('ribbon') + (saluted ? 'Salute again' : 'Salute this donor') + '</button><a class="btn btn-line" href="' + d.u + '" target="_blank" rel="noopener">Read the full story</a><button type="button" class="btn btn-line" data-share-t="' + esc('In memory of ' + d.n + ', organ donor') + '" data-share-u="' + d.u + '">' + ICON('share') + 'Share</button></p></div>', 'hx-pop-donor');
  });
  modal.addEventListener('click', function (e) {
    var s = e.target.closest('[data-salute]'); if (!s) return;
    var i = +s.getAttribute('data-salute'); store.set('salute-' + i, '1');
    saluteNow(s, DONORS[i]);
  });
  // A dignified tribute: rings ripple out from behind the portrait and petals fall down the two sides only,
  // so nothing ever passes over the face
  function saluteNow(btn, donor) {
    var box = $('.hx-salute', modal), wrap = $('.hx-sal-wrap', box), shower = $('.hx-sal-shower', box), msg = $('.hx-sal-msg', box);
    box.classList.remove('saluted'); void box.offsetWidth; box.classList.add('saluted');
    $$('.s-ring', wrap).forEach(function (r) { r.remove(); }); shower.innerHTML = '';
    if (!still()) {
      for (var k = 0; k < 3; k++) { var r = document.createElement('i'); r.className = 's-ring'; r.style.animationDelay = (k * .35) + 's'; wrap.appendChild(r); }
      var html = '';
      for (var p = 0; p < 34; p++) {
        var left = p % 2 ? 2 + Math.random() * 15 : 81 + Math.random() * 15;
        html += '<i class="' + ['w', 'g', 'y'][p % 3] + '" style="left:' + left.toFixed(1) + '%;animation-delay:' + (Math.random() * 1.4).toFixed(2) + 's;animation-duration:' + (2.4 + Math.random() * 1.4).toFixed(2) + 's;--sway:' + (Math.random() * 18 - 9).toFixed(0) + 'px;--spin:' + (Math.random() * 360 | 0) + 'deg"></i>';
      }
      shower.innerHTML = html;
    }
    msg.innerHTML = '<span class="hx-sal-badge">' + ICON('ribbon') + 'Saluted with respect</span>Thank you for honouring <b>' + esc(donor.n) + '</b>. <a href="donorcard.html">Pledge your organs</a>';
    btn.innerHTML = '✓ Saluted';
    clearTimeout(saluteNow.t); saluteNow.t = setTimeout(function () { btn.innerHTML = ICON('ribbon') + 'Salute again'; }, 3500);
  }

  /* ---------- India map: transplant centres + MOHAN teams ---------- */
  var CENTRES = {
    ap: ['Heart', 'Kidney', 'Liver', 'Lung'], as: ['Kidney', 'Liver'], br: ['Kidney'],
    ch: ['Heart', 'Kidney', 'Liver', 'Lung', 'Pancreas'], dl: ['Heart', 'Kidney', 'Liver', 'Lung', 'Pancreas'],
    ga: ['Cornea', 'Kidney'], gj: ['Heart', 'Kidney', 'Liver'], hr: ['Kidney'], hp: ['Kidney'], jk: ['Kidney'], jh: ['Kidney'],
    ka: ['Body donation', 'Heart', 'Homograft', 'Kidney', 'Liver', 'Lung', 'Pancreas'],
    kl: ['Hand', 'Heart', 'Kidney', 'Liver', 'Lung', 'Pancreas', 'Small intestine'],
    mp: ['Kidney', 'Liver', 'Skin bank'], mh: ['Eye bank', 'Hand', 'Heart', 'Kidney', 'Liver', 'Lung', 'Pancreas', 'Small intestine'],
    mn: ['Kidney'], or: ['Kidney'], py: ['Kidney', 'Liver'], pb: ['Kidney', 'Liver'], rj: ['Heart', 'Kidney', 'Liver'],
    tn: ['Bone marrow', 'Cornea', 'Eye bank', 'Hand', 'Heart', 'Kidney', 'Liver', 'Lung', 'Pancreas', 'Uterus'],
    tg: ['Heart', 'Kidney', 'Liver', 'Lung', 'Pancreas'], up: ['Cornea', 'Heart', 'Kidney', 'Liver', 'Lung'], wb: ['Kidney', 'Liver']
  };
  var NODAL = { ap: 'Jeevandan, Andhra Pradesh', ch: 'ROTTO North, PGIMER Chandigarh', dl: 'NOTTO and ROTTO North, New Delhi', gj: 'SOTTO Gujarat', hr: 'SOTTO Haryana; ROTTO North', ka: 'Jeevasarthakathe (SOTTO Karnataka)', kl: 'K-SOTTO, Kerala State Organ and Tissue Transplant Organisation', mh: 'ZTCC and SOTTO Maharashtra', rj: 'SOTTO Rajasthan', tn: 'TRANSTAN, Transplant Authority of Tamil Nadu', tg: 'Jeevandan, Telangana', wb: 'ROTTO East, Kolkata' };
  var TEAMS = {
    ch: [['Chandigarh', '109, Sector-8A, Chandigarh 160009', '+91 95015 34590']],
    dl: [['Delhi-NCR', 'A-174/B, A Block, 3rd Floor, Sushant Lok-1, Gurugram 122001', '0124 420 4212']],
    hr: [['Delhi-NCR', 'A-174/B, A Block, 3rd Floor, Sushant Lok-1, Gurugram 122001', '0124 420 4212']],
    ga: [['Goa', '', '+91 98239 93800']], jh: [['Ranchi', '3K/79, Bariatu Housing Colony, Ranchi 834009', '+91 96085 50012']],
    ka: [['Bengaluru', '#102, 1st Floor, Money Terrace, 100 Kengal Hanumanthaiah Road, Bengaluru 560027', '+91 63668 61116']],
    kl: [['Kerala', '', '+91 94476 91127']],
    mh: [['Mumbai', '7th Floor, Trust House, 35 Hospital Avenue, Parel, Mumbai 400012', '022 6133 1058'], ['Nagpur', 'Room 43, 3rd Floor, Dewani Dharamshala, Ajni Road, Nagpur 440022', '+91 92095 06430'], ['Pune', '', '+91 90960 82145'], ['Palghar', '', '+91 87885 28188']],
    mn: [['Imphal', 'House No. 32, Khwai Lalambung, Imphal West 795001', '+91 89742 61415']],
    nl: [['Kohima', 'Naga Hospital Authority, Hospital Colony, Kohima 797001', '+91 96125 49013']],
    rj: [['Jaipur (MFJCF)', 'C-103, Lal Kothi Scheme, Jaipur 302015', '+91 97990 03860']],
    tn: [['Chennai (head office)', '3rd Floor, Toshniwal Building, 267 Kilpauk Garden Road, Chennai 600010', '044 2644 7000']],
    tg: [['Hyderabad', '#6-3-634, Flat B-1/A, Green Channel, Khairatabad, Hyderabad 500004', '+91 93924 56355']],
    tr: [['Agartala', 'AGMC & GBP Hospital, Kunjavan, Agartala 799006', '+91 96123 48087']],
    ut: [['Rishikesh', 'Level 3, Block C, Advanced Urology Centre, AIIMS Rishikesh 249203', '+91 74043 41292']]
  };
  var ACTLINK = { tn: 'activities-chennai.html', tg: 'activities-hyderabad.html', dl: 'activities-delhi.html', hr: 'activities-delhi.html', mh: 'activities-mumbai.html', ch: 'activities-chandigarh.html', rj: 'activities-jaipur.html', ka: 'activities-bangalore.html', kl: 'activities-kerala.html', py: 'activities-puducherry.html' };
  var svg = $('#india'), mPanel = $('#map-panel'), mTip = $('#map-tip'), mQ = $('#map-q'), oFilt = $('#organ-filter');
  if (svg && mPanel) {
    var paths = {}, names = {}, organ = 'All', selId = 'tn';
    $$('path', svg).forEach(function (p) {
      var id = p.id.replace('st-', ''); paths[id] = p; names[id] = p.getAttribute('aria-label');
      p.classList.toggle('has', !!CENTRES[id]); p.classList.toggle('team', !!TEAMS[id]);
    });
    // team pins
    var NS = 'http://www.w3.org/2000/svg', pinG = document.createElementNS(NS, 'g'); pinG.setAttribute('class', 'hx-pins'); pinG.setAttribute('aria-hidden', 'true');
    svg.appendChild(pinG);
    Object.keys(TEAMS).forEach(function (id) {
      var p = paths[id]; if (!p) return; var bb = p.getBBox();
      var c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', bb.x + bb.width / 2); c.setAttribute('cy', bb.y + bb.height / 2); c.setAttribute('r', 5); pinG.appendChild(c);
    });
    var ORG = ['All', 'Kidney', 'Liver', 'Heart', 'Lung', 'Pancreas', 'Cornea', 'Eye bank', 'Hand', 'Small intestine', 'Skin bank', 'Bone marrow', 'Uterus', 'Homograft', 'Body donation'];
    oFilt.innerHTML = ORG.map(function (o, i) { return '<button type="button" aria-pressed="' + (i === 0) + '" data-organ="' + o + '">' + o + '</button>'; }).join('');
    $('#map-opts').innerHTML = Object.keys(names).map(function (id) { return '<option value="' + esc(names[id]) + '">'; }).join('') + ORG.slice(1).map(function (o) { return '<option value="' + o + '">'; }).join('');
    var panel = function (id) {
      selId = id;
      Object.keys(paths).forEach(function (k) { paths[k].classList.toggle('sel', k === id); paths[k].setAttribute('aria-pressed', String(k === id)); });
      var c = CENTRES[id] || [], t = TEAMS[id] || [];
      mPanel.innerHTML = '<h3>' + esc(names[id] || '') + '</h3>' +
        (c.length ? '<p class="hx-mp-lbl">Transplants and tissue banks</p><div class="hx-chips">' + c.map(function (o) { return '<span class="' + (o === organ ? 'is-hit' : '') + '">' + (o === 'Pancreas' ? 'Pancreas &amp; multi-visceral' : esc(o)) + '</span>'; }).join('') + '</div>'
          : '<p class="hx-mp-none">No registered transplant centre listed for this state yet. Patients are usually referred to a nearby state. Call the helpline for guidance.</p>') +
        '<dl class="hx-mp-dl"><div><dt>State transplant body</dt><dd>' + esc(NODAL[id] || 'Regional ROTTO / NOTTO') + '</dd></div><div><dt>Helpline, any hour</dt><dd><a href="tel:18001037100">1800 103 7100</a></dd></div></dl>' +
        '<p class="hx-mp-lbl">MOHAN Foundation team</p><ul class="hx-mp-teams">' + (t.length ? t.map(function (o) { return '<li><b>' + esc(o[0]) + '</b>' + (o[1] ? '<span>' + esc(o[1]) + '</span>' : '') + '<a href="tel:' + o[2].replace(/[^0-9+]/g, '') + '">' + ICON('phone') + esc(o[2]) + '</a></li>'; }).join('')
          : '<li class="none"><b>No MOHAN office here yet</b><span>Covered by the 24×7 national helpline.</span><a href="tel:18001037100">' + ICON('phone') + '1800 103 7100</a></li>') + '</ul>' +
        '<p class="hx-mp-cta"><a class="btn btn-primary" href="transplant-centres.html">Hospitals<span class="hx-dt"> in ' + esc(names[id] || '') + '</span></a>' + (ACTLINK[id] ? '<a class="btn btn-line" href="' + ACTLINK[id] + '">Our activities</a>' : '') + '</p>';
    };
    var applyOrgan = function (o) {
      organ = o; var n = 0;
      $$('button', oFilt).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-organ') === o)); });
      Object.keys(paths).forEach(function (id) { var hit = o !== 'All' && (CENTRES[id] || []).indexOf(o) > -1; if (hit) n++; paths[id].classList.toggle('hit', hit); });
      svg.classList.toggle('filtering', o !== 'All');
      panel(selId);
      return n;
    };
    var mMatches = $('#map-matches');
    var renderMatches = function () {
      if (!mMatches) return;
      var ids = Object.keys(CENTRES).filter(function (id) { return organ === 'All' || CENTRES[id].indexOf(organ) > -1; })
        .sort(function (x, y) { return names[x].localeCompare(names[y]); });
      mMatches.innerHTML = '<p>' + (organ === 'All' ? '<b>' + ids.length + ' states</b> have registered transplant centres. Pick one:' : '<b>' + ids.length + ' of ' + Object.keys(CENTRES).length + ' states</b> have a centre for ' + esc(organ.toLowerCase()) + ':') + '</p><div>' +
        ids.map(function (id) { return '<button type="button" data-st="' + id + '" aria-pressed="' + (id === selId) + '">' + esc(names[id]) + (TEAMS[id] ? '<i title="MOHAN team"></i>' : '') + '</button>'; }).join('') + '</div>';
    };
    if (mMatches) mMatches.addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (b) panel(b.getAttribute('data-st')); });
    var basePanel = panel;
    panel = function (id) { basePanel(id); renderMatches(); };
    var mToggle = $('.hx-maptoggle'), mBox = $('#mapbox');
    if (mToggle) mToggle.addEventListener('click', function () {
      var on = !mBox.classList.contains('m-open'); mBox.classList.toggle('m-open', on);
      mToggle.setAttribute('aria-expanded', String(on)); $('span', mToggle).textContent = on ? 'Hide the map' : 'Show the map';
    });
    oFilt.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { applyOrgan(b.getAttribute('data-organ')); } });
    var mapSearch = function () {
      var q = mQ.value.trim().toLowerCase(); if (!q) return;
      var o = ORG.filter(function (x) { return x.toLowerCase() === q || (q.length > 3 && x.toLowerCase().indexOf(q) === 0); })[0];
      if (o) { applyOrgan(o); var first = Object.keys(CENTRES).filter(function (id) { return CENTRES[id].indexOf(o) > -1; })[0]; if (first) panel(first); return; }
      var id = Object.keys(names).filter(function (k) { return names[k].toLowerCase().indexOf(q) > -1; })[0];
      if (id) { panel(id); if (isPhone()) mPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    };
    mQ.addEventListener('change', mapSearch);
    mQ.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); mapSearch(); } });
    var wrapEl = $('.hx-map');
    Object.keys(paths).forEach(function (id) {
      var p = paths[id];
      p.addEventListener('click', function () { panel(id); if (isPhone()) mPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); panel(id); } });
      p.addEventListener('mousemove', function (e) {
        var r = wrapEl.getBoundingClientRect(), c = CENTRES[id];
        mTip.textContent = names[id] + (c ? ' · ' + c.length + ' type' + (c.length > 1 ? 's' : '') + ' of transplant' : '') + (TEAMS[id] ? ' · MOHAN team' : '');
        mTip.style.left = (e.clientX - r.left + 14) + 'px'; mTip.style.top = (e.clientY - r.top + 10) + 'px'; mTip.classList.add('on');
      });
      p.addEventListener('mouseleave', function () { mTip.classList.remove('on'); });
    });
    applyOrgan('All'); panel('tn');
  }

  /* ---------- Rolling figures (odometer) ---------- */
  var odos = $('#odos');
  if (odos) {
    $$('[data-odo]', odos).forEach(function (el) {
      var v = el.getAttribute('data-odo'), str = (+v).toLocaleString('en-IN');
      el.setAttribute('aria-label', str); el.innerHTML = str.split('').map(function (ch) {
        if (!/\d/.test(ch)) return '<span class="sep" aria-hidden="true">' + ch + '</span>';
        var col = ''; for (var k = 0; k <= 9; k++) col += '<span>' + k + '</span>';
        return '<span class="dg" aria-hidden="true" data-d="' + ch + '"><span class="col">' + col + '</span></span>';
      }).join('');
    });
    onView(odos, function () {
      $$('.dg', odos).forEach(function (d, i) {
        var col = $('.col', d), target = +d.getAttribute('data-d');
        if (still()) { col.style.transform = 'translateY(-' + target * 10 + '%)'; return; }
        col.style.transition = 'none'; col.style.transform = 'translateY(-90%)'; // start at 9, roll down then up
        setTimeout(function () { col.style.transition = 'transform ' + (1.2 + i * .08) + 's cubic-bezier(.2,.9,.2,1.05)'; col.style.transform = 'translateY(-' + target * 10 + '%)'; }, 60 + i * 50);
      });
    });
  }

  /* ---------- Tabs keyboard ---------- */
  var tabs = $$('.hx-tabs [role=tab]');
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { tabs.forEach(function (x) { x.tabIndex = x === t ? 0 : -1; }); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      var n = tabs[(i + d + tabs.length) % tabs.length]; n.click(); n.focus(); e.preventDefault();
    });
  });

  /* ---------- Logo loop ---------- */
  var track = $('.hx-logo-track');
  if (track && !still()) $$('img', track).forEach(function (img) { var c = img.cloneNode(true); c.alt = ''; c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });

  /* ---------- Side panel: share, subscribe, bookmark ---------- */
  var side = $('#hx-side'), share = $('#hx-share');
  if (side) {
    var url = location.href.split('#')[0].replace(/^http:\/\/localhost:\d+\//, 'https://www.mohanfoundation.org/'), title = 'MOHAN Foundation: organ donation in India';
    var L = { wa: 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url), fb: 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url), x: 'https://twitter.com/intent/tweet?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(title), li: 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url), mail: 'mailto:?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(url) };
    $$('a[data-share]', share).forEach(function (a) { a.href = L[a.getAttribute('data-share')]; });
    var tog = $('.hx-side-toggle', side);
    tog.addEventListener('click', function () { var on = !side.classList.contains('open'); side.classList.toggle('open', on); tog.setAttribute('aria-expanded', String(on)); if (!on) share.hidden = true; });
    side.addEventListener('click', function (e) {
      var b = e.target.closest('[data-side]'); if (!b) return;
      var k = b.getAttribute('data-side');
      if (k === 'share') {
        if (navigator.share && isPhone()) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
        share.hidden = !share.hidden;
      }
      if (k === 'subscribe') { share.hidden = true; openNews(true); }
      if (k === 'bookmark') { share.hidden = true; showToast(/Mac|iPhone|iPad/.test(navigator.platform) ? '<b>To bookmark,</b> press ⌘ + D. On a phone, use Share › Add to Home Screen.' : '<b>To bookmark,</b> press Ctrl + D. On a phone, open the browser menu › Add to Home screen.', 7000); }
    });
    $('[data-share="copy"]', share).addEventListener('click', function () {
      var done = function () { showToast('<b>Link copied.</b> Paste it anywhere to share.', 3500); share.hidden = true; };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
    });
    document.addEventListener('click', function (e) { if (!side.contains(e.target)) { share.hidden = true; if (isPhone()) { side.classList.remove('open'); tog.setAttribute('aria-expanded', 'false'); } } });
    // Phones: tuck the tab away while scrolling so it never sits on top of what you are reading
    var sideT;
    window.addEventListener('scroll', function () {
      if (!isPhone() || side.classList.contains('open')) return;
      side.classList.add('tucked'); clearTimeout(sideT);
      sideT = setTimeout(function () { side.classList.remove('tucked'); }, 900);
    }, { passive: true });
  }

  /* ---------- What's new ticker ---------- */
  var tick = $('.hx-tick-track'), tickBtn = $('[data-tick-pause]');
  if (tick) {
    $$('li', tick).forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('a', c).forEach(function (a) { a.tabIndex = -1; }); tick.appendChild(c); });
    tick.style.setProperty('--dur', Math.max(30, tick.scrollWidth / 2 / 45) + 's');
    var tickPaused = false;
    tickBtn.addEventListener('click', function () {
      tickPaused = !tickPaused; tick.classList.toggle('paused', tickPaused);
      tickBtn.innerHTML = ICON(tickPaused ? 'play' : 'pause'); tickBtn.setAttribute('aria-label', tickPaused ? 'Play headlines' : 'Pause headlines');
    });
  }

  /* ---------- Thank-you letters: a deck that shuffles ---------- */
  var deck = $('#letters');
  if (deck) {
    var letters = $$('.hx-letter', deck), li = 0, lTimer, lCount = $('#let-count');
    var drawL = function () {
      letters.forEach(function (el, k) {
        var pos = (k - li + letters.length) % letters.length;
        el.style.setProperty('--i', Math.min(pos, 3)); el.classList.toggle('top', pos === 0);
        el.classList.toggle('gone', pos > 3); el.tabIndex = pos === 0 ? 0 : -1; el.setAttribute('aria-hidden', String(pos !== 0));
      });
      lCount.textContent = (li + 1) + ' / ' + letters.length;
    };
    var nextL = function (d) {
      var cur = letters[li];
      if (d > 0 && !still()) { cur.classList.add('fly'); setTimeout(function () { cur.classList.remove('fly'); }, 650); }
      li = (li + d + letters.length) % letters.length; drawL();
    };
    var playL = function () { clearInterval(lTimer); if (!still()) lTimer = setInterval(function () { if (!document.hidden) nextL(1); }, 4500); };
    $('[data-let-next]').addEventListener('click', function () { nextL(1); playL(); });
    $('[data-let-prev]').addEventListener('click', function () { nextL(-1); playL(); });
    deck.addEventListener('mouseenter', function () { clearInterval(lTimer); }); deck.addEventListener('mouseleave', playL);
    deck.addEventListener('focusin', function () { clearInterval(lTimer); }); deck.addEventListener('focusout', playL);
    swipe(deck, function (d) { nextL(d); playL(); }, 'x');
    drawL(); playL();
  }

  /* ---------- Rotating surveys ---------- */
  // The first three questions are the ones on our survey page (survey.html).
  var SURVEYS = [
    { q: 'Have you talked to your family about organ donation?', o: ['Yes', 'I want to, but have not yet', 'No'],
      r: ['<b>Thank you.</b> That conversation is what makes donation possible. Make it official with a donor card.', '<b>You are not alone.</b> Most people mean to. In India your family gives consent at the time of donation, so tonight is a good time.', '<b>That is all right.</b> Start by reading what families most often ask.'],
      cta: [['Get your donor card', 'donorcard.html'], ['How to start the conversation', 'faqs.html'], ['Common questions', 'faqs.html']] },
    { q: 'What does brain death mean?', o: ['Death: the brain stem has stopped working permanently', 'A coma the person may recover from', 'I am not sure'],
      r: ['<b>Correct.</b> Brain death is death. It is certified by a panel of doctors, tested twice.', '<b>A common confusion.</b> A person in a coma is alive and may recover. Brain death is permanent and is death.', '<b>Good question.</b> Brain death is death: the brain stem has stopped working permanently and cannot recover.'],
      cta: [['Learn about brain death', 'brain-death.html'], ['Learn about brain death', 'brain-death.html'], ['Learn about brain death', 'brain-death.html']] },
    { q: 'If a family member were declared brain dead, would you consent to donation?', o: ['Yes', 'Only if they had told us they wanted to', 'I am not sure'],
      r: ['<b>Thank you.</b> Your yes could save up to eight lives.', '<b>That is why the conversation matters.</b> Knowing their wish makes the decision easier for everyone.', '<b>That is honest.</b> Our counsellors support families through this decision, at any hour.'],
      cta: [['Pledge your organs', 'donorcard.html'], ['Talk about it at home', 'faqs.html'], ['Call the helpline', 'tel:18001037100']] },
    { q: 'Can eyes be donated after a death at home?', o: ['Yes', 'No, only in hospital', 'I am not sure'],
      r: ['<b>Correct.</b> Eyes can be donated after any death, at home too, ideally within 6 to 8 hours.', '<b>Actually, yes they can.</b> Eye donation is possible after any death, at home too, within 6 to 8 hours.', '<b>Yes, they can.</b> Eye donation is possible after any death, at home too, within 6 to 8 hours.'],
      cta: [['Find an eye bank', 'eye-banks.html'], ['How eye donation works', 'eye-donation.html'], ['How eye donation works', 'eye-donation.html']] },
    { q: 'Would you like an awareness session at your school, college or workplace?', o: ['Yes, please', 'Maybe later', 'We have had one'],
      r: ['<b>Wonderful.</b> Tell us where and when, and our team will get in touch.', '<b>Whenever you are ready.</b> Our calendar of awareness days may help you pick a date.', '<b>Thank you for hosting.</b> Keep the momentum: train as an ambassador.'],
      cta: [['Request a session', 'help-us-conduct-an-awareness-program.html'], ['See upcoming programmes', 'upcoming-programmes.html'], ['Become an ambassador', 'organ-donation-ambassador.html']] }
  ];
  var sv = $('#survey'), stage = $('#sv-stage'), svCount = $('#sv-count'), svBar = $('#sv-bar'), svPauseBtn = $('[data-sv-pause]');
  if (sv) {
    var si2 = 0, svTimer, svPaused = false, svHold = false, SV_MS = 9000, svStart = 0, svRaf, svTouchHold = 0;
    sv.addEventListener('touchstart', function () { svTouchHold = Date.now() + 15000; }, { passive: true });
    var answers = {}; try { answers = JSON.parse(store.get('survey') || '{}'); } catch (e) {}
    var renderSv = function (dir) {
      var s = SURVEYS[si2], a = answers[si2];
      var html = '<div class="hx-sv-card' + (dir ? (dir > 0 ? ' in-r' : ' in-l') : '') + '"><h3 id="sv-q">' + esc(s.q) + '</h3>';
      if (a == null) html += '<div class="hx-sv-opts" role="group" aria-labelledby="sv-q">' + s.o.map(function (o, k) { return '<button type="button" data-ans="' + k + '">' + esc(o) + '</button>'; }).join('') + '</div>';
      else html += '<div class="hx-sv-res"><p>' + s.r[a] + '</p><div class="hx-sv-cta"><a class="btn hx-btn-green" href="' + s.cta[a][1] + '">' + esc(s.cta[a][0]) + '</a><button type="button" class="hx-sv-redo" data-redo>Change answer</button></div></div>';
      stage.innerHTML = html + '</div>';
      svCount.textContent = (si2 + 1) + ' / ' + SURVEYS.length;
      svCount.setAttribute('aria-label', 'Question ' + (si2 + 1) + ' of ' + SURVEYS.length);
    };
    var goSv = function (d) { si2 = (si2 + d + SURVEYS.length) % SURVEYS.length; renderSv(d); restartSv(); };
    // Lock the card to its tallest question so nothing below it jumps when questions change
    var lockSv = function () {
      stage.style.minHeight = '';
      var keep = si2, keepA = answers, max = 0;
      answers = {};
      for (var q = 0; q < SURVEYS.length; q++) { si2 = q; renderSv(0); max = Math.max(max, stage.scrollHeight); }
      answers = keepA;
      SURVEYS.forEach(function (_, q) { if (answers[q] != null) { si2 = q; renderSv(0); max = Math.max(max, stage.scrollHeight); } });
      si2 = keep; renderSv(0); stage.style.minHeight = max + 'px';
    };
    var tickSv = function (t) {
      var svSlide = sv.closest('.hx-cc-slide');
      if (svPaused || svHold || still() || Date.now() < svTouchHold || (svSlide && !svSlide.classList.contains('on'))) { svBar.style.width = '0'; svStart = t; svRaf = requestAnimationFrame(tickSv); return; }
      if (!svStart) svStart = t;
      var p = (t - svStart) / (isPhone() ? 12000 : SV_MS); svBar.style.width = Math.min(100, p * 100) + '%';
      if (p >= 1) { svStart = t; si2 = (si2 + 1) % SURVEYS.length; renderSv(1); }
      svRaf = requestAnimationFrame(tickSv);
    };
    var restartSv = function () { svStart = 0; };
    $('[data-sv-next]').addEventListener('click', function () { goSv(1); });
    $('[data-sv-prev]').addEventListener('click', function () { goSv(-1); });
    svPauseBtn.addEventListener('click', function () { svPaused = !svPaused; svPauseBtn.innerHTML = ICON(svPaused ? 'play' : 'pause'); svPauseBtn.setAttribute('aria-label', svPaused ? 'Play questions' : 'Pause questions'); restartSv(); });
    sv.addEventListener('mouseenter', function () { svHold = true; }); sv.addEventListener('mouseleave', function () { svHold = false; restartSv(); });
    sv.addEventListener('focusin', function () { svHold = true; }); sv.addEventListener('focusout', function () { svHold = false; restartSv(); });
    swipe(stage, function (d) { goSv(d); }, 'x');
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ans]');
      if (b) {
        answers[si2] = +b.getAttribute('data-ans'); store.set('survey', JSON.stringify(answers));
        var r = b.getBoundingClientRect(); ribbonBurst(r.left + r.width / 2, r.top + r.height / 2);
        renderSv(0); restartSv(); return;
      }
      if (e.target.closest('[data-redo]')) { delete answers[si2]; store.set('survey', JSON.stringify(answers)); renderSv(0); restartSv(); }
    });
    // start on the first unanswered question
    for (var qi = 0; qi < SURVEYS.length; qi++) { if (answers[qi] == null) { si2 = qi; break; } }
    renderSv(0); lockSv(); svRaf = requestAnimationFrame(tickSv);
    var svRT; window.addEventListener('resize', function () { clearTimeout(svRT); svRT = setTimeout(lockSv, 250); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(lockSv);
  }

  /* ---------- Poster rail: fits the column, scrolls if there are more; collapses when empty ---------- */
  var promos = $('.hx-promos');
  if (promos) {
    var ptrack = $('.hx-promo-track', promos), pTimer, pIdx = 0, pLoop = false;
    var checkPromos = function () {
      var has = !!$('.hx-promo:not(.clone)', promos);
      promos.closest('.hx-newsroom').classList.toggle('no-promos', !has);
      promos.hidden = !has;
    };
    var setupLoop = function () {
      clearInterval(pTimer); $$('.hx-promo.clone', ptrack).forEach(function (c) { c.remove(); });
      ptrack.style.transition = 'none'; ptrack.style.transform = ''; pIdx = 0;
      var items = $$('.hx-promo', ptrack);
      if (isPhone() || !items.length) { pLoop = false; promos.classList.remove('looping'); return; }
      pLoop = ptrack.scrollHeight > promos.clientHeight + 4;
      promos.classList.toggle('looping', pLoop);
      if (!pLoop || still()) return;
      items.forEach(function (it) { var c = it.cloneNode(true); c.classList.add('clone'); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; ptrack.appendChild(c); });
      pTimer = setInterval(function () {
        if (document.hidden || promos.matches(':hover') || promos.contains(document.activeElement)) return;
        var all = $$('.hx-promo', ptrack); pIdx++;
        ptrack.style.transition = 'transform 1.2s cubic-bezier(.4,0,.2,1)';
        ptrack.style.transform = 'translateY(-' + all[pIdx].offsetTop + 'px)';
        if (pIdx >= items.length) setTimeout(function () { ptrack.style.transition = 'none'; ptrack.style.transform = ''; pIdx = 0; }, 1300);
      }, 4000);
    };
    $$('.hx-promo img', promos).forEach(function (img) {
      var drop = function () { var p = img.closest('.hx-promo'); if (p) p.remove(); checkPromos(); setupLoop(); };
      if (img.complete && img.naturalWidth === 0) drop(); else { img.addEventListener('error', drop); img.addEventListener('load', function () { setupLoop(); }); }
    });
    checkPromos();
    var pRT; window.addEventListener('resize', function () { clearTimeout(pRT); pRT = setTimeout(setupLoop, 200); });
    setTimeout(setupLoop, 300);
  }

  /* ---------- Newsroom on phones: segmented tabs ---------- */
  var seg = $('.hx-nr-seg'), ncols = $$('.hx-nr-col');
  if (seg) {
    var setSeg = function (k) {
      $$('button', seg).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-seg') === k)); });
      ncols.forEach(function (c, i) { c.classList.toggle('seg-on', i === k); });
    };
    seg.addEventListener('click', function (e) { var b = e.target.closest('[data-seg]'); if (b) setSeg(+b.getAttribute('data-seg')); });
    setSeg(0);
  }

  /* ---------- Helpline pill once the header scrolls away ---------- */
  var mast = $('.hx-mast');
  if (mast && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { document.body.classList.toggle('hx-stuck', !es[0].isIntersecting); }).observe(mast);
  }

  /* ---------- Footer: columns fold on phones ---------- */
  var fcols = $$('.hx-fcol');
  var foldFoot = function () { fcols.forEach(function (d) { if (isPhone()) d.removeAttribute('open'); else d.setAttribute('open', ''); }); };
  foldFoot();
  fcols.forEach(function (d) { $('summary', d).addEventListener('click', function (e) { if (!isPhone()) e.preventDefault(); }); });

  /* ---------- Share anything: native share on phones, a small sheet elsewhere ---------- */
  var sheet = document.createElement('div');
  sheet.className = 'hx-sheet'; sheet.hidden = true; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Share');
  document.body.appendChild(sheet);
  function absUrl(u) { try { return new URL(u, location.href).href; } catch (e) { return u; } }
  function shareThing(title, url, from) {
    url = absUrl(url);
    if (navigator.share && isPhone()) { navigator.share({ title: title, text: title, url: url }).catch(function () {}); return; }
    var t = encodeURIComponent(title), u = encodeURIComponent(url);
    sheet.innerHTML = '<b>' + esc(title) + '</b>' +
      '<a target="_blank" rel="noopener" href="https://wa.me/?text=' + t + '%20' + u + '">' + ICON('wa') + 'WhatsApp</a>' +
      '<a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + u + '">' + ICON('fb') + 'Facebook</a>' +
      '<a target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=' + u + '&text=' + t + '">' + ICON('x') + 'X</a>' +
      '<a target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=' + u + '">' + ICON('li') + 'LinkedIn</a>' +
      '<button type="button" data-copy="' + esc(url) + '">' + ICON('link') + 'Copy link</button>';
    sheet.hidden = false;
    var dlg = document.querySelector('dialog[open]');
    if (dlg && sheet.parentNode !== dlg) dlg.appendChild(sheet); else if (!dlg && sheet.parentNode !== document.body) document.body.appendChild(sheet);
    var r = from.getBoundingClientRect(), w = sheet.offsetWidth, h = sheet.offsetHeight;
    var top = r.bottom + 8 + h > innerHeight - 8 ? r.top - h - 8 : r.bottom + 8;
    sheet.style.top = Math.max(8, top) + 'px'; sheet.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.right - w)) + 'px';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-share-t]');
    if (b) { e.preventDefault(); e.stopPropagation(); shareThing(b.getAttribute('data-share-t'), b.getAttribute('data-share-u') || location.href, b); return; }
    var c = e.target.closest('[data-copy]');
    if (c) { var v = c.getAttribute('data-copy'), ok = function () { sheet.hidden = true; showToast('<b>Link copied.</b> Paste it anywhere to share.', 3000); }; if (navigator.clipboard) navigator.clipboard.writeText(v).then(ok, ok); else ok(); return; }
    if (!sheet.hidden && !sheet.contains(e.target)) sheet.hidden = true;
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') sheet.hidden = true; });
  window.addEventListener('scroll', function () { sheet.hidden = true; }, { passive: true });

  // Put a share button on cards that link somewhere (wrapped, so we never nest a button inside a link)
  function addShare(el, title, url) {
    if (!el || el.parentNode.classList.contains('hx-shwrap')) return;
    var w = document.createElement('div'); w.className = 'hx-shwrap';
    if (el.classList.contains('hx-inv-amb')) w.classList.add('hx-shwrap-amb');
    el.parentNode.insertBefore(w, el); w.appendChild(el);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'hx-shbtn';
    b.setAttribute('data-share-t', title); b.setAttribute('data-share-u', url); b.setAttribute('aria-label', 'Share: ' + title);
    b.innerHTML = ICON('share'); w.appendChild(b);
  }
  $$('.hx-nr-item').forEach(function (a) { addShare(a, ($('b', a) || a).textContent.trim(), a.getAttribute('href')); });
  $$('.hx-courses a').forEach(function (a) { addShare(a, 'Course: ' + ($('b', a) || a).textContent.trim(), a.getAttribute('href')); });
  $$('.hx-inv').forEach(function (a) { addShare(a, ($('b', a) || a).textContent.trim() + ' with MOHAN Foundation', a.getAttribute('href')); });

  /* ---------- Phones: rows that move on their own, slowly ---------- */
  function autoRail(el, ms) {
    if (!el) return;
    var hold = 0, seen = false;
    ['touchstart', 'pointerdown', 'wheel'].forEach(function (ev) { el.addEventListener(ev, function () { hold = Date.now() + 9000; }, { passive: true }); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: .4 }).observe(el);
    setInterval(function () {
      if (!isPhone() || still() || document.hidden || !seen || Date.now() < hold || el.scrollWidth <= el.clientWidth + 4) return;
      var pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 16, base = el.getBoundingClientRect().left;
      var kids = [].slice.call(el.children).filter(function (c) { return c.offsetWidth; });
      var next = kids.filter(function (c) { return c.getBoundingClientRect().left - base > pad + 6; })[0];
      if (!next || el.scrollLeft + el.clientWidth >= el.scrollWidth - 6) el.scrollTo({ left: 0, behavior: 'smooth' });
      else el.scrollTo({ left: el.scrollLeft + next.getBoundingClientRect().left - base - pad, behavior: 'smooth' });
    }, ms);
  }
  autoRail($('#act-stories'), 2600);
  autoRail($('.hx-courses'), 3800);
  autoRail($('.hx-involve'), 4200);
  autoRail($('.hx-promo-track'), 4000);
  autoRail($('.hx-matches > div'), 3200);

  /* ---------- Tap feedback: a soft ripple, and stories spin before opening ---------- */
  var RIP = '.hx-quick a, .hx-actlist button, .hx-nr-item, .hx-courses a, .hx-inv, .hx-datestrip button, .hx-sv-opts button, .hx-up-list li, .hx-matches button, .hx-organs button, .hx-hap-seg button, .hx-nr-seg button, .hx-donor, .hx-act, .btn, .hx-mcall, .hx-maptoggle';
  document.addEventListener('pointerdown', function (e) {
    if (still()) return;
    var el = e.target.closest(RIP); if (!el || el.closest('.hx-splash')) return;
    el.classList.add('hx-rip-host');
    var r = el.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, sp = document.createElement('span');
    sp.className = 'hx-ripple'; sp.style.width = sp.style.height = s + 'px';
    sp.style.left = (e.clientX - r.left - s / 2) + 'px'; sp.style.top = (e.clientY - r.top - s / 2) + 'px';
    el.appendChild(sp); setTimeout(function () { sp.remove(); }, 650);
  }, { passive: true });
  var stEl = $('#act-stories');
  if (stEl) stEl.addEventListener('pointerdown', function (e) { var s = e.target.closest('.hx-story'); if (s && !still()) { s.classList.remove('tap'); void s.offsetWidth; s.classList.add('tap'); } }, { passive: true });

  /* ---------- Continuous rails: drift slowly, pause on hover, touch or focus, still swipeable ---------- */
  function marquee(el, speed) {
    if (!el || still()) return;
    [].slice.call(el.children).forEach(function (c) {
      var d = c.cloneNode(true); d.setAttribute('aria-hidden', 'true'); d.classList.add('clone');
      if (d.tabIndex >= 0) d.tabIndex = -1; $$('a', d).forEach(function (a) { a.tabIndex = -1; });
      el.appendChild(d);
    });
    var pos = 0, last = 0, hover = false, hold = 0, seen = !('IntersectionObserver' in window);
    el.addEventListener('mouseenter', function () { hover = true; }); el.addEventListener('mouseleave', function () { hover = false; });
    el.addEventListener('focusin', function () { hover = true; }); el.addEventListener('focusout', function () { hover = false; });
    ['touchstart', 'touchmove', 'wheel', 'pointerdown'].forEach(function (ev) { el.addEventListener(ev, function () { hold = Date.now() + 4000; }, { passive: true }); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(el);
    var step = function (t) {
      var dt = last ? Math.min(64, t - last) : 16; last = t;
      var first = el.children[0], dup = $('.clone', el), loop = dup ? dup.offsetLeft - first.offsetLeft : 0;
      if (seen && loop > 0 && !hover && Date.now() > hold && !document.querySelector('dialog[open]')) {
        if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft; // visitor moved it
        pos += speed * dt / 1000; if (pos >= loop) pos -= loop;
        el.scrollLeft = pos;
      } else pos = el.scrollLeft;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  marquee($('#amb-rail'), 32);
  marquee($('#state-rail'), 38);
  marquee($('#donors'), 28);
  onView($('.hx-figsec'), function () { $$('.hx-figsec [data-count]').forEach(function (b) { countUp(b, +b.getAttribute('data-count'), 1600); }); }, .3);

  /* ---------- Donor card → survey → pledge ---------- */
  var cc = $('.hx-cc');
  if (cc) {
    var ccTrack = $('.hx-cc-track', cc), slides3 = $$('.hx-cc-slide', cc), ccBtns = $$('[data-cc]', cc);
    var ccI = 0, ccSeen = false, ccIdle = 0, ccManual = false, ccOver = false;
    // The panel takes the height of the step on show, so short steps (survey, pledge) leave no empty space
    var ccView = $('.hx-cc-view', cc);
    var fitCC = function () { var s = slides3[ccI]; if (s && s.offsetHeight) ccView.style.height = s.offsetHeight + 'px'; };
    if ('ResizeObserver' in window) { var ccRO = new ResizeObserver(fitCC); slides3.forEach(function (s) { ccRO.observe(s); }); }
    window.addEventListener('resize', fitCC);
    var ccGo = function (i) {
      ccI = i; ccIdle = 0; ccTrack.style.transform = 'translateX(-' + i * 100 + '%)';
      slides3.forEach(function (s, k) { s.classList.toggle('on', k === i); if ('inert' in s) s.inert = k !== i; });
      ccBtns.forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
      fitCC();
    };
    ccBtns.forEach(function (b) { b.addEventListener('click', function () { ccManual = true; ccGo(+b.getAttribute('data-cc')); }); });
    cc.addEventListener('mouseenter', function () { ccOver = true; }); cc.addEventListener('mouseleave', function () { ccOver = false; });
    ['input', 'click', 'keydown', 'touchstart'].forEach(function (ev) { cc.addEventListener(ev, function () { ccIdle = 0; }, { passive: true }); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { ccSeen = es[0].isIntersecting; }, { threshold: .5 }).observe(cc);
    // Visitors first see only the donor card; the survey follows after a quiet while, then the pledge step
    setInterval(function () {
      if (!ccSeen || ccManual || ccOver || still() || document.hidden || document.querySelector('dialog[open]') || (cc.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName))) return;
      ccIdle++;
      if (ccI === 0 && ccIdle >= 18) ccGo(1);
      else if (ccI === 1 && ccIdle >= 24) ccGo(2);
    }, 1000);
    // Answering a survey question leads on to the pledge step
    $('#sv-stage').addEventListener('click', function (e) { if (e.target.closest('[data-ans]')) setTimeout(function () { if (ccI === 1) ccGo(2); }, 4500); });
    ccGo(0);

    /* The real MOHAN Foundation donor card (front and back), watermarked as a sample, filled in live */
    var dcard = $('#dcard'), dcForm = $('#dc-form');
    var IMG_F = 'https://www.mohanfoundation.org/includes-rwd/images/donor-card-eng-sample-front-v1.jpg';
    var IMG_B = 'https://www.mohanfoundation.org/includes-rwd/images/donor-card-eng-sample-back-v1.jpg';
    var setSide = function (side) {
      dcard.classList.toggle('flipped', side === 'back');
      $$('[data-side-card]', cc).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-side-card') === side)); });
    };
    $$('[data-side-card]', cc).forEach(function (b) { b.addEventListener('click', function () { setSide(b.getAttribute('data-side-card')); }); });
    var dcSync = function () {
      var val = { name: $('#dc-in-name').value.trim(), age: $('#dc-in-age').value.replace(/\D/g, ''), blood: $('#dc-in-blood').value, ename: $('#dc-in-ename').value.trim(), ephone: $('#dc-in-ephone').value.trim() };
      $$('[data-v]', dcard).forEach(function (s) { s.textContent = val[s.getAttribute('data-v')] || ''; });
      $$('[data-t]', dcard).forEach(function (s) { var box = $('input[value="' + s.getAttribute('data-t') + '"]', dcForm); s.textContent = box && box.checked ? '✓' : ''; });
    };
    dcForm.addEventListener('input', dcSync);
    dcForm.addEventListener('change', function (e) {
      // "Any part of my body" and single organs are alternatives on the card
      if (e.target.type === 'checkbox' && e.target.checked) {
        $$('input[type=checkbox]', dcForm).forEach(function (c) { if ((e.target.value === 'any') !== (c.value === 'any')) c.checked = false; });
      }
      dcSync();
    });
    dcForm.addEventListener('focusin', function () { setSide('back'); });

    var PARTS = [
      ['“Yes! I am an organ donor”', 'The front says it at a glance, so doctors and family know you have decided.'],
      ['Toll-free helpline', '1800 103 7100, free at any hour. Your family can call it for guidance at the hardest moment.'],
      ['Name, age and blood group', 'Identifies the card as yours. Hospitals always test blood again before any transplant.'],
      ['What you give', 'Any part of your body, or only the ones you tick: corneas, kidneys, heart, lungs, liver, pancreas.'],
      ['Signature and date', 'Sign the printed card yourself. It records when you made your decision.'],
      ['Emergency contact', 'Who to reach first. Choose someone who knows your wish.'],
      ['“Keep this card with you”', 'Carry it, and tell your family. They give consent at the time of donation, so they need to know.']
    ];
    var PINS = { front: [[0, 76, 40], [1, 48, 87]], back: [[2, 95, 14], [3, 47, 35], [4, 96, 61], [5, 42, 68], [6, 96, 91]] };
    var face = function (side, src) {
      return '<figure class="hx-xcard"><div class="xc-in"><img src="' + src + '" alt="Donor card, ' + side + '"><span class="rc-mark" aria-hidden="true"><b>SAMPLE · TRIAL</b><small>Not a valid donor card</small></span>' +
        PINS[side].map(function (p) { return '<button type="button" class="dc-pin" data-part="' + p[0] + '" style="left:' + p[1] + '%;top:' + p[2] + '%" aria-label="About: ' + esc(PARTS[p[0]][0]) + '">' + (p[0] + 1) + '</button>'; }).join('') +
        '</div><figcaption>' + (side === 'front' ? 'Front' : 'Back') + '</figcaption></figure>';
    };
    dcard.addEventListener('click', function () {
      ccManual = true;
      openModal('<div class="hx-dcx"><h2 id="hx-modal-title">Your donor card, explained</h2><p class="sub">Tap a number on the card, or read down the list.</p>' +
        face('front', IMG_F) + face('back', IMG_B) +
        '<ol class="hx-dcx-list">' + PARTS.map(function (p, n) { return '<li data-li="' + n + '"' + (n === 0 ? ' class="on"' : '') + '><i>' + (n + 1) + '</i><div><b>' + p[0] + '</b><p>' + p[1] + '</p></div></li>'; }).join('') + '</ol>' +
        '<p class="hx-dcx-note">A donor card records your wish. It is not a legal document, and you can withdraw your pledge at any time. This preview is a sample and is not a valid card.</p>' +
        '<p class="hx-pop-cta"><a class="btn hx-btn-green" href="donorcard.html">Register and get my card</a></p></div>', 'hx-pop-dc');
    });
    modal.addEventListener('click', function (e) {
      var p = e.target.closest('[data-part], [data-li]'); if (!p) return;
      var n = p.getAttribute('data-part') || p.getAttribute('data-li');
      $$('[data-li]', modal).forEach(function (li) { li.classList.toggle('on', li.getAttribute('data-li') === n); });
      $$('[data-part]', modal).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-part') === n); });
      if (p.hasAttribute('data-part')) $('[data-li="' + n + '"]', modal).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }

  /* ---------- Helpline: a quick answer, with the full page one tap away ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-help]'); if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    openModal('<div class="hx-helpx"><p class="kicker">Organ donation and transplant helpline</p><h2 id="hx-modal-title">We can help you with</h2>' +
      '<p class="sub">Free, confidential and answered at any hour. Families in hospital, patients, doctors and students all call.</p>' +
      '<ul><li>' + ICON('heart') + 'Understanding brain death and what happens next in hospital</li><li>' + ICON('eye') + 'Arranging eye donation after a death at home</li><li>' + ICON('ribbon') + 'Registering as an organ or body donor</li><li>' + ICON('pin') + 'Finding a transplant centre or support group</li><li>' + ICON('compass') + 'Questions about the law, costs and paperwork</li></ul>' +
      '<a class="hx-helpx-call" href="tel:18001037100">' + ICON('phone') + '<span><small>Call free, 24×7</small>1800 103 7100</span></a>' +
      '<p class="hx-pop-cta"><a class="btn btn-line" href="organ-donation-query.html">Send a question online</a><a class="btn btn-line" href="helpline.html">Open the helpline page</a></p></div>', 'hx-pop-help');
  });

  /* ---------- Tour steps for this page ---------- */
  window.MF_TOUR_STEPS = [
    { sel: ['.hx-rail .wrap', '.hx-mh-top'], t: 'Quick links', p: 'Social media, the gift shop, Explore, contact, registration and login all live in this top rail.' },
    { sel: ['.hx-helpline', '.hx-mh-help'], t: 'Helpline, 24 hours', p: 'Call 1800 103 7100 free, at any hour, if someone is in hospital now. It is always one tap away.' },
    { sel: ['.hx-a11y', '#mft .mft-toggle'], t: 'Easy reading', p: 'One tap makes the text bigger, adds space and stops moving parts. Display also has colour-blind safe, high contrast, night and low-glare themes.' },
    { sel: ['.hx-mast-btns', '.hx-mh-btns'], t: 'Pledge, donate, Hindi', p: 'Pledge your organs, donate funds, or switch to the Hindi site from here.' },
    { sel: ['.megabar > .wrap > ul', '.hx-mbar'], t: 'Every section', p: 'The full menu: About, Organ donation, Patients, Get involved, Courses, Law, Resources and News.' },
    { sel: '#hx-find', t: 'Search or ask', p: 'Type a few words to jump to a page, or ask a question and MOHAN will answer from our website, with sources.' },
    { sel: '.hx-acts', t: 'Recent activities', p: 'Reports move up slowly. Use the arrows or swipe, and tap any card to read it.' },
    { sel: '.hx-up', t: 'Upcoming programmes', p: 'Highlighted days have programmes. Tap a day to see what is on and where.' },
    { sel: '#donors', t: 'Donor memorial', p: 'Tap a donor to read their story and salute them.' },
    { sel: '.hx-cc-tabs', t: 'Your pledge in three steps', p: 'Preview your donor card and tap it to learn each part, answer a quick survey, then pledge.' },
    { sel: '#ambassadors .hx-head', t: 'Ambassadors', p: 'A moving rail shows what ambassadors do, the three modules and the certificate. Hover or touch to pause.' },
    { sel: '.hx-nr-cols', t: "What's new", p: 'News, articles and thank-you letters. The letters shuffle on their own; use the arrows or swipe.' },
    { sel: ['#mapbox', '.hx-maptools'], t: 'Transplant centres map', p: 'Search a state or organ, or tap the map to see transplant types, the state body and our team.' },
    { sel: ['#mft ul', '#mft .mft-toggle'], t: 'Page tools', p: 'Bigger or smaller text, voice search, share, bookmark, subscribe, sign in, and add us as a preferred source on Google.' },
    { sel: ['.ask-fab', '.dock .d-ask'], t: 'Ask MOHAN', p: 'Ask anything in plain words. Type “tutorial” on any page to see this tour again.' }
  ];
})();
