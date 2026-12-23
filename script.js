{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- project covers wake up when they scroll into view ---------- */
  document.documentElement.classList.add("js");
  {
    const eye = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("awake"); eye.unobserve(e.target); } }), { threshold: .35 });
    $$(".media").forEach((m) => eye.observe(m));
  }

  /* ---------- the menu: a soft blur once the page moves, white over the blue sky, and a star beside where you are ---------- */
  {
    const bar = $(".bar"), foot = $(".foot"), links = $$("nav a", bar), home = document.body.classList.contains("home"), parts = [$(".work"), $(".me")];
    let due = 0;
    const look = () => {
      due = 0; bar.classList.toggle("moved", scrollY > 8); bar.classList.toggle("light", foot.getBoundingClientRect().top < 30);
      if (home) { const at = parts.findLastIndex((p) => p.getBoundingClientRect().top < innerHeight * .5); links.forEach((a, i) => i === at ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); }
    };
    addEventListener("scroll", () => { due = due || requestAnimationFrame(look); }, { passive: true }); look();
  }

  /* ---------- the train window ---------- */
  const stage = $(".stage");
  if (stage) {
    // One entry per place, in the order the scenery passes.
    const places = [{ label: "a Marathi school", pin: 0 }, { label: "Shaniwar Wada", pin: 0 }, { label: "trumpet trees", pin: 1 }, { label: "the city after work", pin: 1 }];
    const LOOP = 4368, STEP = LOOP / 4, SPEED = 62; // in stage units
    let wide = 1720; // the window's width in stage units: wide, medium or small art, set in the css
    const win = $(".win"), mini = $(".mini"), root = document.documentElement;
    mini.replaceChildren(win.cloneNode(true)); // the small window is the same window, so the journey carries on in it
    const wins = $$(".win").map((w) => ({ w, off: +w.dataset.off || 0, far: $(".far", w), near: $(".near", w) })), skies = $$(".sky"), pins = $$(".pin"), toggles = $$("[data-toggle]");
    let pos = 120, now = -1, last = 0, running = !calm, seen = true, jump = null, rest = 0;

    const arrive = (i) => {
      now = i;
      const p = places[i];
      skies.forEach((s, n) => s.classList.toggle("on", n % 4 === i));
      pins.forEach((b, n) => b.classList.toggle("on", n === p.pin));
      $$(".lines").forEach((l) => $$("g", l).forEach((g, n) => g.classList.toggle("on", n === i)));
      $(".pad em").textContent = p.label;
    };
    const paint = () => {
      wins.forEach(({ w, off, far, near }) => {
        const u = w.offsetWidth / wide, at = (pos + off + LOOP) % LOOP; if (!u) return;
        far.style.transform = `translate3d(${-at * u}px,0,0)`;
        near.style.transform = `translate3d(${-((pos * 1.9 + off + 1400) % 1400) * u}px,0,0)`;
      });
      const i = Math.floor(((pos + (wide - 180) / 2) % LOOP) / STEP);
      if (i !== now) arrive(i);
    };
    const tick = (t) => {
      const dt = Math.min(60, t - last) / 1000; last = t;
      if (jump) {
        jump.t = Math.min(1, jump.t + dt / 1.7);
        const e = jump.t < .5 ? 4 * jump.t ** 3 : 1 - (-2 * jump.t + 2) ** 3 / 2;
        pos = (jump.from + jump.by * e) % LOOP;
        if (jump.t === 1) { jump = null; rest = 2.6; } // linger on the view
        paint();
      } else if (rest > 0) rest -= dt;
      else if (running && seen) { pos = (pos + SPEED * dt) % LOOP; paint(); }
      requestAnimationFrame(tick);
    };
    const go = (i) => {
      const to = (i * STEP + STEP / 2 - (wide - 180) / 2 + LOOP) % LOOP, by = (to - pos + LOOP) % LOOP;
      if (calm) { pos = to; paint(); } else jump = { from: pos, by, t: 0 };
    };
    const setRun = (v) => { running = v; toggles.forEach((b) => { b.setAttribute("aria-pressed", !v); $("[data-word]", b).textContent = v ? b.dataset.stop : b.dataset.go; }); };
    toggles.forEach((b) => b.addEventListener("click", () => setRun(!running)));
    $(".pad").addEventListener("click", () => go((now + 1) % 4));
    // each city has two views: press its pin again for the other one
    pins.forEach((b, i) => b.addEventListener("click", () => go(now === i * 2 ? i * 2 + 1 : i * 2)));
    // the word after "a" keeps changing; stopping the train stops it too
    const roles = [["a design researcher", "#b5306a"], ["a Figma artist", "#5a35a8"], ["an AI prompter", "#2c62b8"], ["a systems thinker", "#1f6b4a"], ["a trend spotter", "#a3340f"], ["a sticky note fan", "#8a5a00"]], role = $(".role");
    let turn = 0;
    setInterval(() => { if (!running || document.hidden || scrollY > innerHeight * .6) return; const [t, ink] = roles[++turn % roles.length]; role.textContent = t; role.style.color = ink; role.classList.remove("go"); void role.offsetWidth; role.classList.add("go"); }, 2600);
    const inView = new Set(), io = new IntersectionObserver((es) => { es.forEach((e) => inView[e.isIntersecting ? "add" : "delete"](e.target)); seen = inView.size > 0; });
    [stage, $(".work")].forEach((e) => io.observe(e));

    // scrolling shrinks the window until it lands on the small one
    let path = null;
    const measure = () => {
      wide = +getComputedStyle(root.querySelector(".home")).getPropertyValue("--ww") || 1720;
      const on = !calm && innerWidth > 760;
      root.classList.toggle("fly", on); win.style.transform = "";
      if (!on) { path = null; root.classList.remove("parked", "away"); return; }
      const work = $(".work"), aside = $(".aside"), s = stage.getBoundingClientRect(), w = work.getBoundingClientRect();
      const x0 = s.left + win.offsetLeft, y0 = s.top + scrollY + win.offsetTop;
      const x1 = w.left + aside.offsetLeft + mini.offsetLeft, y1 = w.top + scrollY + mini.offsetTop;
      path = { dx: x1 - x0, dy: y1 - y0, k: mini.firstChild.offsetWidth / win.offsetWidth, end: y1 - mini.offsetTop - parseFloat(getComputedStyle(aside).top) };
    };
    const shrink = () => {
      if (!path) return;
      const p = Math.max(0, Math.min(1, scrollY / path.end)), e = p * p * (3 - 2 * p);
      win.style.transform = p ? `translate(${path.dx * e}px, ${path.dy * e}px) scale(${1 + (path.k - 1) * e})` : "";
      root.style.setProperty("--p", p); root.classList.toggle("parked", p === 1); root.classList.toggle("away", p > .4);
    };
    addEventListener("scroll", shrink, { passive: true });
    addEventListener("resize", () => { measure(); shrink(); paint(); });
    document.fonts.ready.then(() => { measure(); shrink(); paint(); }); measure(); shrink();
    $$(".lines path, .lines circle").forEach((p) => p.setAttribute("pathLength", 1));
    setRun(running); paint(); requestAnimationFrame(tick);
  }

  /* ---------- home: each part zooms in to fill the screen; projects slide over one another half as fast again as the page ---------- */
  const work = $(".work");
  if (work) {
    const BAR = 54, PACE = .66, deck = matchMedia("(min-width: 761px) and (min-height: 560px) and (min-aspect-ratio: 11/10)"), small = matchMedia("(max-width: 760px)");
    const holder = $(".cards"), pile = $(".pile"), cards = $$(".card"), rest = $$(".me-top, .path, .board, .foot"), clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), move = (t) => ease(clamp((t - .06) / .88));
    const top = (e) => { let y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; };
    let set = [], room = 0, first = 0, tall = 1, step = 1, was = -1, due = 0;
    // the left side: what each project is about, and a list to jump by
    const tell = document.createElement("div"), toc = document.createElement("nav"); tell.className = "tell"; toc.className = "toc"; toc.setAttribute("aria-label", "Projects");
    const where = (i) => deck.matches ? first + i * step - BAR : top(cards[i]) - BAR, jump = (i, how) => scrollTo({ top: where(i), behavior: how });
    cards.forEach((a, i) => {
      tell.append($(".gist", a).cloneNode(true));
      const b = document.createElement("button"); b.type = "button"; b.textContent = $("h3", a).textContent; toc.append(b);
      b.addEventListener("click", () => jump(i, calm ? "auto" : "smooth"));
      a.addEventListener("focusin", (e) => { if (deck.matches && i !== was && e.target.matches(":focus-visible")) jump(i, "instant"); }); // never leave the focused project behind another one
    });
    $(".aside").append(tell, toc);
    const zoom = (el, into, gone, y, card) => {
      const low = small.matches ? .94 : card ? .9 : .84, s = low + (1 - low) * into - (small.matches ? 0 : .06 * gone);
      if (!calm) { el.style.transformOrigin = gone ? (card ? "50% 45%" : "50% 100%") : "50% 0"; el.style.transform = y || s < .9995 ? `translate3d(0,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})` : ""; el.style.setProperty("--z", into.toFixed(3)); }
      else el.style.transform = y ? `translateY(${into > .5 ? 0 : y}px)` : "";
      el.classList.toggle("full-on", calm || into > .97);
    };
    const draw = () => {
      due = 0; const y = scrollY + BAR;
      if (deck.matches) {
        const p = (y - first) / step;
        cards.forEach((el, i) => {
          const into = i ? move(p - i + 1) : ease(clamp((room - first + y) / (room * .92))), gone = i < cards.length - 1 ? move(p - i) : 0;
          zoom(el, into, gone, i ? (1 - into) * (tall + 30) : 0, true); el.style.opacity = gone > .99 ? 0 : 1 - .45 * gone;
        });
      }
      set.forEach(({ el, y: t, h }) => {
        const d = t - y; if (d > room + 80 || d + h < -80) return;
        zoom(el, ease(clamp((room - d) / Math.min(h, room * .92))), clamp((room * .5 - d - h) / (room * .5)), 0);
      });
      let i = 0; if (deck.matches) i = Math.round((y - first) / step); else cards.forEach((c, n) => { if (c.getBoundingClientRect().top < innerHeight * .5) i = n; });
      i = Math.max(0, Math.min(cards.length - 1, i));
      if (i !== was) { was = i; work.style.setProperty("--tint", getComputedStyle(cards[i]).getPropertyValue("--tint")); [...tell.children].forEach((b, n) => b.classList.toggle("on", n === i)); [...toc.children].forEach((b, n) => n === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")); }
    };
    const lay = () => {
      room = innerHeight - BAR; tall = pile.offsetHeight; step = tall * PACE; holder.style.height = deck.matches ? `${tall + (cards.length - 1) * step}px` : ""; first = top(holder);
      set = [...(deck.matches ? [] : cards), ...rest].map((el) => ({ el, y: top(el), h: el.offsetHeight }));
      [...cards, ...rest].forEach((el) => { el.classList.add("scene"); el.style.opacity = ""; el.style.transform = ""; }); draw();
    };
    addEventListener("scroll", () => { due = due || requestAnimationFrame(draw); }, { passive: true });
    addEventListener("resize", lay); new ResizeObserver(lay).observe($("#main")); lay();

    // slides: swipe, use the arrows, and after the last one the cover comes round again
    cards.forEach((c) => {
      const track = $(".track", c), n = track.children.length, count = $(".turns span", c), again = track.firstElementChild.cloneNode(true);
      again.setAttribute("aria-hidden", "true"); $$(".media", again).forEach((m) => m.classList.add("awake")); track.append(again);
      let at = 0, idle = 0;
      const show = () => { at = Math.round(track.scrollLeft / track.clientWidth); count.textContent = `${at % n + 1} / ${n}`; };
      const settle = () => { if (track.scrollLeft > (n - .02) * track.clientWidth) track.scrollTo({ left: 0, behavior: "instant" }); show(); };
      track.addEventListener("scroll", () => { show(); clearTimeout(idle); idle = setTimeout(settle, 140); }, { passive: true });
      let aim = 0, busy = 0;
      $$(".turns button", c).forEach((b) => b.addEventListener("click", () => {
        const W = track.clientWidth, d = +b.dataset.d; clearTimeout(idle);
        if (performance.now() > busy) aim = Math.round(track.scrollLeft / W);
        if (d < 0 && aim <= 0) { track.scrollTo({ left: n * W, behavior: "instant" }); aim = n; } else if (d > 0 && aim >= n) { track.scrollTo({ left: 0, behavior: "instant" }); aim = 0; }
        aim += d; busy = performance.now() + 450; track.scrollTo({ left: aim * W, behavior: calm ? "instant" : "smooth" });
      }));
      let wide = track.clientWidth; new ResizeObserver(() => { if (track.clientWidth !== wide) { wide = track.clientWidth; track.scrollTo({ left: at % n * wide, behavior: "instant" }); } }).observe(track);
    });
  }

  /* ---------- about me, on the home page ---------- */
  const me = $(".me");
  if (me) {
    // the pager: pick a language, someone texts in it, and I answer with a small twist on a famous film line
    const chats = {
      en: [["Hi! Is this the designer?", "Hello! Lovely to meet you."], ["Coffee before the meeting?", "May the chai be with you."], ["Leaving already?", "I'll be back. With feedback."], ["How is the project going?", "Houston, we have a deadline."], ["Can I ask just one question?", "You had me at “just one question”."]],
      hi: [["नमस्ते! पहली बार बात हो रही है।", "नमस्ते! आपसे मिलकर अच्छा लगा।"], ["कितने draft थे?", "सरदार, “final_final_2” तक!"], ["Font फिर से बदल गया!", "बड़े-बड़े projects में छोटी-छोटी बातें होती रहती हैं।"], ["काम हो गया?", "Deadline अभी बाकी है, मेरे दोस्त!"], ["Laptop hang हो गया!", "All is well. File save कर ली है।"]],
      mr: [["नमस्कार! ओळख करून घ्यायची होती.", "नमस्कार! तुम्हाला भेटून छान वाटलं."], ["Brief कळलं नाही!", "मराठीत कळतं ना? की इंग्लिशमध्ये सांगू?"], ["कोण आहे दारात?", "डिझायनर इथेच राहतात का?"], ["सत्तर रुपये कुठे गेले?", "सत्तर रुपये वारले… सगळे चहात!"]],
    };
    // it plays by itself: one chat in English, one in Hindi, one in Marathi, then round again with the next ones
    const pager = $(".pager"), desk = $(".desk"), screen = $(".lcd"), text = $(".talk .ask"), reply = $(".talk .reply"), langs = $$(".langs button"), order = Object.keys(chats), seen = { en: 0, hi: -1, mr: -1 };
    let lang = "en", later = 0, next = 0, near = false, reading = false;
    const again = (el, k) => { el.classList.remove(k); void el.offsetWidth; el.classList.add(k); };
    const chat = (to) => {
      lang = to; seen[lang] = (seen[lang] + 1) % chats[lang].length; const [q, a] = chats[lang][seen[lang]];
      langs.forEach((b) => b.setAttribute("aria-pressed", b.lang === lang));
      clearTimeout(later); text.textContent = q; text.lang = reply.lang = lang; again(text, "pop");
      const answer = () => { reply.classList.remove("wait"); reply.textContent = a; again(reply, "pop"); };
      if (calm) return answer(); reply.textContent = "..."; reply.classList.add("wait"); later = setTimeout(answer, 1100);
    };
    const queue = (ms) => { clearTimeout(next); if (!calm) next = setTimeout(play, ms); };
    // it waits while it is off screen, while you point at the messages, and while the keyboard is on a button
    const play = () => { if (!near || reading || document.hidden || $(".langs button:focus-visible")) return queue(500); chat(order[(order.indexOf(lang) + 1) % order.length]); queue(4800); };
    langs.forEach((b) => b.addEventListener("click", () => { reply.setAttribute("aria-live", "polite"); chat(b.lang); if (!calm) again(pager, "buzz"); setTimeout(() => reply.setAttribute("aria-live", "off"), 2000); queue(6000); }));
    screen.addEventListener("pointerenter", (e) => { reading = e.pointerType === "mouse"; }); screen.addEventListener("pointerleave", () => { reading = false; });
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !near) queue(3200); near = e.isIntersecting; desk.classList.toggle("live", near); }, { threshold: .35 }).observe(desk);

    // the photo board: point at a photo to open it, drag it about, or leave a note or a stamp
    const canvas = $(".canvas"), tools = $$(".tools button"), shots = $$("figure", canvas);
    let tool = "move", grab = null, marks = 0, notes = 0;
    const pick = (t) => { tool = t; tools.forEach((b) => b.setAttribute("aria-pressed", b.dataset.tool === t)); };
    const open = (f) => shots.forEach((x) => x.classList.toggle("big", x === f));
    const place = (x, y) => {
      const b = canvas.getBoundingClientRect(), n = document.createElement(tool === "note" ? "div" : "span"), tilt = Math.round(Math.random() * 24 - 12);
      n.style.cssText = `left:${(x - b.left) / b.width * 100}%;top:${(y - b.top) / b.height * 100}%;--r:${tool === "note" ? tilt / 3 : tilt}deg`;
      if (tool === "note") {
        if (++notes > 6) return; n.className = "sticky"; n.contentEditable = "plaintext-only"; if (n.contentEditable !== "plaintext-only") n.contentEditable = "true";
        n.setAttribute("role", "textbox"); n.setAttribute("aria-label", "Your sticky note"); n.spellcheck = false;
        n.addEventListener("beforeinput", (e) => { if (e.data && n.textContent.length > 60) e.preventDefault(); });
        canvas.append(n); pick("move"); setTimeout(() => n.focus({ preventScroll: true }));
      } else {
        n.className = "drop new"; n.append($(`[data-tool="${tool}"] svg`).cloneNode(true)); canvas.append(n);
        if (++marks > 40) $(".drop", canvas).remove();
      }
    };
    tools.forEach((b) => b.addEventListener("click", () => pick(b.dataset.tool)));
    addEventListener("keydown", (e) => { if (e.key === "Escape") { pick("move"); open(null); } });
    canvas.addEventListener("click", (e) => { if (tool !== "move" && !e.target.closest(".sticky")) place(e.clientX, e.clientY); else if (!e.target.closest("figure")) open(null); });
    shots.forEach((f) => {
      f.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !grab) open(f); });
      f.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !grab) { f.classList.remove("big"); f.blur(); } });
      f.addEventListener("focus", () => { if (f.matches(":focus-visible")) open(f); }); f.addEventListener("blur", () => f.classList.remove("big"));
      f.addEventListener("pointerdown", (e) => { if (tool !== "move" || e.button) return; grab = { f, x: e.clientX, y: e.clientY, dx: +f.dataset.dx || 0, dy: +f.dataset.dy || 0, moved: false, was: f.classList.contains("big") }; f.setPointerCapture(e.pointerId); });
      f.addEventListener("pointermove", (e) => {
        if (!grab || grab.f !== f) return; const mx = e.clientX - grab.x, my = e.clientY - grab.y;
        if (!grab.moved && Math.hypot(mx, my) < 5) return; if (!grab.moved) { grab.moved = true; f.classList.add("held"); f.classList.remove("big"); }
        const W = canvas.clientWidth / 2, H = canvas.clientHeight / 2, hx = f.offsetLeft + f.offsetWidth / 2 - W, hy = f.offsetTop + f.offsetHeight / 2 - H, keep = (v, h, lim) => Math.max(-lim - h, Math.min(lim - h, v));
        f.dataset.dx = keep(grab.dx + mx, hx, W - 40); f.dataset.dy = keep(grab.dy + my, hy, H - 40);
        f.style.setProperty("--dx", `${f.dataset.dx}px`); f.style.setProperty("--dy", `${f.dataset.dy}px`);
      });
      const let_go = (e) => { if (!grab || grab.f !== f) return; const g = grab; grab = null; f.classList.remove("held"); if (!g.moved && e.type === "pointerup" && e.pointerType !== "mouse") open(g.was ? null : f); };
      f.addEventListener("pointerup", let_go); f.addEventListener("pointercancel", let_go);
    });

  }

  /* ---------- about: flash cards ---------- */
  $$(".ticket").forEach((t) => t.addEventListener("click", () => t.setAttribute("aria-pressed", t.getAttribute("aria-pressed") !== "true")));

  /* ---------- about: the tools map, with a tram that visits whichever stop you point at ---------- */
  const metro = $(".metro");
  if (metro) {
    const lines = $$(".track path", metro), tram = $(".tram", metro), btns = $$(".line button", metro), whole = document.createElementNS("http://www.w3.org/2000/svg", "path");
    let len = 0, at = 0, spots = [], run = 0, cur = 0;
    const put = (v) => {
      at = v; const p = whole.getPointAtLength(v), q = whole.getPointAtLength(Math.min(len, v + 2)), o = whole.getPointAtLength(Math.max(0, v - 2)), a = Math.atan2(q.y - o.y, q.x - o.x);
      const back = Math.cos(a) < -.02; tram.style.transform = `translate(${p.x}px,${p.y}px) rotate(${back ? a + Math.PI : a}rad) scaleX(${back ? -1 : 1})`;
    };
    const visit = (i) => {
      cur = i; btns.forEach((b, n) => { b.classList.toggle("on", n === i); b.setAttribute("aria-pressed", n === i); }); cancelAnimationFrame(run);
      const from = at, to = spots[i], t0 = performance.now(), ms = 450 + Math.min(1300, Math.abs(to - from) * 1.5); if (calm) return put(to);
      const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); put(from + (to - from) * k * k * (3 - 2 * k)); if (k < 1) run = requestAnimationFrame(step); }; run = requestAnimationFrame(step);
    };
    const lay = () => {
      const W = metro.clientWidth, H = metro.clientHeight, y = [.17, .5, .83].map((v) => v * H), l = W * .12, r = W * .88, k = Math.min(38, (W * .12 - 5) / 1.1);
      const d = [`M${l} ${y[0]}H${r}`, `M${r} ${y[0]}h${k * .1}a${k} ${k} 0 0 1 ${k} ${k}V${y[1] - k}a${k} ${k} 0 0 1 ${-k} ${k}H${l}`, `M${l} ${y[1]}h${-k * .1}a${k} ${k} 0 0 0 ${-k} ${k}V${y[2] - k}a${k} ${k} 0 0 0 ${k} ${k}H${r}`];
      lines.forEach((p, i) => p.setAttribute("d", d[i])); whole.setAttribute("d", d[0] + d[1].replace(/^M\S+ \S+?(?=h)/, "") + d[2].replace(/^M\S+ \S+?(?=h)/, "")); len = whole.getTotalLength();
      const L = lines.map((p) => p.getTotalLength()); let n = 0;
      spots = $$(".line", metro).flatMap((row, i) => { const run = r - l, start = L.slice(0, i).reduce((a, b) => a + b, 0) + L[i] - run, all = $$("li", row).length; return Array.from({ length: all }, (_, k) => start + run * k / (all - 1)); });
      put(spots[cur]);
    };
    btns.forEach((b, i) => { b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") visit(i); }); b.addEventListener("focus", () => visit(i)); b.addEventListener("click", () => visit(i)); });
    new ResizeObserver(lay).observe(metro); lay(); visit(0);
  }

  /* ---------- about: the film strip keeps rolling, and joins up with itself; it waits while you point at it, touch it or tab to it ---------- */
  const film = $(".film ul");
  if (film) {
    const own = [...film.children]; own.forEach((li) => { const n = li.cloneNode(true); n.setAttribute("aria-hidden", "true"); film.append(n); });
    let pos = 0, last = 0, wait = 0, held = false;
    const loop = () => film.children[own.length].offsetLeft - film.children[0].offsetLeft, hold = (v) => () => { held = v; };
    film.addEventListener("pointerenter", hold(true)); film.addEventListener("pointerleave", hold(false)); film.addEventListener("focus", () => { if (film.matches(":focus-visible")) held = true; }); film.addEventListener("blur", hold(false));
    film.addEventListener("scroll", () => { const w = loop(); if (Math.abs(film.scrollLeft - pos) > 3) { pos = film.scrollLeft; wait = performance.now() + 700; } if (w > 0 && pos >= w) { pos -= w; film.scrollLeft = pos; } else if (pos <= 0 && performance.now() < wait) { pos += w; film.scrollLeft = pos; } }, { passive: true });
    const roll = (t) => { const dt = Math.min(60, t - last); last = t; if (!held && t > wait) { pos += dt * .045; film.scrollLeft = pos; } requestAnimationFrame(roll); };
    if (!calm) requestAnimationFrame(roll);
  }

  /* ---------- case studies: progress line and side menu ---------- */
  const bar = $(".progress");
  if (bar) {
    const links = $$(".side a[href^='#']"), secs = links.map((a) => $(a.getAttribute("href")));
    const mark = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      let k = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) k = i; });
      if (scrollY > max - 4) k = secs.length - 1;
      links.forEach((a, i) => a.classList.toggle("on", i === k));
    };
    addEventListener("scroll", mark, { passive: true }); mark();
  }

  /* ---------- little people in the survey charts ---------- */
  const person = '<svg viewBox="0 0 10 20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="2.6" r="2.4"/><path d="M1.5 5.8h7a1.2 1.2 0 0 1 1.2 1.2v5.6H8.2V20H5.5v-6h-1v6H1.8v-7.4H.3V7a1.2 1.2 0 0 1 1.2-1.2Z"/></svg>';
  const row = (on, all) => `<div class="figs">${Array.from({ length: all }, (_, i) => i < on ? person : person.replace("<svg", '<svg class="off"')).join("")}</div>`;
  $$("[data-n]").forEach((el) => $("p", el).insertAdjacentHTML("beforebegin", row(+el.dataset.n, +el.dataset.n)));
  $$("[data-pct]").forEach((el) => el.insertAdjacentHTML("beforeend", row(+el.dataset.pct, 100)));
}
