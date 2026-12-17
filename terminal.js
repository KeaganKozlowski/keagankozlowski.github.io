/* kzsh: the little shell in the hero. Add your own commands to COMMANDS below. */
(() => {
  'use strict';
  const KOZ = window.KOZ;
  const SITE = window.SITE;
  const term = document.getElementById('term');
  const body = document.getElementById('term-body');
  const out = document.getElementById('term-output');
  const form = document.getElementById('term-form');
  const input = document.getElementById('term-input');
  if (!term || !out) return;

  const esc = KOZ.esc;
  const ach = (id) => KOZ.achievements.unlock(id);
  const PROMPT = '<span class="prompt"><span class="prompt-long">visitor@koz.ski:</span>~$</span>';
  const started = Date.now();
  const history = KOZ.store.get('term-history', []);
  let hIndex = history.length;
  let busy = false;
  let introActive = false;

  const cmd = (c, label = c) => `<button type="button" class="t-link" data-cmd="${esc(c)}">${esc(label)}</button>`;
  const link = (url, label) => `<a class="t-link" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  const sleep = (ms) => new Promise((r) => setTimeout(r, KOZ.reduceMotion() ? 0 : ms));

  function print(html = '', cls = '') {
    const div = document.createElement('div');
    div.className = `tl ${cls}`.trim();
    div.innerHTML = html;
    out.appendChild(div);
    while (out.children.length > 250) out.firstElementChild.remove();
    body.scrollTop = body.scrollHeight;
    return div;
  }
  function uptime() {
    const s = Math.floor((Date.now() - started) / 1000);
    const m = Math.floor(s / 60);
    return m ? `${m}m ${s % 60}s` : `${s}s`;
  }

  /* ───────────── Commands ───────────── */
  const COMMANDS = {
    help: {
      desc: 'List the commands you can run',
      run() {
        ach('rtfm');
        const rows = Object.entries(COMMANDS)
          .filter(([, c]) => !c.hidden)
          .map(([name, c]) => `${cmd(name)}<span class="t-dim">${esc(c.desc)}</span>`)
          .join('');
        print(`<div class="t-grid">${rows}</div>`);
        print('<span class="t-dim">There are a few hidden commands too. Tab completes, ↑ and ↓ browse history.</span>');
      },
    },
    whoami: {
      desc: 'Who is Keagan?',
      run() {
        print(`<b>${esc(SITE.name)}</b>
Software developer and computer science student.
<span class="t-ok">●</span> ${esc(SITE.status)}.
See what I've built with ${cmd('projects')}, or say hi with ${cmd('contact')}.`);
      },
    },
    projects: {
      desc: 'List my projects',
      run() {
        SITE.projects.forEach((p, i) => {
          print(`<span class="t-acc">[${i + 1}]</span> ${cmd(`open ${i + 1}`, p.title)}  <span class="t-dim">${esc(p.tags.slice(0, 3).join(', '))}</span>`);
        });
        print('<span class="t-dim">Run open followed by a number, or select a project.</span>');
      },
    },
    open: {
      desc: 'Open a project, e.g. open 2',
      run(args) {
        const n = parseInt(args[0], 10);
        const p = SITE.projects[n - 1] || SITE.projects.find((x) => x.id === args[0]);
        if (!p) {
          print(`open: which project? Try ${cmd('open 1')} to ${cmd(`open ${SITE.projects.length}`)}.`, 't-warn');
          return;
        }
        print(`Opening <b>${esc(p.title)}</b>…`);
        setTimeout(() => KOZ.openProject(p.id), 250);
      },
    },
    skills: {
      desc: 'Languages and tools I use',
      run() {
        Object.entries(SITE.skills).forEach(([group, items]) => {
          print(`<span class="t-acc">${esc(group)}</span>\n  ${items.map(esc).join(', ')}`);
        });
      },
    },
    contact: {
      desc: 'How to reach me',
      run() {
        print(`Email     <a class="t-link" href="mailto:${esc(KOZ.email)}">${esc(KOZ.email)}</a>  ${cmd('copy email', '(copy)')}
GitHub    ${link(SITE.links.github, SITE.links.github.replace('https://', ''))}
LinkedIn  ${link(SITE.links.linkedin, SITE.links.linkedin.replace('https://', ''))}${SITE.cv ? `\nCV        ${link(SITE.cv, 'download')}` : ''}`);
      },
    },
    copy: {
      desc: 'Copy my email address',
      hidden: true,
      async run() {
        const ok = await KOZ.copyEmail();
        print(ok ? `<span class="t-ok">Copied ${esc(KOZ.email)} to your clipboard.</span>` : `Copy failed. The address is ${esc(KOZ.email)}.`);
      },
    },
    ls: {
      desc: 'List files',
      run(args) {
        if (args[0] && args[0].replace(/\/$/, '') === 'projects') return COMMANDS.projects.run([]);
        const files = [
          `<span class="t-acc">projects/</span>`, 'about.txt', 'contact.txt', 'skills.txt',
          SITE.cv ? 'cv.pdf' : null, `<span class="t-dim">.secrets</span>`,
        ].filter(Boolean);
        print(files.join('   '));
      },
    },
    cat: {
      desc: 'Read a file, e.g. cat about.txt',
      run(args) {
        const f = (args[0] || '').toLowerCase();
        if (f === 'about.txt') SITE.about.forEach((p) => print(esc(p)));
        else if (f === 'contact.txt') COMMANDS.contact.run([]);
        else if (f === 'skills.txt') COMMANDS.skills.run([]);
        else if (f === 'cv.pdf' && SITE.cv) { print('That one is binary. Opening it instead…'); window.open(SITE.cv, '_blank', 'noopener'); }
        else if (f === '.secrets') print(`Nice try. You've found ${KOZ.achievements.count()} of ${KOZ.achievements.total} achievements. ${cmd('achievements', 'See them')}`);
        else if (f.startsWith('projects')) print('cat: projects/ is a directory. Try ' + cmd('ls projects'));
        else print(`cat: ${esc(args[0] || '')}: No such file. Try ${cmd('ls')}.`, 't-warn');
      },
    },
    neofetch: {
      desc: 'System information, with style',
      run() {
        ach('neofetch');
        const art = `        /\\
       /  \\    /\\
      / /\\ \\  /  \\
     / /  \\ \\/ /\\ \\
    /_/    \\__/  \\_\\`;
        const info = [
          `<b>visitor</b>@<b>koz.ski</b>`,
          '<span class="t-dim">────────────────</span>',
          `<span class="t-acc">OS</span>      koz.ski, hand-built`,
          `<span class="t-acc">Host</span>    GitHub Pages`,
          `<span class="t-acc">Shell</span>   kzsh 2.0`,
          `<span class="t-acc">Uptime</span>  ${uptime()}`,
          `<span class="t-acc">Theme</span>   ${KOZ.theme.current()}, ${KOZ.theme.accent()} accent`,
          `<span class="t-acc">Trophies</span> ${KOZ.achievements.count()}/${KOZ.achievements.total}`,
          `<span class="t-acc">Local</span>   ${esc(KOZ.localTime || '')}`,
        ].join('\n');
        print(`<div class="t-fetch"><pre class="t-ascii">${art}</pre><div>${info}</div></div>`);
      },
    },
    theme: {
      desc: 'theme dark, light, red, blue, green or yellow',
      run(args) {
        const a = (args[0] || '').toLowerCase();
        if (!a) {
          print(`Current theme: ${KOZ.theme.current()}, ${KOZ.theme.accent()} accent.
Try ${cmd('theme dark')}, ${cmd('theme light')}, ${KOZ.theme.accents.map((x) => cmd(`theme ${x}`)).join(', ')}.`);
          return;
        }
        if (a === 'dark' || a === 'light') {
          if (KOZ.theme.current() !== a) KOZ.theme.toggle();
          print(`<span class="t-ok">Switched to ${a} mode.</span>`);
        } else if (a === 'toggle') {
          KOZ.theme.toggle();
          print(`<span class="t-ok">Switched to ${KOZ.theme.current()} mode.</span>`);
        } else if (KOZ.theme.setAccent(a)) {
          print(`<span class="t-ok">Accent set to ${a}.</span>`);
        } else {
          print(`theme: unknown option "${esc(a)}". Try ${cmd('theme')}.`, 't-warn');
        }
      },
    },
    ski: {
      desc: 'Play Slope, the ski game',
      run() {
        print('Waxing your skis…');
        setTimeout(() => KOZ.openArcade && KOZ.openArcade('slope'), 400);
      },
    },
    clicker: {
      desc: 'Play Commit clicker',
      run() {
        print('Opening your repository…');
        setTimeout(() => KOZ.openArcade && KOZ.openArcade('clicker'), 400);
      },
    },
    achievements: {
      desc: 'See which secrets you’ve found',
      run() {
        print(`You've found <b>${KOZ.achievements.count()}</b> of ${KOZ.achievements.total}.`);
        setTimeout(() => KOZ.openAchievements(), 300);
      },
    },
    snow: {
      desc: 'Let it snow (or stop it)',
      run() {
        const on = KOZ.snow && KOZ.snow.toggle();
        print(on ? '<span class="t-ok">Let it snow.</span> Run snow again to stop.' : 'Snow stopped. The last few flakes are still falling.');
      },
    },
    clear: {
      desc: 'Clear the screen',
      run() { out.innerHTML = ''; },
    },
    history: {
      desc: 'Show commands you’ve run',
      run() {
        if (!history.length) return print('No history yet.');
        history.slice(-15).forEach((h, i, arr) => print(`<span class="t-dim">${history.length - arr.length + i + 1}</span>  ${cmd(h)}`));
      },
    },
    date: { desc: 'Show the date', hidden: true, run() { print(new Date().toString()); } },
    uptime: { desc: 'How long you’ve been here', hidden: true, run() { print(`You've been on koz.ski for ${uptime()}.`); } },
    echo: { desc: 'Repeat something', hidden: true, run(args) { print(esc(args.join(' '))); } },
    pwd: { desc: 'Where am I?', hidden: true, run() { print('/home/visitor/koz.ski'); } },
    cd: { desc: 'Change directory', hidden: true, run(args) { print(args[0] ? `cd: you're already where the good stuff is. Try ${cmd('ls')}.` : '~'); } },
    ping: { desc: 'Is Keagan there?', hidden: true, run() { print(`PONG from koz.ski: time=0.4 ms\nKeagan is reachable at <a class="t-link" href="mailto:${esc(KOZ.email)}">${esc(KOZ.email)}</a>.`); } },
    coffee: { desc: 'Brew coffee', hidden: true, run() { print('HTTP 418: I\'m a teapot.', 't-warn'); } },
    hello: { desc: 'Say hello', hidden: true, run() { print(`Hello to you too. ${cmd('contact', 'Email me')} if you'd like to talk.`); } },
    hi: { desc: 'Say hi', hidden: true, run() { COMMANDS.hello.run([]); } },
    exit: { desc: 'Leave', hidden: true, run() { print(`There's no exit, only the ski lift. Try ${cmd('ski')}.`); } },
    vim: { desc: 'Edit something', hidden: true, run() { print('You are now trapped in vim. Just kidding. :q'); } },
    github: { desc: 'Open GitHub', hidden: true, run() { window.open(SITE.links.github, '_blank', 'noopener'); print('Opening GitHub in a new tab…'); } },
    linkedin: { desc: 'Open LinkedIn', hidden: true, run() { window.open(SITE.links.linkedin, '_blank', 'noopener'); print('Opening LinkedIn in a new tab…'); } },
    email: { desc: 'Show my email', hidden: true, run() { COMMANDS.contact.run([]); } },
    sudo: {
      desc: 'Do something with root privileges',
      hidden: true,
      async run(args) {
        const what = args.join(' ').toLowerCase();
        if (!/^hire[\s-]?keagan$/.test(what)) {
          print(`visitor is not in the sudoers file. This incident will be reported.\n<span class="t-dim">Recruiters might want to try</span> ${cmd('sudo hire-keagan')}`, 't-warn');
          return;
        }
        busy = true;
        print('[sudo] password for recruiter: ********');
        await sleep(600);
        print('Verifying credentials… <span class="t-ok">ok</span>');
        await sleep(500);
        print('Packing CV, projects and enthusiasm… <span class="t-ok">done</span>');
        await sleep(500);
        print(`<span class="t-ok">Success.</span> Email Keagan at <a class="t-link" href="mailto:${esc(KOZ.email)}">${esc(KOZ.email)}</a> ${cmd('copy email', '(copy)')}`);
        busy = false;
        ach('sudo');
        KOZ.confetti && KOZ.confetti(window.innerWidth * 0.7, window.innerHeight * 0.5);
      },
    },
    rm: {
      desc: 'Remove files',
      hidden: true,
      run(args) {
        const a = args.join(' ');
        if (/-\w*r\w*f|-\w*f\w*r/.test(a) || a.includes('/')) {
          const day = new Date().toLocaleDateString('en-GB', { weekday: 'long' });
          print(`rm: refusing to delete production on a ${day}.`, 't-warn');
          term.classList.remove('is-shaking');
          void term.offsetWidth;
          term.classList.add('is-shaking');
          document.documentElement.animate && !KOZ.reduceMotion() && document.querySelector('main').animate(
            [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
            { duration: 300, iterations: 2 },
          );
          ach('chaos');
        } else {
          print(`rm: ${esc(a || 'missing operand')}: permission denied`, 't-warn');
        }
      },
    },
    man: { desc: 'Manual pages', hidden: true, run() { COMMANDS.help.run([]); } },
  };
  KOZ.terminalCommands = COMMANDS;

  /* ───────────── Running commands ───────────── */
  let introCancelled = false;
  async function run(raw, { silent = false } = {}) {
    if (!silent && introActive) { introCancelled = true; input.value = ''; }
    const line = raw.trim();
    print(`${PROMPT} ${esc(line)}`, 'cmd');
    if (!line) return;
    if (!silent) {
      if (history[history.length - 1] !== line) history.push(line);
      while (history.length > 50) history.shift();
      KOZ.store.set('term-history', history);
      hIndex = history.length;
      ach('shell');
    }
    const [name, ...args] = line.split(/\s+/);
    const c = COMMANDS[name.toLowerCase()];
    if (!c) {
      const guess = Object.keys(COMMANDS).find((k) => k.startsWith(name.toLowerCase().slice(0, 2)) && !COMMANDS[k].hidden);
      print(`kzsh: command not found: ${esc(name)}. ${guess ? `Did you mean ${cmd(guess)}? ` : ''}Type ${cmd('help')} for a list.`, 't-warn');
      return;
    }
    try { await c.run(args, line); } catch (err) { print(`kzsh: ${esc(err.message)}`, 't-warn'); busy = false; }
  }
  KOZ.runCommand = run;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy) return;
    const v = input.value;
    input.value = '';
    run(v);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') {
      if (!history.length) return;
      e.preventDefault();
      hIndex = Math.max(0, hIndex - 1);
      input.value = history[hIndex] || '';
      requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      hIndex = Math.min(history.length, hIndex + 1);
      input.value = history[hIndex] || '';
    } else if (e.key === 'Tab' && input.value.trim()) {
      e.preventDefault();
      const v = input.value.trimStart().toLowerCase();
      const parts = v.split(/\s+/);
      let options;
      if (parts.length === 1) {
        options = Object.keys(COMMANDS).filter((k) => k.startsWith(parts[0]) && !COMMANDS[k].hidden);
        if (options.length === 1) input.value = options[0] + ' ';
      } else {
        const subs = {
          theme: ['dark', 'light', 'toggle', ...KOZ.theme.accents],
          cat: ['about.txt', 'contact.txt', 'skills.txt', '.secrets'],
          open: SITE.projects.map((_, i) => String(i + 1)),
          ls: ['projects/'],
          sudo: ['hire-keagan'],
        }[parts[0]] || [];
        options = subs.filter((s) => s.startsWith(parts[1] || ''));
        if (options.length === 1) input.value = `${parts[0]} ${options[0]}`;
      }
      if (options.length > 1) print(options.join('   '), 't-dim');
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      out.innerHTML = '';
    }
  });

  // Clicking anywhere in the terminal focuses the prompt (but not when selecting text).
  body.addEventListener('click', (e) => {
    const target = e.target.closest('[data-cmd]');
    if (target) {
      e.preventDefault();
      if (!busy) run(target.dataset.cmd);
      return;
    }
    if (e.target.closest('a')) return;
    if (window.getSelection && String(window.getSelection())) return;
    input.focus({ preventScroll: true });
  });

  // Suggested command chips under the terminal.
  document.querySelectorAll('.term-chips [data-cmd]').forEach((b) => {
    b.addEventListener('click', () => { if (!busy) run(b.dataset.cmd); });
  });

  /* ───────────── Intro: type out whoami ───────────── */
  async function intro() {
    print(`<span class="t-dim">Welcome to kzsh 2.0. Type</span> ${cmd('help')} <span class="t-dim">or pick a command below.</span>`);
    if (KOZ.reduceMotion()) {
      print(`${PROMPT} whoami`, 'cmd');
      COMMANDS.whoami.run([]);
      return;
    }
    introActive = true;
    input.addEventListener('keydown', () => { if (introActive) { introCancelled = true; input.value = ''; } }, { once: true });
    await sleep(1100);
    const text = 'whoami';
    for (let i = 1; i <= text.length && !introCancelled; i++) {
      input.value = text.slice(0, i);
      await sleep(85);
    }
    await sleep(250);
    introActive = false;
    if (introCancelled) return;
    input.value = '';
    await run(text, { silent: true });
  }
  intro();
})();