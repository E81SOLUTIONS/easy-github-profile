// node --test tests/profile.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../docs/profile.js');
const TEXTS = require('../docs/texts.js');
const make = (answers, lang = 'en') => Profile.markdown(Profile.blocks(answers, TEXTS[lang].readme));
const parse = (id, text) => Profile.CONTACTS.find((c) => c.id === id).parse(text);

test('the three languages have the same texts', () => {
  const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && !Array.isArray(v) ? keys(v, p + k + '.') : [p + k + (Array.isArray(v) ? v.length : '')]));
  assert.deepEqual(keys(TEXTS.pt), keys(TEXTS.en));
  assert.deepEqual(keys(TEXTS.es), keys(TEXTS.en));
});
test('only what was answered goes into the page', () => {
  assert.equal(make({ name: 'Ana' }, 'pt'), '# Olá, eu sou Ana\n');
  assert.equal(make({ user: 'ana', about: '  ', skills: [], projects: [{ name: ' ' }], contact: { site: 'not a link' } }), "# Hi, I'm ana\n");
});
test('typed text shows exactly as typed', () => {
  assert.equal(make({ name: '*Ana* $& <b>' }), "# Hi, I'm \\*Ana\\* $& \\<b\\>\n");
  assert.match(make({ name: '<script>', look: 'colour' }), /<h1 align="center">Hi, I'm &lt;script&gt;<\/h1>/);
  assert.match(make({ name: 'A', about: '1. one\n- two\n# three\n===\nsee https://a.com/b_c' }), /1\\\. one {2}\n\\- two {2}\n\\# three {2}\n\\=== {2}\nsee https:\/\/a\.com\/b_c/);
  assert.match(make({ name: 'A', look: 'board', projects: [{ name: 'x|y', url: 'a.com/(1)', text: 'l1\nl2 | z' }] }), /\| \*\*\[x\\\|y\]\(https:\/\/a\.com\/%281%29\)\*\* \| l1 l2 \\\| z \|/);
});
test('contacts: accepts name, @name or address, refuses the rest', () => {
  for (const text of ['@ana.s', 'ana.s']) assert.equal(parse('instagram', text), 'https://www.instagram.com/ana.s');
  assert.equal(parse('linkedin', 'linkedin.com/in/ana'), 'https://linkedin.com/in/ana');
  assert.equal(parse('youtube', '@ana'), 'https://www.youtube.com/@ana');
  assert.equal(parse('whatsapp', '+55 11 98765-4321'), 'https://wa.me/5511987654321');
  assert.equal(parse('email', 'a@b.co'), 'mailto:a@b.co');
  for (const [id, text] of [['linkedin', 'evil.com/in/ana'], ['linkedin', 'notlinkedin.com/in/ana'], ['site', 'javascript:alert(1)'], ['site', 'my site.com'], ['site', 'https://user:pw@a.com'], ['whatsapp', '98765-4321'], ['email', 'a@b'], ['email', '"><b>@x.com'], ['instagram', 'a b']]) assert.equal(parse(id, text), null, id + ' ' + text);
});
test('GitHub links', () => {
  assert.ok(Profile.validUser('E81SOLUTIONS') && Profile.validUser('a-b'));
  for (const bad of ['', '-a', 'a-', 'a--b', 'a b', 'a/b', 'a'.repeat(40)]) assert.ok(!Profile.validUser(bad), bad);
  assert.equal(Profile.github.newRepo('ana', 'My page'), 'https://github.com/new?name=ana&description=My+page&visibility=public');
  const url = new URL(Profile.github.newFile('ana', 'main', '# Olá & tchau\n'));
  assert.equal(url.pathname, '/ana/ana/new/main'); assert.equal(url.searchParams.get('value'), '# Olá & tchau\n');
  assert.equal(new URL(Profile.github.newFile('ana', 'main', 'x'.repeat(9000))).searchParams.get('value'), null);
});
