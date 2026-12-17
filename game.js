/* Arcade: Slope (ski game) and Commit clicker. */
(() => {
  'use strict';
  const KOZ = window.KOZ;
  const { $, $$, store } = KOZ;
  const ach = (id) => KOZ.achievements.unlock(id);
  const fmt = (n) => {
    n = Math.floor(n);
    return n >= 100000
      ? new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
      : n.toLocaleString('en-GB');
  };

  /* ═════════════ Shared drawing (also used for the Arcade preview) ═════════════ */
  const C = {
    snow: '#f4f8fb',
    snowShade: '#dfe8ef',
    track: 'rgba(110, 140, 165, 0.42)',
    pine: '#1f5e46',
    pineLight: '#2b7a5a',
    trunk: '#6b4a2f',
    rock: '#8c9aa5',
    rockLight: '#b4c0c9',
    ink: '#0f2536',
    red: '#c8291f',
    blue: '#1f5fd6',
  };

  function hash(n) {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  }

  function drawGround(ctx, W, H, cam) {
    ctx.fillStyle = C.snow;
    ctx.fillRect(0, 0, W, H);
    // Little snow ridges in world space, so you can feel the speed.
    ctx.strokeStyle = C.snowShade;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const step = 46;
    const start = Math.floor(cam / step) * step;
    for (let wy = start; wy < cam + H + step; wy += step) {
      for (let k = 0; k < 3; k++) {
        const x = hash(wy * 0.37 + k * 11.3) * W;
        const y = wy + hash(wy * 0.71 + k * 3.1) * step - cam;
        const len = 6 + hash(wy + k) * 12;
        ctx.beginPath();
        ctx.moveTo(x - len, y);
        ctx.quadraticCurveTo(x, y - 3, x + len, y);
        ctx.stroke();
      }
    }
  }

  function drawTree(ctx, x, y, s = 1) {
    ctx.fillStyle = 'rgba(30, 60, 80, 0.12)';
    ctx.beginPath();
    ctx.ellipse(x + 4 * s, y + 1, 14 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.trunk;
    ctx.fillRect(x - 2.5 * s, y - 7 * s, 5 * s, 8 * s);
    const tiers = [[y - 6 * s, 15, 22], [y - 17 * s, 12, 19], [y - 27 * s, 8.5, 15]];
    tiers.forEach(([by, hw, h], i) => {
      ctx.fillStyle = i % 2 ? C.pineLight : C.pine;
      ctx.beginPath();
      ctx.moveTo(x - hw * s, by);
      ctx.lineTo(x, by - h * s);
      ctx.lineTo(x + hw * s, by);
      ctx.closePath();
      ctx.fill();
    });
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - 4 * s, y - 36 * s);
    ctx.lineTo(x, y - 42 * s);
    ctx.lineTo(x + 4 * s, y - 36 * s);
    ctx.closePath();
    ctx.fill();
  }

  function drawRock(ctx, x, y) {
    ctx.fillStyle = 'rgba(30, 60, 80, 0.12)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 2, 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.rock;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 1);
    ctx.lineTo(x - 8, y - 8);
    ctx.lineTo(x - 1, y - 12);
    ctx.lineTo(x + 8, y - 8);
    ctx.lineTo(x + 12, y + 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.rockLight;
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 7);
    ctx.lineTo(x - 1, y - 11);
    ctx.lineTo(x + 2, y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, y - 12, 6, 2);
  }

  function drawGate(ctx, x, y, w, color, passed) {
    ctx.globalAlpha = passed ? 0.35 : 1;
    [x - w / 2, x + w / 2].forEach((px, i) => {
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px, y - 30);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      const dir = i === 0 ? 1 : -1;
      ctx.moveTo(px, y - 30);
      ctx.lineTo(px + 16 * dir, y - 25);
      ctx.lineTo(px, y - 19);
      ctx.closePath();
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawSkier(ctx, x, y, lean, opts = {}) {
    const { crashed = 0, accent = C.red, alpha = 1 } = opts;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (crashed > 0) ctx.rotate(Math.sin(crashed * 18) * 1.2 + 1.2);
    // shadow
    ctx.fillStyle = 'rgba(30, 60, 80, 0.15)';
    ctx.beginPath();
    ctx.ellipse(3, 3, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // skis: point downhill, angled with the lean
    ctx.save();
    ctx.rotate(-lean * 0.75);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -10); ctx.lineTo(-4, 12);
    ctx.moveTo(4, -10); ctx.lineTo(4, 12);
    ctx.stroke();
    ctx.restore();
    // poles
    ctx.strokeStyle = '#5a6e7c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, -10); ctx.lineTo(-11 - lean * 3, 4);
    ctx.moveTo(8, -10); ctx.lineTo(11 - lean * 3, 4);
    ctx.stroke();
    // body
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(lean * 2, -12, 7, 9, lean * 0.3, 0, Math.PI * 2);
    ctx.fill();
    // head + hat
    ctx.fillStyle = '#f1c9a5';
    ctx.beginPath();
    ctx.arc(lean * 3, -24, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.arc(lean * 3, -25.5, 5.2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lean * 3, -31, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawYeti(ctx, x, y, t) {
    const swing = Math.sin(t * 12) * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(30, 60, 80, 0.15)';
    ctx.beginPath();
    ctx.ellipse(3, 22, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9fb3c2';
    ctx.lineWidth = 1.5;
    ctx.fillStyle = '#ffffff';
    // arms
    [[-1, swing], [1, -swing]].forEach(([side, a]) => {
      ctx.save();
      ctx.translate(14 * side, -4);
      ctx.rotate(side * (0.6 + a));
      ctx.beginPath();
      ctx.ellipse(0, 10, 5, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    // body
    ctx.beginPath();
    ctx.ellipse(0, 4, 17, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // fur tufts
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) { ctx.moveTo(i * 6, -18); ctx.lineTo(i * 6 + 2, -23); }
    ctx.stroke();
    // face
    ctx.fillStyle = '#5d6f7c';
    ctx.beginPath();
    ctx.ellipse(0, -6, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-6, -9, 4, 4);
    ctx.fillRect(2, -9, 4, 4);
    ctx.fillStyle = C.red;
    ctx.fillRect(-5, -8, 2, 2);
    ctx.fillRect(3, -8, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-5, -2); ctx.lineTo(-3, 1); ctx.lineTo(-1, -2); ctx.lineTo(1, 1); ctx.lineTo(3, -2); ctx.lineTo(5, 1);
    ctx.lineTo(5, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function accentColor() {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    return v || C.red;
  }

  function sizeCanvas(canvas) {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, W: r.width, H: r.height };
  }

  /* ═════════════ Arcade tile preview ═════════════ */
  const preview = $('#slope-preview');
  function drawPreview(target = preview) {
    if (!target || !(target instanceof HTMLCanvasElement)) target = preview;
    if (!target) return;
    const { ctx, W, H } = sizeCanvas(target);
    if (!W || !H) return;
    drawGround(ctx, W, H, 0);
    // a curving ski track down the slope
    const sx = (t) => W * 0.62 + Math.sin(t * 5.2) * W * 0.12;
    ctx.strokeStyle = C.track;
    ctx.lineWidth = 1.5;
    [-3, 3].forEach((o) => {
      ctx.beginPath();
      for (let t = 0; t <= 0.42; t += 0.01) {
        const x = sx(t) + o;
        const y = t * H;
        t === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
    const items = [];
    for (let i = 0; i < 26; i++) {
      const x = hash(i * 3.3) * W;
      const y = hash(i * 7.7) * H * 1.05;
      if (Math.abs(x - W * 0.62) < W * 0.16 && y < H * 0.55) continue;
      items.push({ x, y, type: hash(i * 1.9) > 0.82 ? 'rock' : 'tree', s: 0.8 + hash(i) * 0.5 });
    }
    items.push({ type: 'gate', x: W * 0.66, y: H * 0.62 });
    items.sort((a, b) => a.y - b.y);
    const skierY = H * 0.42;
    let skierDrawn = false;
    items.forEach((o) => {
      if (!skierDrawn && o.y > skierY) { drawSkier(ctx, sx(0.42), skierY, 0.6, { accent: accentColor() }); skierDrawn = true; }
      if (o.type === 'tree') drawTree(ctx, o.x, o.y, o.s);
      else if (o.type === 'rock') drawRock(ctx, o.x, o.y);
      else drawGate(ctx, o.x, o.y, 90, C.blue, false);
    });
    if (!skierDrawn) drawSkier(ctx, sx(0.42), skierY, 0.6, { accent: accentColor() });
  }
  drawPreview();
  window.addEventListener('resize', () => { clearTimeout(drawPreview.t); drawPreview.t = setTimeout(() => drawPreview(), 150); });
  document.addEventListener('koz:theme', () => drawPreview());

  /* ═════════════ Slope ═════════════ */
  const PX_PER_M = 20;
  const YETI_AT = 600; // metres
  const YETI_START_GAP = 45; // metres

  const slopeEl = $('#slope');
  const canvas = $('#slope-canvas');
  const overlay = $('#slope-overlay');
  const titleEl = $('#slope-title');
  const textEl = $('#slope-text');
  const statsEl = $('#slope-stats');
  const startBtn = $('#slope-start');
  const shareBtn = $('#slope-share');
  const hudDist = $('#hud-dist');
  const hudGates = $('#hud-gates');
  const hudYeti = $('#hud-yeti');
  const hudYetiGap = $('#hud-yeti-gap');

  $('#slope-controls').textContent = KOZ.finePointer
    ? 'Steer with the arrow keys, A and D, or your mouse. Press P to pause.'
    : 'Touch and drag where you want to go. Let go to ski straight.';

  const S = {
    state: 'idle', // idle | running | paused | over
    best: store.get('slope-best', 0),
    runs: store.get('slope-runs', 0),
  };

  function renderBest() {
    $$('[data-slope-best]').forEach((el) => (el.textContent = S.best ? `${fmt(S.best)} points` : 'no runs yet'));
  }
  renderBest();
  KOZ.slopeState = S; // handy for debugging in the console

  let ctx;
  let W = 0;
  let H = 0;
  function resizeSlope() {
    const r = sizeCanvas(canvas);
    ctx = r.ctx;
    W = r.W;
    H = r.H;
    if (S.state === 'idle') drawPreview(canvas);
    else if (S.state !== 'running') drawSlope();
  }

  function reset() {
    Object.assign(S, {
      cam: 0, x: W / 2, vx: 0, speed: 0, dist: 0, gates: 0, obs: [], trail: [],
      nextSpawn: H * 0.95, crash: 0, inv: 0, shake: 0, yeti: null, time: 0,
      floaters: [], reached1k: false,
    });
    S.keys = { l: false, r: false };
    S.pointerX = null;
  }

  function skierScreenY() { return Math.max(110, H * 0.3); }
  const score = () => Math.floor(S.dist) + S.gates * 25;

  function spawnRow(y) {
    const diff = Math.min(1, S.dist / 1500);
    if (Math.random() < 0.2 + diff * 0.05) {
      const w = 120 - 40 * diff;
      const x = w / 2 + 20 + Math.random() * (W - w - 40);
      S.obs.push({ type: 'gate', x, y, w, color: Math.random() < 0.5 ? C.red : C.blue, passed: false });
      return;
    }
    const n = 1 + (Math.random() < 0.45 + diff * 0.4 ? 1 : 0) + (Math.random() < diff * 0.5 ? 1 : 0) + (W > 600 && Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const tree = Math.random() < 0.78;
      S.obs.push({ type: tree ? 'tree' : 'rock', x: 14 + Math.random() * (W - 28), y: y + (Math.random() - 0.5) * 60, r: tree ? 12 : 11 });
    }
  }

  function update(dt) {
    S.time += dt;
    const sy = skierScreenY();
    const base = 230 + Math.min(320, S.dist * 0.22); // px per second
    const maxVx = 280;

    // Steering
    let target = 0;
    if (S.keys.l) target -= 1;
    if (S.keys.r) target += 1;
    if (!S.keys.l && !S.keys.r && S.pointerX !== null) target = Math.max(-1, Math.min(1, (S.pointerX - S.x) / 60));

    if (S.crash > 0) {
      S.crash -= dt;
      S.vx *= 0.9;
      S.speed = 0;
    } else {
      S.vx += (target * maxVx - S.vx) * Math.min(1, dt * 8);
      const cruise = base * (1 - 0.28 * (Math.abs(S.vx) / maxVx));
      S.speed += (cruise - S.speed) * Math.min(1, dt * 2.5);
    }
    S.x = Math.max(12, Math.min(W - 12, S.x + S.vx * dt));
    S.cam += S.speed * dt;
    S.dist = S.cam / PX_PER_M;
    S.inv = Math.max(0, S.inv - dt);
    S.shake = Math.max(0, S.shake - dt);

    // Trail
    const wy = S.cam + sy;
    const lastT = S.trail[S.trail.length - 1];
    if (S.crash <= 0 && (!lastT || wy - lastT.y > 6)) S.trail.push({ x: S.x, y: wy });
    while (S.trail.length && S.trail[0].y < S.cam - 20) S.trail.shift();

    // Spawning
    const diff = Math.min(1, S.dist / 1500);
    while (S.nextSpawn < S.cam + H + 80) {
      spawnRow(S.nextSpawn);
      S.nextSpawn += 150 - 55 * diff;
    }
    S.obs = S.obs.filter((o) => o.y - S.cam > -60);

    // Collisions and gates
    for (const o of S.obs) {
      if (o.type === 'gate') {
        if (!o.passed && wy > o.y) {
          o.passed = true;
          if (S.x > o.x - o.w / 2 && S.x < o.x + o.w / 2) {
            S.gates++;
            S.floaters.push({ x: o.x, y: o.y - 34, t: 0, text: '+25' });
          }
        }
        continue;
      }
      if (S.inv > 0 || S.crash > 0) continue;
      const dx = o.x - S.x;
      const dy = o.y - wy;
      if (Math.abs(dx) < o.r * 0.75 + 5 && dy > -10 && dy < 6) {
        S.crash = 0.85;
        S.inv = 1.9;
        S.speed = 0;
        S.shake = 0.25;
        if (navigator.vibrate) { try { navigator.vibrate(60); } catch { /* ignore */ } }
      }
    }

    // Yeti
    if (!S.yeti && S.dist > YETI_AT) {
      S.yeti = { gap: YETI_START_GAP, x: S.x };
      hudYeti.hidden = false;
      KOZ.toast('Something is following you', { text: 'Keep moving and avoid crashing.', timeout: 3000 });
    }
    if (S.yeti) {
      const yetiSpeed = base * (0.82 + Math.min(0.08, (S.dist - YETI_AT) / 10000));
      S.yeti.gap = Math.min(YETI_START_GAP, S.yeti.gap + ((S.speed - yetiSpeed) / PX_PER_M) * dt);
      S.yeti.x += (S.x - S.yeti.x) * Math.min(1, dt * 1.4);
      hudYetiGap.textContent = Math.max(0, Math.ceil(S.yeti.gap));
      hudYeti.classList.toggle('is-close', S.yeti.gap < 15);
      if (S.yeti.gap <= 0) { gameOver(); return; }
    }

    if (!S.reached1k && S.dist >= 1000) {
      S.reached1k = true;
      ach('black-run');
    }

    S.floaters.forEach((f) => (f.t += dt));
    S.floaters = S.floaters.filter((f) => f.t < 0.9);

    hudDist.textContent = fmt(S.dist);
    hudGates.textContent = S.gates;
  }

  function drawSlope() {
    if (!ctx) return;
    ctx.save();
    if (S.shake > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    const cam = S.cam || 0;
    drawGround(ctx, W, H, cam);
    const sy = skierScreenY();

    // Ski tracks
    if (S.trail && S.trail.length > 1) {
      ctx.strokeStyle = C.track;
      ctx.lineWidth = 1.5;
      [-3, 3].forEach((off) => {
        ctx.beginPath();
        S.trail.forEach((p, i) => (i ? ctx.lineTo(p.x + off, p.y - cam) : ctx.moveTo(p.x + off, p.y - cam)));
        ctx.lineTo(S.x + off, sy);
        ctx.stroke();
      });
    }

    const obs = (S.obs || []).slice().sort((a, b) => a.y - b.y);
    let drawn = false;
    const drawPlayer = () => {
      const blink = S.inv > 0 && S.crash <= 0 && Math.floor(S.time * 12) % 2 === 0;
      drawSkier(ctx, S.x ?? W / 2, sy, (S.vx || 0) / 280, { crashed: S.crash, accent: accentColor(), alpha: blink ? 0.35 : 1 });
    };
    for (const o of obs) {
      const y = o.y - cam;
      if (!drawn && o.y > cam + sy) { drawPlayer(); drawn = true; }
      if (o.type === 'tree') drawTree(ctx, o.x, y);
      else if (o.type === 'rock') drawRock(ctx, o.x, y);
      else drawGate(ctx, o.x, y, o.w, o.color, o.passed);
    }
    if (!drawn) drawPlayer();

    // Floating "+25"
    ctx.font = '800 16px Archivo, system-ui, sans-serif';
    ctx.textAlign = 'center';
    (S.floaters || []).forEach((f) => {
      ctx.globalAlpha = 1 - f.t / 0.9;
      ctx.fillStyle = '#1d7a57';
      ctx.fillText(f.text, f.x, f.y - cam - f.t * 40);
    });
    ctx.globalAlpha = 1;

    // Yeti: the closer it is, the further down the screen it appears.
    if (S.yeti) {
      const k = Math.max(0, S.yeti.gap) / YETI_START_GAP;
      const yy = sy - 30 - k * (sy + 60);
      if (yy > -40) drawYeti(ctx, S.yeti.x, yy, S.time);
      else {
        ctx.fillStyle = C.ink;
        ctx.beginPath();
        ctx.moveTo(S.yeti.x - 8, 6); ctx.lineTo(S.yeti.x + 8, 6); ctx.lineTo(S.yeti.x, 16);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  let raf = 0;
  let last = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (S.state === 'running') {
      update(dt);
      drawSlope();
      raf = requestAnimationFrame(frame);
    } else raf = 0;
  }

  function showOverlay(kind) {
    overlay.classList.remove('is-hidden');
    statsEl.hidden = kind !== 'over';
    $('#slope-controls').hidden = kind === 'over';
    shareBtn.hidden = kind !== 'over';
    if (kind === 'paused') {
      titleEl.textContent = 'Paused';
      textEl.textContent = 'Take a breather. The yeti is waiting too.';
      startBtn.textContent = 'Resume';
    }
    setTimeout(() => startBtn.focus({ preventScroll: true }), 50);
  }

  function start() {
    if (S.state === 'paused') return resume();
    resizeSlope();
    reset();
    S.state = 'running';
    S.runs++;
    store.set('slope-runs', S.runs);
    overlay.classList.add('is-hidden');
    hudYeti.hidden = true;
    hudYeti.classList.remove('is-close');
    ach('slope');
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
    canvas.focus({ preventScroll: true });
  }
  function pause() {
    if (S.state !== 'running') return;
    S.state = 'paused';
    showOverlay('paused');
  }
  function resume() {
    S.state = 'running';
    overlay.classList.add('is-hidden');
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function gameOver() {
    S.state = 'over';
    const pts = score();
    const isBest = pts > S.best;
    if (isBest) { S.best = pts; store.set('slope-best', pts); renderBest(); }
    ach('yeti');
    drawSlope();
    titleEl.textContent = 'The yeti caught you';
    textEl.innerHTML = isBest && S.runs > 1 ? '<span class="slope-new-best">New personal best</span>' : `You made it ${fmt(S.dist)} m down the mountain.`;
    statsEl.innerHTML = `<div><b>${fmt(S.dist)}</b><span>metres</span></div><div><b>${S.gates}</b><span>gates</span></div><div><b>${fmt(pts)}</b><span>points</span></div>`;
    startBtn.textContent = 'Ski again';
    showOverlay('over');
    S.lastScore = { pts, dist: Math.floor(S.dist) };
  }

  startBtn.addEventListener('click', start);
  shareBtn.addEventListener('click', async () => {
    const s = S.lastScore;
    if (!s) return;
    const text = `I skied ${fmt(s.dist)} m and scored ${fmt(s.pts)} on koz.ski before the yeti got me. Can you beat it?`;
    const url = 'https://koz.ski/#arcade';
    if (navigator.share) {
      try { await navigator.share({ title: 'Slope on koz.ski', text, url }); return; } catch { /* cancelled */ }
    }
    const ok = await KOZ.copyText(`${text} ${url}`);
    KOZ.toast(ok ? 'Score copied' : 'Couldn’t copy', { text: ok ? 'Paste it anywhere to challenge a friend.' : text, icon: ok ? 'check' : null });
  });

  // Controls
  canvas.tabIndex = 0;
  const keyMap = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r' };
  document.addEventListener('keydown', (e) => {
    if (!dialog.open || currentTab !== 'slope') return;
    const k = e.key.toLowerCase();
    if (keyMap[k] && S.state === 'running') { S.keys[keyMap[k]] = true; e.preventDefault(); }
    else if (k === 'p' || (k === ' ' && S.state === 'running')) { e.preventDefault(); S.state === 'running' ? pause() : S.state === 'paused' && resume(); }
    else if ((k === ' ' || k === 'enter') && S.state !== 'running' && document.activeElement !== startBtn && document.activeElement !== shareBtn) { e.preventDefault(); start(); }
  });
  document.addEventListener('keyup', (e) => {
    const k = keyMap[e.key.toLowerCase()];
    if (k && S.keys) S.keys[k] = false;
  });

  const localX = (e) => e.clientX - canvas.getBoundingClientRect().left;
  let touching = false;
  slopeEl.addEventListener('pointermove', (e) => {
    if (S.state !== 'running') return;
    if (e.pointerType === 'mouse' || touching) S.pointerX = localX(e);
  });
  slopeEl.addEventListener('pointerdown', (e) => {
    if (S.state !== 'running' || e.pointerType === 'mouse') return;
    touching = true;
    S.pointerX = localX(e);
  });
  const endTouch = (e) => { if (e.pointerType !== 'mouse') { touching = false; S.pointerX = null; } };
  slopeEl.addEventListener('pointerup', endTouch);
  slopeEl.addEventListener('pointercancel', endTouch);
  slopeEl.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') S.pointerX = null; });

  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); clicker.save(); } });
  window.addEventListener('resize', () => { if (dialog.open) resizeSlope(); });

  /* ═════════════ Commit clicker ═════════════ */
  const UPGRADES = [
    { id: 'keyboard', name: 'Mechanical keyboard', desc: '+1 commit per push', base: 15, growth: 1.15, click: 1 },
    { id: 'ci', name: 'CI pipeline', desc: '+1 commit per second', base: 40, growth: 1.15, rate: 1 },
    { id: 'pair', name: 'Pair programmer', desc: '+8 commits per second', base: 500, growth: 1.16, rate: 8 },
    { id: 'duck', name: 'Rubber duck', desc: 'Doubles commits per push', base: 2500, growth: 2.2, mult: 2 },
    { id: 'k8s', name: 'Kubernetes cluster', desc: '+60 commits per second', base: 9000, growth: 1.18, rate: 60 },
  ];
  const defaultState = () => ({ commits: 0, total: 0, owned: {}, last: Date.now(), pushes: 0 });
  let ck = Object.assign(defaultState(), store.get('clicker', {}));

  const ckCount = $('#ck-count');
  const ckRate = $('#ck-rate');
  const ckPower = $('#ck-power');
  const ckTotal = $('#ck-total');
  const ckPush = $('#ck-push');
  const ckUpgrades = $('#ck-upgrades');
  const ckFloaters = $('#ck-floaters');

  const owned = (id) => ck.owned[id] || 0;
  const cost = (u) => Math.ceil(u.base * Math.pow(u.growth, owned(u.id)));
  const rate = () => UPGRADES.reduce((s, u) => s + (u.rate || 0) * owned(u.id), 0);
  const power = () => (1 + owned('keyboard')) * Math.pow(2, owned('duck'));

  ckUpgrades.innerHTML = UPGRADES.map((u) => `
    <li><button class="upgrade" type="button" data-up="${u.id}">
      <span class="upgrade-name">${u.name} <span class="upgrade-owned" data-owned></span></span>
      <span class="upgrade-desc">${u.desc}</span>
      <span class="upgrade-cost" data-cost></span>
    </button></li>`).join('');

  function earn(n) {
    ck.commits += n;
    ck.total += n;
    if (ck.total >= 1000) ach('ship-it');
  }

  function renderClicker() {
    ckCount.textContent = fmt(ck.commits);
    ckRate.textContent = fmt(rate());
    ckPower.textContent = fmt(power());
    ckTotal.textContent = fmt(ck.total);
    UPGRADES.forEach((u, i) => {
      const btn = $(`[data-up="${u.id}"]`, ckUpgrades);
      const c = cost(u);
      btn.disabled = ck.commits < c;
      // Hide upgrades until you're close to affording the one before.
      const prev = UPGRADES[i - 1];
      const locked = owned(u.id) === 0 && ck.total < u.base * 0.5 && prev && owned(prev.id) === 0;
      btn.classList.toggle('is-locked', locked);
      $('[data-cost]', btn).textContent = fmt(c);
      $('[data-owned]', btn).textContent = owned(u.id) ? `×${owned(u.id)}` : '';
      btn.setAttribute('aria-label', `${locked ? 'Locked upgrade' : u.name}. ${locked ? '' : u.desc + '.'} Costs ${fmt(c)} commits. Owned: ${owned(u.id)}.`);
    });
    renderTile();
  }

  function renderTile() {
    $$('[data-clicker-total]').forEach((el) => (el.textContent = `${fmt(ck.total)} commit${ck.total === 1 ? '' : 's'}`));
    const graph = $('#commit-graph');
    if (!graph) return;
    if (!graph.children.length) graph.innerHTML = '<i></i>'.repeat(18 * 5);
    // The contribution graph fills in as you ship more.
    const fill = Math.min(1, Math.log10(ck.total + 1) / 5);
    [...graph.children].forEach((cell, i) => {
      const h = hash(i * 9.13);
      const lvl = h < fill ? Math.min(4, 1 + Math.floor(((fill - h) / Math.max(fill, 0.01)) * 4)) : 0;
      cell.dataset.l = lvl;
    });
  }

  ckPush.addEventListener('click', (e) => {
    const p = power();
    earn(p);
    ck.pushes++;
    renderClicker();
    const f = document.createElement('span');
    f.className = 'floater';
    f.textContent = `+${fmt(p)}`;
    const host = ckFloaters.getBoundingClientRect();
    const x = e.clientX ? e.clientX - host.left : host.width / 2;
    const y = e.clientY ? e.clientY - host.top : host.height / 2;
    f.style.left = `${x + (Math.random() - 0.5) * 30}px`;
    f.style.top = `${y - 20}px`;
    ckFloaters.appendChild(f);
    setTimeout(() => f.remove(), 900);
  });
  // Keyboard: holding Enter shouldn't auto-repeat-farm, so ignore repeats.
  ckPush.addEventListener('keydown', (e) => { if (e.repeat) e.preventDefault(); });

  ckUpgrades.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-up]');
    if (!btn) return;
    const u = UPGRADES.find((x) => x.id === btn.dataset.up);
    const c = cost(u);
    if (ck.commits < c) return;
    ck.commits -= c;
    ck.owned[u.id] = owned(u.id) + 1;
    renderClicker();
    clicker.save();
  });

  $('#ck-reset').addEventListener('click', () => {
    if (!window.confirm('Reset Commit clicker? Your commits and upgrades will be lost.')) return;
    ck = defaultState();
    clicker.save();
    renderClicker();
  });

  let ckTimer = 0;
  const clicker = {
    save() { ck.last = Date.now(); store.set('clicker', ck); },
    catchUp() {
      // Pipelines keep shipping while you're away (at half speed, for up to 8 hours).
      const away = Math.min(8 * 3600, (Date.now() - (ck.last || Date.now())) / 1000);
      const r = rate();
      if (r > 0 && away > 30) {
        const gained = Math.floor(r * away * 0.5);
        if (gained > 0) {
          earn(gained);
          KOZ.toast('Welcome back', { text: `Your pipelines shipped ${fmt(gained)} commits while you were away.`, icon: 'check' });
        }
      }
      ck.last = Date.now();
    },
    start() {
      this.catchUp();
      renderClicker();
      clearInterval(ckTimer);
      let prev = performance.now();
      let saveAt = 0;
      ckTimer = setInterval(() => {
        const now = performance.now();
        const dt = (now - prev) / 1000;
        prev = now;
        const r = rate();
        if (r) { earn(r * dt); renderClicker(); }
        saveAt += dt;
        if (saveAt > 3) { saveAt = 0; clicker.save(); }
      }, 200);
    },
    stop() { clearInterval(ckTimer); ckTimer = 0; this.save(); },
  };
  renderTile();

  /* ═════════════ Dialog + tabs ═════════════ */
  const dialog = $('#arcade-dialog');
  const tabs = $$('[role="tab"]', dialog);
  let currentTab = 'slope';

  function selectTab(name) {
    currentTab = name;
    tabs.forEach((t) => {
      const on = t.dataset.tab === name;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (name === 'slope') {
      clicker.stop();
      requestAnimationFrame(resizeSlope);
    } else {
      pause();
      clicker.start();
    }
  }
  tabs.forEach((t) => {
    t.addEventListener('click', () => selectTab(t.dataset.tab));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const i = tabs.indexOf(t);
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      next.focus();
      selectTab(next.dataset.tab);
    });
  });

  KOZ.openArcade = (tab = 'slope') => {
    KOZ.closeDialog($('#menu'));
    KOZ.closeDialog($('#palette'));
    KOZ.openDialog(dialog);
    selectTab(tab);
    if (tab === 'slope' && S.state !== 'running') setTimeout(() => startBtn.focus({ preventScroll: true }), 60);
  };
  dialog.addEventListener('close', () => {
    pause();
    clicker.stop();
  });
  $$('[data-open-arcade]').forEach((b) => b.addEventListener('click', () => KOZ.openArcade(b.dataset.openArcade)));

  window.addEventListener('pagehide', () => clicker.save());
})();