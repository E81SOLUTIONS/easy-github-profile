// Pure logic, no page access: answers -> blocks -> Markdown. Tested with node (tests/profile.test.js).
'use strict';
const Profile = (() => {
  // label, colour, logo name at simpleicons.org, logo colour
  const SKILLS = {
    languages: [
      ['Python', '3776AB', 'python', 'white'],
      ['JavaScript', 'F7DF1E', 'javascript', 'black'],
      ['TypeScript', '3178C6', 'typescript', 'white'],
      ['Java', 'E76F00', 'openjdk', 'white'],
      ['C#', '512BD4', 'dotnet', 'white'],
      ['C++', '00599C', 'cplusplus', 'white'],
      ['C', '5C6BC0', 'c', 'white'],
      ['PHP', '777BB4', 'php', 'white'],
      ['Go', '00ADD8', 'go', 'white'],
      ['Rust', 'B7410E', 'rust', 'white'],
      ['Ruby', 'CC342D', 'ruby', 'white'],
      ['Kotlin', '7F52FF', 'kotlin', 'white'],
      ['Swift', 'F05138', 'swift', 'white'],
      ['Dart', '0175C2', 'dart', 'white'],
      ['R', '276DC3', 'r', 'white']
    ],
    web: [
      ['HTML', 'E34F26', 'html5', 'white'],
      ['CSS', '663399', 'css', 'white'],
      ['React', '20232A', 'react', '61DAFB'],
      ['Vue', '42B883', 'vuedotjs', 'white'],
      ['Angular', 'C3002F', 'angular', 'white'],
      ['Next.js', '000000', 'nextdotjs', 'white'],
      ['Node.js', '5FA04E', 'nodedotjs', 'white'],
      ['Laravel', 'FF2D20', 'laravel', 'white'],
      ['Django', '092E20', 'django', 'white'],
      ['WordPress', '21759B', 'wordpress', 'white'],
      ['Tailwind CSS', '0891B2', 'tailwindcss', 'white'],
      ['Bootstrap', '7952B3', 'bootstrap', 'white']
    ],
    apps: [
      ['Android', '34A853', 'android', 'white'],
      ['Flutter', '02569B', 'flutter', 'white'],
      ['Unity', '222222', 'unity', 'white'],
      ['Godot', '478CBF', 'godotengine', 'white'],
      ['Unreal Engine', '0E1128', 'unrealengine', 'white']
    ],
    data: [
      ['MySQL', '4479A1', 'mysql', 'white'],
      ['PostgreSQL', '4169E1', 'postgresql', 'white'],
      ['MongoDB', '47A248', 'mongodb', 'white'],
      ['pandas', '150458', 'pandas', 'white'],
      ['Jupyter', 'F37626', 'jupyter', 'white'],
      ['TensorFlow', 'FF6F00', 'tensorflow', 'white']
    ],
    tools: [
      ['Git', 'F05032', 'git', 'white'],
      ['Docker', '2496ED', 'docker', 'white'],
      ['Linux', 'FCC624', 'linux', 'black'],
      ['Figma', 'F24E1E', 'figma', 'white'],
      ['Blender', 'E87D0D', 'blender', 'white'],
      ['Arduino', '00878F', 'arduino', 'white'],
      ['Raspberry Pi', 'A22846', 'raspberrypi', 'white']
    ]
  };
  const ALL = Object.values(SKILLS).flat();

  const badge = (label, color, logo, logoColor) =>
    'https://img.shields.io/badge/' + encodeURIComponent(label.replace(/-/g, '--').replace(/_/g, '__')) + '-' + color +
    '?style=flat-square' + (logo ? '&logo=' + logo + '&logoColor=' + logoColor : '');
  const skillBadge = (label) => {
    const known = ALL.find((s) => s[0] === label);
    return known ? badge(...known) : badge(label, '475569');
  };

  const toUrl = (text) => {
    const value = text.trim();
    if (!value || /\s/.test(value)) return null;
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value);
      return /^https?:$/.test(url.protocol) && url.hostname.includes('.') && !url.username ? url.href.replace(/\(/g, '%28').replace(/\)/g, '%29') : null;
    } catch { return null; }
  };
  // Accepts @name, name or the full address of the network
  const account = (domain, base, strip = /^@/) => (text) => {
    const value = text.trim();
    if (value.includes('/')) {
      const url = toUrl(value);
      return url && new RegExp('(^|\\.)' + domain.replace('.', '\\.') + '$').test(new URL(url).hostname) && new URL(url).pathname.length > 1 ? url : null;
    }
    const name = value.replace(strip, '');
    return /^[\p{L}\p{N}_.-]+$/u.test(name) ? base + encodeURIComponent(name) : null;
  };
  const CONTACTS = [
    { id: 'site', label: 'Website', color: '0B6E4F', logo: 'googlechrome', example: 'mysite.com', parse: toUrl },
    { id: 'linkedin', label: 'LinkedIn', color: '0A66C2', example: 'linkedin.com/in/anasouza', parse: account('linkedin.com', 'https://www.linkedin.com/in/') },
    { id: 'instagram', label: 'Instagram', color: 'E4405F', logo: 'instagram', example: '@anasouza', parse: account('instagram.com', 'https://www.instagram.com/') },
    { id: 'x', label: 'X', color: '000000', logo: 'x', example: '@anasouza', parse: account('x.com', 'https://x.com/') },
    { id: 'youtube', label: 'YouTube', color: 'C4302B', logo: 'youtube', example: '@anasouza', parse: account('youtube.com', 'https://www.youtube.com/@') },
    { id: 'whatsapp', label: 'WhatsApp', color: '128C7E', logo: 'whatsapp', example: '+55 11 98765-4321', parse: (text) => {
      const digits = text.replace(/\D/g, '');
      return /^\s*\+/.test(text) && digits.length >= 8 && digits.length <= 15 ? 'https://wa.me/' + digits : null;
    } },
    { id: 'email', label: 'E-mail', color: '475569', example: 'ana@mysite.com', parse: (text) => (/^[^\s@<>()"']+@[^\s@<>()"']+\.[^\s@<>()"']{2,}$/.test(text.trim()) ? 'mailto:' + text.trim() : null) }
  ];
  const contacts = (answers) => CONTACTS.map((c) => ({ ...c, href: (answers.contact?.[c.id] || '').trim() ? c.parse(answers.contact[c.id]) : null })).filter((c) => c.href);

  const validUser = (name) => /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(name);

  // Markdown: what people type must show exactly as typed
  const escapeMd = (text) => text.split(/(https?:\/\/[^\s<>()]+)/).map((part, i) => (i % 2 ? part : part
    .replace(/[\\`*_{}[\]<>#|~]/g, '\\$&').replace(/&(?=#?\w+;)/g, '&amp;')
    .replace(/^(\s*\d+)([.)])(?=\s|$)/gm, '$1\\$2').replace(/^(\s*)([-+=])(?=[\s\-=]|$)/gm, '$1\\$2'))).join('');
  const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // "from" says which question each block comes from, so the page can highlight it
  const blocks = (answers, words) => {
    const { look = 'clean', emoji = false } = answers;
    const center = look !== 'clean';
    const out = [];
    const title = (key, from) => out.push({ type: 'h2', text: (emoji ? words.emoji[key] + ' ' : '') + words[key], from });
    const clean = (text) => (text || '').trim();
    const name = clean(answers.name) || clean(answers.user);
    if (name) out.push({ type: 'h1', text: words.hi.replace('{name}', () => name) + (emoji ? ' 👋' : ''), center, from: 'name' });
    if (clean(answers.role)) out.push({ type: 'p', spans: [{ text: clean(answers.role), bold: true }], center, from: 'role' });
    const links = contacts(answers);
    const named = (c) => words.names?.[c.id] || c.label;
    const linkBadges = { type: 'badges', items: links.map((c) => ({ alt: named(c), src: badge(named(c), c.color, c.logo, 'white'), href: c.href })), center, from: 'contact' };
    if (links.length && look === 'colour') out.push(linkBadges);
    for (const part of clean(answers.about).split(/\n\s*\n/)) if (clean(part)) out.push({ type: 'p', spans: [{ text: clean(part) }], from: 'about' });
    const skills = answers.skills || [];
    if (skills.length) {
      title('skills', 'skills');
      out.push(look === 'clean' ? { type: 'p', spans: [{ text: skills.join(' · ') }], from: 'skills' }
        : { type: 'badges', items: skills.map((s) => ({ alt: s, src: skillBadge(s) })), from: 'skills' });
    }
    if (clean(answers.learning)) {
      title('learning', 'learning');
      out.push({ type: 'p', spans: [{ text: clean(answers.learning) }], from: 'learning' });
    }
    const projects = (answers.projects || []).filter((p) => clean(p.name));
    if (projects.length) {
      title('projects', 'projects');
      const rows = projects.map((p) => [{ text: clean(p.name), bold: true, href: p.url ? toUrl(p.url) : null }, { text: clean(p.text) }]);
      out.push(look === 'board' ? { type: 'table', head: [words.project, words.what], rows, from: 'projects' }
        : { type: 'list', items: rows.map(([a, b]) => (b.text ? [a, { text: ': ' + b.text }] : [a])), from: 'projects' });
    }
    if (links.length && look !== 'colour') {
      title('contact', 'contact');
      out.push(look === 'board' ? { ...linkBadges, center: false }
        : { type: 'list', items: links.map((c) => [{ text: named(c), href: c.href }]), from: 'contact' });
    }
    return out;
  };

  const spanMd = (s) => {
    // One line: spaces at the ends would break the bold marks
    let text = escapeMd(s.text).replace(/\s*\n\s*/g, '  \n');
    if (s.href) text = `[${text}](${s.href})`;
    return s.bold ? `**${text}**` : text;
  };
  const spanHtml = (s) => {
    let text = escapeHtml(s.text).replace(/\n/g, '<br>');
    if (s.href) text = `<a href="${escapeHtml(s.href)}">${text}</a>`;
    return s.bold ? `<b>${text}</b>` : text;
  };
  const oneLine = (spans) => spans.map((s) => spanMd({ ...s, text: s.text.replace(/\s+/g, ' ') })).join('');
  const writers = {
    h1: (b) => (b.center ? `<h1 align="center">${escapeHtml(b.text)}</h1>` : '# ' + escapeMd(b.text)),
    h2: (b) => '## ' + escapeMd(b.text),
    p: (b) => (b.center ? `<p align="center">${b.spans.map(spanHtml).join('')}</p>` : b.spans.map(spanMd).join('')),
    list: (b) => b.items.map((spans) => '- ' + oneLine(spans)).join('\n'),
    table: (b) => [b.head.map(escapeMd), b.head.map(() => '---'), ...b.rows.map((r) => r.map((s) => oneLine([s])))].map((r) => '| ' + r.join(' | ') + ' |').join('\n'),
    badges: (b) => {
      if (!b.center) return b.items.map((i) => { const img = `![${escapeMd(i.alt)}](${i.src})`; return i.href ? `[${img}](${i.href})` : img; }).join('\n');
      return '<p align="center">\n' + b.items.map((i) => { const img = `<img alt="${escapeHtml(i.alt)}" src="${escapeHtml(i.src)}">`; return '  ' + (i.href ? `<a href="${escapeHtml(i.href)}">${img}</a>` : img); }).join('\n') + '\n</p>';
    }
  };
  const markdown = (list) => list.map((b) => writers[b.type](b)).join('\n\n') + '\n';

  const github = {
    newRepo: (user, about) => 'https://github.com/new?' + new URLSearchParams({ name: user, description: about, visibility: 'public' }),
    newFile: (user, branch, text) => {
      const url = `https://github.com/${user}/${user}/new/${encodeURIComponent(branch)}?filename=README.md`;
      const full = url + '&value=' + encodeURIComponent(text);
      return full.length < 7500 ? full : url;
    },
    editFile: (user, branch) => `https://github.com/${user}/${user}/edit/${encodeURIComponent(branch)}/README.md`
  };

  return { SKILLS, CONTACTS, contacts, validUser, toUrl, blocks, markdown, github };
})();
if (typeof module !== 'undefined') module.exports = Profile;
