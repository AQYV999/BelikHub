// Interactive parts of the landing: the spring map, the 70/30 animation, role and impact tabs, tooltips.
// Spring numbers and the calculator itself live in apple-samara.js; this file adds the pictures around them.
// Every part is an enhancement: without this file the page still reads in order.
(function () {
  'use strict';

  var T = function (k, v) { return window.BH ? window.BH.t(k, v) : k; };
  var NUM = function (n, d) { return window.BH ? window.BH.num(n, d) : String(n); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };

  document.addEventListener('DOMContentLoaded', function () {
    springs();
    governance();
    tabs($$('.roletabs'));
    tabs($$('.tabs .tablist'));
    tips();
  });

  // ---------------------------------------------------------------------------
  // Spring intelligence: pins and pills are both [data-spring], so apple-samara.js already selects and renders them.
  // Here: keyboard on the pins, the first selection, locale-correct numbers, and the flow pause control.
  // ---------------------------------------------------------------------------
  function springs() {
    var data = window.BH_SPRINGS || {};
    var pins = $$('.sm-pin');

    function fillValues() {
      $$('.sp-val[data-lps]').forEach(function (el) {
        el.textContent = NUM(parseFloat(el.getAttribute('data-lps')), 1) + ' ' + T('js.unit.lps');
      });
    }
    fillValues();
    window.addEventListener('bh:lang', fillValues);

    pins.forEach(function (pin) {
      pin.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pin.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
      });
    });
    // apple-samara.js marks only the clicked element; mirror the choice onto its twin (pin <-> pill)
    function mirror(id) {
      $$('[data-spring]').forEach(function (el) {
        var on = el.getAttribute('data-spring') === id;
        el.classList.toggle('is-active', on);
        el.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    $$('[data-spring]').forEach(function (el) {
      el.addEventListener('click', function () { mirror(el.getAttribute('data-spring')); });
    });
    if (data.bismo) mirror('bismo');

    var svg = document.querySelector('.spr-svg');
    var toggle = document.getElementById('spr-flow-toggle');
    if (!svg || !toggle) return;
    var paused = reduce;
    function sync() {
      svg.classList.toggle('is-paused', paused);
      toggle.setAttribute('data-playing', paused ? 'false' : 'true');
      toggle.setAttribute('aria-label', T(paused ? 'js.flow.play' : 'js.flow.pause'));
    }
    toggle.addEventListener('click', function () { paused = !paused; sync(); });
    window.addEventListener('bh:lang', sync);
    sync();
  }

  // ---------------------------------------------------------------------------
  // Governance: ten drops of Rp 15,000 (Rp 1,500 each). Seven run to the pipes, three to the green belt.
  // The amounts come from the calculator; the animation only shows the rule.
  // ---------------------------------------------------------------------------
  function governance() {
    var pathA = document.getElementById('gv-path-a');
    var pathB = document.getElementById('gv-path-b');
    var group = document.getElementById('gv-drops');
    var levelA = document.getElementById('gv-level-a');
    var levelB = document.getElementById('gv-level-b');
    var replay = document.getElementById('gov-replay');
    var section = document.getElementById('governance');
    if (!pathA || !pathB || !group || !levelA || !levelB) return;

    var NS = 'http://www.w3.org/2000/svg';
    var LENGTH = { a: pathA.getTotalLength(), b: pathB.getTotalLength() };
    var ORDER = ['a', 'a', 'b', 'a', 'a', 'b', 'a', 'a', 'b', 'a'];
    var drops = ORDER.map(function (k) {
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', '7');
      c.setAttribute('class', 'gv-drop gv-drop--' + k);
      c.style.opacity = '0';
      group.appendChild(c);
      return { el: c, k: k, done: false };
    });
    var FALL = 1500, GAP = 240;
    var raf = 0, startedAt = 0, level = { a: 0, b: 0 };

    function setLevels(a, b) {
      level.a = a; level.b = b;
      levelA.style.setProperty('--lv', a.toFixed(3));
      levelB.style.setProperty('--lv', b.toFixed(3));
    }
    function finish() {
      drops.forEach(function (d) { d.el.style.opacity = '0'; d.done = true; });
      setLevels(0.7, 0.3);
    }
    function frame(now) {
      var t = now - startedAt, live = false;
      drops.forEach(function (d, i) {
        var local = t - i * GAP;
        if (local < 0) { live = true; return; }
        var p = Math.min(1, local / FALL);
        if (p < 1) {
          live = true;
          var e = p * p;                                  // falling: ease-in
          var pt = (d.k === 'a' ? pathA : pathB).getPointAtLength(e * LENGTH[d.k]);
          d.el.setAttribute('cx', pt.x.toFixed(1));
          d.el.setAttribute('cy', pt.y.toFixed(1));
          d.el.style.opacity = p < 0.06 ? String(p / 0.06) : '1';
        } else if (!d.done) {
          d.done = true;
          d.el.style.opacity = '0';
          setLevels(level.a + (d.k === 'a' ? 0.1 : 0), level.b + (d.k === 'b' ? 0.1 : 0));
        }
      });
      if (live) raf = requestAnimationFrame(frame); else { raf = 0; setLevels(0.7, 0.3); }
    }
    function run() {
      if (raf) cancelAnimationFrame(raf);
      if (reduce) { finish(); return; }
      drops.forEach(function (d) { d.done = false; d.el.style.opacity = '0'; });
      levelA.classList.add('is-reset'); levelB.classList.add('is-reset');
      setLevels(0, 0);
      void levelA.getBoundingClientRect();                 // apply the empty state without a transition
      levelA.classList.remove('is-reset'); levelB.classList.remove('is-reset');
      startedAt = performance.now();
      raf = requestAnimationFrame(frame);
    }

    setLevels(0.7, 0.3);                                   // without the animation the picture is already complete
    if (replay) replay.addEventListener('click', run);
    if (section && 'IntersectionObserver' in window && !reduce) {
      var once = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        once.disconnect();
        run();
      }, { threshold: 0.35 });
      once.observe(document.querySelector('.gov') || section);
    }
  }

  // ---------------------------------------------------------------------------
  // Tabs: roles in #platform and the four panels in #impact. Arrow keys, Home and End move between tabs.
  // ---------------------------------------------------------------------------
  function tabs(lists) {
    lists.forEach(function (list) {
      var items = $$('[role="tab"]', list);
      if (!items.length) return;
      function select(tab, focus) {
        items.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          t.tabIndex = on ? 0 : -1;
          var panel = document.getElementById(t.getAttribute('aria-controls'));
          if (panel) panel.hidden = !on;
        });
        if (focus) tab.focus();
      }
      items.forEach(function (t, i) {
        t.addEventListener('click', function () { select(t); });
        t.addEventListener('keydown', function (e) {
          var d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
          if (e.key === 'Home') d = -i;
          if (e.key === 'End') d = items.length - 1 - i;
          if (!d) return;
          e.preventDefault();
          select(items[(i + d + items.length) % items.length], true);
        });
      });
      select(items.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || items[0]);
    });
  }

  // ---------------------------------------------------------------------------
  // Tooltips: the "i" buttons. Hover or focus shows the text (CSS); a tap toggles it; Escape closes it.
  // The text is also the button's aria-label, so screen readers read it without opening anything.
  // ---------------------------------------------------------------------------
  function tips() {
    var open = null;
    function close() {
      if (!open) return;
      open.classList.remove('is-open');
      open.style.removeProperty('--tx');
      open = null;
    }
    function place(btn) {
      btn.style.removeProperty('--tx');
      var w = 280, r = btn.getBoundingClientRect(), center = r.left + r.width / 2;
      var left = center - w / 2, right = center + w / 2, pad = 12, shift = 0;
      if (left < pad) shift = pad - left;
      else if (right > window.innerWidth - pad) shift = (window.innerWidth - pad) - right;
      btn.style.setProperty('--tx', shift + 'px');
    }
    $$('.tip').forEach(function (btn) {
      btn.addEventListener('mouseenter', function () { place(btn); });
      btn.addEventListener('focus', function () { place(btn); });
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (open === btn) { close(); return; }
        close();
        place(btn);
        btn.classList.add('is-open');
        open = btn;
      });
    });
    document.addEventListener('click', function (e) { if (open && !e.target.closest('.tip')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    window.addEventListener('resize', close);
  }
})();
