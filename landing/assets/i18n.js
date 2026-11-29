/* BelikHub language switch (English default, Indonesian on request).
 *
 * How the strings are organised
 *   - English is the text written in index.html. Every translatable element carries data-i18n="key"
 *     (its inner HTML) and/or data-i18n-attr="attribute:key;..." (alt, aria-label, content).
 *   - Indonesian lives in one file, i18n-id.js (window.BH_ID), keyed by the same names.
 *   - Strings the scripts build at run time (spring details, calculator, button labels) are in DYN below, both languages.
 *   - scripts/i18n-check.cjs fails the assemble step if any key is missing from either side.
 *
 * Behaviour: a visitor's choice is kept in localStorage and in ?lang=id; switching rewrites the text in place, so the
 * page keeps its scroll position and nothing reloads. Scripts re-render their own text on the "bh:lang" event.
 */
(function () {
  'use strict';

  var DYN = {
    en: {
      'js.slider.pause': 'Pause autoplay',
      'js.slider.play': 'Start autoplay',
      'js.menu.open': 'Open menu',
      'js.menu.close': 'Close menu',
      'js.video.flow.pause': 'Pause the water-flow animation',
      'js.video.flow.play': 'Play the water-flow animation',
      'js.video.split.pause': 'Pause the fee-split animation',
      'js.video.split.play': 'Play the fee-split animation',
      'js.state.normal': 'Normal',
      'js.state.optimal': 'Optimal',
      'js.state.watch': 'Turbidity watch',
      'js.spring.meta': '{name} · {alt} m a.s.l.',
      'js.spring.bismo.desc': 'The main spring feeding the 3 gravity tanks of the sample BUMDes Tirta Bismo. It would supply 280 household connections in RT 01–04.',
      'js.spring.kalisari.desc': 'Steady discharge from a spring basin in the Kalisari protected forest, with very low turbidity (sample data).',
      'js.spring.pandan.desc': 'Serves the downstream settlement. Sediment rises a little in heavy rain, and volunteers clean the palm-fibre filter regularly.',
      'js.spring.gunung.desc': 'Automatic alert active: turbidity of 14.6 NTU after a small slip at the edge of the transmission channel, 200 m above the catch tank (sample scenario).',
      'js.spring.wonokerto.desc': 'A catchment protected by palm and bamboo vegetation. Steady supply for household use and for residents’ organic farming.',
      'js.calc.hh': '{n} households',
      'js.calc.trees': '{n} trees / month'
    },
    id: {
      'js.slider.pause': 'Jeda putar otomatis',
      'js.slider.play': 'Putar otomatis',
      'js.menu.open': 'Buka menu',
      'js.menu.close': 'Tutup menu',
      'js.video.flow.pause': 'Jeda animasi aliran air',
      'js.video.flow.play': 'Putar animasi aliran air',
      'js.video.split.pause': 'Jeda animasi pembagian iuran',
      'js.video.split.play': 'Putar animasi pembagian iuran',
      'js.state.normal': 'Normal',
      'js.state.optimal': 'Optimal',
      'js.state.watch': 'Waspada kekeruhan',
      'js.spring.meta': '{name} · {alt} mdpl',
      'js.spring.bismo.desc': 'Mata air utama pengisi 3 tandon gravitasi BUMDes Tirta Bismo (contoh). Akan menyuplai 280 sambungan rumah tangga di RT 01–04.',
      'js.spring.kalisari.desc': 'Debit stabil bersumber dari cekungan mata air hutan lindung Kalisari, dengan kekeruhan sangat rendah (data contoh).',
      'js.spring.pandan.desc': 'Melayani area permukiman hilir. Sedimentasi sedikit meningkat saat hujan lebat, filter ijuk rutin dibersihkan relawan.',
      'js.spring.gunung.desc': 'Peringatan otomatis aktif: kekeruhan 14,6 NTU akibat longsor mikro di bibir saluran transmisi 200 m di atas bak tangkapan (skenario contoh).',
      'js.spring.wonokerto.desc': 'Daerah tangkapan air terlindungi vegetasi aren dan bambu. Pasokan air stabil untuk kebutuhan rumah tangga dan pertanian organik warga.',
      'js.calc.hh': '{n} KK',
      'js.calc.trees': '{n} pohon / bln'
    }
  };

  var STORE = 'bh-lang';
  var lang = 'en';
  var enHtml = null, enAttr = null;
  var missing = {};

  function locale() { return lang === 'id' ? 'id-ID' : 'en-US'; }

  function t(key, vars) {
    var s = DYN[lang] && DYN[lang][key];
    if (s == null) s = DYN.en[key];
    if (s == null) return key;
    return vars ? s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; }) : s;
  }
  function num(v, digits) {
    var d = digits || 0;
    return new Intl.NumberFormat(locale(), { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  }
  function rp(n) { return 'Rp ' + new Intl.NumberFormat(locale()).format(n); }

  // The English text is whatever index.html shipped with; remember it so a visitor can switch back.
  function capture() {
    if (enHtml) return;
    enHtml = {}; enAttr = {};
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (!(k in enHtml)) enHtml[k] = el.innerHTML;
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var i = pair.indexOf(':');
        var attr = pair.slice(0, i), k = pair.slice(i + 1);
        if (!(k in enAttr)) enAttr[k] = el.getAttribute(attr);
      });
    });
  }

  // Keep the visitor on the same line of text: remember the first visible text element and its offset.
  function findAnchor() {
    var sections = document.querySelectorAll('main > section, main > .doorway-container, footer');
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().bottom <= 96) continue;
      var parts = sections[i].querySelectorAll('h1, h2, h3, p, li, summary, th, td');
      for (var j = 0; j < parts.length; j++) {
        var r = parts[j].getBoundingClientRect();
        if (r.bottom > 96 && r.height > 0) return { el: parts[j], top: r.top };
      }
      return { el: sections[i], top: sections[i].getBoundingClientRect().top };
    }
    return null;
  }

  function apply(next, opts) {
    if (next !== 'en' && next !== 'id') next = 'en';
    capture();
    var anchor = (opts && opts.keepPosition) ? findAnchor() : null;
    var dict = next === 'id' ? (window.BH_ID || {}) : null;

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      var v = dict && dict[k] != null ? dict[k] : enHtml[k];
      if (dict && dict[k] == null) missing[k] = true;
      if (v != null && el.innerHTML !== v) el.innerHTML = v;
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var i = pair.indexOf(':');
        var attr = pair.slice(0, i), k = pair.slice(i + 1);
        var v = dict && dict[k] != null ? dict[k] : enAttr[k];
        if (dict && dict[k] == null) missing[k] = true;
        if (v != null) el.setAttribute(attr, v);
      });
    });

    lang = next;
    document.documentElement.lang = next;
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === next ? 'true' : 'false');
    });
    try { localStorage.setItem(STORE, next); } catch (e) { /* private mode: the choice just is not remembered */ }
    try {
      var u = new URL(window.location.href);
      if (next === 'id') u.searchParams.set('lang', 'id'); else u.searchParams.delete('lang');
      window.history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) { /* ignore */ }

    if (anchor) {
      var delta = anchor.el.getBoundingClientRect().top - anchor.top;
      if (Math.abs(delta) > 1) window.scrollTo({ top: window.scrollY + delta, behavior: 'instant' });
    }
    window.dispatchEvent(new CustomEvent('bh:lang', { detail: { lang: next } }));
  }

  function initial() {
    try {
      var q = new URL(window.location.href).searchParams.get('lang');
      if (q === 'en' || q === 'id') return q;
    } catch (e) { /* ignore */ }
    try {
      var s = localStorage.getItem(STORE);
      if (s === 'en' || s === 'id') return s;
    } catch (e) { /* ignore */ }
    return 'en';
  }

  window.BH = {
    t: t, num: num, rp: rp,
    lang: function () { return lang; },
    set: function (l) { apply(l, { keepPosition: true }); },
    missing: function () { return Object.keys(missing); }
  };

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lang]');
    if (b) window.BH.set(b.getAttribute('data-lang'));
  });

  capture();
  var start = initial();
  if (start !== 'en') apply(start, { keepPosition: false });
})();
