/* Core: storage, toasts, achievements, navigation, projects, about, contact,
   command palette, hero name animation and easter-egg triggers. */
(() => {
  'use strict';
  const KOZ = (window.KOZ = window.KOZ || {});
  const SITE = window.SITE;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  KOZ.$ = $;
  KOZ.$$ = $$;

  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  KOZ.reduceMotion = () => reduceMotionQuery.matches;
  KOZ.finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.documentElement.classList.toggle('is-fine', KOZ.finePointer && !('ontouchstart' in window && navigator.maxTouchPoints > 0 && !window.matchMedia('(any-hover: hover)').matches));
  KOZ.finePointer = document.documentElement.classList.contains('is-fine');
  KOZ.isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  KOZ.esc = esc;

  /* ───────────── Storage (never throws, e.g. in private browsing) ───────────── */
  KOZ.store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem('koz:' + key);
        return v === null ? fallback : JSON.parse(v);
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('koz:' + key, JSON.stringify(value)); } catch { /* ignore */ }
    },
    remove(key) {
      try { localStorage.removeItem('koz:' + key); } catch { /* ignore */ }
    },
  };
  const store = KOZ.store;

  /* ───────────── Toasts ───────────── */
  const toastRoot = $('#toasts');
  KOZ.toast = function toast(title, opts = {}) {
    const { text = '', icon = null, timeout = 3800 } = opts;
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    const iconHtml = icon
      ? `<span class="toast-icon"><svg class="icon" aria-hidden="true"><use href="#i-${icon}"/></svg></span>`
      : '';
    el.innerHTML = `${iconHtml}<span><span class="toast-title"></span>${text ? '<span class="toast-text" style="display:block"></span>' : ''}</span>`;
    el.querySelector('.toast-title').textContent = title;
    if (text) el.querySelector('.toast-text').textContent = text;
    // Toasts must sit above an open modal dialog, so move the stack into it.
    const openDialog = $$('dialog[open]').pop();
    const host = openDialog || document.body;
    if (toastRoot.parentElement !== host) host.appendChild(toastRoot);
    toastRoot.appendChild(el);
    while (toastRoot.children.length > 2) toastRoot.firstElementChild.remove();
    const leave = () => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 320);
    };
    setTimeout(leave, timeout);
    el.addEventListener('click', leave);
    return el;
  };
  document.addEventListener('close', () => {
    // When a dialog closes, put the toast stack back on the page.
    setTimeout(() => { if (!$$('dialog[open]').length) document.body.appendChild(toastRoot); }, 0);
  }, true);

  /* ───────────── Achievements ───────────── */
  const ACHIEVEMENTS = [
    { id: 'first-tracks', name: 'First tracks', desc: 'Visit koz.ski.' },
    { id: 'tour', name: 'Grand tour', desc: 'Visit every section of the page.' },
    { id: 'diligence', name: 'Due diligence', desc: 'Open every project.' },
    { id: 'night', name: 'Night skiing', desc: 'Switch between light and dark mode.' },
    { id: 'wax', name: 'Fresh wax', desc: 'Pick a new accent colour.' },
    { id: 'shell', name: 'Shell access', desc: 'Run a command in the terminal.' },
    { id: 'rtfm', name: 'Read the manual', desc: 'Run help in the terminal.' },
    { id: 'neofetch', name: 'Show-off', desc: 'Run neofetch.' },
    { id: 'palette', name: 'Power user', desc: 'Open the command palette.' },
    { id: 'hello', name: 'Say hello', desc: 'Copy or open Keagan’s email address.' },
    { id: 'off-piste', name: 'Off-piste', desc: 'Scroll to the very bottom.' },
    { id: 'slope', name: 'Fresh powder', desc: 'Start a run in Slope.' },
    { id: 'black-run', name: 'Black run', desc: 'Ski 1,000 m in one run.' },
    { id: 'ship-it', name: 'Ship it', desc: 'Ship 1,000 commits in Commit clicker.' },
    { id: 'sudo', name: 'Escalated', desc: 'Hire Keagan with root privileges.', secret: true, hint: 'Recruiters have special permissions in the terminal.' },
    { id: 'chaos', name: 'Chaos monkey', desc: 'Try to delete everything.', secret: true, hint: 'Some terminal commands are famous for the wrong reasons.' },
    { id: 'yeti', name: 'Yeti snack', desc: 'Get caught by the yeti.', secret: true, hint: 'Something lives further down the mountain.' },
    { id: 'konami', name: 'Up, up, down, down', desc: 'Enter the Konami code, or tap the logo five times.', secret: true, hint: 'A classic cheat code works here. On a phone, the logo is ticklish.' },
    { id: 'summit', name: 'Summit', desc: 'Find every other achievement.', secret: true, hint: 'Find everything else.' },
  ];
  const unlocked = new Set(store.get('ach', []).filter((id) => ACHIEVEMENTS.some((a) => a.id === id)));
  let freshlyUnlocked = null;

  function renderAchievementCounts() {
    const n = unlocked.size;
    const total = ACHIEVEMENTS.length;
    $$('[data-ach-count]').forEach((el) => (el.textContent = `${n}/${total}`));
    $$('[data-ach-found]').forEach((el) => (el.textContent = n));
    $$('[data-ach-total]').forEach((el) => (el.textContent = total));
    $$('[data-ach-progress]').forEach((el) => (el.style.width = `${(n / total) * 100}%`));
    $$('[data-ach-progressbar]').forEach((el) => {
      el.setAttribute('aria-valuenow', n);
      el.setAttribute('aria-valuemax', total);
      el.setAttribute('aria-valuemin', 0);
    });
    $$('[data-ach-count-text]').forEach((el) => (el.textContent = `${total - n ? `${total - n} achievements left to find.` : 'You found every achievement.'}`));
    $$('.ach-pill').forEach((el) => el.setAttribute('aria-label', `Achievements: ${n} of ${total} found`));
  }

  function renderAchievementList() {
    const list = $('#ach-list');
    if (!list) return;
    list.innerHTML = ACHIEVEMENTS.map((a) => {
      const got = unlocked.has(a.id);
      const hidden = a.secret && !got;
      const name = hidden ? 'Secret achievement' : a.name;
      const desc = hidden ? a.hint : a.desc;
      return `<li class="ach${got ? ' is-unlocked' : ''}${a.id === freshlyUnlocked ? ' is-new' : ''}">
        <span class="ach-badge"><svg class="icon" aria-hidden="true"><use href="#i-${got ? 'check' : 'lock'}"/></svg></span>
        <span><span class="ach-name">${esc(name)}</span><span class="ach-desc" style="display:block">${esc(desc)}</span></span>
        <span class="visually-hidden" hidden>${got ? 'Unlocked' : 'Locked'}</span>
      </li>`;
    }).join('');
  }

  function unlock(id) {
    if (unlocked.has(id)) return false;
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) return false;
    unlocked.add(id);
    freshlyUnlocked = id;
    store.set('ach', [...unlocked]);
    renderAchievementCounts();
    renderAchievementList();
    const left = ACHIEVEMENTS.length - unlocked.size;
    KOZ.toast(a.name, {
      text: id === 'first-tracks' ? `Achievement unlocked. ${left} more are hidden around the site.` : `${a.desc} ${left ? `${left} to go.` : ''}`.trim(),
      icon: 'trophy',
      timeout: id === 'first-tracks' ? 5500 : 4200,
    });
    $$('.ach-pill').forEach((p) => {
      p.classList.remove('is-bumped');
      void p.offsetWidth;
      p.classList.add('is-bumped');
    });
    if (navigator.vibrate && !KOZ.finePointer && navigator.userActivation && navigator.userActivation.hasBeenActive) { try { navigator.vibrate(30); } catch { /* ignore */ } }
    document.dispatchEvent(new CustomEvent('koz:achievement', { detail: a }));
    if (id === 'summit') {
      KOZ.confetti && KOZ.confetti();
    } else if (unlocked.size === ACHIEVEMENTS.length - 1 && !unlocked.has('summit')) {
      setTimeout(() => unlock('summit'), 1400);
    }
    return true;
  }

  KOZ.achievements = {
    list: ACHIEVEMENTS,
    unlock,
    has: (id) => unlocked.has(id),
    count: () => unlocked.size,
    total: ACHIEVEMENTS.length,
    reset() {
      unlocked.clear();
      store.set('ach', []);
      renderAchievementCounts();
      renderAchievementList();
    },
  };

  /* ───────────── Dialog helpers ───────────── */
  function openDialog(dlg) {
    if (!dlg) return;
    if (!dlg.open) {
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
    }
    document.body.classList.add('has-dialog');
  }
  function closeDialog(dlg) {
    if (dlg && dlg.open) dlg.close();
  }
  KOZ.openDialog = openDialog;
  KOZ.closeDialog = closeDialog;

  $$('dialog').forEach((dlg) => {
    dlg.addEventListener('close', () => {
      if (!$$('dialog[open]').length) document.body.classList.remove('has-dialog');
    });
    // Click on the dimmed backdrop closes the dialog.
    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) dlg.close();
    });
    $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
  });

  const achDialog = $('#achievements');
  KOZ.openAchievements = () => {
    closeDialog($('#menu'));
    renderAchievementList();
    openDialog(achDialog);
    freshlyUnlocked = null;
  };
  $('#ach-reset')?.addEventListener('click', () => {
    if (window.confirm('Reset all of your achievements? Game scores are kept.')) {
      KOZ.achievements.reset();
      KOZ.toast('Progress reset', { text: 'Every achievement is locked again. Happy hunting.' });
    }
  });

  /* ───────────── Content from data.js ───────────── */
  $$('[data-site]').forEach((el) => {
    const v = SITE[el.dataset.site];
    if (v) el.textContent = v;
  });
  $$('[data-link]').forEach((el) => {
    const url = SITE.links[el.dataset.link];
    if (url) el.href = url;
    else el.closest('li')?.setAttribute('hidden', '');
  });
  $$('[data-cv]').forEach((el) => {
    if (SITE.cv) { el.href = SITE.cv; el.hidden = false; }
  });
  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
  $$('[data-mod-key]').forEach((el) => (el.textContent = KOZ.isMac ? '⌘' : 'Ctrl'));

  /* ───────────── Email (assembled here so scrapers don't see it in the HTML) ───────────── */
  const email = `${SITE.email.user}@${SITE.email.domain}`;
  KOZ.email = email;
  $$('[data-email]').forEach((el) => {
    el.textContent = email;
    el.href = `mailto:${email}`;
    el.addEventListener('click', () => unlock('hello'));
  });

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  }
  KOZ.copyText = copyText;

  KOZ.copyEmail = async () => {
    const ok = await copyText(email);
    if (ok) {
      KOZ.toast('Email copied', { text: email, icon: 'check' });
      unlock('hello');
    } else {
      KOZ.toast('Couldn’t copy automatically', { text: `The address is ${email}` });
    }
    return ok;
  };
  $$('[data-copy-email]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await KOZ.copyEmail();
      if (!ok) return;
      const label = btn.querySelector('span');
      btn.classList.add('is-done');
      if (label) label.textContent = 'Copied';
      setTimeout(() => {
        btn.classList.remove('is-done');
        if (label) label.textContent = 'Copy email';
      }, 2000);
    });
  });

  /* ───────────── Projects ───────────── */
  const projectList = $('#projects');
  const filterRoot = $('#filters');
  const emptyMsg = $('#projects-empty');
  const opened = new Set(store.get('opened', []));
  let activeFilter = 'All';

  const statValue = (v) => (v === '{achievements}' ? String(ACHIEVEMENTS.length) : v);

  projectList.innerHTML = SITE.projects.map((p) => {
    const tags = p.tags.map((t) => `<span class="tag" data-tag="${esc(t)}">${esc(t)}</span>`).join('');
    const details = p.details.map((d) => `<p>${esc(d)}</p>`).join('');
    const stat = p.stat
      ? `<span class="stat-value">${esc(statValue(p.stat.value))}</span><span class="stat-label">${esc(p.stat.label)}</span>`
      : '';
    const links = (p.links || []).length
      ? `<div class="project-links">${p.links.map((l) => `<a class="btn btn-quiet" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}<svg class="icon" aria-hidden="true"><use href="#i-external"/></svg></a>`).join('')}</div>`
      : '';
    return `<li class="project" id="${esc(p.id)}">
      <h3>
        <button class="project-toggle" type="button" aria-expanded="false" aria-controls="panel-${esc(p.id)}">
          <span class="project-title">${esc(p.title)}</span>
          <span class="project-summary">${esc(p.summary)}</span>
          <span class="project-tags">${tags}</span>
          <span class="project-icon" aria-hidden="true"></span>
        </button>
      </h3>
      <div class="project-panel" id="panel-${esc(p.id)}" role="region" aria-label="${esc(p.title)} details">
        <div class="project-panel-inner">
          <div class="project-detail">
            <div>${details}</div>
            <div>${stat}${links}</div>
          </div>
        </div>
      </div>
    </li>`;
  }).join('');

  function setProjectOpen(li, open) {
    const btn = $('.project-toggle', li);
    li.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    const panel = $('.project-panel', li);
    panel.inert = !open;
    if (open) {
      opened.add(li.id);
      store.set('opened', [...opened]);
      if (SITE.projects.every((p) => opened.has(p.id))) unlock('diligence');
    }
  }
  $$('.project', projectList).forEach((li) => {
    setProjectOpen(li, false);
    $('.project-toggle', li).addEventListener('click', () => setProjectOpen(li, !li.classList.contains('is-open')));
  });

  KOZ.projects = SITE.projects;
  KOZ.openProject = (id) => {
    const li = document.getElementById(id);
    if (!li) return false;
    if (li.classList.contains('is-hidden')) applyFilter('All');
    setProjectOpen(li, true);
    li.scrollIntoView({ behavior: KOZ.reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    return true;
  };

  // Filters: categories first, then individual tags are matched too (used by the toolbox).
  const categories = ['All', ...new Set(SITE.projects.flatMap((p) => p.categories))];
  filterRoot.innerHTML = categories.map((c) => `<button class="chip" type="button" data-filter="${esc(c)}" aria-pressed="${c === 'All'}">${esc(c)}</button>`).join('');

  function applyFilter(f) {
    activeFilter = f;
    let shown = 0;
    SITE.projects.forEach((p) => {
      const li = document.getElementById(p.id);
      const match = f === 'All' || p.categories.includes(f) || p.tags.includes(f);
      li.classList.toggle('is-hidden', !match);
      if (match) shown++;
      $$('.tag', li).forEach((t) => t.classList.toggle('is-match', f !== 'All' && t.dataset.tag === f));
    });
    $$('.chip', filterRoot).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === f)));
    if (!categories.includes(f)) {
      // A tag filter from the toolbox: show it as a temporary chip.
      let chip = $('[data-temp]', filterRoot);
      if (!chip) {
        chip = document.createElement('button');
        chip.className = 'chip';
        chip.type = 'button';
        chip.dataset.temp = '';
        filterRoot.appendChild(chip);
      }
      chip.dataset.filter = f;
      chip.textContent = `${f} ×`;
      chip.setAttribute('aria-pressed', 'true');
      chip.setAttribute('aria-label', `Showing ${f} projects. Select to clear filter`);
    } else {
      $('[data-temp]', filterRoot)?.remove();
    }
    emptyMsg.hidden = shown > 0;
    if (!shown) {
      emptyMsg.innerHTML = `None of the projects here use ${esc(f)} yet. <button class="link-btn" type="button" data-filter-reset>Show all projects</button>`;
    }
  }
  KOZ.filterProjects = applyFilter;
  filterRoot.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    applyFilter(chip.hasAttribute('data-temp') ? 'All' : chip.dataset.filter);
  });
  emptyMsg.addEventListener('click', (e) => { if (e.target.closest('[data-filter-reset]')) applyFilter('All'); });

  /* ───────────── About ───────────── */
  $('#about-copy').innerHTML = SITE.about.map((p) => `<p>${esc(p)}</p>`).join('');

  if (SITE.experience && SITE.experience.length) {
    $('#experience-fact').hidden = false;
    $('#experience').innerHTML = SITE.experience
      .map((x) => `<li><b>${esc(x.role)}${x.org ? `, ${esc(x.org)}` : ''}</b><span>${esc(x.when || '')}${x.note ? `. ${esc(x.note)}` : ''}</span></li>`)
      .join('');
  }

  const allTags = new Set(SITE.projects.flatMap((p) => p.tags));
  $('#toolbox').innerHTML = Object.entries(SITE.skills).map(([group, items]) => `
    <div class="toolbox-group">
      <span class="toolbox-group-name">${esc(group)}</span>
      <div class="toolbox-tags">${items.map((s) => `<button type="button" data-skill="${esc(s)}"${allTags.has(s) ? '' : ' data-orphan'}>${esc(s)}</button>`).join('')}</div>
    </div>`).join('');
  $('#toolbox').addEventListener('click', (e) => {
    const b = e.target.closest('[data-skill]');
    if (!b) return;
    applyFilter(b.dataset.skill);
    $('#work').scrollIntoView({ behavior: KOZ.reduceMotion() ? 'auto' : 'smooth' });
  });

  // Live clock in Keagan's time zone, with a guess at what he's doing.
  const clockEl = $('#clock');
  const clockNote = $('#clock-note');
  function tick() {
    const now = new Date();
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: SITE.timeZone });
    const parts = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', weekday: 'short', hourCycle: 'h23', timeZone: SITE.timeZone }).formatToParts(now);
    const hour = Number(parts.find((p) => p.type === 'hour').value);
    const day = parts.find((p) => p.type === 'weekday').value;
    const weekend = day === 'Sat' || day === 'Sun';
    let note;
    if (hour < 7) note = 'so I’m probably asleep.';
    else if (hour < 9) note = 'so I’m probably on my first coffee.';
    else if (hour < 17) note = weekend ? 'so I’m probably out, or building something.' : 'so I’m probably at work.';
    else if (hour < 23) note = 'so I’m probably building something.';
    else note = 'so I should probably be asleep.';
    clockEl.textContent = fmt.format(now);
    clockNote.textContent = note;
    KOZ.localTime = `${fmt.format(now)}, ${note}`;
  }
  tick();
  setInterval(tick, 20000);

  /* ───────────── Navigation ───────────── */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const menu = $('#menu');
  $$('[data-open-menu]').forEach((b) => b.addEventListener('click', () => openDialog(menu)));
  $$('.menu-links a', menu).forEach((a) => a.addEventListener('click', () => menu.close()));

  const sectionIds = ['work', 'about', 'arcade', 'contact'];
  const seen = new Set();
  const navLinks = $$('[data-nav]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === id));
        seen.add(id);
        if (sectionIds.every((s) => seen.has(s))) unlock('tour');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sectionIds.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });

    const topIo = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) navLinks.forEach((a) => a.classList.remove('is-active'));
    }, { rootMargin: '-45% 0px -50% 0px' });
    topIo.observe($('#top'));

    const footIo = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { unlock('off-piste'); seen.add('contact'); if (sectionIds.every((s) => seen.has(s))) unlock('tour'); }
    }, { threshold: 0.9 });
    footIo.observe($('#footer'));
  }

  $$('[data-open-achievements]').forEach((b) => b.addEventListener('click', KOZ.openAchievements));
  $$('[data-cmd-focus]').forEach((b) => b.addEventListener('click', () => {
    $('#top').scrollIntoView({ behavior: KOZ.reduceMotion() ? 'auto' : 'smooth' });
    setTimeout(() => $('#term-input')?.focus({ preventScroll: true }), 500);
  }));

  /* ───────────── Hero name: stretches open on load, squishes near the cursor ───────────── */
  const heroName = $('#hero-name');
  const chars = [];
  $$('.line', heroName).forEach((line) => {
    const text = line.textContent;
    line.textContent = '';
    [...text].forEach((c) => {
      const span = document.createElement('span');
      span.className = 'ch';
      span.textContent = c;
      line.appendChild(span);
      chars.push(span);
    });
  });

  function openName() {
    if (KOZ.reduceMotion()) { heroName.classList.add('is-ready'); return; }
    chars.forEach((c, i) => { c.style.transitionDelay = `${i * 45}ms`; });
    requestAnimationFrame(() => requestAnimationFrame(() => heroName.classList.add('is-ready')));
    setTimeout(() => { chars.forEach((c) => (c.style.transitionDelay = '')); measure(); }, chars.length * 45 + 700);
  }
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]).then(openName);
  } else openName();

  // Cache letter centres at rest so squishing doesn't feed back into itself.
  let centres = [];
  function measure() {
    centres = chars.map((c) => {
      const r = c.getBoundingClientRect();
      return { x: r.left + r.width / 2 + window.scrollX, y: r.top + r.height / 2 + window.scrollY };
    });
  }
  window.addEventListener('resize', () => { clearTimeout(measure.t); measure.t = setTimeout(measure, 200); });

  if (KOZ.finePointer && !KOZ.reduceMotion()) {
    let raf = 0;
    let px = 0;
    let py = 0;
    heroName.addEventListener('pointermove', (e) => {
      px = e.pageX;
      py = e.pageY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!centres.length) measure();
        const size = parseFloat(getComputedStyle(heroName).fontSize);
        const sigma = size * 0.55;
        chars.forEach((c, i) => {
          const dx = px - centres[i].x;
          const dy = (py - centres[i].y) * 1.6;
          const k = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
          c.style.setProperty('--w', (125 - 63 * k).toFixed(1));
          c.style.setProperty('--g', (800 + 100 * k).toFixed(0));
          c.classList.toggle('is-hot', k > 0.6);
        });
      });
    });
    heroName.addEventListener('pointerleave', () => {
      chars.forEach((c) => { c.style.removeProperty('--w'); c.style.removeProperty('--g'); c.classList.remove('is-hot'); });
    });
  }

  // Tap or click the name for a wave through the letters.
  heroName.addEventListener('click', () => {
    if (KOZ.reduceMotion()) return;
    chars.forEach((c, i) => {
      setTimeout(() => {
        c.style.setProperty('--w', '62');
        c.style.setProperty('--g', '900');
        c.classList.add('is-hot');
        setTimeout(() => { c.style.removeProperty('--w'); c.style.removeProperty('--g'); c.classList.remove('is-hot'); }, 260);
      }, i * 40);
    });
  });

  /* ───────────── Easter eggs: Konami code and logo taps ───────────── */
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let konamiPos = 0;
  function triggerKonami() {
    unlock('konami');
    if (KOZ.snow) {
      KOZ.snow.start();
      KOZ.toast('Let it snow', { text: 'Type snow in the terminal to turn it off again.' });
    }
  }
  document.addEventListener('keydown', (e) => {
    const k = (e.key || '').toLowerCase();
    if (k === KONAMI[konamiPos]) {
      konamiPos++;
      if (konamiPos === KONAMI.length) { konamiPos = 0; triggerKonami(); }
    } else {
      konamiPos = k === KONAMI[0] ? 1 : 0;
    }
  });

  let taps = [];
  $('#logo').addEventListener('click', () => {
    const now = Date.now();
    taps = taps.filter((t) => now - t < 2000);
    taps.push(now);
    if (taps.length >= 5) { taps = []; triggerKonami(); }
  });

  /* ───────────── Command palette (Ctrl/⌘ + K) ───────────── */
  const palette = $('#palette');
  const pInput = $('#palette-input');
  const pList = $('#palette-list');
  const go = (id) => () => document.getElementById(id).scrollIntoView({ behavior: KOZ.reduceMotion() ? 'auto' : 'smooth' });
  const COMMANDS = [
    { group: 'Go to', label: 'Projects', hint: 'Selected work', run: go('work') },
    { group: 'Go to', label: 'About', hint: 'Bio and toolbox', run: go('about') },
    { group: 'Go to', label: 'Arcade', hint: 'Games and achievements', run: go('arcade') },
    { group: 'Go to', label: 'Contact', hint: 'Email and profiles', run: go('contact') },
    ...SITE.projects.map((p) => ({ group: 'Projects', label: p.title, hint: p.tags.slice(0, 2).join(', '), keywords: p.tags.join(' '), run: () => KOZ.openProject(p.id) })),
    { group: 'Actions', label: 'Copy email address', hint: email, run: () => KOZ.copyEmail() },
    { group: 'Actions', label: 'Toggle dark mode', hint: 'Theme', keywords: 'light theme night', run: () => KOZ.theme.toggle() },
    { group: 'Actions', label: 'Play Slope', hint: 'Ski game', keywords: 'game ski yeti', run: () => KOZ.openArcade && KOZ.openArcade('slope') },
    { group: 'Actions', label: 'Play Commit clicker', hint: 'Clicker game', keywords: 'game idle', run: () => KOZ.openArcade && KOZ.openArcade('clicker') },
    { group: 'Actions', label: 'Show achievements', hint: 'Trophies', keywords: 'trophy secrets', run: () => KOZ.openAchievements() },
    { group: 'Actions', label: 'Let it snow', hint: 'Toggle snow', keywords: 'winter effect', run: () => KOZ.snow && KOZ.snow.toggle() },
    { group: 'Actions', label: 'Focus the terminal', hint: 'kzsh', keywords: 'shell command line', run: () => { $('#top').scrollIntoView(); setTimeout(() => $('#term-input').focus({ preventScroll: true }), 50); } },
    { group: 'Links', label: 'GitHub', hint: 'Opens in a new tab', run: () => window.open(SITE.links.github, '_blank', 'noopener') },
    { group: 'Links', label: 'LinkedIn', hint: 'Opens in a new tab', run: () => window.open(SITE.links.linkedin, '_blank', 'noopener') },
    ...(SITE.cv ? [{ group: 'Links', label: 'Download CV', hint: 'PDF', run: () => window.open(SITE.cv, '_blank', 'noopener') }] : []),
  ];
  let pResults = COMMANDS;
  let pIndex = 0;

  function score(cmd, q) {
    if (!q) return 1;
    const hay = `${cmd.label} ${cmd.group} ${cmd.keywords || ''} ${cmd.hint || ''}`.toLowerCase();
    if (cmd.label.toLowerCase().startsWith(q)) return 3;
    if (hay.includes(q)) return 2;
    // Loose subsequence match: "dkmd" finds "dark mode".
    let i = 0;
    for (const ch of hay) if (ch === q[i]) i++;
    return i === q.length ? 1 : 0;
  }
  function renderPalette() {
    const q = pInput.value.trim().toLowerCase();
    pResults = COMMANDS.map((c) => [c, score(c, q)]).filter(([, s]) => s > 0).sort((a, b) => (q ? b[1] - a[1] : 0)).map(([c]) => c);
    pIndex = Math.min(pIndex, Math.max(0, pResults.length - 1));
    if (!pResults.length) {
      pList.innerHTML = `<li class="palette-empty">Nothing matches “${esc(pInput.value)}”. Try “projects”, “email” or “snow”.</li>`;
      pInput.removeAttribute('aria-activedescendant');
      return;
    }
    let lastGroup = null;
    pList.innerHTML = pResults.map((c, i) => {
      const head = !q && c.group !== lastGroup ? `<li class="palette-group" role="presentation">${esc(c.group)}</li>` : '';
      lastGroup = c.group;
      return `${head}<li class="palette-item" role="option" id="pal-${i}" data-i="${i}" aria-selected="${i === pIndex}">
        <span class="palette-label">${esc(c.label)}</span><span class="palette-hint">${esc(c.hint || '')}</span></li>`;
    }).join('');
    pInput.setAttribute('aria-activedescendant', `pal-${pIndex}`);
    $(`#pal-${pIndex}`)?.scrollIntoView({ block: 'nearest' });
  }
  function runPalette(i) {
    const cmd = pResults[i];
    if (!cmd) return;
    palette.close();
    setTimeout(() => cmd.run(), 60);
  }
  KOZ.openPalette = () => {
    closeDialog(menu);
    pInput.value = '';
    pIndex = 0;
    renderPalette();
    openDialog(palette);
    pInput.focus();
    unlock('palette');
  };
  pInput.addEventListener('input', () => { pIndex = 0; renderPalette(); });
  pInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); pIndex = (pIndex + 1) % Math.max(1, pResults.length); renderPalette(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); pIndex = (pIndex - 1 + pResults.length) % Math.max(1, pResults.length); renderPalette(); }
    else if (e.key === 'Enter') { e.preventDefault(); runPalette(pIndex); }
  });
  pList.addEventListener('click', (e) => {
    const item = e.target.closest('.palette-item');
    if (item) runPalette(Number(item.dataset.i));
  });
  pList.addEventListener('mousemove', (e) => {
    const item = e.target.closest('.palette-item');
    if (item && Number(item.dataset.i) !== pIndex) { pIndex = Number(item.dataset.i); renderPalette(); }
  });
  $$('[data-open-palette]').forEach((b) => b.addEventListener('click', KOZ.openPalette));

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette.open) palette.close();
      else KOZ.openPalette();
    }
  });

  /* ───────────── Start ───────────── */
  renderAchievementCounts();
  renderAchievementList();
  setTimeout(() => unlock('first-tracks'), 1600);

  // Deep links like koz.ski/#spam open that project.
  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash && SITE.projects.some((p) => p.id === hash)) setTimeout(() => KOZ.openProject(hash), 300);
})();