// The system section (#system): three pillars (Monitor, Govern, Restore) over one water journey.
// A pillar picks which stages are offered; a stage shows what happens, what is recorded and how real it is.
// Without scripts every stage is simply shown in order, so nothing depends on this file.
(function () {
  var root = document.querySelector('.jr');
  if (!root) return;

  var buttons = [].slice.call(root.querySelectorAll('.jr-stage-btn'));
  var panels = [].slice.call(root.querySelectorAll('.jr-panel'));
  var nodes = [].slice.call(root.querySelectorAll('.jr-node'));
  var tabs = [].slice.call(document.querySelectorAll('.pillar'));
  var pillar = 'monitor';

  function stagesOf(p) { return buttons.filter(function (b) { return b.getAttribute('data-pillar') === p; }); }

  function selectStage(id) {
    var btn = buttons.filter(function (b) { return b.getAttribute('data-stage') === id; })[0];
    if (btn && btn.getAttribute('data-pillar') !== pillar) setPillar(btn.getAttribute('data-pillar'), true);
    buttons.forEach(function (b) {
      if (b.getAttribute('data-stage') === id) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    panels.forEach(function (p) { p.hidden = p.getAttribute('data-stage') !== id; });
    nodes.forEach(function (n) { n.classList.toggle('is-on', n.getAttribute('data-stage') === id); });
  }

  function setPillar(p, keepStage) {
    pillar = p;
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-pillar') === p;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    buttons.forEach(function (b) { b.parentNode.hidden = b.getAttribute('data-pillar') !== p; });
    nodes.forEach(function (n) { n.classList.toggle('is-dim', n.getAttribute('data-pillar') !== p); });
    root.setAttribute('data-pillar', p);
    if (!keepStage) selectStage(stagesOf(p)[0].getAttribute('data-stage'));
  }

  buttons.forEach(function (b) { b.addEventListener('click', function () { selectStage(b.getAttribute('data-stage')); }); });
  nodes.forEach(function (n) { n.addEventListener('click', function () { selectStage(n.getAttribute('data-stage')); }); });

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { setPillar(t.getAttribute('data-pillar')); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (e.key === 'Home') d = -i;
      if (e.key === 'End') d = tabs.length - 1 - i;
      if (!d) return;
      e.preventDefault();
      var next = tabs[(i + d + tabs.length) % tabs.length];
      setPillar(next.getAttribute('data-pillar'));
      next.focus();
    });
  });

  root.classList.add('is-ready');
  setPillar('monitor');
})();
