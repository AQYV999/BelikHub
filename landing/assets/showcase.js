// Showcase behaviour: scroll reveal, the active nav link, and links into closed <details>.
// Everything is an enhancement. Without this file the page reads in order and nothing is hidden.
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------------------
  // 1. Scroll reveal: a soft rise as each block arrives. The hiding class is set only after the observer exists.
  // ---------------------------------------------------------------------------
  if ('IntersectionObserver' in window && !reduce) {
    var targets = document.querySelectorAll([
      '.scene-head', '.pillars', '.jr', '.more', '.spr', '.spr-rail', '.indicators', '.gov', '.split', '.plat', '.tabs', '.closing .display'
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
  // 2. The nav pill follows the section in view.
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
  // 3. A link to something inside a closed <details> (a reference, the FAQ) opens it first.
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
