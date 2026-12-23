// The star wand: a faint shimmer of tiny stars as it moves, gone in a blink, and a small ripple of them on a click. No line.
{
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (mouse && !calm) {
    const cv = document.createElement("canvas"), g = cv.getContext("2d");
    cv.className = "stardust"; cv.setAttribute("aria-hidden", "true"); document.body.append(cv);
    const fit = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
    fit(); addEventListener("resize", fit);

    const TIP = 9, EVERY = 34, GLOW = .45, INKS = ["#f58fbd", "#b9a5f8", "#ffd05c"]; // px from the pointer to the wand's star; px between stars; how strong they are; pink, lilac, butter
    const five = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .52 : 1; five[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } five.closePath();
    const some = (a, b) => a + Math.random() * (b - a);
    let stars = [], on = false, then = 0, was = null, since = 0, ink = 0;

    const frame = (now) => {
      const dt = Math.max(0, Math.min(50, now - then)) / 1000; then = now; g.clearRect(0, 0, innerWidth, innerHeight);
      stars = stars.filter((s) => (s.t += dt) < s.life);
      stars.forEach((s) => {
        s.x += s.vx * dt; s.y += s.vy * dt; const k = s.t / s.life, size = s.size * Math.min(1, .4 + k * 4) * (1 - k * .5);
        g.save(); g.globalAlpha = GLOW * (1 - k * k); g.translate(s.x, s.y); g.rotate(s.r + k); g.scale(size, size); g.fillStyle = g.strokeStyle = s.ink; g.lineWidth = .35; g.lineJoin = "round"; g.fill(five); g.stroke(five); g.restore();
      });
      if (stars.length) requestAnimationFrame(frame); else on = false;
    };
    const add = (x, y, vx, vy, size, life) => { stars.push({ x, y, vx, vy, size, life, r: some(0, 6), t: 0, ink: INKS[ink++ % 3] }); if (!on) { on = true; then = performance.now(); requestAnimationFrame(frame); } };
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return; const x = e.clientX + TIP, y = e.clientY + TIP;
      if (was) since += Math.hypot(x - was[0], y - was[1]); was = [x, y];
      if (since > EVERY) { since = 0; if (stars.length < 12) add(x + some(-9, 9), y + some(-7, 9), some(-6, 6), some(8, 26), some(3, 5.4), some(.24, .38)); }
    }, { passive: true });
    addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button) return;
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + some(-.2, .2), v = some(45, 75); add(e.clientX + TIP, e.clientY + TIP, Math.cos(a) * v, Math.sin(a) * v, some(3, 5), some(.36, .5)); }
    }, { passive: true });
  }
}
