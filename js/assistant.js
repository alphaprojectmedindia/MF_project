/* MOHAN Foundation assistant
   Retrieval-based: answers come from this website's own pages (js/kb.js),
   ranked with BM25, and every answer links to its source.
   Also runs guided tours of the current page on request. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var store = window.MF_STORE || { get: function () { return null; }, set: function () {} };
  var PAGE = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  var panel = $('#ask'), log = $('#ask-log'), form = $('#ask-form'), input = $('#ask-q'), chips = $('#ask-chips');
  if (!panel) return;

  /* ---------------- retrieval ---------------- */
  var STOP = 'a an and are as at be but by can do does for from has have how i if in into is it its me my of on or our so than that the their them then there these they this to us was we what when where which who why will with you your about would could should please tell want know get need'.split(' ').reduce(function (o, w) { o[w] = 1; return o; }, {});
  var SYN = { renal: 'kidney', kidneys: 'kidney', cornea: 'eye', corneas: 'eye', eyes: 'eye', sight: 'eye', pledging: 'pledge', pledged: 'pledge', register: 'pledge', registration: 'pledge', card: 'pledge', donor: 'donat', donors: 'donat', donate: 'donat', donating: 'donat', donation: 'donat', fee: 'cost', fees: 'cost', price: 'cost', money: 'cost', pay: 'cost', course: 'course', courses: 'course', training: 'course', train: 'course', class: 'course', job: 'career', jobs: 'career', vacancy: 'career', hospital: 'hospital', hospitals: 'hospital', centre: 'centre', centres: 'centre', center: 'centre', centers: 'centre', law: 'law', legal: 'law', act: 'law', cadaver: 'deceased', cadaveric: 'deceased', braindead: 'brain', religion: 'religion', religious: 'religion', god: 'religion', internship: 'intern', interns: 'intern', volunteer: 'volunteer', volunteering: 'volunteer', phone: 'contact', address: 'contact', office: 'contact', email: 'contact' };
  function stem(w) { if (SYN[w]) return SYN[w]; if (w.length > 5 && /ing$/.test(w)) w = w.slice(0, -3); else if (w.length > 4 && /ed$/.test(w)) w = w.slice(0, -2); else if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1); return SYN[w] || w; }
  function toks(s) { return (s || '').toLowerCase().replace(/[^a-z0-9ऀ-ൿ ]+/g, ' ').split(/\s+/).filter(function (w) { return w && !STOP[w] && w.length > 1; }).map(stem); }
  var IDX = null;
  function build() {
    var kb = window.MF_KB || [], N = kb.length, df = {}, docs = [], total = 0;
    kb.forEach(function (c) {
      var tt = toks(c.t + ' ' + c.h), bt = toks(c.x), tf = {};
      tt.forEach(function (w) { tf[w] = (tf[w] || 0) + 3; });   // title and heading weigh more
      bt.forEach(function (w) { tf[w] = (tf[w] || 0) + 1; });
      var len = tt.length * 3 + bt.length; total += len;
      Object.keys(tf).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
      docs.push({ c: c, tf: tf, len: len });
    });
    IDX = { docs: docs, df: df, N: N, avg: total / Math.max(1, N) };
  }
  function search(q, k) {
    if (!IDX) build();
    var qt = toks(q).filter(function (w, i, a) { return a.indexOf(w) === i; }), k1 = 1.3, b = 0.45, res = [];
    if (!qt.length) return [];
    IDX.docs.forEach(function (d) {
      var s = 0;
      qt.forEach(function (w) {
        var f = d.tf[w]; if (!f) return;
        var idf = Math.log(1 + (IDX.N - IDX.df[w] + 0.5) / (IDX.df[w] + 0.5));
        s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / IDX.avg));
      });
      if (s > 0) {
        var tt = toks(d.c.t), inQ = tt.filter(function (w) { return qt.indexOf(w) > -1; }).length;
        if (tt.length && inQ === tt.length) s += 2.5;          // query names this page
        else if (inQ) s += inQ * 0.6;
        s *= (d.c.w || 1);
        res.push({ d: d, s: s });
      }
    });
    return res.sort(function (a, b2) { return b2.s - a.s; }).slice(0, k || 4);
  }
  function bestSentences(text, q, n) {
    var qt = toks(q).filter(function (w, i, a) { return a.indexOf(w) === i; }), ABBR = /\b([A-Z]|Dr|Mr|Mrs|Ms|Col|Prof|Smt|Shri|Sh|No|St|Rs|Sr|Jr|Retd|Govt|Dept|vs|e\.g|i\.e)\.\s/g;
    var prot = text.replace(/\s+/g, ' ').replace(ABBR, function (m) { return m.replace('. ', '\u00a7 '); });
    var sents = (prot.match(/[^.!?]+[.!?]+/g) || [prot]).map(function (x) { return x.replace(/\u00a7 /g, '. '); });
    var idf = function (w) { return IDX && IDX.df[w] ? Math.log(1 + IDX.N / IDX.df[w]) : 1; };
    var rare = qt.slice().sort(function (a, b) { return idf(b) - idf(a); })[0];
    var scored = sents.map(function (s, i) { var st = toks(s), hit = 0; qt.forEach(function (w) { if (st.indexOf(w) > -1) hit += idf(w) * (w === rare ? 2 : 1); }); return { s: s.trim(), i: i, hit: hit }; });
    var top = scored.slice().sort(function (a, b) { return b.hit - a.hit || a.i - b.i; }).slice(0, n).sort(function (a, b) { return a.i - b.i; });
    if (!top.length || top[0].hit === 0) return sents.slice(0, n).join(' ').trim();
    return top.map(function (x) { return x.s; }).join(' ');
  }

  /* ---------------- chat ui ---------------- */
  function add(html, who) {
    var d = document.createElement('div'); d.className = 'msg ' + (who || 'bot'); d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  function typing() { return add('<span class="typing" aria-label="Assistant is typing"><i></i><i></i><i></i></span>'); }
  function respond(fn) { var t = typing(); setTimeout(function () { t.remove(); fn(); }, 380); }
  function open(prefill) {
    panel.classList.add('open'); document.body.classList.add('ask-open');
    $$('[data-open-ask]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    hideNudge();
    if (!log.children.length) greet();
    setTimeout(function () { input.focus(); }, 50);
    if (prefill) ask(prefill);
  }
  function close() { panel.classList.remove('open'); document.body.classList.remove('ask-open'); $$('[data-open-ask]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); }
  function greet() {
    add('<p>Hello. I am the MOHAN Foundation assistant. I can answer questions from this website, take you to the right page, or give you a short tour of any page.</p><p>For a patient in hospital right now, please call the helpline.</p><div class="acts"><a class="call" href="tel:18001037100">Call 1800 103 7100</a><button type="button" data-tour-now>Show me around this page</button></div>');
  }
  $$('[data-open-ask]').forEach(function (b) { b.addEventListener('click', function () { panel.classList.contains('open') ? close() : open(); }); });
  $('[data-close-ask]', panel).addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open') && !document.body.classList.contains('touring')) close(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); var q = input.value.trim(); if (!q) return; input.value = ''; ask(q); });
  chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) ask(b.textContent); });
  log.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tour-now]'); if (t) { e.preventDefault(); close(); startTour(); return; }
    var a = e.target.closest('[data-open-display]'); if (a) { close(); var o = $('[data-open-a11y]'); if (o) o.click(); }
  });

  function findPageByName(q) {
    var kb = window.MF_INDEX || [], ql = q.toLowerCase(), best = null, bl = 0;
    kb.forEach(function (p) { var t = p.t.toLowerCase(); if (ql.indexOf(t) > -1 && t.length > bl) { best = p; bl = t.length; } });
    if (!best) { var hits = search(q.replace(/tour|tutorial|demo|guide|page|show|me|around|of|the|a/gi, ' '), 1); if (hits.length && hits[0].s > 3) best = { u: hits[0].d.c.u, t: hits[0].d.c.t }; }
    return best;
  }

  function ask(q) {
    add(esc(q), 'me');
    var ql = q.toLowerCase();
    respond(function () {
      // 1. Tour / tutorial / demo
      if (/\b(tour|tutorial|demo|walk ?through|show me around|how (do i|to) use|guide me|new here|help me navigate)\b/.test(ql)) {
        var other = /\b(of|for|on) (the )?([a-z].*)/.test(ql) && !/this page|here/.test(ql) ? findPageByName(q) : null;
        if (other && other.u.replace('.html', '') !== PAGE) {
          add('<p>I will open <b>' + esc(other.t) + '</b> and start the tour there.</p>');
          setTimeout(function () { location.href = other.u + '?tour=1'; }, 700);
        } else {
          add('<p>Starting a short tour of this page. Use <b>Next</b> and <b>Back</b>, or press Esc to stop.</p>');
          setTimeout(function () { close(); startTour(); }, 600);
        }
        return;
      }
      // 2. Urgent
      if (/\b(urgent|emergency|right now|icu|ventilator|brain dead now|is dying|just died|passed away|died)\b/.test(ql)) {
        add('<p>I am sorry. Please call the 24-hour helpline now. A trained counsellor will guide you through what to do next, including eye donation after a death at home, which must happen within six to eight hours.</p><div class="acts"><a class="call" href="tel:18001037100">Call 1800 103 7100</a><a href="eye-donation.html">Eye donation steps</a></div>');
        return;
      }
      // 3. Display / accessibility
      if (/\b(text size|font|bigger|larger|zoom|colou?r ?blind|contrast|dark mode|night|theme|colou?rs?)\b/.test(ql)) {
        add('<p>You can make text larger, switch to a colour-blind safe, high contrast, night or low-glare theme, and add extra spacing. Your choice is remembered on this device.</p><div class="acts"><button type="button" data-open-display>Open display settings</button></div>');
        return;
      }
      // 4. Small talk
      if (/^(hi|hello|hey|namaste|vanakkam|good (morning|evening|afternoon))\b/.test(ql)) { add('<p>Hello. Ask me anything about organ, eye or body donation, our courses, or how to use this site.</p>'); return; }
      if (/\b(thank|thanks|thank you)\b/.test(ql)) { add('<p>You are welcome. If you have pledged, remember to tell your family.</p>'); return; }
      // 5. Retrieval
      var hits = search(q, 6);
      if (!hits.length || hits[0].s < 1.6) {
        add('<p>I could not find that on this website. A counsellor can help on the helpline, or you can send your question in writing.</p><div class="acts"><a class="call" href="tel:18001037100">Call 1800 103 7100</a><a href="organ-donation-query.html">Ask a counsellor</a><a href="sitemap.html">Browse all pages</a></div>');
        return;
      }
      var top = hits[0].d.c, ans = bestSentences(top.x, q, 3);
      var seen = {}, srcs = [];
      hits.forEach(function (h) { var c = h.d.c; if (seen[c.u] || srcs.length >= 3) return; seen[c.u] = 1; srcs.push(c); });
      add('<p>' + esc(ans) + '</p>' +
          '<div class="acts"><a href="' + top.u + (top.a ? '#' + top.a : '') + '">Open ' + esc(top.t) + '</a><button type="button" data-tour-now>Tour this page</button></div>' +
          '<div class="src">From this site:' + srcs.map(function (c) { return '<a href="' + c.u + (c.a ? '#' + c.a : '') + '">' + esc(c.t) + (c.h && c.h !== c.t ? ', ' + esc(c.h) : '') + '</a>'; }).join('') + '</div>');
      if (top.u !== PAGE + '.html') { log.lastChild.querySelector('[data-tour-now]').remove(); }
    });
  }

  /* ---------------- first-visit nudge ---------------- */
  var nudge = $('#ask-nudge');
  function hideNudge() { if (nudge) nudge.hidden = true; store.set('nudged', '1'); }
  if (nudge && !store.get('nudged') && !/[?&]tour=1/.test(location.search)) {
    setTimeout(function () { if (!panel.classList.contains('open')) nudge.hidden = false; }, 2500);
    $('[data-nudge-tour]', nudge).addEventListener('click', function () { hideNudge(); startTour(); });
    $('[data-nudge-no]', nudge).addEventListener('click', hideNudge);
  }

  /* ---------------- guided tour ---------------- */
  var vis = function (sel) {
    var list = [].concat(sel);
    for (var i = 0; i < list.length; i++) {
      var els = $$(list[i]);
      for (var j = 0; j < els.length; j++) { var r = els[j].getBoundingClientRect(); if (r.width > 0 && r.height > 0 && getComputedStyle(els[j]).visibility !== 'hidden') return els[j]; }
    }
    return null;
  };
  var G = {
    brand: { sel: '.masthead .brand', t: 'Home, from anywhere', p: 'Select the MOHAN Foundation logo on any page to come back to the home page.' },
    menu: { sel: ['.megabar > .wrap > ul', '.m-menu'], t: 'Eight sections', p: 'Everything on the site sits in eight sections: About, Organ donation, Patients, Get involved, Courses, Law & policy, Resources and News. Open one to see its pages.' },
    search: { sel: ['.megabar .hx-rail-search', '.megabar .search-top .top', '.m-search'], t: 'Search 180 pages', p: 'Type a few words, like “eye bank” or “brain death”, and jump straight to the page.' },
    display: { sel: ['.masthead .a11y-btn', '.dock [data-open-a11y]', '.m-tools [data-open-a11y]', '[data-open-a11y]'], t: 'Make it easier to read', p: 'Make text larger, choose a colour-blind safe, high contrast, night or low-glare theme, and add extra spacing. The site remembers your choice.' },
    help: { sel: ['.masthead .helpline', '.dock .d-call'], t: 'Helpline, 24 hours', p: 'The toll-free helpline 1800 103 7100 is answered at any hour. Call it if someone is in hospital now.' },
    pledge: { sel: ['.masthead .btn-pledge', '.dock .d-pledge'], t: 'Pledge in two minutes', p: 'Register your wish to donate, get a donor card, then tell your family.' },
    crumbs: { sel: '.crumbs', t: 'Where you are', p: 'These links show which section this page belongs to. Select the section name to see all its pages.' },
    toc: { sel: '.toc', t: 'On this page', p: 'Long pages have a contents list. Open it and jump to the part you need.' },
    aside: { sel: '.aside-block', t: 'Related pages', p: 'Other pages in the same section, so you can keep reading without going back to the menu.' },
    ask: { sel: ['.ask-fab', '.dock .d-ask'], t: 'Ask me any time', p: 'Ask a question in plain words, or type “tutorial” on any page and I will walk you through it.' }
  };
  var P = {
    index: [
      { sel: '.hero-copy', t: 'Start here', p: 'What MOHAN Foundation does, with the two most common actions: pledging, and reading the common questions.' },
      { sel: '.tiles', t: 'Shortcuts', p: 'Tiles for the things people come to do most: pledge, find an eye bank, learn about brain death, find a course and more.' },
      { sel: '.map-sec', t: 'India map', p: 'Select a state to see whether MOHAN Foundation has a team there, the office address and phone, and the state transplant body.' },
      { sel: '#cal', t: 'Awareness calendar', p: 'Observance days for organ, eye and tissue donation. Move between months and select a highlighted day for details.' },
      { sel: '#centres-rail', t: 'Swipe through stories', p: 'Rails like this scroll sideways. On a computer use the arrows; on a phone, swipe.' }
    ],
    donorcard: [
      { sel: '#card-builder .field-row', t: 'Your details', p: 'Fill in your name, date of birth, contact and state.' },
      { sel: '#card-builder .checks', t: 'Choose what to donate', p: 'All organs and tissues are ticked. Untick anything you prefer not to donate.' },
      { sel: '#card-builder .donorcard', t: 'Your card, live', p: 'Your donor card updates as you type, so you can see exactly what it will say.' },
      { sel: '#card-builder [type=submit]', t: 'Register', p: 'Register your pledge. Then the most important step: tell your family tonight.' }
    ],
    'organ-donation-ambassador': [
      { sel: '.amb-hero .ctas', t: 'Start here', p: 'Register for the programme, or watch the short film first.' },
      { sel: '.ptiles', t: 'Happening now', p: 'These pictures change on their own to show what ambassadors are doing across India.' },
      { sel: '#reel-player', t: 'The film', p: 'Play, pause, turn on sound and captions, change speed or look, and go full screen. Swipe or use the arrow keys to change scenes.' },
      { sel: '.mod-list', t: 'Three modules', p: 'Select a module to see what it involves, how long it takes and what it costs.' },
      { sel: '#community .ctabs', t: 'The community', p: 'See where ambassadors are on a map, read their stories, and see what past trainees say.' },
      { sel: '.star-wrap', t: 'Star ambassadors', p: 'Use the arrows to meet ambassadors who have made a difference.' }
    ],
    'organ-donation-ambassador-register': [{ sel: '.form', t: 'Register', p: 'Fill in your details. Module 1 costs ₹500 and is free for donor families, transplant recipients and their families.' }],
    'transplant-centres': [{ sel: '.dirtools', t: 'Filter the list', p: 'Type a city or hospital name to narrow the list instantly.' }],
    'eye-banks': [{ sel: '.dirtools', t: 'Filter the list', p: 'Type a city to find the nearest eye bank.' }],
    faqs: [{ sel: '.faq', t: 'Questions and answers', p: 'Select any question to open its answer. Select it again to close it.' }],
    help: [{ sel: '.checks', t: 'Choose an amount', p: 'Pick an amount, then choose where you would like your gift to go.' }],
    internships: [
      { sel: '.ess', t: 'At a glance', p: 'Where, who, how long, and what you need before you start.' },
      { sel: '.trk-tabs', t: 'Six tracks', p: 'Select a track to see the work, real examples and which backgrounds suit it.' },
      { sel: '.finder', t: 'Find your track', p: 'Type your degree or skill and the matching track opens for you.' },
      { sel: '.vfilter', t: 'Intern stories', p: 'Filter by track, flip any card for more, or open the full story panel.' },
      { sel: '#faq .sec-head', t: 'Questions', p: 'Stipends, online internships, international applicants and more.' }
    ],
    contact: [{ sel: '.office-table, .dir', t: 'Every office', p: 'Addresses and phone numbers for each city team.' }]
  };
  function stepsForPage() {
    if (window.MF_TOUR_STEPS) return window.MF_TOUR_STEPS.map(function (st) { return { el: vis(st.sel), t: st.t, p: st.p }; }).filter(function (st) { return st.el; });
    var s = [G.brand, G.menu, G.search, G.display];
    if (P[PAGE]) s = s.concat(P[PAGE]);
    else if (/^hub-/.test(PAGE)) s.push({ sel: '.hublist', t: 'Every page in this section', p: 'Each entry has a one-line summary. Select a title to open it.' });
    s = s.concat([G.crumbs, G.toc, G.aside, G.help, G.pledge, G.ask]);
    return s.map(function (st) { return { el: vis(st.sel), t: st.t, p: st.p }; }).filter(function (st) { return st.el; });
  }
  var hole, card, steps = [], si = 0;
  function startTour() {
    steps = stepsForPage(); if (!steps.length) return;
    si = 0; document.body.classList.add('touring'); document.body.classList.remove('scrolled-down');
    if (!hole) {
      hole = document.createElement('div'); hole.className = 'tour-hole'; hole.setAttribute('aria-hidden', 'true');
      card = document.createElement('div'); card.className = 'tour-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-live', 'polite'); card.setAttribute('aria-label', 'Page tour');
      document.body.appendChild(hole); document.body.appendChild(card);
      card.addEventListener('click', function (e) {
        if (e.target.closest('.next')) go(si + 1); else if (e.target.closest('.back')) go(si - 1); else if (e.target.closest('.end')) endTour();
      });
      window.addEventListener('resize', place); window.addEventListener('scroll', place, { passive: true });
      document.addEventListener('keydown', function (e) {
        if (!document.body.classList.contains('touring')) return;
        if (e.key === 'Escape') endTour(); else if (e.key === 'ArrowRight') go(si + 1); else if (e.key === 'ArrowLeft') go(si - 1);
      });
    }
    hole.style.display = card.style.display = 'block';
    go(0);
  }
  function endTour() {
    document.body.classList.remove('touring'); if (hole) { hole.style.display = card.style.display = 'none'; }
    store.set('toured-' + PAGE, '1');
  }
  function go(i) {
    if (i >= steps.length) { endTour(); return; }
    si = Math.max(0, i);
    var st = steps[si], reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.getAttribute('data-motion') === 'reduce';
    // Bring the step into view; if smooth scrolling does not happen, jump instead
    var vh0 = window.innerHeight, r0 = st.el.getBoundingClientRect(), blk = r0.height > vh0 * 0.6 ? 'start' : 'center';
    var seen = function (r) { return r.top >= 70 && r.bottom <= vh0 - 20; };
    if (!seen(r0)) {
      st.el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: blk });
      clearTimeout(go.t); go.t = setTimeout(function () { var r1 = st.el.getBoundingClientRect(); if (blk === 'center' ? !seen(r1) : (r1.top < 0 || r1.top > 120)) st.el.scrollIntoView({ block: blk }); place(); }, reduce ? 0 : 500);
    }
    card.innerHTML = '<div class="tour-dots">' + steps.map(function (_, k) { return '<i class="' + (k <= si ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<small>Step ' + (si + 1) + ' of ' + steps.length + '</small><h3>' + esc(st.t) + '</h3><p>' + esc(st.p) + '</p>' +
      '<div class="row"><button type="button" class="end">End tour</button><span class="sp"></span>' + (si > 0 ? '<button type="button" class="back">Back</button>' : '') +
      '<button type="button" class="next">' + (si === steps.length - 1 ? 'Finish' : 'Next') + '</button></div>';
    place(); setTimeout(place, reduce ? 0 : 420); setTimeout(place, 900);
    // Last check: if a late scroll carried the step off screen, bring it back
    clearTimeout(go.u); go.u = setTimeout(function () { var r2 = st.el.getBoundingClientRect(); if (document.body.classList.contains('touring') && (r2.bottom < 90 || r2.top > window.innerHeight - 90)) st.el.scrollIntoView({ block: blk }); place(); }, 1500);
    var nx = $('.next', card); if (nx) nx.focus({ preventScroll: true });
  }
  function place() {
    if (!document.body.classList.contains('touring')) return;
    var el = steps[si] && steps[si].el; if (!el) return;
    var r = el.getBoundingClientRect(), pad = 8, vw = window.innerWidth, vh = window.innerHeight;
    var top = Math.max(4, r.top - pad), left = Math.max(4, r.left - pad), w = Math.min(vw - 8, r.width + pad * 2), h = Math.min(vh - 8, r.height + pad * 2);
    hole.style.top = top + 'px'; hole.style.left = left + 'px'; hole.style.width = w + 'px'; hole.style.height = h + 'px';
    card.style.width = '';
    var cw = card.offsetWidth, ch = card.offsetHeight, ct, cl, g = pad + 12;
    if (vw < 900) {
      cl = (vw - cw) / 2;
      ct = (r.bottom + g + ch < vh - 80) ? r.bottom + g : r.top - g - ch;
      if (ct < 12) {
        // no room above or below: dock the card at the bottom and highlight only the part of the element above it
        ct = vh - ch - 90;
        var hb = ct - 10; if (top + 40 < hb) hole.style.height = Math.min(h, hb - top) + 'px';
      }
    } else {
      ct = r.bottom + g; cl = Math.min(Math.max(12, r.left), vw - cw - 12);
      if (ct + ch > vh - 12) ct = r.top - g - ch;
      if (ct < 12) {
        // no room above or below: go beside the element, narrowing the card if needed
        var sr = vw - r.right - g - 12, sl = r.left - g - 12, room = Math.max(sr, sl);
        if (room >= 240) {
          cw = Math.min(340, room); card.style.width = cw + 'px'; ch = card.offsetHeight;
          cl = sr >= sl ? r.right + g : r.left - g - cw;
          ct = Math.min(vh - ch - 12, Math.max(12, r.top));
        } else { ct = vh - ch - 16; cl = vw - cw - 16; }
      }
    }
    card.style.top = Math.round(ct) + 'px'; card.style.left = Math.round(cl) + 'px';
  }
  window.MF_TOUR = startTour;
  window.MF_ASK = function (q) { open(q); };
  if (/[?&]tour=1/.test(location.search)) setTimeout(startTour, 700);
})();
document.addEventListener('click', function (e) { var b = e.target.closest('[data-start-tour]'); if (b && window.MF_TOUR) { e.preventDefault(); window.MF_TOUR(); } });
