// The sakura cursor: now and then a petal comes loose and flutters down; a click shakes off a few more. Faint, and soon gone.
{
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (mouse && !calm) {
    const cv = document.createElement("canvas"), g = cv.getContext("2d");
    cv.className = "petalfall"; cv.setAttribute("aria-hidden", "true"); document.body.append(cv);
    const fit = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
    fit(); addEventListener("resize", fit);

    const MID = 7, EVERY = 60, MOST = 10, GLOW = .85, INKS = ["#ff9fc6", "#ffb6d3", "#ffc9de"]; // px from the pointer to the flower's middle; px between petals; most at once from moving; how strong they are
    const petal = new Path2D("M0 1C-.62 .5-.72-.42-.3-.94L0-.66 .3-.94C.72-.42 .62 .5 0 1Z"); // one petal with its little notch
    const some = (a, b) => a + Math.random() * (b - a);
    let petals = [], on = false, then = 0, was = null, since = 0, ink = 0;

    const frame = (now) => {
      const dt = Math.max(0, Math.min(50, now - then)) / 1000; then = now; g.clearRect(0, 0, innerWidth, innerHeight);
      petals = petals.filter((p) => (p.t += dt) < p.life);
      petals.forEach((p) => {
        p.vx *= 1 - 1.8 * dt; p.vy += (p.fall - p.vy) * 2.6 * dt; p.x += (p.vx + Math.cos(p.t * 5 + p.r) * 20) * dt; p.y += p.vy * dt; // sways as it falls
        const k = p.t / p.life;
        g.save(); g.globalAlpha = GLOW * Math.min(1, p.t * 9) * (1 - k * k); g.translate(p.x, p.y); g.rotate(p.r + p.t * p.spin); g.scale(p.size * (.45 + .55 * Math.abs(Math.cos(p.t * 3.2 + p.r))), p.size); g.fillStyle = p.ink; g.fill(petal); g.restore();
      });
      if (petals.length) requestAnimationFrame(frame); else on = false;
    };
    const add = (x, y, vx, vy, life) => { petals.push({ x, y, vx, vy, life, size: some(5.2, 7.6), fall: some(46, 74), spin: some(-2, 2), r: some(0, 6), t: 0, ink: INKS[ink++ % 3] }); if (!on) { on = true; then = performance.now(); requestAnimationFrame(frame); } };
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return; const x = e.clientX + MID, y = e.clientY + MID;
      if (was) since += Math.hypot(x - was[0], y - was[1]); was = [x, y];
      if (since > EVERY) { since = 0; if (petals.length < MOST) add(x + some(-8, 8), y + some(0, 8), some(-14, 14), 12, some(.8, 1.2)); }
    }, { passive: true });
    addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button) return;
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + some(-.3, .3), v = some(50, 90); add(e.clientX + MID, e.clientY + MID, Math.cos(a) * v, Math.sin(a) * v - 20, some(.9, 1.3)); }
    }, { passive: true });
  }
}
