/* Snow and confetti, drawn on one full-screen canvas that only runs while needed. */
(() => {
  'use strict';
  const KOZ = (window.KOZ = window.KOZ || {});
  const canvas = document.getElementById('fx');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let flakes = [];
  let confetti = [];
  let snowing = false;
  let raf = 0;
  let last = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const rand = (a, b) => a + Math.random() * (b - a);

  function makeFlake(top) {
    const r = rand(1, 3.4);
    return { x: rand(0, W), y: top ? rand(-H, 0) : rand(0, H), r, vy: 20 + r * 16, sway: rand(0, Math.PI * 2), swaySpeed: rand(0.6, 1.6), drift: rand(-12, 12) };
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    ctx.clearRect(0, 0, W, H);

    // Snow
    const dark = document.documentElement.dataset.theme === 'dark';
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.85)' : 'rgba(120,150,175,0.55)';
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.sway += f.swaySpeed * dt;
      f.y += f.vy * dt;
      f.x += (Math.sin(f.sway) * 18 + f.drift) * dt;
      if (f.y > H + 6) {
        if (snowing) Object.assign(f, makeFlake(false), { y: -6 });
        else { flakes.splice(i, 1); continue; }
      }
      if (f.x < -6) f.x = W + 6;
      if (f.x > W + 6) f.x = -6;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Confetti
    for (let i = confetti.length - 1; i >= 0; i--) {
      const p = confetti[i];
      p.vy += 900 * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y > H + 20) { confetti.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)));
      ctx.restore();
    }

    if (flakes.length || confetti.length) raf = requestAnimationFrame(loop);
    else { raf = 0; ctx.clearRect(0, 0, W, H); }
  }

  function run() {
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }

  KOZ.snow = {
    get on() { return snowing; },
    start() {
      if (KOZ.reduceMotion && KOZ.reduceMotion()) {
        KOZ.toast && KOZ.toast('Snow is off', { text: 'Your device asks for reduced motion, so the snow stays put.' });
        return false;
      }
      snowing = true;
      const count = Math.min(180, Math.round((W * H) / 8000));
      while (flakes.length < count) flakes.push(makeFlake(true));
      KOZ.store && KOZ.store.set('snow', true);
      run();
      return true;
    },
    stop() {
      snowing = false;
      KOZ.store && KOZ.store.set('snow', false);
    },
    toggle() {
      if (snowing) { this.stop(); return false; }
      return this.start();
    },
  };

  KOZ.confetti = (x = W / 2, y = H * 0.35) => {
    if (KOZ.reduceMotion && KOZ.reduceMotion()) return;
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c8291f';
    const colors = [accent, '#1f5fd6', '#1d7a57', '#f2b705', '#ffffff', '#0f2536'];
    for (let i = 0; i < 160; i++) {
      const a = rand(-Math.PI, 0);
      const s = rand(250, 750);
      confetti.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 150,
        w: rand(6, 11), h: rand(8, 14), rot: rand(0, 6), vr: rand(-10, 10),
        color: colors[i % colors.length], life: rand(2.2, 3.6),
      });
    }
    run();
  };

  // Bring the snow back if it was on last visit.
  if (KOZ.store && KOZ.store.get('snow', false)) setTimeout(() => KOZ.snow.start(), 600);
})();