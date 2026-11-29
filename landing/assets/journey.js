// The interactive water journey (#journey): one stage at a time, picked from the list or from the drawing.
// Without scripts every stage is simply shown in order, so nothing depends on this file.
(function () {
  var root = document.querySelector('.jr');
  if (!root) return;

  var buttons = [].slice.call(root.querySelectorAll('.jr-stage-btn'));
  var panels = [].slice.call(root.querySelectorAll('.jr-panel'));
  var nodes = [].slice.call(root.querySelectorAll('.jr-node'));

  function select(id) {
    buttons.forEach(function (b) {
      if (b.getAttribute('data-stage') === id) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    panels.forEach(function (p) { p.hidden = p.getAttribute('data-stage') !== id; });
    nodes.forEach(function (n) { n.classList.toggle('is-on', n.getAttribute('data-stage') === id); });
  }

  buttons.forEach(function (b) { b.addEventListener('click', function () { select(b.getAttribute('data-stage')); }); });
  nodes.forEach(function (n) { n.addEventListener('click', function () { select(n.getAttribute('data-stage')); }); });

  root.classList.add('is-ready');
  select(buttons[0].getAttribute('data-stage'));
})();
