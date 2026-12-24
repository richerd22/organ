(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };
  var norm = function (s) { return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  function readJSON(id) { try { return JSON.parse($(id).textContent); } catch (e) { return null; } }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* theme: system by default, remembered per viewer */
  var tb = $("theme-btn"), root = document.documentElement;
  function isDark() { var t = root.dataset.theme; return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }
  function label() { if (tb) tb.textContent = isDark() ? "Day game" : "Night game"; }
  if (tb) { label(); tb.addEventListener("click", function () { var n = isDark() ? "light" : "dark"; root.dataset.theme = n; store("organ-theme", n); label(); }); }

  /* reading progress */
  var pr = $("progress");
  if (pr) window.addEventListener("scroll", function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    pr.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }, { passive: true });

  /* footnotes: hover or focus shows the source title */
  all("sup.fn a").forEach(function (a) {
    var li = $("src-" + a.dataset.n); if (li) a.title = li.textContent.trim();
  });

  /* chip groups + search filter helper */
  function filter(input, chipsSel, items, attrS, attrK) {
    var q = $(input), k = "", chips = all(chipsSel);
    function go() {
      var t = norm(q ? q.value.trim() : ""), n = 0;
      items.forEach(function (el) {
        var m = (!t || norm(el.dataset[attrS] || el.textContent).indexOf(t) > -1) && (!k || el.dataset[attrK] === k);
        el.classList.toggle("hide", !m); if (m) n++;
      });
      return n;
    }
    chips.forEach(function (b) { b.addEventListener("click", function () { k = b.dataset[attrK]; chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); after(go()); }); });
    var cnt = null, after = function (n) { if (cnt) cnt.textContent = n + " of " + items.length; };
    if (q) q.addEventListener("input", function () { after(go()); });
    return function (c) { cnt = c; after(go()); };
  }
  [["or", "#organists"], ["so", "#songs"], ["or2", "#organs"]].forEach(function (t) {
    var rows = all("#" + t[0] + "-list tr");
    if (rows.length) filter(t[0] + "-q", t[1] + " .chips button", rows, "s", "k")($(t[0] + "-cnt"));
  });
  var gl = all("#gl-list li");
  if (gl.length) filter("gl-q", "#glossary .chips button", gl, "s", "x")(null);
  var tl = all("#tl-list li");
  if (tl.length) filter(null, "#timeline .chips button", tl, "s", "era")(null);

  /* the organ: additive tones like drawbars, one shared audio context */
  var board = $("board"), msg = $("msg");
  if (board && msg) {
    var ac = null, out = null, vib = null, held = {}, timers = [], last = [], calls = board.querySelector(".calls"), plates = all(".pl", board), HOME = msg.textContent;
    var tabs = all(".tab", board), keyEl = {};
    all(".keys button", board).forEach(function (k) { keyEl[k.dataset.n] = k; });
    var say = function (t) { if (msg.textContent !== t) msg.textContent = t; };
    var audio = function () {
      try {
        if (!ac) {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          out = ac.createGain(); out.gain.value = .5; var c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
          vib = ac.createOscillator(); vib.frequency.value = 6.2; vib.start();
        }
        if (ac.state === "suspended") ac.resume(); return true;
      } catch (e) { return false; }
    };
    var on = function (n, at) {
      if (held[n] || !audio()) return; at = at || ac.currentTime;
      var g = ac.createGain(), f = 261.626 * Math.pow(2, n / 12), os = [], wob = null;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.16, at + .008); g.connect(out);
      tabs.forEach(function (t) {
        if (t.getAttribute("aria-pressed") !== "true") return; var h = +t.dataset.h;
        if (!h) { wob = ac.createGain(); wob.gain.value = 7; vib.connect(wob); return; }
        var o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = f * h; v.gain.value = h === 1 ? 1 : .55; o.connect(v); v.connect(g); os.push(o);
      });
      os.forEach(function (o) { if (wob) wob.connect(o.detune); o.start(at); });
      held[n] = { g: g, os: os, wob: wob }; if (keyEl[n]) keyEl[n].classList.add("on");
      var p = plates[((n % 12) + 12) % 5]; if (p) p.classList.add("hit");
    };
    var off = function (n) {
      var h = held[n]; if (!h) return; delete held[n]; var t = ac.currentTime;
      h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, .012); h.os.forEach(function (o) { o.stop(t + .12); });
      if (h.wob) setTimeout(function () { try { vib.disconnect(h.wob); } catch (e) {} }, 200);
      if (keyEl[n]) keyEl[n].classList.remove("on"); if (!Object.keys(held).length) plates.forEach(function (p) { p.classList.remove("hit"); });
    };
    var clap = function () {
      if (!audio()) return; var len = ac.sampleRate * .09, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0), i;
      for (i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = "bandpass"; f.frequency.value = 1500; f.Q.value = .8; g.gain.value = .9; s.connect(f); f.connect(g); g.connect(out); s.start();
    };
    var stop = function () { timers.forEach(clearTimeout); timers = []; Object.keys(held).forEach(off); };
    var later = function (fn, t) { timers.push(setTimeout(fn, t)); };
    /* [semitone from C4, beats]; null rests */
    var play = function (notes, beat, done) {
      var t = 0; notes.forEach(function (x) { var d = x[1] * beat; if (x[0] !== null) { later(function () { on(x[0]); }, t); later(function () { off(x[0]); }, t + d * .86); } t += d; }); later(done, t + 60);
    };
    var eject = function () {
      stop(); last = []; board.classList.add("ejected"); say("The umpire knows that one. You're out of the game.");
      if (audio()) { var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = "square"; o.frequency.setValueAtTime(2300, t); g.gain.setValueAtTime(.12, t); g.gain.setTargetAtTime(0, t + .5, .03); var l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 38; lg.gain.value = 260; l.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(out); o.start(); l.start(); o.stop(t + .75); l.stop(t + .75); }
      var b = document.createElement("button"); b.type = "button"; b.className = "sneak"; b.textContent = "Sneak back in";
      b.addEventListener("click", function () { board.classList.remove("ejected"); b.remove(); all("button", calls).forEach(function (x) { x.hidden = false; }); say("Nobody saw. Play something else."); keyEl[0].focus({ preventScroll: true }); });
      all("button", calls).forEach(function (x) { x.hidden = true; }); calls.appendChild(b); b.style.gridColumn = "1/-1"; b.focus({ preventScroll: true });
    };
    /* by hand: any three notes going down by step, twice over, is the mice */
    var heard = function (n) {
      last.push(n); last = last.slice(-6); if (last.length < 6) return;
      var a = last, s1 = a[0] - a[1], s2 = a[1] - a[2];
      if (a[0] === a[3] && a[1] === a[4] && a[2] === a[5] && s1 === 2 && s2 === 2) later(eject, 260);
    };
    var press = function (n) { if (board.classList.contains("ejected")) return; if (timers.length) stop(); on(n); heard(n); };
    var ptr = {};
    var at = function (e) { var el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest ? el.closest(".keys button") : null; };
    var kb = board.querySelector(".keys");
    kb.addEventListener("pointerdown", function (e) { var k = e.target.closest("button"); if (!k) return; e.preventDefault(); try { kb.setPointerCapture(e.pointerId); } catch (x) {} ptr[e.pointerId] = +k.dataset.n; press(+k.dataset.n); });
    kb.addEventListener("pointermove", function (e) { if (!(e.pointerId in ptr)) return; var k = at(e), n = k ? +k.dataset.n : null; if (n !== null && n !== ptr[e.pointerId]) { off(ptr[e.pointerId]); ptr[e.pointerId] = n; press(n); } });
    ["pointerup", "pointercancel"].forEach(function (t) { kb.addEventListener(t, function (e) { if (e.pointerId in ptr) { off(ptr[e.pointerId]); delete ptr[e.pointerId]; } }); });
    /* Enter or Space on a focused key plays it; letters play from anywhere on the board */
    kb.addEventListener("click", function (e) { if (e.detail) return; var k = e.target.closest("button"); if (!k) return; var n = +k.dataset.n; press(n); later(function () { off(n); }, 300); });
    var MAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ";": 16 };
    document.addEventListener("keydown", function (e) { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return; var n = MAP[e.key.toLowerCase()]; if (n === undefined) return; var r = board.getBoundingClientRect(); if (r.bottom < 80 || r.top > window.innerHeight) return; press(n); });
    document.addEventListener("keyup", function (e) { var n = MAP[(e.key || "").toLowerCase()]; if (n !== undefined && !timers.length) off(n); });
    window.addEventListener("blur", stop);
    tabs.forEach(function (t) { t.addEventListener("click", function () { t.setAttribute("aria-pressed", t.getAttribute("aria-pressed") === "true" ? "false" : "true"); if (!tabs.some(function (x) { return +x.dataset.h && x.getAttribute("aria-pressed") === "true"; })) say("No stops on. That's a very quiet organ."); }); });
    all("button[data-p]", calls).forEach(function (b) { b.addEventListener("click", function () {
      stop(); last = []; if (!audio()) return say("This browser won't play sound."); var k = b.dataset.p;
      if (k === "mice") { say("Now playing: Three Blind Mice"); play([[4, 1], [2, 1], [0, 2], [4, 1], [2, 1], [0, 2]], 330, eject); }
      if (k === "ballgame") { say("Now playing: Take Me Out to the Ball Game (1908)"); play([[0, 2], [12, 1], [9, 1], [7, 1], [4, 1], [7, 3], [2, 3], [0, 2], [12, 1], [9, 1], [7, 1], [4, 1], [7, 5], [null, 1]], 250, function () { say("Everybody up."); }); }
      if (k === "rally") { say("Now playing: two notes, over and over, going up"); var i, seq = [], step; for (i = 0; i < 8; i++) { step = i; seq.push([step + 5, 1], [step, 1], [null, 2]); } play(seq, 210, function () { say("The crowd is into it."); }); for (i = 0; i < 8; i++) [2, 2.5, 3].forEach(function (c) { later(clap, (i * 4 + c) * 210); }); }
    }); });
    /* hovering an inning puts the chapter on the message line */
    all(".inn a", board).forEach(function (a) { var show = function () { say(a.dataset.t); }, hide = function () { if (msg.textContent === a.dataset.t) say(HOME); }; a.addEventListener("mouseenter", show); a.addEventListener("focus", show); a.addEventListener("mouseleave", hide); a.addEventListener("blur", hide); });
  }

/* quiz */
  var qd = readJSON("quiz-data"), qz = $("quiz");
  if (qd && qz) {
    var score = 0, done = 0;
    qd.forEach(function (q, i) {
      var d = document.createElement("div"); d.className = "q";
      d.innerHTML = "<p><b>" + (i + 1) + ".</b> " + q.q.replace(/</g, "&lt;") + "</p>";
      q.options.forEach(function (o, j) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = o;
        b.addEventListener("click", function () {
          if (d.dataset.done) return; d.dataset.done = 1; done++;
          if (j === q.answer) { score++; b.classList.add("right"); } else { b.classList.add("wrong"); d.querySelectorAll("button")[q.answer].classList.add("right"); }
          var w = document.createElement("p"); w.className = "why";
          w.innerHTML = q.why.replace(/</g, "&lt;") + (q.section ? ' <a href="/' + q.section + '/">Read more</a>' : "") + (done === qd.length ? " <b>Score: " + score + " of " + qd.length + ".</b>" : "");
          d.appendChild(w);
        });
        d.appendChild(b);
      });
      qz.appendChild(d);
    });
  }
})();
