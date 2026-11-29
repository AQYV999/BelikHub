#!/usr/bin/env node
// Checks the landing page's translations. Exits 1 on any problem, so scripts/assemble-nine.sh stops before deploying.
//
//   node scripts/i18n-check.cjs
//
// English is the text written in landing/index.html (data-i18n="key" and data-i18n-attr="attr:key;..."),
// Indonesian is landing/assets/i18n-id.js, and strings written by scripts are in the DYN table of landing/assets/i18n.js.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', 'landing');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const errors = [];
const warn = [];

// ---- keys used by the page
const html = read('index.html');
const used = new Set();
for (const m of html.matchAll(/data-i18n="([^"]+)"/g)) used.add(m[1]);
for (const m of html.matchAll(/data-i18n-attr="([^"]+)"/g)) for (const pair of m[1].split(';')) used.add(pair.slice(pair.indexOf(':') + 1));

// ---- Indonesian dictionary
const sandbox = { window: {} };
vm.runInNewContext(read('assets/i18n-id.js'), sandbox);
const ID = sandbox.window.BH_ID || {};

for (const k of used) if (ID[k] == null) errors.push(`missing Indonesian for key: ${k}`);
for (const k of Object.keys(ID)) {
  if (!used.has(k)) warn.push(`Indonesian key not used in index.html: ${k}`);
  if (!String(ID[k]).trim()) errors.push(`empty Indonesian string: ${k}`);
}

// ---- inline markup must survive translation: same tags in both languages is checked on the English side below
const tagSet = (s) => (String(s).match(/<\/?[a-z][^>]*>/gi) || []).map((t) => t.replace(/\s+/g, ' ').toLowerCase()).sort().join('|');
const enByKey = {};
for (const m of html.matchAll(/<([a-z0-9]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/gi)) enByKey[m[2]] = m[3].replace(/\s+/g, ' ').trim();
for (const [k, en] of Object.entries(enByKey)) {
  if (ID[k] != null && tagSet(en) !== tagSet(ID[k])) warn.push(`markup differs between English and Indonesian: ${k}`);
  if (ID[k] != null && !k.startsWith('ref.') && en.length > 40 && en === String(ID[k]).replace(/\s+/g, ' ').trim()) warn.push(`Indonesian identical to English (untranslated?): ${k}`);
}

// ---- strings written by scripts
const i18nSrc = read('assets/i18n.js');
const dynSrc = i18nSrc.slice(i18nSrc.indexOf('var DYN = ') + 'var DYN = '.length, i18nSrc.indexOf('};\n\n  var STORE') + 1);
const DYN = new Function('return ' + dynSrc)();
for (const k of Object.keys(DYN.en)) if (DYN.id[k] == null) errors.push(`DYN: missing Indonesian for ${k}`);
for (const k of Object.keys(DYN.id)) if (DYN.en[k] == null) errors.push(`DYN: missing English for ${k}`);
const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
for (const k of Object.keys(DYN.en)) if (DYN.id[k] != null && vars(DYN.en[k]) !== vars(DYN.id[k])) errors.push(`DYN: placeholders differ for ${k}`);

// keys the scripts ask for must exist ('js.spring.' + id + '.desc' and friends are built from parts, so check the families)
for (const f of ['assets/apple-samara.js', 'assets/landing-motion.js']) {
  for (const m of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/'(js\.[a-z0-9.]+)'/g)) {
    const k = m[1];
    if (DYN.en[k] == null && !Object.keys(DYN.en).some((d) => d.startsWith(k))) errors.push(`${f}: asks for unknown key ${k}`);
  }
}
for (const id of ['bismo', 'kalisari', 'pandan', 'gunung', 'wonokerto']) if (DYN.en[`js.spring.${id}.desc`] == null) errors.push(`DYN: no description for spring ${id}`);
for (const w of ['pause', 'play']) for (const v of ['flow', 'split']) if (DYN.en[`js.video.${v}.${w}`] == null) errors.push(`DYN: no label js.video.${v}.${w}`);

console.log(`i18n: ${used.size} keys in index.html, ${Object.keys(ID).length} Indonesian strings, ${Object.keys(DYN.en).length} script strings`);
warn.forEach((w) => console.log('  warn  ' + w));
errors.forEach((e) => console.log('  ERROR ' + e));
if (errors.length) { console.log(`i18n check failed with ${errors.length} error(s)`); process.exit(1); }
console.log('i18n check passed' + (warn.length ? ` (${warn.length} warning(s))` : ''));
