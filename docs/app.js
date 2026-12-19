'use strict';
(() => {
  const KEY = 'easy-github-profile';
  const STEPS = ['intro', 'user', 'name', 'role', 'about', 'skills', 'learning', 'projects', 'contact', 'look', 'publish'];
  const OPTIONAL = ['role', 'about', 'skills', 'learning', 'projects', 'contact'];
  const QUESTIONS = STEPS.length - 2;
  const $ = (id) => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const saved = load();
  const a = { skills: [], projects: [], contact: {}, look: 'clean', emoji: false, ...saved.answers };
  const guess = (navigator.language || 'en').slice(0, 2);
  let lang = TEXTS[saved.lang] ? saved.lang : TEXTS[guess] ? guess : 'en';
  let step = 'intro';
  let farthest = STEPS.includes(saved.step) ? saved.step : 'intro';
  let gh = null; // public data of the GitHub account, when found
  let repos = null;
  let current;
  const t = () => TEXTS[lang];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ answers: a, lang, step: farthest })); } catch { /* private window */ } };

  // Builds elements without HTML strings, so nothing typed can become code
  const h = (tag, props, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k in el) el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat().filter((x) => x != null && x !== false));
    return el;
  };
  const btn = (label, onclick, cls = 'plain', more) => h('button', { type: 'button', class: cls, onclick, ...more }, label);
  const out = (label, href, cls = 'plain', onclick) => h('a', { class: cls, href, target: '_blank', rel: 'noopener', onclick }, label);

  const api = async (path) => {
    const r = await fetch('https://api.github.com/' + path, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('GitHub answered ' + r.status);
    return r.json();
  };

  /* ---------- preview ---------- */
  const words = () => TEXTS[a.readme || lang].readme;
  const markdown = () => Profile.markdown(Profile.blocks(a, words()));
  const spans = (list) => list.map((s) => {
    const text = s.text.split('\n').flatMap((line, i) => (i ? [h('br'), line] : [line]));
    const inner = s.href ? [h('a', { href: s.href, target: '_blank', rel: 'noopener' }, text)] : text;
    return h(s.bold ? 'b' : 'span', null, inner);
  });
  const draw = {
    h1: (b) => h('h1', null, b.text),
    h2: (b) => h('h2', null, b.text),
    p: (b) => h('p', null, spans(b.spans)),
    list: (b) => h('ul', null, b.items.map((i) => h('li', null, spans(i)))),
    table: (b) => h('table', null, h('thead', null, h('tr', null, b.head.map((x) => h('th', null, x)))),
      h('tbody', null, b.rows.map((r) => h('tr', null, r.map((s) => h('td', null, spans([s]))))))),
    badges: (b) => h('p', { class: 'badges' }, b.items.map((i) => {
      const img = h('img', { alt: i.alt, src: i.src, height: 20 });
      return i.href ? h('a', { href: i.href, target: '_blank', rel: 'noopener' }, img) : img;
    }))
  };
  const preview = () => {
    const list = Profile.blocks(a, words());
    const nodes = list.map((b) => {
      const el = draw[b.type](b);
      if (b.center) el.classList.add('center');
      if (b.from === step) el.classList.add('now');
      return [b.from, el];
    });
    // Dashed lines show where the next answers will go
    for (const from of ['name', 'role', 'about']) {
      if (list.some((b) => b.from === from) || STEPS.indexOf(step) > STEPS.indexOf(from)) continue;
      const center = a.look !== 'clean' && from !== 'about';
      nodes.push([from, h('p', { class: 'ghost' + (from === 'name' ? ' big' : '') + (center ? ' center' : '') }, t().ghost[from])]);
    }
    const order = ['name', 'role', ...(a.look === 'colour' ? ['contact'] : []), 'about', 'skills', 'learning', 'projects', 'contact'];
    nodes.sort((x, y) => order.indexOf(x[0]) - order.indexOf(y[0]));
    $('page').replaceChildren(...nodes.map((n) => n[1]));
    $('handle').textContent = a.user || t().user.example;
    $('avatar').replaceChildren(...(gh?.avatar_url ? [h('img', { src: gh.avatar_url + '&s=80', alt: '', width: 40, height: 40 })] : []));
  };
  const changed = () => { save(); preview(); };

  /* ---------- pieces of the questions ---------- */
  const note = () => h('p', { class: 'note', role: 'alert' });
  let fields = 0;
  const field = (label, value, oninput, { example = '', area = false, max = 200, hide = false, error } = {}) => {
    const input = h(area ? 'textarea' : 'input', {
      id: 'f' + ++fields, maxLength: max, placeholder: example, autocomplete: 'off', spellcheck: area, oninput: (e) => oninput(e.target.value)
    });
    if (area) input.rows = 6; else input.type = 'text';
    if (error) input.setAttribute('aria-describedby', error);
    input.value = value || '';
    return h('div', { class: 'field' }, h('label', { htmlFor: input.id, class: hide ? 'sr' : '' }, label), input);
  };
  const examples = (list, use) => h('div', { class: 'chips' }, list.map((x) => btn(x.trim(), () => use(x), 'chip')));
  const simple = (id, { area, required } = {}) => {
    const w = t()[id];
    const box = field(w.label, a[id], (v) => { a[id] = v; changed(); }, { area, example: w.example, max: area ? 1200 : 160, hide: true });
    const input = box.querySelector('input, textarea');
    const error = note();
    const use = (x) => {
      input.value = area && input.value.trim() ? input.value.trimEnd() + ' ' + x : x;
      a[id] = input.value;
      changed();
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    };
    const ready = () => {
      if (!required || input.value.trim()) return true;
      error.textContent = w.need;
      input.focus();
      return false;
    };
    return { body: [w.examples && examples(w.examples, use), box, error], ready };
  };

  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* old browser */ }
    const area = h('textarea', { class: 'sr' });
    area.value = text;
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  };

  const fillFrom = (u) => {
    gh = u;
    if (!a.name && u.name) a.name = u.name.slice(0, 160);
    if (!a.role && u.bio) a.role = u.bio.replace(/\s+/g, ' ').trim().slice(0, 160);
    if (!a.contact.site && u.blog && Profile.toUrl(u.blog)) a.contact.site = u.blog;
    if (!a.contact.x && u.twitter_username) a.contact.x = '@' + u.twitter_username;
  };

  /* ---------- the questions ---------- */
  const views = {
    intro: () => {
      const w = t().intro;
      const started = STEPS.indexOf(farthest) > 1;
      return {
        text: w.help,
        body: [h('div', { class: 'row' }, btn(w.start, () => go('user'), 'main'), started && btn(w.resume, () => go(farthest)))],
        nav: false
      };
    },

    user: () => {
      const w = t().user;
      const error = note();
      const area = h('div');
      let typed = a.user || '';
      const box = field(w.label, typed, (v) => { typed = v; }, { example: w.example, max: 80 });
      const input = box.querySelector('input');
      input.setAttribute('autocapitalize', 'none');
      const later = () => { a.user = ''; gh = null; save(); go('name'); };
      const none = btn(w.none, () => area.replaceChildren(h('div', { class: 'card' }, h('p', null, w.noneHelp),
        h('div', { class: 'row' }, out(w.signup, 'https://github.com/signup'), btn(w.later, later)))), 'link');
      const ready = async () => {
        const user = typed.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/^@/, '').replace(/\/.*$/, '');
        area.replaceChildren();
        error.textContent = '';
        if (!Profile.validUser(user)) { error.textContent = w.invalid; input.focus(); return false; }
        if (gh && gh.login === user && a.user === user) return true;
        error.textContent = w.checking;
        let found;
        try { found = await api('users/' + user); } catch {
          // GitHub did not answer: trust what was typed
          a.user = user; gh = null; repos = null; changed();
          return true;
        }
        error.textContent = '';
        if (!found) { error.textContent = w.missing.replace('{user}', () => user); input.focus(); return false; }
        const yes = btn(w.yes, () => { a.user = found.login; repos = null; fillFrom(found); changed(); go('name'); }, 'main');
        const no = btn(w.no, () => { area.replaceChildren(); input.focus(); });
        area.replaceChildren(h('div', { class: 'card me' }, h('img', { src: found.avatar_url + '&s=128', alt: '', width: 64, height: 64 }),
          h('div', null, h('p', null, w.is), h('p', { class: 'strong' }, found.name || found.login), h('div', { class: 'row' }, yes, no))));
        yes.focus();
        return false;
      };
      return { body: [box, error, none, area], ready };
    },

    name: () => simple('name', { required: true }),
    role: () => simple('role'),
    about: () => simple('about', { area: true }),
    learning: () => simple('learning'),

    skills: () => {
      const w = t().skills;
      const known = Object.values(Profile.SKILLS).flat().map((s) => s[0]);
      const chip = (name) => btn(name, (e) => {
        const on = !a.skills.includes(name);
        a.skills = on ? [...a.skills, name] : a.skills.filter((x) => x !== name);
        e.currentTarget.setAttribute('aria-pressed', String(on));
        changed();
      }, 'chip', { 'aria-pressed': String(a.skills.includes(name)) });
      const mine = h('div', { class: 'chips' }, a.skills.filter((s) => !known.includes(s)).map(chip));
      const groups = Object.entries(Profile.SKILLS).map(([group, list]) =>
        h('fieldset', null, h('legend', null, w[group]), h('div', { class: 'chips' }, list.map((s) => chip(s[0])))));
      const box = field(w.other, '', () => {}, { example: w.otherExample, max: 40 });
      const input = box.querySelector('input');
      const add = () => {
        const name = input.value.trim().replace(/\s+/g, ' ');
        input.value = '';
        if (!name) return;
        const same = [...known, ...a.skills].find((s) => s.toLowerCase() === name.toLowerCase()) || name;
        if (!a.skills.includes(same)) a.skills = [...a.skills, same];
        const shown = [...groups, mine].flatMap((g) => [...g.querySelectorAll('.chip')]).find((c) => c.textContent === same);
        if (shown) shown.setAttribute('aria-pressed', 'true'); else mine.append(chip(same));
        changed();
        input.focus();
      };
      return { body: [...groups, h('div', { class: 'inline' }, box, btn(t().add, add)), mine], enter: add, ready: () => { add(); return true; } };
    },

    projects: () => {
      const w = t().projects;
      const error = note();
      const list = h('div', { class: 'stack' });
      const found = h('div', { class: 'stack' });
      const full = () => a.projects.length >= 4;
      const boxes = [field(w.name, '', () => {}, { example: w.nameExample, max: 80 }), field(w.url, '', () => {}, { example: w.urlExample, max: 300 }),
        field(w.text, '', () => {}, { example: w.textExample, max: 160 })];
      const inputs = boxes.map((b) => b.querySelector('input'));
      const show = () => {
        list.replaceChildren(...a.projects.map((p, i) => h('div', { class: 'card item' },
          h('div', null, h('p', { class: 'strong' }, p.name), p.text && h('p', null, p.text)),
          btn(t().remove, () => { a.projects.splice(i, 1); changed(); show(); }, 'link', { 'aria-label': t().remove + ': ' + p.name }))));
        form.hidden = full();
        error.textContent = full() ? w.full : '';
        const left = (repos || []).filter((r) => !a.projects.some((p) => p.url === r.html_url)).slice(0, 6);
        const pick = (name) => {
          const r = left.find((x) => x.name === name);
          a.projects.push({ name: r.name, url: r.html_url, text: (r.description || '').slice(0, 160) });
          changed();
          show();
        };
        found.replaceChildren(...(left.length && !full() ? [h('p', { class: 'help' }, w.found), examples(left.map((r) => r.name), pick)] : []));
      };
      const add = () => {
        const [name, url, text] = inputs.map((i) => i.value.trim());
        if (!name && !url && !text) return true;
        if (!name) { error.textContent = w.need; inputs[0].focus(); return false; }
        if (url && !Profile.toUrl(url)) { error.textContent = w.badUrl; inputs[1].focus(); return false; }
        a.projects.push({ name, url, text });
        inputs.forEach((i) => { i.value = ''; });
        changed();
        show();
        return true;
      };
      const form = h('div', { class: 'card', oninput: () => { error.textContent = ''; } }, boxes, btn(t().add, () => { if (add() && !full()) inputs[0].focus(); }));
      show();
      if (a.user && !repos) {
        api(`users/${a.user}/repos?sort=updated&per_page=30`).then((r) => {
          repos = (r || []).filter((x) => !x.fork && !x.archived && x.name.toLowerCase() !== a.user.toLowerCase());
          if (found.isConnected) show();
        }).catch(() => {});
      }
      return { body: [list, found, form, error], enter: add, ready: add };
    },

    contact: () => {
      const w = t().contact;
      const example = (c) => (c.id === 'site' ? t().projects.urlExample : c.example);
      const rows = Profile.CONTACTS.map((c) => {
        const error = note();
        error.id = 'e-' + c.id;
        const box = field(w.names[c.id] || c.label, a.contact[c.id], (v) => { a.contact[c.id] = v; error.textContent = ''; changed(); }, { example: example(c), error: error.id });
        return { c, error, box, input: box.querySelector('input') };
      });
      const ready = () => {
        const bad = rows.filter((r) => r.input.value.trim() && !r.c.parse(r.input.value));
        for (const r of bad) r.error.textContent = w.bad.replace('{example}', () => example(r.c));
        bad[0]?.input.focus();
        return !bad.length;
      };
      return { body: rows.map((r) => h('div', null, r.box, r.error)), ready };
    },

    look: () => {
      const w = t().look;
      const option = (id) => h('label', { class: 'option' },
        h('input', { type: 'radio', name: 'look', value: id, checked: a.look === id, onchange: () => { a.look = id; changed(); } }),
        h('span', null, h('b', null, w[id]), h('span', null, w[id + 'Help'])));
      const select = h('select', { id: 'readme-lang', onchange: (e) => { a.readme = e.target.value; changed(); } },
        [['en', 'English'], ['pt', 'Português'], ['es', 'Español']].map(([v, n]) => h('option', { value: v }, n)));
      select.value = a.readme || lang;
      return {
        body: [h('div', { class: 'stack', role: 'radiogroup', 'aria-label': w.q }, ['clean', 'colour', 'board'].map(option)),
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: a.emoji, onchange: (e) => { a.emoji = e.target.checked; changed(); } }), w.emoji),
          h('div', { class: 'field' }, h('label', { htmlFor: 'readme-lang' }, w.readme), select)]
      };
    },

    publish: () => {
      const w = t().publish;
      const text = markdown();
      const copied = h('p', { class: 'done', role: 'status' });
      const download = () => {
        const link = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' })), download: 'README.md' });
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      };
      const extra = h('details', null, h('summary', null, w.more),
        h('div', { class: 'row' }, btn(w.copy, async () => { if (await copyText(text)) copied.textContent = w.copied; }), btn(w.download, download)), copied, h('pre', { tabIndex: 0 }, text));
      if (!a.user) return { text: [w.needUser], body: [btn(w.askUser, () => go('user'), 'main'), extra], nav: 'back' };

      const page = 'https://github.com/' + a.user;
      const two = h('div');
      const three = h('div');
      const result = h('div', { role: 'status' });
      const read = (r) => new TextDecoder().decode(Uint8Array.from(atob(r.content.replace(/\s/g, '')), (c) => c.charCodeAt(0))).replace(/\r\n/g, '\n').trim();
      const fill = (repo, readme) => {
        two.replaceChildren(...(repo ? [h('p', { class: 'done' }, w.s2done)] : [h('p', null, w.s2help), out(w.s2go, Profile.github.newRepo(a.user, 'My GitHub profile'), 'green')]));
        if (readme && read(readme) === text.trim()) {
          three.replaceChildren(h('p', { class: 'done' }, w.s3done));
          result.replaceChildren(h('div', { class: 'card live' }, h('p', { class: 'strong' }, w.live), h('p', null, w.share), h('p', { class: 'address' }, page), out(w.open, page, 'main')));
          return true;
        }
        const branch = repo?.default_branch || 'main';
        const href = readme ? Profile.github.editFile(a.user, branch) : Profile.github.newFile(a.user, branch, text);
        three.replaceChildren(h('p', null, readme ? w.s3edit : w.s3help), out(readme ? w.s3copy : w.s3go, href, 'green', () => { copyText(text); }));
        return false;
      };
      const look = async () => {
        const [repo, readme] = await Promise.all([api(`repos/${a.user}/${a.user}`), api(`repos/${a.user}/${a.user}/readme`)]);
        return { repo, readme, live: two.isConnected && fill(repo, readme) };
      };
      fill(null, null);
      setTimeout(() => look().catch(() => {}));
      const check = async () => {
        result.replaceChildren(h('p', null, w.checking));
        try {
          const { repo, readme, live } = await look();
          if (!live) result.replaceChildren(h('p', { class: 'note' }, readme ? w.different : repo ? w.notYet : w.notFound));
        } catch { result.replaceChildren(h('p', { class: 'note' }, w.offline + ' '), out(w.open, page)); }
      };
      return {
        body: [h('ol', { class: 'steps' },
          h('li', null, h('h2', null, w.s1), h('p', null, w.s1help), out(w.s1go, 'https://github.com/login')),
          h('li', null, h('h2', null, w.s2), two),
          h('li', null, h('h2', null, w.s3), three)), btn(w.check, check, 'main'), result, extra],
        nav: 'back',
        // Coming back from the GitHub tab updates the steps by itself
        back: () => look().catch(() => {})
      };
    }
  };

  /* ---------- moving around ---------- */
  const restart = () => {
    if (!confirm(t().restartAsk)) return;
    try { localStorage.removeItem(KEY); } catch { /* private window */ }
    location.reload();
  };
  const render = (focus) => {
    const w = t();
    const i = STEPS.indexOf(step);
    document.documentElement.lang = lang;
    document.title = w.pageTitle;
    $('title').textContent = w.title;
    $('lang').value = lang;
    $('lang').setAttribute('aria-label', w.language);
    $('side-title').textContent = w.preview;
    $('foot').textContent = w.footer;
    $('official').textContent = w.notOfficial;
    $('source').textContent = w.source;
    const view = current = views[step]();
    const title = h('h1', { tabIndex: -1 }, w[step].q);
    const count = i > 0 && h('div', { class: 'progress' },
      h('p', null, step === 'publish' ? w.last : w.step.replace('{n}', i).replace('{total}', QUESTIONS)),
      h('progress', { max: QUESTIONS + 1, value: i, 'aria-hidden': 'true' }));
    view.next = async () => { if (await view.ready?.() !== false && view === current) go(STEPS[i + 1]); };
    const nav = view.nav !== false && h('div', { class: 'nav' },
      btn(w.back, () => go(STEPS[i - 1])),
      view.nav !== 'back' && btn(w.next, view.next, 'main'),
      OPTIONAL.includes(step) && btn(w.skip, () => go(STEPS[i + 1]), 'link'),
      step === 'publish' && btn(w.restart, restart, 'link'));
    const parts = [count, title, ...(view.text || [w[step].help]).map((x) => h('p', { class: 'help' }, x)), h('div', { class: 'body' }, view.body), nav];
    $('ask').replaceChildren(...parts.filter(Boolean));
    peek(false);
    preview();
    if (focus) { scrollTo(0, 0); title.focus({ preventScroll: true }); }
  };
  const go = (to) => {
    step = to;
    if (STEPS.indexOf(to) > STEPS.indexOf(farthest)) farthest = to;
    save();
    if (history.state?.step !== to) history.pushState({ step: to }, '');
    render(true);
  };
  // On small screens the preview opens in place of the question
  const peek = (open) => {
    document.body.classList.toggle('peek', open);
    $('peek').setAttribute('aria-expanded', String(open));
    $('peek').textContent = open ? t().hidePreview : t().showPreview;
    $('peek').hidden = step === 'intro';
  };

  $('peek').addEventListener('click', () => { peek(!document.body.classList.contains('peek')); scrollTo(0, 0); });
  $('lang').addEventListener('change', (e) => { lang = e.target.value; save(); render(false); });
  $('ask').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.isComposing || /radio|checkbox/.test(e.target.type)) return;
    e.preventDefault();
    if (current.enter && e.target.value.trim()) current.enter(); else current.next();
  });
  let seen = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - seen < 5000) return;
    seen = Date.now();
    current.back?.();
  });
  addEventListener('popstate', (e) => { step = STEPS.includes(e.state?.step) ? e.state.step : 'intro'; render(true); });

  history.replaceState({ step: 'intro' }, '');
  render(false);
  if (a.user) api('users/' + a.user).then((u) => { if (u) { gh = u; preview(); } }).catch(() => {});
})();
