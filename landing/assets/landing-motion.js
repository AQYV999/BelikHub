/* Two dealt moments: the step rules and the slope line start drawing when their section scrolls into view.
   The hiding class is added only after the observer exists, so everything stays visible if scripts fail. */
(function () {
  if (!('IntersectionObserver' in window)) return;

  var targets = document.querySelectorAll('.ls-steps, .ls-elev');
  if (!targets.length) return;

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      requestAnimationFrame(function () { entry.target.classList.add('is-in'); });
    });
  }, { threshold: 0.35 });

  targets.forEach(function (el) { observer.observe(el); });
  document.documentElement.classList.add('has-moment');
})();
