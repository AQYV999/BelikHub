// Two dealt moments: the step rules and the slope line start drawing when their section scrolls into view.
// The hiding class is added only after the observer exists, so everything stays visible if scripts fail.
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

// The looping videos play only while on screen, start paused when the visitor asked the system for reduced motion,
// and each has a visible pause/play button. Without scripts they stay on their poster image.
(function () {
  var items = document.querySelectorAll('.ls-video');
  if (!items.length) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canObserve = 'IntersectionObserver' in window;

  items.forEach(function (box) {
    var video = box.querySelector('video');
    var button = box.querySelector('.ls-video-toggle');
    if (!video || !button) return;

    var label = button.getAttribute('data-label') || 'animasi';
    var userPaused = reduce;
    var inView = !canObserve;

    function sync() {
      button.setAttribute('data-playing', userPaused ? 'false' : 'true');
      button.setAttribute('aria-label', (userPaused ? 'Putar animasi ' : 'Jeda animasi ') + label);
    }
    function apply() {
      if (inView && !userPaused) {
        var started = video.play();
        if (started && started.catch) started.catch(function () { userPaused = true; sync(); });
      } else {
        video.pause();
      }
    }

    button.addEventListener('click', function () {
      userPaused = !userPaused;
      sync();
      apply();
    });

    if (canObserve) {
      new IntersectionObserver(function (entries) {
        inView = entries[entries.length - 1].isIntersecting;
        apply();
      }, { threshold: 0.25 }).observe(box);
    }

    sync();
    apply();
  });
})();
