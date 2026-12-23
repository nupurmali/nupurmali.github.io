// The pixel forest behind the pager. Everything is drawn here, dot by dot, on a very small canvas that is shown large.
// Move over it and the grass parts, the lights gather and the cat comes along. Click a tree, the ground or the cat.
{
  const desk = document.querySelector(".desk");
  if (desk) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cv = document.createElement("canvas"), g = cv.getContext("2d"); cv.className = "forest"; cv.setAttribute("aria-hidden", "true"); desk.prepend(cv);
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], M = 16; // dither pattern; spare dots on each side, for the layers to slide
    let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a), any = (l) => l[Math.floor(Math.random() * l.length)];
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    let W = 0, H = 0, hz = 0, px = 4, layers = {}, trees = [], blades = [], lights = [], bits = [], flowers = [], clouds = [], t = 0, slide = 0;
    const mouse = { x: 0, y: 0, in: false };

    const sheet = (w, h, paint) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), im = x.createImageData(w, h); paint((i, j, c4) => { i |= 0; j |= 0; if (i < 0 || j < 0 || i >= w || j >= h) return; const k = (j * w + i) * 4; im.data[k] = c4[0]; im.data[k + 1] = c4[1]; im.data[k + 2] = c4[2]; im.data[k + 3] = 255; }, (i, j) => im.data[((j | 0) * w + (i | 0)) * 4 + 3]); x.putImageData(im, 0, 0); return c; };
    const tone = (list, v, x, y) => { const f = Math.max(0, Math.min(.999, v)) * (list.length - 1), i = Math.floor(f); return list[f - i > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? i + 1 : i]; };
    const GREEN = ["#2f6b6b", "#3f8f7a", "#66b57c", "#a4d884", "#dcf0a0"].map(hex), LIME = ["#3a7a5c", "#5ba566", "#8fcf6e", "#c4e987", "#eefab5"].map(hex), ROSE = ["#a3527f", "#d977a4", "#f59fc2", "#ffc7dc", "#ffeaf2"].map(hex), FAR = ["#8b82d6", "#a096e2", "#b9aef0", "#d2c8fa"].map(hex);
    const LEAF = { g: ["#66b57c", "#a4d884", "#dcf0a0"], l: ["#8fcf6e", "#c4e987", "#eefab5"], r: ["#f59fc2", "#ffc7dc", "#ffeaf2"] };

    // a leafy crown: round clumps, lit from the upper left, with a dark rim
    const crown = (put, balls, inks, grain = .16) => {
      const x0 = Math.min(...balls.map((b) => b[0] - b[2])) - 2, x1 = Math.max(...balls.map((b) => b[0] + b[2])) + 2, y0 = Math.min(...balls.map((b) => b[1] - b[2])) - 2, y1 = Math.max(...balls.map((b) => b[1] + b[2])) + 2;
      const at = (x, y) => { let best = null, d = 1; for (const b of balls) { const a = Math.atan2(y - b[1], x - b[0]), r = b[2] * (1 + .07 * Math.sin(a * 7 + b[0])), k = Math.hypot(x - b[0], y - b[1]) / r; if (k < d) { d = k; best = b; } } return best; };
      for (let y = y0 | 0; y <= y1; y++) for (let x = x0 | 0; x <= x1; x++) {
        const b = at(x, y); if (!b) continue;
        if (!at(x + 1, y) || !at(x, y + 1) || !at(x - 1, y) || !at(x, y - 1)) { put(x, y, inks[0]); continue; }
        const v = .5 - ((x - b[0]) * .34 + (y - b[1]) * .5) / b[2] + (((x * 7 + y * 13) % 5) / 5 - .4) * grain; put(x, y, tone(inks.slice(1), v, x, y));
      }
    };
    const oak = (s, inks, kind, x, base) => {
      const w = Math.round(58 * s), h = Math.round(88 * s), m = w / 2, bark = ["#5d4778", "#7d6496", "#a588b4"].map(hex);
      const art = sheet(w, h, (put) => {
        for (let y = Math.round(h * .5); y < h; y++) { const k = (y - h * .5) / (h * .5), half = 2.4 * s + Math.max(0, k - .78) * 13 * s; for (let i = -half; i <= half; i++) put(m + i, y, i < -half * .35 ? bark[2] : i > half * .4 || (y * 3 + (i | 0)) % 7 === 0 ? bark[0] : bark[1]); }
        crown(put, [[m, h * .3, 17 * s], [m - 14 * s, h * .42, 12.5 * s], [m + 14 * s, h * .43, 12.5 * s], [m - 6 * s, h * .18, 12 * s], [m + 8 * s, h * .2, 11 * s], [m, h * .5, 11 * s]], inks);
      });
      return { art, x: x - m, y: base - h, w, h, kind, shake: 0 };
    };

    // the cat: k ink, o orange, d stripe, w cream, e eye, p nose
    const CAT = ["............k...k...", "...........kokkkok..", ".kk.......kooooooook", "kook......kooeoooeok", "kok.......koowwpwwok", "kokkkkkkkkkowwwwwwk.", "kooodoodoodokkkkkk..", ".kkoodoodoooowwk....", "..kooooooooowwwk....", "..kooowwwwwooowk....", "..kookkkkkkkookk....", "..kwwk.....kwwk.....", "...kk.......kk......"];
    const STEP2 = [...CAT.slice(0, 11), "...kwwk...kwwk......", "....kk.....kk......."], BLINK = CAT.map((r, i) => i === 3 ? "kook......kookkokkok" : r);
    const FUR = { k: "#4a3350", o: "#f2a35c", d: "#cf7a3d", w: "#fff1dc", e: "#4a3350", p: "#f58fbd" };
    const sprite = (rows, flip) => sheet(20, 13, (put) => rows.forEach((r, y) => [...r].forEach((c, x) => { if (FUR[c]) put(flip ? 19 - x : x, y, hex(FUR[c])); })));
    const cat = { x: 0, dir: 1, go: null, wait: 1.5, hop: 0, say: 0, walk: 0, art: [CAT, STEP2, BLINK].map((r) => [sprite(r, false), sprite(r, true)]) };
    const LETTERS = { m: ["k...k", "kk.kk", "k.k.k", "k...k", "k...k"], e: ["kkkk", "k...", "kkk.", "k...", "kkkk"], o: [".kk.", "k..k", "k..k", "k..k", ".kk."], w: ["k...k", "k...k", "k.k.k", "kk.kk", "k...k"], "!": ["k", "k", "k", ".", "k"] };
    const petal = ["#f58fbd", "#ffd05c", "#ffffff", "#a99af0", "#ff8d7a"];

    const build = () => {
      const w = desk.clientWidth, h = desk.clientHeight; if (!w || !h) return;
      px = w > 1050 ? 5 : w > 520 ? 4 : 3; seed = 7; const oldW = W; W = Math.ceil(w / px); H = Math.ceil(h / px); cv.width = W; cv.height = H; cv.style.width = W * px + "px"; cv.style.height = H * px + "px"; g.imageSmoothingEnabled = false;
      hz = Math.round(H * .67); const wide = W + M * 2, skies = ["#8c97ec", "#a9aef4", "#cdbffa", "#f3c9ec", "#ffd6de", "#ffe9cb"].map(hex);
      layers.sky = sheet(W, H, (put) => {
        const sx = W * .84, sy = H * .19, sr = W * .075;
        for (let y = 0; y < hz + 8; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - sx, y - sy); put(x, y, d < sr ? hex("#fff6d8") : d < sr * 1.7 && tone([0, 1], 1.5 - d / sr * .85, x, y) ? hex("#ffe3dc") : tone(skies, y / hz, x, y)); }
      });
      layers.far = sheet(wide, H, (put) => {
        for (let x = -6; x < wide + 6; x += rr(5, 9)) { // firs, two rows deep
          const back = R() < .5, top = hz - rr(28, 58) * (W < 150 ? .8 : 1) - (back ? 12 : 0), ink = back ? [FAR[1], FAR[2], FAR[3]] : [FAR[0], FAR[1], FAR[2]];
          for (let y = top | 0; y < hz + 4; y++) { const k = y - top, half = (k % 9) * .55 + k * .13; for (let i = -half; i <= half; i++) put(x + i, y, i < -half * .3 ? ink[2] : i > half * .5 ? ink[0] : ink[1]); }
        }
      });
      const kinds = [[GREEN, "g"], [ROSE, "r"], [LIME, "l"]], n = Math.max(4, Math.round(W / 27)); trees = [];
      for (let i = 0; i < n; i++) { const k = kinds[[0, 1, 2, 0, 2, 1][i % 6]], edge = Math.abs(i / (n - 1) - .5) * 2, s = H / 197 * (1.02 + .32 * edge + rr(-.05, .08)); trees.push(oak(s, k[0], k[1], M + W * (i / (n - 1)) * 1.02 - W * .01 + rr(-3, 3), hz + rr(3, 9))); }
      trees.sort((a, b) => a.y + a.h - b.y - b.h);
      const soil = ["#a6dc8c", "#86c983", "#68b57b", "#4c9a73"].map(hex), path = ["#fbe6bf", "#efcf9e", "#d9ae82"].map(hex), py = (x) => hz + (H - hz) * .47 + Math.sin(x / 26) * 3.5;
      layers.land = sheet(wide, H, (put) => {
        for (let i = 0; i < wide / 8; i++) crown(put, [[i * 9 + rr(-3, 3), hz + 3, rr(5, 8)]], i % 4 === 2 ? LIME : GREEN);
        for (let x = 0; x < wide; x++) {
          const top = hz + 4 + Math.round(Math.sin(x / 11) * 1.4), mid = py(x), half = (H - hz) * .13 + Math.sin(x / 9) * .8;
          for (let y = top; y < H; y++) { const d = Math.abs(y - mid); put(x, y, y === top ? soil[0] : d < half ? tone(path, .15 + (y - mid + half) / half * .28 + ((x * 5 + y * 3) % 11 ? 0 : .5), x, y) : d < half + 1.2 ? soil[3] : tone(soil, (y - top) / (H - top) * .95, x, y)); }
        }
        for (let i = 0; i < wide * (H - hz) / 90; i++) { // tufts, pebbles and small flowers
          const x = rr(3, wide - 4) | 0, y = rr(hz + 8, H - 5) | 0; if (Math.abs(y - py(x)) < (H - hz) * .13 + 4) { if (R() < .25) { put(x, y, path[2]); put(x + 1, y, path[0]); } continue; }
          if (R() < .68) { const c = R() < .5 ? soil[0] : soil[3]; put(x, y, c); put(x - 1, y - 1, c); put(x + 1, y - 1, c); put(x + 2, y - 2, c); } else { const c = hex(petal[(R() * 4) | 0]); [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([a, b]) => put(x + a, y + b, c)); put(x, y, hex("#fff3b0")); }
        }
        [.09, .37, .71, .93].forEach((k, i) => { // mushrooms
          const x = M + W * k | 0, y = hz + (H - hz) * (i % 2 ? .82 : .24) | 0, cap = hex(i % 2 ? "#e8638f" : "#8b74dc"), dark = hex(i % 2 ? "#b33f6c" : "#6350b4");
          for (let b = 0; b < 5; b++) for (let a = -5 + (b === 0) * 2 + (b === 1); a <= 5 - (b === 0) * 2 - (b === 1); a++) put(x + a, y - 9 + b, b === 4 || a > 3 ? dark : (a + b * 2 + 20) % 5 === 0 ? hex("#ffffff") : cap); for (let b = 0; b < 5; b++) for (let a = -2; a <= 1; a++) put(x + a, y - 4 + b, hex(a === 1 ? "#d9bfa8" : "#fff1dc"));
        });
      });
      layers.py = py;
      blades = []; for (let x = -2; x < wide; x += 1.6) blades.push({ x, h: rr(5, 13) * (H < 170 ? .8 : 1), c: ["#3f8f7a", "#66b57c", "#4c9a73", "#a4d884"][(R() * 4) | 0], p: R() * 6, bend: 0 });
      lights = Array.from({ length: Math.round(W / 9) }, () => ({ x: R() * W, y: rr(H * .2, H * .95), a: R() * 6, vx: 0, vy: 0 }));
      clouds = [[.1, .13, 1], [.5, .07, .8], [.98, .3, .9]].map(([x, y, s]) => ({ x: x * W, y: y * H, art: sheet(46, 18, (put) => { const q = [[12, 12, 6 * s], [21, 9, 8 * s], [31, 12, 6 * s]]; for (let j = 0; j < 14; j++) for (let i = 0; i < 46; i++) if (q.some((b) => Math.hypot(i - b[0], (j - b[1]) * 1.15) < b[2])) put(i, j, j > 10 ? hex("#e6dafd") : hex("#ffffff")); }) }));
      flowers = oldW ? flowers.map((f) => ({ ...f, x: f.x * W / oldW })).filter((f) => f.y < H) : []; cat.x = oldW ? cat.x * W / oldW : W * .22; draw();
    };

    const word = (text, x, y) => { let w = 0; [...text].forEach((c) => w += LETTERS[c][0].length + 1); x = Math.max(2, Math.min(W - w - 7, x - w / 2 - 3)) | 0; y |= 0; g.fillStyle = "#4a3350"; g.fillRect(x, y + 1, w + 5, 9); g.fillRect(x + 1, y, w + 3, 11); g.fillStyle = "#fffdf6"; g.fillRect(x + 1, y + 1, w + 3, 9); g.fillStyle = "#4a3350"; let cx = x + 3; [...text].forEach((c) => { LETTERS[c].forEach((r, j) => [...r].forEach((k, i) => { if (k === "k") g.fillRect(cx + i, y + 3 + j, 1, 1); })); cx += LETTERS[c][0].length + 1; }); };
    const catTop = () => Math.round(layers.py(cat.x + M) - 11 - Math.max(0, Math.sin(cat.hop * Math.PI)) * 12);
    const draw = () => {
      const far = Math.round(-M - slide * 3), mid = Math.round(-M - slide * 7), land = Math.round(-M - slide * 10), front = Math.round(-M - slide * 14);
      g.drawImage(layers.sky, 0, 0); clouds.forEach((c) => g.drawImage(c.art, Math.round(c.x), Math.round(c.y))); g.drawImage(layers.far, far, 0);
      trees.forEach((r) => { const s = r.shake > 0 ? Math.sin(r.shake * 34) * r.shake * 3 : 0, x = Math.round(r.x) + mid, y = Math.round(r.y), cut = Math.round(r.h * .55); // the crown sways, the trunk stays
        g.drawImage(r.art, 0, cut, r.w, r.h - cut, x, y + cut, r.w, r.h - cut); g.drawImage(r.art, 0, 0, r.w, cut, x + Math.round(s + (calm ? 0 : Math.sin(t * .9 + r.x) * .6)), y, r.w, cut); });
      g.drawImage(layers.land, land, 0);
      flowers.forEach((f) => { const k = Math.min(1, f.t * 3), h = Math.round(6 * k), x = Math.round(f.x - slide * 10), y = Math.round(f.y); g.fillStyle = "#3f8f7a"; g.fillRect(x, y - h, 1, h); if (h > 3) { g.fillRect(x + 1, y - 2, 1, 1); g.fillRect(x - 1, y - 3, 1, 1); } if (k === 1 || h > 4) { g.fillStyle = f.c; g.fillRect(x - 1, y - h - 2, 3, 3); g.fillRect(x - 2, y - h - 1, 5, 1); g.fillRect(x, y - h - 3, 1, 5); g.fillStyle = "#fff3b0"; g.fillRect(x, y - h - 1, 1, 1); } });
      const top = catTop(), cx = Math.round(cat.x - 10); g.globalAlpha = .28; g.fillStyle = "#4a3350"; g.fillRect(cx + 2, Math.round(layers.py(cat.x + M)) + 1, 15, 2); g.globalAlpha = 1;
      g.drawImage(cat.art[cat.walk ? Math.floor(t * 7) % 2 : t % 3.4 < .16 ? 2 : 0][cat.dir > 0 ? 0 : 1], cx, top); if (cat.say > 0) word("meow!", cat.x + cat.dir * 6, top - 13);
      bits.forEach((b) => { g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); });
      blades.forEach((b) => { const tip = b.x + front + (calm ? 0 : Math.sin(t * 1.6 + b.p) * 1.3) + b.bend, x = b.x + front; g.fillStyle = b.c; for (let i = 0; i < b.h; i++) { const k = i / b.h; g.fillRect(Math.round(x + (tip - x) * k * k), H - i - 1, k > .6 ? 1 : 2, 1); } });
      lights.forEach((l) => { const on = .5 + .5 * Math.sin(t * 2.2 + l.a * 3); if (on < .25) return; const x = Math.round(l.x), y = Math.round(l.y); g.globalAlpha = on * .4; g.fillStyle = "#fff0a8"; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.globalAlpha = on; g.fillStyle = "#fffdf0"; g.fillRect(x, y, 1, 1); g.globalAlpha = 1; });
    };

    const live = (dt) => {
      t += dt; slide += ((mouse.in ? (mouse.x / W - .5) * 2 : Math.sin(t * .35) * .7) - slide) * Math.min(1, dt * 3);
      clouds.forEach((c) => { c.x += dt * 1.7; if (c.x > W + 4) c.x = -48; }); trees.forEach((r) => { r.shake = Math.max(0, r.shake - dt); }); flowers.forEach((f) => { f.t += dt; });
      if (Math.random() < dt * 1.6) { const r = trees.filter((k) => k.kind === "r"); if (r.length) { const k = any(r); shed(k, 1); } }
      bits = bits.filter((b) => (b.t += dt) < b.life && b.y < H); bits.forEach((b) => { b.vy += b.g * dt; b.x += (b.vx + Math.sin(b.t * 4 + b.a) * b.sway) * dt; b.y += b.vy * dt; });
      const low = mouse.in && mouse.y > H * .72; blades.forEach((b) => { const d = b.x - M - slide * 14 - mouse.x, push = low && Math.abs(d) < 15 ? Math.sign(d || 1) * (15 - Math.abs(d)) * .75 : 0; b.bend += (push - b.bend) * Math.min(1, dt * 9); });
      lights.forEach((l) => { l.a += dt * .6; let ax = Math.cos(l.a) * 5, ay = Math.sin(l.a * 1.7) * 4; if (mouse.in) { const dx = mouse.x - l.x, dy = mouse.y - l.y, d = Math.hypot(dx, dy); if (d < 42 && d > 1) { const k = d < 9 ? -26 : 20; ax += (dx / d * k - dy / d * 16); ay += (dy / d * k + dx / d * 16); } } l.vx += (ax - l.vx) * dt * 2.5; l.vy += (ay - l.vy) * dt * 2.5; l.x = (l.x + l.vx * dt + W) % W; l.y = Math.max(H * .12, Math.min(H - 3, l.y + l.vy * dt)); });
      // the cat strolls about by itself, or comes over to the pointer
      cat.say = Math.max(0, cat.say - dt); if (cat.hop) { cat.hop += dt * 2.4; if (cat.hop >= 1) cat.hop = 0; }
      if (mouse.in && mouse.y > hz) cat.go = mouse.x; else if (cat.go === null && (cat.wait -= dt) < 0) { cat.go = 12 + Math.random() * (W - 24); }
      cat.walk = 0; if (cat.go !== null) { const d = cat.go - cat.x; if (Math.abs(d) > (mouse.in ? 13 : 2)) { cat.dir = Math.sign(d); cat.x = Math.max(9, Math.min(W - 9, cat.x + cat.dir * dt * (mouse.in ? 34 : 15))); cat.walk = 1; if (cat.x === 9 || cat.x === W - 9) cat.go = null; } else { cat.go = null; cat.wait = 2 + Math.random() * 4; } }
    };
    const shed = (r, n) => { for (let i = 0; i < n; i++) bits.push({ x: r.x - M - slide * 7 + r.w * (.15 + Math.random() * .7), y: r.y + r.h * (.15 + Math.random() * .4), vx: -4 + Math.random() * 6, vy: 5 + Math.random() * 6, g: 4, sway: 9, a: Math.random() * 6, s: Math.random() < .4 ? 2 : 1, c: any(LEAF[r.kind]), t: 0, life: 6 }); };
    const spark = (x, y, c, n) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * 40, vy: -12 - Math.random() * 24, g: 70, sway: 0, a: 0, s: 1, c: any(c), t: 0, life: .9 }); };

    const spot = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    const onCat = (x, y) => Math.abs(x - cat.x) < 12 && y > catTop() - 3 && y < catTop() + 16;
    const under = (x, y) => trees.findLast((r) => { const a = (x - (r.x - M - slide * 7)) / r.w, b = (y - r.y) / r.h; return b < .62 ? ((a - .5) / .47) ** 2 + ((b - .33) / .34) ** 2 < 1 : Math.abs(a - .5) < .09 && b < 1 && y < hz; });
    desk.addEventListener("pointermove", (e) => { [mouse.x, mouse.y] = spot(e); mouse.in = e.pointerType === "mouse"; const free = !e.target.closest(".pager"); desk.classList.toggle("touch", free && (mouse.y > hz || onCat(mouse.x, mouse.y) || !!under(mouse.x, mouse.y))); }, { passive: true });
    desk.addEventListener("pointerleave", () => { mouse.in = false; cat.go = null; });
    desk.addEventListener("click", (e) => {
      if (e.target.closest(".pager")) return; const [x, y] = spot(e), r = under(x, y);
      if (onCat(x, y)) { cat.hop = cat.hop || .01; cat.say = 1.8; spark(cat.x, catTop(), ["#f58fbd", "#ffc7dc"], 8); }
      else if (y > hz + 2) { flowers.push({ x: x + slide * 10, y: Math.min(H - 4, y), c: any(petal), t: calm ? 1 : 0 }); if (flowers.length > 40) flowers.shift(); flowers.sort((a, b) => a.y - b.y); spark(x, y, ["#a4d884", "#fff0a8"], 5); if (e.pointerType !== "mouse") cat.go = x; }
      else if (r) { r.shake = .8; shed(r, 16); }
      if (calm) { bits = []; draw(); cat.say = 0; }
    });

    let near = false, on = false, last = 0;
    const loop = (now) => { if (!near || document.hidden) { on = false; return; } requestAnimationFrame(loop); const dt = (now - last) / 1000; if (dt < .03) return; last = now; live(Math.max(0, Math.min(.1, dt))); draw(); };
    const wake = () => { if (near && !on && !calm && W) { on = true; last = performance.now(); requestAnimationFrame(loop); } };
    new ResizeObserver(() => { if (Math.ceil(desk.clientWidth / px) !== W || Math.ceil(desk.clientHeight / px) !== H) { build(); wake(); } }).observe(desk);
    new IntersectionObserver(([e]) => { near = e.isIntersecting; wake(); }).observe(desk); document.addEventListener("visibilitychange", wake);
  }
}
