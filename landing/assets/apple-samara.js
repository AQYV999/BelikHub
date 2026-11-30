// Text the scripts write comes from i18n.js (window.BH), so it follows the language switch.
const T = (key, vars) => (window.BH ? window.BH.t(key, vars) : key);

document.addEventListener('DOMContentLoaded', () => {
  // ========================================================================
  // 1. Navigation pill: follows the pointer over the links, returns to the active section on leave
  // ========================================================================
  const nav = document.getElementById('main-navigation');
  const navIndicator = document.getElementById('nav-indicator');
  const navLinks = document.querySelectorAll('.main-navigation-menu-link');

  function moveIndicator(link) {
    if (!navIndicator || !link) return;
    const rect = link.getBoundingClientRect();
    const parentRect = link.parentElement.getBoundingClientRect();
    navIndicator.style.left = `${rect.left - parentRect.left}px`;
    navIndicator.style.width = `${rect.width}px`;
  }

  navLinks.forEach(link => {
    link.addEventListener('mouseenter', () => {
      if (navIndicator) navIndicator.style.opacity = '1';
      moveIndicator(link);
    });
  });

  if (nav) {
    nav.addEventListener('mouseleave', () => {
      const curActive = document.querySelector('.main-navigation-menu-link.active');
      if (curActive) moveIndicator(curActive);
      else if (navIndicator) navIndicator.style.opacity = '0';
    });
  }

  // ========================================================================
  // 2. Phone menu (hamburger). Closes on a link, on Escape and when the window grows past the phone layout.
  // ========================================================================
  const menuBtn = document.getElementById('mobile-nav-toggle');
  const menu = document.getElementById('mobile-menu');

  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menu.classList.toggle('is-open', open);
    menuBtn.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', T(open ? 'js.menu.close' : 'js.menu.open'));
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    window.matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
    window.addEventListener('bh:lang', () => setMenu(menu.classList.contains('is-open')));
  }
});

// ==========================================================================
// 3. Interactive Telemetry Detail & 70/30 Retribution Calculator
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  // Sample values only (see the "Sample data" label on the page). Text comes from i18n.js, numbers are formatted per language.
  const SPRINGS = {
    bismo:     { name: 'Tuk Bismo',      alt: 940,  lps: 4.8, ntu: 1.2,  state: 'normal',  warn: false, history: [4.6, 4.7, 4.9, 4.8, 4.8, 4.7, 4.8] },
    kalisari:  { name: 'Tuk Kalisari',   alt: 720,  lps: 6.1, ntu: 0.9,  state: 'optimal', warn: false, history: [6.0, 6.1, 6.2, 6.0, 6.1, 6.2, 6.1] },
    pandan:    { name: 'Tuk Pandansari', alt: 310,  lps: 3.7, ntu: 3.6,  state: 'normal',  warn: false, history: [3.9, 3.8, 3.7, 3.6, 3.7, 3.8, 3.7] },
    gunung:    { name: 'Tuk Gunungsari', alt: 1020, lps: 2.1, ntu: 14.6, state: 'watch',   warn: true,  history: [3.2, 3.0, 2.8, 2.5, 2.3, 2.2, 2.1] },
    wonokerto: { name: 'Tuk Wonokerto',  alt: 510,  lps: 4.7, ntu: 1.5,  state: 'normal',  warn: false, history: [4.6, 4.6, 4.7, 4.8, 4.7, 4.7, 4.7] }
  };
  const NUM = (v, d) => (window.BH ? window.BH.num(v, d) : String(v));
  const RP = (n) => (window.BH ? window.BH.rp(n) : 'Rp ' + n);

  window.BH_SPRINGS = SPRINGS;
  const rows = document.querySelectorAll('[data-spring]');
  const card = document.getElementById('spring-detail-card');
  let currentSpring = 'bismo';

  function renderSpring(id) {
    const s = SPRINGS[id];
    if (!s || !card) return;
    currentSpring = id;
    const metaEl = card.querySelector('span');
    const badgeEl = document.getElementById('spring-badge');
    const lpsEl = document.getElementById('spring-lps');
    const descEl = document.getElementById('spring-desc');
    const trendEl = document.getElementById('spring-trend');

    if (metaEl) metaEl.textContent = T('js.spring.meta', { name: s.name, alt: NUM(s.alt) });
    if (badgeEl) {
      badgeEl.textContent = T('js.state.' + s.state) + ' · ' + NUM(s.ntu, 1) + ' NTU';
      badgeEl.className = 'status-pill ' + (s.warn ? 'status-warn' : 'status-ok');
    }
    if (lpsEl) lpsEl.textContent = NUM(s.lps, 1);
    if (descEl) descEl.textContent = T('js.spring.' + id + '.desc');
    if (trendEl) {
      trendEl.innerHTML = s.history.map((val, idx) => {
        const h = Math.max(18, Math.round((val / 7.0) * 100));
        const op = (0.45 + idx * 0.09).toFixed(2);
        return `<div class="trend-bar-col"><div class="trend-bar-fill" style="height:${h}%;opacity:${op};${s.warn ? 'background:#d97706;' : ''}"></div><span class="trend-bar-val num">${NUM(val, 1)}</span></div>`;
      }).join('');
    }
    const totalEl = document.getElementById('total-lps');
    if (totalEl) totalEl.textContent = NUM(Object.values(SPRINGS).reduce((a, x) => a + x.lps, 0), 1);
  }

  rows.forEach((btn) => {
    btn.addEventListener('click', () => {
      rows.forEach((r) => {
        r.classList.remove('is-active');
        r.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-pressed', 'true');
      renderSpring(btn.getAttribute('data-spring'));
    });
  });

  // 70/30 Retribution Impact Calculator
  const slider = document.getElementById('calc-kk-slider');
  const kkLabel = document.getElementById('calc-kk-label');
  const totalEl = document.getElementById('calc-total');
  const bumdesEl = document.getElementById('calc-bumdes');
  const konsEl = document.getElementById('calc-konservasi');
  const treesEl = document.getElementById('calc-trees');

  function updateCalc() {
    if (!slider) return;
    const kk = parseInt(slider.value, 10) || 280;
    const total = kk * 15000;
    const bumdes = Math.round(total * 0.7);
    const kons = total - bumdes;
    const trees = Math.floor(kons / 25000);

    if (kkLabel) kkLabel.textContent = T('js.calc.hh', { n: NUM(kk) });
    if (totalEl) totalEl.textContent = RP(total);
    if (bumdesEl) bumdesEl.textContent = RP(bumdes);
    if (konsEl) konsEl.textContent = RP(kons);
    if (treesEl) treesEl.textContent = T('js.calc.trees', { n: NUM(trees) });
  }

  if (slider) slider.addEventListener('input', updateCalc);

  renderSpring(currentSpring);
  updateCalc();
  window.addEventListener('bh:lang', () => { renderSpring(currentSpring); updateCalc(); });
});
