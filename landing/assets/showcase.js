// Showcase behaviour: the loop diagram, scroll reveal, the active nav link, and links into closed <details>.
// Everything is an enhancement. Without this file the page reads in order: the loop shows as a list and nothing is hidden.
(function () {
  'use strict';

  var hoverCapable = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------------------
  // 1. The loop: eight steps around a ring. The centre shows the chosen step.
  //    The text comes from the list underneath, so it follows the EN | ID switch.
  // ---------------------------------------------------------------------------
  var loop = document.getElementById('loop');
  if (loop) {
    var nodes = [].slice.call(loop.querySelectorAll('.loop-node'));
    var items = [].slice.call(loop.querySelectorAll('.loop-list li'));
    var cNo = loop.querySelector('.loop-center-no');
    var cTitle = loop.querySelector('.loop-center-title');
    var cText = loop.querySelector('.loop-center-text');
    var current = 0;

    var select = function (i) {
      current = (i + nodes.length) % nodes.length;
      nodes.forEach(function (n, k) {
        if (k === current) n.setAttribute('aria-current', 'step'); else n.removeAttribute('aria-current');
      });
      var li = items[current];
      if (!li || !cNo) return;
      cNo.textContent = li.querySelector('.loop-no').textContent;
      cTitle.innerHTML = li.querySelector('h3').innerHTML;
      cText.innerHTML = li.querySelector('p').innerHTML;
    };

    nodes.forEach(function (n, i) {
      n.addEventListener('click', function () { select(i); });
      n.addEventListener('focus', function () { select(i); });
      if (hoverCapable) n.addEventListener('mouseenter', function () { select(i); });
      n.addEventListener('keydown', function (e) {
        var d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        select(current + d);
        nodes[current].focus();
      });
    });
    window.addEventListener('bh:lang', function () { select(current); });
    loop.classList.add('is-ready');
    select(0);

    // The ring line draws once when the diagram scrolls into view (the hiding CSS only applies while .has-moment is set).
    if ('IntersectionObserver' in window) {
      var drawn = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          drawn.unobserve(en.target);
          requestAnimationFrame(function () { en.target.classList.add('is-in'); });
        });
      }, { threshold: 0.3 });
      drawn.observe(loop);
    } else {
      loop.classList.add('is-in');
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Scroll reveal: a soft rise as each block arrives. The hiding class is set only after the observer exists.
  // ---------------------------------------------------------------------------
  if ('IntersectionObserver' in window && !reduce) {
    var targets = document.querySelectorAll([
      '.scene-head', '.loop', '.fee', '.calc-card', '.jr', '.springs-head', '.ls-elev', '.springs-grid',
      '.figures', '.lanes', '.proof-screens', '.roles', '.roadmap', '.more', '.belt', '.who', '.team', '.faq', '.closing .display'
    ].join(','));
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        seen.unobserve(en.target);
        en.target.classList.add('is-in');
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { el.classList.add('rv'); seen.observe(el); });
    document.documentElement.classList.add('has-reveal');
  }

  // ---------------------------------------------------------------------------
  // 3. The nav pill follows the section in view.
  // ---------------------------------------------------------------------------
  var links = [].slice.call(document.querySelectorAll('.main-navigation-menu-link[data-spy]'));
  var indicator = document.getElementById('nav-indicator');
  if (links.length && 'IntersectionObserver' in window) {
    var place = function (link) {
      if (!indicator) return;
      if (!link) { indicator.style.opacity = '0'; return; }
      var r = link.getBoundingClientRect();
      var p = link.parentElement.getBoundingClientRect();
      indicator.style.opacity = '1';
      indicator.style.left = (r.left - p.left) + 'px';
      indicator.style.width = r.width + 'px';
    };
    var setActive = function (id) {
      var active = null;
      links.forEach(function (l) {
        var on = l.getAttribute('data-spy') === id;
        l.classList.toggle('active', on);
        if (on) active = l;
      });
      place(active);
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (l) {
      var s = document.getElementById(l.getAttribute('data-spy'));
      if (s) spy.observe(s);
    });
    var hero = document.getElementById('top');
    if (hero) new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(''); });
    }, { rootMargin: '-45% 0px -50% 0px' }).observe(hero);
    window.addEventListener('bh:lang', function () {
      var cur = document.querySelector('.main-navigation-menu-link.active');
      place(cur);
    });
    window.addEventListener('resize', function () { place(document.querySelector('.main-navigation-menu-link.active')); });
  }

  // ---------------------------------------------------------------------------
  // 4. A link to something inside a closed <details> (a reference, the FAQ) opens it first.
  // ---------------------------------------------------------------------------
  function openFor(hash) {
    if (!hash || hash.length < 2) return;
    var el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return;
    var box = el.tagName === 'DETAILS' ? el : el.closest('details');
    if (!box) return;
    box.open = true;
    requestAnimationFrame(function () { el.scrollIntoView(); });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) openFor(a.getAttribute('href'));
  });
  window.addEventListener('hashchange', function () { openFor(window.location.hash); });
  openFor(window.location.hash);
})();
