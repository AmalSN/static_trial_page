(function () {
  "use strict";

  var P = window.PUZZLE;
  var KEY = "wedding-puzzle-progress";
  var card = document.getElementById("card");
  var progress = document.getElementById("progress");
  var restart = document.getElementById("restart");

  // ---------- helpers ----------
  function fill(text) {
    return String(text || "")
      .replace(/\{friend\}/g, P.friend)
      .replace(/\{partner\}/g, P.partner)
      .replace(/\{me\}/g, P.me)
      .replace(/\{date\}/g, P.date);
  }

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  // ---------- lock (see lock.js) ----------
  var LOCK = window.LOCK;
  var KEYS = "wedding-puzzle-keys";
  var subtle = window.crypto && window.crypto.subtle;

  function fromHex(h) {
    var a = new Uint8Array(h.length / 2);
    for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16);
    return a;
  }
  function toHex(a) {
    return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }

  // Returns this puzzle's secret (hex) if the guess is right, else null.
  function unlock(levelIndex, guess) {
    var lv = LOCK.levels[levelIndex];
    return subtle.importKey("raw", new TextEncoder().encode(guess), "PBKDF2", false, ["deriveBits"])
      .then(function (key) {
        return subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromHex(lv.salt), iterations: LOCK.iterations }, key, 512);
      })
      .then(function (buf) {
        var bits = new Uint8Array(buf);
        var h = toHex(bits.slice(0, 32));
        for (var i = 0; i < lv.accept.length; i++) {
          if (lv.accept[i].h === h) {
            var k = fromHex(lv.accept[i].k);
            return toHex(k.map(function (b, j) { return b ^ bits[32 + j]; }));
          }
        }
        return null;
      });
  }

  function openLink(secrets) {
    var all = new Uint8Array(32 * secrets.length);
    secrets.forEach(function (s, i) { all.set(fromHex(s), i * 32); });
    return subtle.digest("SHA-256", all)
      .then(function (kb) { return subtle.importKey("raw", kb, "AES-GCM", false, ["decrypt"]); })
      .then(function (key) { return subtle.decrypt({ name: "AES-GCM", iv: fromHex(LOCK.link.iv) }, key, fromHex(LOCK.link.ct)); })
      .then(function (pt) { return new TextDecoder().decode(pt); });
  }

  function loadKeys() {
    try { return JSON.parse(localStorage.getItem(KEYS)) || []; } catch (e) { return []; }
  }
  function saveKeys(k) {
    try { localStorage.setItem(KEYS, JSON.stringify(k)); } catch (e) { /* private mode */ }
  }
  var keys = loadKeys();

  function load() {
    try { return parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) { return 0; }
  }
  function save(step) {
    try { localStorage.setItem(KEY, String(step)); } catch (e) { /* private mode */ }
  }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function show(nodes) {
    card.classList.remove("enter");
    card.innerHTML = "";
    nodes.forEach(function (n) { card.appendChild(n); });
    void card.offsetWidth; // restart animation
    card.classList.add("enter");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function drawProgress(step) {
    progress.innerHTML = "";
    if (step === 0) return;
    P.levels.forEach(function (_, i) {
      var li = el("li");
      var lvl = i + 1;
      if (lvl < step) li.className = "done";
      else if (lvl === step) li.className = "now";
      if (step > P.levels.length) li.className = "done";
      li.setAttribute("aria-label", "Puzzle " + lvl + (lvl < step ? " solved" : ""));
      progress.appendChild(li);
    });
  }

  // step 0 = intro, 1..n = levels, n+1 = finale
  function go(step) {
    if (step === 0) keys = [];
    for (var i = 0; i < step - 1 && i < P.levels.length; i++) {
      if (!keys[i]) { step = i + 1; break; }
    }
    keys.length = Math.max(0, Math.min(keys.length, step - 1));
    saveKeys(keys);
    save(step);
    drawProgress(step);
    restart.hidden = step === 0;
    if (step === 0) return intro();
    if (step > P.levels.length) return finale();
    level(step);
  }

  // ---------- screens ----------
  function intro() {
    var btn = el("button", "btn", fill(P.intro.button));
    btn.type = "button";
    btn.onclick = function () { go(1); };
    document.title = fill(P.intro.title);
    show([
      el("p", "kicker", fill(P.intro.kicker)),
      el("h1", null, fill(P.intro.title)),
      el("p", "date", fill(P.date)),
      el("p", "prompt", fill(P.intro.message)),
      btn
    ]);
  }

  function level(step) {
    var L = P.levels[step - 1];
    var nodes = [
      el("p", "kicker", "Puzzle " + step + " of " + P.levels.length),
      el("h1", null, fill(L.title))
    ];
    if (L.image) {
      var img = el("img", "clue-img");
      img.src = L.image;
      img.alt = "Photo clue";
      nodes.push(img);
    }
    nodes.push(el("p", "prompt", fill(L.prompt)));

    var form = el("form");
    form.setAttribute("autocomplete", "off");
    var input = el("input");
    input.type = "text";
    input.placeholder = "Your answer";
    input.setAttribute("aria-label", "Your answer");
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("spellcheck", "false");
    var submit = el("button", "btn", "Check");
    submit.type = "submit";
    var feedback = el("p", "feedback");
    feedback.setAttribute("role", "status");
    form.appendChild(input);
    form.appendChild(submit);
    form.appendChild(feedback);
    nodes.push(form);

    var hintWrap = el("div");
    if (L.hint) {
      var hintBtn = el("button", "linkish", "I need a hint");
      hintBtn.type = "button";
      hintBtn.onclick = function () {
        hintWrap.innerHTML = "";
        hintWrap.appendChild(el("p", "hint", fill(L.hint)));
      };
      hintWrap.appendChild(hintBtn);
    }
    nodes.push(hintWrap);

    var solved = false;
    var busy = false;

    form.onsubmit = function (e) {
      e.preventDefault();
      if (solved || busy) return;
      var guess = norm(input.value);
      if (!guess) { input.focus(); return; }

      busy = true;
      submit.disabled = true;
      submit.textContent = "Checking\u2026";
      unlock(step - 1, guess).then(function (secret) {
        busy = false;
        submit.disabled = false;
        submit.textContent = "Check";
        verdict(secret);
      }, function () {
        busy = false;
        submit.disabled = false;
        submit.textContent = "Check";
        feedback.className = "feedback";
        feedback.textContent = "This browser can't check answers. Try opening the link in Chrome or Safari.";
      });
    };

    function verdict(secret) {
      if (secret) {
        keys[step - 1] = secret;
        saveKeys(keys);
        solved = true;
        input.classList.remove("shake");
        input.disabled = true;
        submit.disabled = true;
        feedback.className = "feedback good";
        feedback.innerHTML = fill(L.success || "Correct!");
        burst(40);
        setTimeout(function () { go(step + 1); }, 1700);
      } else {
        var w = P.wrong || ["Try again."];
        feedback.className = "feedback";
        feedback.innerHTML = fill(w[Math.floor(Math.random() * w.length)]);
        input.classList.remove("shake");
        void input.offsetWidth;
        input.classList.add("shake");
        input.select();
      }
    }

    show(nodes);
    setTimeout(function () { input.focus({ preventScroll: true }); }, 400);
  }

  function finale() {
    var F = P.finale;
    document.title = fill(F.title);
    var nodes = [
      el("p", "kicker", fill(F.kicker)),
      el("h1", null, fill(F.title)),
      el("p", "prompt", fill(F.message))
    ];
    var a = el("a", "btn gold", fill(F.button) + " &rarr;");
    a.target = "_blank";
    a.rel = "noopener";
    a.style.visibility = "hidden";
    nodes.push(a);
    var box = el("div", "qr-box");
    nodes.push(box);
    show(nodes);
    celebrate();

    openLink(keys.slice(0, P.levels.length)).then(function (link) {
      a.href = link;
      a.style.visibility = "";
      var qrCanvas = makeQr(link, 168);
      if (qrCanvas) {
        box.appendChild(qrCanvas);
        box.appendChild(el("p", "qr-note", fill(F.qrNote)));
      }
    }, function () {
      box.appendChild(el("p", "qr-note", "Something went wrong unlocking the gift. Tap \u201cStart over\u201d below and solve the puzzles again."));
    });
  }

  // ---------- QR ----------
  function makeQr(text, px) {
    if (typeof window.qrcode !== "function" || !text) return null;
    try {
      var qr = window.qrcode(0, "M");
      qr.addData(text);
      qr.make();
      var n = qr.getModuleCount(), margin = 2, total = n + margin * 2;
      var scale = Math.max(1, Math.floor((px * 2) / total));
      var c = document.createElement("canvas");
      c.width = c.height = total * scale;
      var g = c.getContext("2d");
      g.fillStyle = "#fffdf9";
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = "#2c2521";
      for (var r = 0; r < n; r++)
        for (var col = 0; col < n; col++)
          if (qr.isDark(r, col)) g.fillRect((col + margin) * scale, (r + margin) * scale, scale, scale);
      c.setAttribute("role", "img");
      c.setAttribute("aria-label", "QR code for your gift");
      return c;
    } catch (e) { return null; }
  }

  // ---------- confetti ----------
  var cv = document.getElementById("confetti");
  var ctx = cv.getContext("2d");
  var bits = [];
  var running = false;
  var COLORS = ["#a8844f", "#d9c19a", "#c98b86", "#efd9d4", "#2c2521", "#ffffff"];
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    var d = window.devicePixelRatio || 1;
    cv.width = innerWidth * d;
    cv.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener("resize", resize);
  resize();

  function burst(count, fromTop) {
    if (reduce) return;
    for (var i = 0; i < count; i++) {
      bits.push({
        x: fromTop ? Math.random() * innerWidth : innerWidth / 2 + (Math.random() - .5) * 80,
        y: fromTop ? -20 - Math.random() * innerHeight * .5 : innerHeight * .55,
        vx: fromTop ? (Math.random() - .5) * 2 : (Math.random() - .5) * 9,
        vy: fromTop ? 1 + Math.random() * 2 : -6 - Math.random() * 7,
        w: 5 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        a: Math.random() * Math.PI,
        va: (Math.random() - .5) * .3,
        c: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    if (!running) { running = true; requestAnimationFrame(tick); }
  }

  function tick() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    bits = bits.filter(function (b) { return b.y < innerHeight + 40; });
    bits.forEach(function (b) {
      b.vy += .18; b.vx *= .99; b.vy = Math.min(b.vy, 4.5);
      b.x += b.vx + Math.sin(b.a) * .6; b.y += b.vy; b.a += b.va;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.a);
      ctx.scale(1, Math.cos(b.a * 2));
      ctx.fillStyle = b.c;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.restore();
    });
    if (bits.length) requestAnimationFrame(tick);
    else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  function celebrate() {
    burst(120, true);
    setTimeout(function () { burst(80, true); }, 900);
    setTimeout(function () { burst(60, true); }, 1900);
  }

  // ---------- start ----------
  restart.onclick = function () {
    if (confirm("Start the puzzles again from the beginning?")) go(0);
  };

  var start = load();
  if (/[?&]reset\b/.test(location.search)) start = 0;
  if (start < 0 || start > P.levels.length + 1) start = 0;
  go(start);
})();
