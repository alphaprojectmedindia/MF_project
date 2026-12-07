/* MOHAN Foundation: page tools shared by every page.
   A small panel on the right edge: bigger / smaller text, voice search, share, bookmark,
   subscribe, sign in, and "add as a preferred source on Google".
   On phones it folds into one small tab that steps aside while you scroll.
   Also adds a microphone to the site search (and to any input marked data-voice). */
(function () {
  'use strict';
  if (window.MFT_LOADED) return; window.MFT_LOADED = true;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var root = document.documentElement;
  var isPhone = function () { return window.matchMedia('(max-width: 899.98px)').matches; };
  var store = {
    get: function (k) { try { return localStorage.getItem('mf-' + k); } catch (e) { return null; } },
    set: function (k, v) { try { if (v == null) localStorage.removeItem('mf-' + k); else localStorage.setItem('mf-' + k, v); } catch (e) {} }
  };
  var P = {
    plus: '<path fill="currentColor" d="M2 19 7 5h2l5 14h-2.3l-1.2-3.6H5.5L4.3 19H2zm4.2-5.6h3.6L8 8.1l-1.8 5.3zM17 7h2v3h3v2h-3v3h-2v-3h-3v-2h3z"/>',
    minus: '<path fill="currentColor" d="M2 19 7 5h2l5 14h-2.3l-1.2-3.6H5.5L4.3 19H2zm4.2-5.6h3.6L8 8.1l-1.8 5.3zM14 10h8v2h-8z"/>',
    mic: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7"/></g>',
    share: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7l7.4-4.2M8.3 13.3l7.4 4.2"/></g>',
    star: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    starOn: '<path fill="currentColor" d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    mail: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6l8.5 7 8.5-7"/></g>',
    user: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></g>',
    tools: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h.01M12 12h.01M19 12h.01"/></g>',
    close: '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/>',
    wa: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3.5 20.5l1.4-4.2A8.6 8.6 0 1 1 8 19.3l-4.5 1.2z"/></g>',
    fb: '<path fill="currentColor" d="M14 8h3V4h-3c-2.8 0-4 1.7-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8.5c0-.3.2-.5.5-.5z"/>',
    x: '<path fill="currentColor" d="M17.5 3h3.1l-6.8 7.8 8 10.2h-6.3l-4.9-6.4L5 21H1.9l7.3-8.3L1.5 3h6.4l4.5 5.9L17.5 3zm-1.1 16.2h1.7L6.9 4.7H5.1l11.3 14.5z"/>',
    li: '<path fill="currentColor" d="M4 9h4v12H4zM6 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM10 9h3.8v1.7h.1c.5-1 1.8-2 3.7-2 4 0 4.4 2.6 4.4 6V21h-4v-5.5c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V21h-4z"/>',
    link: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></g>'
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + P[k] + '</svg>'; };

  /* ---------- toast ---------- */
  var toast = document.createElement('div'); toast.className = 'mft-toast'; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite'); toast.hidden = true;
  document.body.appendChild(toast);
  var tT;
  function say(html, ms) { toast.innerHTML = html; toast.hidden = false; toast.classList.remove('on'); void toast.offsetWidth; toast.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { toast.classList.remove('on'); setTimeout(function () { toast.hidden = true; }, 300); }, ms || 3500); }

  /* ---------- text size (shares the site's Display setting: 0 to 3) ---------- */
  var MAXS = 3;
  function curSize() { return +(root.getAttribute('data-size') || 0); }
  function setSize(n) {
    n = Math.max(0, Math.min(MAXS, n));
    if (n) { root.setAttribute('data-size', String(n)); store.set('size', String(n)); } else { root.removeAttribute('data-size'); store.set('size', null); }
    $$('[data-mft="plus"]').forEach(function (b) { b.disabled = n >= MAXS; });
    $$('[data-mft="minus"]').forEach(function (b) { b.disabled = n <= 0; });
    say('<b>Text size:</b> ' + ['Normal', 'Large', 'Larger', 'Largest'][n], 1800);
  }

  /* ---------- voice search ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, listening = false;
  function listenInto(input, onDone) {
    if (!SR) { say('<b>Voice search</b> isn’t available in this browser. Please type instead, or try Chrome or Edge.', 4500); if (input) input.focus(); return; }
    if (listening && rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = 'en-IN'; rec.interimResults = true; rec.maxAlternatives = 1;
    var finalText = '';
    listening = true; document.body.classList.add('mft-listening');
    $$('[data-mft-mic]').forEach(function (b) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); });
    say('<span class="mft-wave"><i></i><i></i><i></i></span><b>Listening…</b> say what you are looking for', 8000);
    rec.onresult = function (e) {
      var t = ''; for (var i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) finalText = t; }
      if (input) { input.value = (finalText || t).trim(); input.dispatchEvent(new Event('input', { bubbles: true })); }
    };
    rec.onerror = function (e) {
      var msg = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Please allow the microphone for this site to use voice search.' : e.error === 'no-speech' ? 'I didn’t hear anything. Tap the microphone and try again.' : 'Voice search stopped. Please try again.';
      say(msg, 4500);
    };
    rec.onend = function () {
      listening = false; document.body.classList.remove('mft-listening');
      $$('[data-mft-mic]').forEach(function (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); });
      if (input && input.value.trim()) { toast.classList.remove('on'); if (onDone) onDone(input); }
    };
    try { rec.start(); } catch (err) { listening = false; document.body.classList.remove('mft-listening'); }
  }
  // Open the site search and listen straight away
  function voiceSearch() {
    var dlg = $('#search'), q = $('#search-q');
    if (dlg && q) { if (!dlg.open && dlg.showModal) dlg.showModal(); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); listenInto(q); }
    else { var f = $('[data-voice]'); listenInto(f); }
  }
  window.MF_VOICE = voiceSearch;
  // A microphone inside the site search box, and inside any input marked data-voice
  function addMic(input, after) {
    if (!input || input.parentNode.querySelector('.mft-mic')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mft-mic'; b.setAttribute('data-mft-mic', '');
    b.setAttribute('aria-label', 'Search by voice'); b.setAttribute('aria-pressed', 'false'); b.innerHTML = svg('mic');
    b.addEventListener('click', function (e) { e.preventDefault(); listenInto(input, after); });
    input.insertAdjacentElement('afterend', b);
  }
  addMic($('#search-q'));
  $$('[data-voice]').forEach(function (i) { addMic(i, function (inp) { var f = inp.form; if (f && f.requestSubmit) setTimeout(function () { f.requestSubmit(); }, 400); }); });

  /* ---------- share ---------- */
  var sheet = document.createElement('div'); sheet.className = 'mft-sheet'; sheet.hidden = true; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Share this page');
  document.body.appendChild(sheet);
  function shareUrl() { var u = location.href.split('#')[0]; return u.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//, 'https://www.mohanfoundation.org/'); }
  function sharePage(from) {
    var title = document.title, url = shareUrl();
    if (navigator.share && isPhone()) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
    var t = encodeURIComponent(title), u = encodeURIComponent(url);
    sheet.innerHTML = '<b>Share this page</b>' +
      '<a target="_blank" rel="noopener" href="https://wa.me/?text=' + t + '%20' + u + '">' + svg('wa') + 'WhatsApp</a>' +
      '<a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + u + '">' + svg('fb') + 'Facebook</a>' +
      '<a target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=' + u + '&text=' + t + '">' + svg('x') + 'X</a>' +
      '<a target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=' + u + '">' + svg('li') + 'LinkedIn</a>' +
      '<a href="mailto:?subject=' + t + '&body=' + u + '">' + svg('mail') + 'Email</a>' +
      '<button type="button" data-mft-copy>' + svg('link') + 'Copy link</button>';
    sheet.hidden = false;
    var r = from.getBoundingClientRect(), w = sheet.offsetWidth, h = sheet.offsetHeight;
    sheet.style.left = Math.max(8, r.left - w - 10) + 'px';
    sheet.style.top = Math.max(8, Math.min(innerHeight - h - 8, r.top - 10)) + 'px';
  }
  sheet.addEventListener('click', function (e) {
    if (!e.target.closest('[data-mft-copy]')) return;
    var done = function () { sheet.hidden = true; say('<b>Link copied.</b> Paste it anywhere to share.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(shareUrl()).then(done, done); else done();
  });

  /* ---------- bookmark / favourites (remembered on this device, plus the browser's own bookmark) ---------- */
  function favKey() { return 'fav:' + location.pathname.replace(/\/$/, '/index.html'); }
  function isFav() { return !!store.get(favKey()); }
  function paintFav() { $$('[data-mft="fav"]').forEach(function (b) { b.innerHTML = svg(isFav() ? 'starOn' : 'star') + '<span>' + (isFav() ? 'Saved to favourites' : 'Bookmark this page') + '</span>'; b.classList.toggle('on', isFav()); b.setAttribute('aria-pressed', String(isFav())); }); }
  function toggleFav() {
    if (isFav()) { store.set(favKey(), null); paintFav(); say('<b>Removed</b> from your favourites.'); return; }
    store.set(favKey(), document.title); paintFav();
    var mac = /Mac|iPhone|iPad/.test(navigator.platform);
    say('<b>Saved to favourites.</b> ' + (isPhone() ? 'To keep it on your phone, use the browser menu › Add to Home screen.' : 'Press ' + (mac ? '⌘' : 'Ctrl') + ' + D to add it to your browser bookmarks too.'), 5000);
  }

  /* ---------- subscribe ---------- */
  function subscribe() {
    if (typeof window.MF_OPEN_NEWS === 'function') { window.MF_OPEN_NEWS(); return; }
    var f = $('#fn-email') || $('footer input[type=email]');
    if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { f.focus({ preventScroll: true }); }, 500); return; }
    location.href = 'index.html#whats-new';
  }

  /* ---------- the panel ---------- */
  var side = document.createElement('aside');
  side.className = 'mft'; side.id = 'mft'; side.setAttribute('aria-label', 'Page tools');
  side.innerHTML =
    '<button type="button" class="mft-toggle" aria-expanded="false" aria-controls="mft-list" aria-label="Show page tools: text size, voice search, share and more">' + svg('tools') + '</button>' +
    '<ul id="mft-list">' +
      '<li><button type="button" data-mft="plus">' + svg('plus') + '<span>Bigger text</span></button></li>' +
      '<li><button type="button" data-mft="minus">' + svg('minus') + '<span>Smaller text</span></button></li>' +
      '<li><button type="button" data-mft="voice" data-mft-mic aria-pressed="false">' + svg('mic') + '<span>Voice search</span></button></li>' +
      '<li><button type="button" data-mft="share">' + svg('share') + '<span>Share</span></button></li>' +
      '<li><button type="button" data-mft="fav"></button></li>' +
      '<li><button type="button" data-mft="sub">' + svg('mail') + '<span>Subscribe</span></button></li>' +
      '<li><a href="signin.html" data-mft="signin">' + svg('user') + '<span>Sign in</span></a></li>' +
      '<li class="mft-g"><a href="https://www.google.com/preferences/source?q=mohanfoundation.org" target="_blank" rel="noopener"><i aria-hidden="true">G</i><span>Add MOHAN as a preferred source on Google</span></a></li>' +
    '</ul>';
  document.body.appendChild(side);
  paintFav();
  $$('[data-mft="plus"]', side)[0].disabled = curSize() >= MAXS;
  $$('[data-mft="minus"]', side)[0].disabled = curSize() <= 0;

  var tog = $('.mft-toggle', side);
  var setOpen = function (on) { side.classList.toggle('open', on); tog.setAttribute('aria-expanded', String(on)); if (!on) sheet.hidden = true; };
  tog.addEventListener('click', function () { setOpen(!side.classList.contains('open')); });
  side.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mft]'); if (!b) return;
    var k = b.getAttribute('data-mft');
    if (k === 'plus') setSize(curSize() + 1);
    else if (k === 'minus') setSize(curSize() - 1);
    else if (k === 'voice') { setOpen(false); voiceSearch(); }
    else if (k === 'share') sharePage(b);
    else if (k === 'fav') toggleFav();
    else if (k === 'sub') { setOpen(false); subscribe(); }
  });
  document.addEventListener('click', function (e) {
    if (!side.contains(e.target) && !sheet.contains(e.target)) { sheet.hidden = true; if (isPhone()) setOpen(false); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { sheet.hidden = true; setOpen(false); } });
  // Phones: tuck the tab away while scrolling, so it never sits on what you are reading
  var tuckT;
  window.addEventListener('scroll', function () {
    if (!isPhone() || side.classList.contains('open')) return;
    side.classList.add('tucked'); clearTimeout(tuckT);
    tuckT = setTimeout(function () { side.classList.remove('tucked'); }, 900);
    sheet.hidden = true;
  }, { passive: true });
  // Keep the panel's text-size buttons in step if the Display dialog changes the size
  new MutationObserver(function () {
    $$('[data-mft="plus"]', side)[0].disabled = curSize() >= MAXS;
    $$('[data-mft="minus"]', side)[0].disabled = curSize() <= 0;
  }).observe(root, { attributes: true, attributeFilter: ['data-size'] });
})();
