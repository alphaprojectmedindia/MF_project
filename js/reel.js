/* Ambassador film player (ported from the original ambassador page) */
    (function () {
        'use strict';
        var P = document.getElementById('reel-player');
        if (!P) return;
        var q = function (s) { return P.querySelector(s); };
        var qa = function (s) { return Array.prototype.slice.call(P.querySelectorAll(s)); };
        var M = 'https://www.mohanfoundation.org/', A = M + 'images/activity_slideshow/';

        /* ------------------------------------------------------------------
           SCENES. Edit this list to change the film.
           img   = a photo URL (use your own files for best results)
           video = optional .mp4 URL: plays muted, looping, behind the caption
           cap   = the caption AND the spoken line
           dur   = seconds at 1x speed
           ------------------------------------------------------------------ */
        var SC = [
            { title: 'Be the Change.', sub: 'Save a Life.', where: 'MOHAN Foundation', cap: 'One conversation can change a life.', g: ['#0E2A47', '#1F5C99'], icon: 'fa-heart', dur: 5 },
            { img: A + '12615-G1.jpg', where: 'Goa', cap: 'It starts with an information desk at a blood donation camp.', g: ['#1F5C99', '#0E2A47'], icon: 'fa-hand-holding-heart', dur: 6 },
            { img: A + '12260-G1.jpg', where: 'Goa', cap: 'Ambassadors take the message into schools and colleges.', g: ['#F2C14E', '#b45309'], icon: 'fa-school', dur: 6 },
            { img: A + '12553-KA3.jpg', where: 'Karaikal', cap: 'To care homes, where families listen closely.', g: ['#0E2A47', '#17487A'], icon: 'fa-people-roof', dur: 5.5 },
            { img: A + '12296-T4.jpeg', where: 'Tripura', cap: 'To villages and communities that have never heard it before.', g: ['#1F5C99', '#0E2A47'], icon: 'fa-people-group', dur: 6 },
            { img: A + '12583-1.jpg', where: 'Nagpur', cap: 'Even a Yoga Day can carry a life-saving message.', g: ['#F2C14E', '#d97706'], icon: 'fa-spa', dur: 5.5 },
            { img: A + '12284-GG1.jpg', where: 'Goa', cap: 'One pledge drive turns a birthday into many pledges.', g: ['#0E2A47', '#1F5C99'], icon: 'fa-file-signature', dur: 5.5 },
            { img: A + '12440-2.jpeg', where: 'Mumbai', cap: 'Workplaces learn the facts, and the myths fall away.', g: ['#17487A', '#0E2A47'], icon: 'fa-building', dur: 5.5 },
            { title: 'Be the next ambassador.', sub: '100% online. Certificate. Start today.', where: 'Your turn', cap: 'No medical degree needed. Just the will to show up.', g: ['#17487A', '#1F5C99'], icon: 'fa-star', dur: 8, cta: true }
        ];
        var KB = [
            { s0: 1.02, s1: 1.15, x0: 0, x1: -2.2, y0: 0, y1: -1.4 },
            { s0: 1.15, s1: 1.03, x0: 2, x1: 0, y0: 1, y1: 0 },
            { s0: 1.05, s1: 1.14, x0: -2, x1: 2, y0: 1.4, y1: -1 },
            { s0: 1.13, s1: 1.04, x0: 0, x1: 2.4, y0: -1.4, y1: 1 }
        ];

        var SVG = {
            play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
            pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
            on: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 10v4h4l5 4V6L7 10H3zm13.5 2a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
            off: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 10v4h4l5 4V6L7 10H3zm13.6 2 2.4-2.4-1.4-1.4-2.4 2.4-2.4-2.4-1.4 1.4 2.4 2.4-2.4 2.4 1.4 1.4 2.4-2.4 2.4 2.4 1.4-1.4z"/></svg>',
            full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
            exit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'
        };

        /* ---------------- state ---------------- */
        var idx = 0, tIn = 0, playing = false, userPaused = false, speed = 1, raf = 0, last = 0;
        var capsOn = true, audioOn = false, voiceOn = true, musicOn = true, grainOn = true, hand = false;
        var zoom = 1, px = 0, py = 0, front = 1, token = 0, litCount = -1, idleT = 0;
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var total = SC.reduce(function (a, s) { return a + s.dur; }, 0);

        var stage = q('#rp-stage');
        var layers = qa('.rp-layer').map(function (el) { return { el: el, inner: el.querySelector('.rp-inner'), fb: el.querySelector('.rp-fb'), art: el.querySelector('.rp-art'), vid: el.querySelector('.rp-vid'), tok: 0 }; });
        var segsEl = q('#rp-segs'), capEl = q('#rp-cap'), capLine = capEl.querySelector('.line');
        var titleEl = q('#rp-title'), chip = q('#rp-chip'), spChip = q('#rp-speedchip'), timeEl = q('#rp-time');
        var sheet = q('#rp-sheet');

        /* film grain texture (generated, no file needed) */
        var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .6 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";
        q('#rp-grain').style.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';

        /* segments */
        segsEl.innerHTML = SC.map(function (s, i) { return '<button class="rp-seg" type="button" aria-label="Scene ' + (i + 1) + '" data-i="' + i + '"><i></i></button>'; }).join('');
        var fills = qa('.rp-seg i');
        segsEl.addEventListener('click', function (e) { var b = e.target.closest('.rp-seg'); if (b) { show(+b.dataset.i); } });

        /* ---------------- helpers ---------------- */
        function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
        function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
        function setBtn(id, html) { q(id).innerHTML = html; }

        function fillLayer(L, sc) {
            var t = ++L.tok;
            L.fb.style.background = 'linear-gradient(135deg,' + sc.g[0] + ',' + sc.g[1] + ')';
            L.fb.innerHTML = (window.MF_ICONS && window.MF_ICONS[sc.icon]) || '';
            L.art.classList.remove('ok');
            L.art.style.backgroundImage = 'none';
            if (L.vid) { L.vid.style.display = 'none'; try { L.vid.pause(); } catch (e) {} L.vid.removeAttribute('src'); }
            if (sc.video && L.vid) {
                L.vid.src = sc.video; L.vid.style.display = 'block';
                var pr = L.vid.play(); if (pr && pr.catch) pr.catch(function () {});
            } else if (sc.img) {
                var im = new Image();
                im.onload = function () { if (L.tok === t) { L.art.style.backgroundImage = 'url("' + sc.img + '")'; L.art.classList.add('ok'); } };
                im.src = sc.img;
            }
        }
        function preload(i) { var s = SC[(i + 1) % SC.length]; if (s && s.img) { var im = new Image(); im.src = s.img; } }

        function buildCaption(sc) {
            capLine.innerHTML = sc.cap.split(' ').map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
            litCount = -1;
        }
        function updateCaption(p) {
            var ws = capLine.children, n = ws.length, lit = Math.ceil(n * clamp(p / 0.72, 0, 1));
            if (lit === litCount) return; litCount = lit;
            for (var i = 0; i < n; i++) ws[i].classList.toggle('lit', i < lit);
        }

        /* ---------------- scene change ---------------- */
        var TRANS = ['fade', 'slide', 'iris', 'zoom', 'wipe', 'diag', 'slide', 'iris', 'zoom'];
        var leak = q('#rp-leak'), loc = q('#rp-loc'), firstShow = true;
        function show(i, silent) {
            idx = (i + SC.length) % SC.length; tIn = 0;
            var sc = SC[idx], nf = front ^ 1, N = layers[nf], O = layers[front];
            var tr = firstShow || reduce ? 'fade' : (sc.tr || TRANS[idx % TRANS.length]);
            fillLayer(N, sc);
            clearTimeout(O.offT); clearTimeout(N.offT);
            N.el.classList.remove('off', 'on'); N.el.setAttribute('data-tr', tr); void N.el.offsetWidth; N.el.classList.add('on');
            O.el.classList.remove('on'); O.el.setAttribute('data-tr', tr); O.el.classList.add('off');
            O.offT = setTimeout(function () { O.el.classList.remove('off'); }, 1400);
            front = nf;
            if (leak && !reduce && !firstShow) { leak.classList.remove('go'); void leak.offsetWidth; leak.classList.add('go'); }
            buildCaption(sc);
            var tt = titleEl, h = tt.querySelector('h3'), p = tt.querySelector('p'), c = tt.querySelector('.rp-cta');
            if (sc.title) {
                var n = 0;
                h.innerHTML = sc.title.split(' ').map(function (w) { return '<span class="tw">' + w.split('').map(function (ch) { return '<span class="tc" style="--i:' + (n++) + '">' + ch + '</span>'; }).join('') + '</span>'; }).join(' ');
                h.setAttribute('aria-label', sc.title);
                p.textContent = sc.sub; p.style.setProperty('--d', (n * 0.035 + .25) + 's');
                c.style.display = sc.cta ? 'inline-flex' : 'none'; tt.classList.remove('show'); void tt.offsetWidth; tt.classList.add('show');
            }
            else { tt.classList.remove('show'); }
            if (loc) {
                loc.classList.remove('show');
                if (!sc.title) { loc.querySelector('b').textContent = sc.where; loc.querySelector('small').textContent = 'Scene ' + String(idx + 1).padStart(2, '0'); void loc.offsetWidth; loc.classList.add('show'); }
            }
            firstShow = false;
            chip.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(SC.length).padStart(2, '0');
            chord(idx); preload(idx);
            if (!silent) speak(sc.cap);
            render();
        }
        function next() { show(idx + 1); }
        function prev() { show(tIn > 2 ? idx : idx - 1); }

        /* ---------------- render ---------------- */
        function render() {
            var sc = SC[idx], p = clamp(tIn / sc.dur, 0, 1), k = KB[idx % KB.length], L = layers[front];
            var s = k.s0 + (k.s1 - k.s0) * p, x = k.x0 + (k.x1 - k.x0) * p, y = k.y0 + (k.y1 - k.y0) * p, r = 0;
            if (hand) { var t = performance.now() / 1000; x += Math.sin(t * 1.7) * .22 + Math.sin(t * 3.1) * .1; y += Math.cos(t * 1.3) * .2 + Math.sin(t * 2.7) * .08; r = Math.sin(t * .9) * .18; }
            L.inner.style.transform = 'translate3d(' + x + '%,' + y + '%,0) scale(' + s + ') rotate(' + r + 'deg)';
            for (var i = 0; i < fills.length; i++) fills[i].style.transform = 'scaleX(' + (i < idx ? 1 : i === idx ? p : 0) + ')';
            var elapsed = 0; for (var j = 0; j < idx; j++) elapsed += SC[j].dur; elapsed += tIn;
            timeEl.textContent = fmt(elapsed) + ' / ' + fmt(total);
            updateCaption(p);
        }

        function tick(ts) {
            if (!playing) return;
            if (!last) last = ts;
            var dt = Math.min(.1, (ts - last) / 1000); last = ts;
            tIn += dt * speed;
            if (tIn >= SC[idx].dur) { next(); } else { render(); }
            raf = requestAnimationFrame(tick);
        }
        function play(fromUser) {
            if (playing) return;
            playing = true; if (fromUser) userPaused = false;
            P.classList.remove('rp-paused'); last = 0;
            setBtn('#rp-play', SVG.pause); q('#rp-play').setAttribute('aria-label', 'Pause');
            var v = layers[front].vid; if (v && v.src) { try { v.play(); } catch (e) {} }
            syncAudio(); if (tIn < 1) speak(SC[idx].cap);
            cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); bumpUI();
        }
        function pause(fromUser) {
            if (fromUser) userPaused = true;
            if (!playing) return;
            playing = false; cancelAnimationFrame(raf);
            P.classList.add('rp-paused'); P.classList.remove('rp-idle');
            setBtn('#rp-play', SVG.play); q('#rp-play').setAttribute('aria-label', 'Play');
            var v = layers[front].vid; if (v && v.src) { try { v.pause(); } catch (e) {} }
            syncAudio(); render();
        }
        function toggle() { playing ? pause(true) : play(true); }

        /* ---------------- audio: narration + generated music ----------------
           Narration: a calm, neutral Indian-English voice, spoken phrase by phrase with a
           gentle rise-and-settle so it sounds like a person, not a robot.
           Music: a tanpura-style drone (Pa, Sa', Sa', Sa) with a soft bansuri-like melody
           in raag Bhupali (Sa Re Ga Pa Dha). All generated in the browser, no files. */
        var ac, master, voices = [], musicTimer = 0, nextPluck = 0, pluckStep = 0, verb;
        var VOICE_PREF = [/Neerja/i, /Prabhat/i, /Heera/i, /Veena/i, /Isha/i, /Rishi/i, /Ravi/i, /Google.*India/i];
        function loadVoices() { if ('speechSynthesis' in window) voices = window.speechSynthesis.getVoices() || []; }
        loadVoices(); if ('speechSynthesis' in window) window.speechSynthesis.onvoiceschanged = loadVoices;
        function pickVoice() {
            var inV = voices.filter(function (x) { return /en[-_]IN/i.test(x.lang); });
            for (var i = 0; i < VOICE_PREF.length; i++) { var m = inV.filter(function (x) { return VOICE_PREF[i].test(x.name); })[0]; if (m) return m; }
            return inV[0] || voices.filter(function (x) { return /en[-_]GB/i.test(x.lang); })[0] || voices.filter(function (x) { return /^en/i.test(x.lang); })[0];
        }
        function speak(text) {
            if (!('speechSynthesis' in window)) return;
            try {
                window.speechSynthesis.cancel();
                if (!(audioOn && voiceOn && playing)) return;
                var v = pickVoice();
                var parts = text.match(/[^,.;:!?]+[,.;:!?]*/g) || [text];
                parts.forEach(function (ph, i) {
                    var u = new SpeechSynthesisUtterance(ph.trim());
                    var lastP = i === parts.length - 1;
                    u.rate = clamp(speed * .9, .6, 1.8);
                    u.pitch = lastP ? .96 : 1.04;      /* lift on the clause, settle at the end */
                    u.volume = .95;
                    if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'en-IN'; }
                    window.speechSynthesis.speak(u);
                });
            } catch (e) {}
        }
        function ensureAudio() {
            if (ac) return true;
            var C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
            ac = new C(); master = ac.createGain(); master.gain.value = 0;
            var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200;
            var comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3;
            master.connect(lp); lp.connect(comp); comp.connect(ac.destination);
            /* small hall: generated impulse response */
            try {
                verb = ac.createConvolver(); var len = ac.sampleRate * 2.6, buf = ac.createBuffer(2, len, ac.sampleRate);
                for (var ch = 0; ch < 2; ch++) { var d = buf.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
                verb.buffer = buf; var wet = ac.createGain(); wet.gain.value = .32; lp.connect(verb); verb.connect(wet); wet.connect(comp);
            } catch (e) {}
            return true;
        }
        var SA = 138.59; /* C#, a common tanpura tonic */
        var DEG = { 'D.': 5 / 6, 'P.': 3 / 4, S: 1, R: 9 / 8, G: 5 / 4, P: 3 / 2, D: 5 / 3, "S'": 2, "R'": 9 / 4 };
        var PHRASES = [
            [['G', 2], ['R', 1], ['S', 2], ['D.', 1], ['S', 3]],
            [['S', 1], ['R', 1], ['G', 2], ['P', 1], ['G', 1], ['R', 1], ['S', 3]],
            [['P', 1], ['D', 1], ["S'", 2], ['D', 1], ['P', 1], ['G', 3]],
            [['G', 1], ['P', 1], ['D', 2], ['P', 1], ['G', 1], ['R', 1], ['G', 3]],
            [["S'", 2], ['D', 1], ['P', 1], ['G', 2], ['R', 1], ['S', 3]],
            [['D.', 1], ['S', 1], ['R', 1], ['G', 2], ['R', 1], ['S', 3]]
        ];
        function pluck(f, t, g) {
            var o = ac.createOscillator(), o2 = ac.createOscillator(), bp = ac.createBiquadFilter(), e = ac.createGain();
            o.type = 'sawtooth'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; o2.detune.value = 3;
            bp.type = 'bandpass'; bp.Q.value = .9; bp.frequency.setValueAtTime(f * 9, t); bp.frequency.exponentialRampToValueAtTime(f * 3, t + 2.6); /* the jawari shimmer */
            e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + .02); e.gain.exponentialRampToValueAtTime(0.0001, t + 4.2);
            o.connect(bp); o2.connect(bp); bp.connect(e); e.connect(master);
            o.start(t); o2.start(t); o.stop(t + 4.3); o2.stop(t + 4.3);
        }
        function flute(f, t, dur, from) {
            var o = ac.createOscillator(), o2 = ac.createOscillator(), e = ac.createGain(), g2 = ac.createGain();
            var vib = ac.createOscillator(), vg = ac.createGain();
            o.type = 'sine'; o2.type = 'triangle';
            if (from) { o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(f, t + .14); } else o.frequency.setValueAtTime(f, t); /* meend */
            o2.frequency.value = f * 2; g2.gain.value = .07;
            vib.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .007, t + dur * .7);
            vib.connect(vg); vg.connect(o.frequency);
            e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(.075, t + .09); e.gain.setValueAtTime(.07, t + Math.max(.1, dur - .2)); e.gain.exponentialRampToValueAtTime(0.0001, t + dur + .25);
            o.connect(e); o2.connect(g2); g2.connect(e); e.connect(master);
            /* breath */
            var nb = ac.createBuffer(1, ac.sampleRate * .25, ac.sampleRate), nd = nb.getChannelData(0); for (var i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
            var ns = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(); ns.buffer = nb; nf.type = 'bandpass'; nf.frequency.value = f * 3; nf.Q.value = 1.2;
            ng.gain.setValueAtTime(.025, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + .22); ns.connect(nf); nf.connect(ng); ng.connect(master); ns.start(t);
            [o, o2, vib].forEach(function (x) { x.start(t); x.stop(t + dur + .35); });
        }
        function chord(i) {
            if (!ac || !(audioOn && musicOn && playing)) return;
            var ph = PHRASES[i % PHRASES.length], beat = .42 / Math.max(.5, speed), t = ac.currentTime + .5, prev = 0;
            ph.forEach(function (n) { var f = SA * 2 * DEG[n[0]], d = n[1] * beat; flute(f, t, d * .95, prev); prev = f; t += d; });
        }
        function drone() {
            var TANP = [3 / 4, 2, 2, 1], gap = 1.05 / Math.max(.5, Math.min(speed, 1.5));
            if (nextPluck < ac.currentTime) nextPluck = ac.currentTime + .05;
            while (nextPluck < ac.currentTime + .35) { pluck(SA * TANP[pluckStep % 4], nextPluck, pluckStep % 4 === 3 ? .07 : .05); pluckStep++; nextPluck += gap; }
        }
        function syncAudio() {
            var wantMusic = audioOn && musicOn && playing;
            if (wantMusic) {
                if (!ensureAudio()) return; try { ac.resume(); } catch (e) {}
                master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(.5, ac.currentTime, .8);
                if (!musicTimer) { drone(); musicTimer = setInterval(drone, 120); chord(idx); }
            } else {
                if (ac) master.gain.setTargetAtTime(0, ac.currentTime, .25);
                if (musicTimer) { clearInterval(musicTimer); musicTimer = 0; }
            }
            if (!(audioOn && voiceOn && playing) && 'speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
        }
        function setAudio(on) {
            audioOn = on; q('#rp-hint').classList.add('gone');
            setBtn('#rp-snd', on ? SVG.on : SVG.off); q('#rp-snd').classList.toggle('act', on); q('#rp-snd').setAttribute('aria-pressed', String(on));
            syncAudio(); if (on && playing) speak(SC[idx].cap);
        }

        /* ---------------- zoom & pan ---------------- */
        function applyStage() {
            var w = P.clientWidth, h = P.clientHeight, mx = (zoom - 1) * w / 2, my = (zoom - 1) * h / 2;
            px = clamp(px, -mx, mx); py = clamp(py, -my, my);
            stage.style.transform = 'translate(' + px + 'px,' + py + 'px) scale(' + zoom + ')';
            stage.classList.toggle('rp-zoomed', zoom > 1.01);
            q('#rp-zoom').value = zoom; q('#rp-zoomv').textContent = zoom.toFixed(1) + 'x';
        }
        function setZoom(z) { zoom = clamp(z, 1, 3); if (zoom === 1) { px = 0; py = 0; } applyStage(); }

        var pts = {}, nPts = 0, d0 = 0, z0 = 1, moved = false, sx = 0, sy = 0, lastTap = 0, tapT = 0, wasIdle = false;
        function dist() { var k = Object.keys(pts); var a = pts[k[0]], b = pts[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y); }
        stage.addEventListener('pointerdown', function (e) {
            wasIdle = P.classList.contains('rp-idle'); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; nPts = Object.keys(pts).length; moved = false; sx = e.clientX; sy = e.clientY;
            try { stage.setPointerCapture(e.pointerId); } catch (x) {}
            if (nPts === 2) { d0 = dist(); z0 = zoom; }
            bumpUI();
        });
        stage.addEventListener('pointermove', function (e) {
            var p = pts[e.pointerId]; if (!p) return;
            var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
            if (nPts === 2) { zoom = clamp(z0 * dist() / d0, 1, 3); moved = true; applyStage(); }
            else if (zoom > 1.01) { px += dx; py += dy; if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 6) moved = true; applyStage(); }
            else if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) { moved = true; }
        });
        function endPtr(e) {
            if (!pts[e.pointerId]) return;
            var dx = e.clientX - sx, dy = e.clientY - sy, was = nPts;
            delete pts[e.pointerId]; nPts = Object.keys(pts).length;
            if (was === 1 && e.type === 'pointerup') {
                if (zoom <= 1.01 && Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) { dx < 0 ? next() : prev(); return; }
                if (!moved && wasIdle) { wasIdle = false; return; }
                if (!moved) {
                    var now = Date.now();
                    if (now - lastTap < 300) { clearTimeout(tapT); setZoom(zoom > 1.01 ? 1 : 2); lastTap = 0; }
                    else { lastTap = now; tapT = setTimeout(toggle, 260); }
                }
            }
        }
        stage.addEventListener('pointerup', endPtr); stage.addEventListener('pointercancel', endPtr);
        stage.addEventListener('wheel', function (e) { if (e.ctrlKey || e.altKey || zoom > 1.01) { e.preventDefault(); setZoom(zoom - e.deltaY * .002); } }, { passive: false });

        /* ---------------- UI wiring ---------------- */
        function bumpUI() {
            P.classList.remove('rp-idle'); clearTimeout(idleT);
            if (playing && !sheet.classList.contains('open')) idleT = setTimeout(function () { P.classList.add('rp-idle'); }, 2800);
        }
        ['pointermove', 'pointerdown', 'keydown', 'focusin'].forEach(function (ev) { P.addEventListener(ev, bumpUI, { passive: true }); });

        function setLook(v) { P.setAttribute('data-look', v); qa('[data-group=look] .c').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); }); }
        function setSpeed(v) {
            speed = +v; qa('[data-group=speed] .c').forEach(function (b) { b.classList.toggle('on', +b.dataset.v === speed); });
            spChip.textContent = speed + 'x'; spChip.classList.toggle('on', speed !== 1);
            if (playing) speak(SC[idx].cap);
        }
        function setTog(t, on) {
            if (t === 'grain') { grainOn = on; P.classList.toggle('rp-on-grain', on); }
            if (t === 'hand') { hand = on; render(); }
            if (t === 'voice') { voiceOn = on; syncAudio(); if (on && playing) speak(SC[idx].cap); }
            if (t === 'music') { musicOn = on; syncAudio(); }
            qa('[data-group=tog] .c').forEach(function (b) { if (b.dataset.t === t) b.classList.toggle('on', on); });
        }
        function setCaps(on) { capsOn = on; capEl.classList.toggle('off', !on); q('#rp-cc').classList.toggle('act', on); q('#rp-cc').setAttribute('aria-pressed', String(on)); }

        function isFull() { return !!(document.fullscreenElement === P || document.webkitFullscreenElement === P || P.classList.contains('rp-full')); }
        function syncFullIcon() { setBtn('#rp-full', isFull() ? SVG.exit : SVG.full); applyStage(); }
        function toggleFull() {
            if (isFull()) {
                if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
                else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
                P.classList.remove('rp-full'); document.documentElement.style.overflow = '';
            } else if (P.requestFullscreen) {
                P.requestFullscreen().catch(function () { P.classList.add('rp-full'); document.documentElement.style.overflow = 'hidden'; syncFullIcon(); });
            } else if (P.webkitRequestFullscreen) { P.webkitRequestFullscreen(); }
            else { P.classList.add('rp-full'); document.documentElement.style.overflow = 'hidden'; }
            syncFullIcon();
        }
        document.addEventListener('fullscreenchange', syncFullIcon); document.addEventListener('webkitfullscreenchange', syncFullIcon);
        window.addEventListener('resize', applyStage);

        q('#rp-play').addEventListener('click', toggle);
        q('#rp-big').addEventListener('click', function () { play(true); });
        q('#rp-prev').addEventListener('click', prev);
        q('#rp-next').addEventListener('click', next);
        q('#rp-cc').addEventListener('click', function () { setCaps(!capsOn); });
        q('#rp-snd').addEventListener('click', function () { setAudio(!audioOn); });
        q('#rp-hint').addEventListener('click', function () { setAudio(true); });
        q('#rp-full').addEventListener('click', toggleFull);
        q('#rp-set').addEventListener('click', function () { sheet.classList.toggle('open'); q('#rp-set').classList.toggle('act', sheet.classList.contains('open')); bumpUI(); });
        q('#rp-done').addEventListener('click', function () { sheet.classList.remove('open'); q('#rp-set').classList.remove('act'); bumpUI(); });
        q('#rp-zoom').addEventListener('input', function (e) { setZoom(+e.target.value); });
        sheet.addEventListener('click', function (e) {
            var b = e.target.closest('.c'); if (!b) return;
            var g = b.parentNode.getAttribute('data-group');
            if (g === 'speed') setSpeed(b.dataset.v);
            else if (g === 'look') setLook(b.dataset.v);
            else if (g === 'tog') setTog(b.dataset.t, !b.classList.contains('on'));
        });

        P.addEventListener('keydown', function (e) {
            if (e.target.closest && e.target.closest('input')) return;
            var k = e.key;
            if (k === ' ' || k === 'k') { if (e.target === P) { e.preventDefault(); toggle(); } }
            else if (k === 'ArrowRight') { e.preventDefault(); next(); }
            else if (k === 'ArrowLeft') { e.preventDefault(); prev(); }
            else if (k === 'c' || k === 'C') setCaps(!capsOn);
            else if (k === 'm' || k === 'M') setAudio(!audioOn);
            else if (k === 'f' || k === 'F') toggleFull();
            else if (k === '+' || k === '=') setZoom(zoom + .25);
            else if (k === '-') setZoom(zoom - .25);
            else if (k === 'Escape' && P.classList.contains('rp-full')) toggleFull();
        });

        /* play only while on screen and the tab is visible */
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (en) {
                en.forEach(function (x) { document.body.classList.toggle('reel-view', x.isIntersecting && x.intersectionRatio >= .3); if (x.isIntersecting && x.intersectionRatio >= .5) { if (!userPaused && !reduce) play(false); } else if (!isFull()) { pause(false); } });
            }, { threshold: [0, .5, .75] }).observe(P);
        }
        document.addEventListener('visibilitychange', function () { if (document.hidden) pause(false); });

        /* init */
        setBtn('#rp-play', SVG.play); setBtn('#rp-snd', SVG.off); setBtn('#rp-full', SVG.full);
        show(0, true); applyStage();
    })();