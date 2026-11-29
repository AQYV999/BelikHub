// Text the scripts write comes from i18n.js (window.BH), so it follows the language switch.
const T = (key, vars) => (window.BH ? window.BH.t(key, vars) : key);

document.addEventListener('DOMContentLoaded', () => {
  // ========================================================================
  // 1. Apple / Samara Doorway Horizontal Slider
  // ========================================================================
  const track = document.getElementById('doorway-track');
  const slides = document.querySelectorAll('.doorway-slide');
  const dots = document.querySelectorAll('.doorway-dot');
  const prevBtn = document.getElementById('doorway-prev');
  const nextBtn = document.getElementById('doorway-next');
  let currentSlideIndex = 0;
  let autoTimer = null;

  function updateDoorway(index, userAction = false) {
    if (!track || slides.length === 0) return;

    currentSlideIndex = (index + slides.length) % slides.length;

    slides.forEach((s, idx) => {
      s.classList.toggle('current', idx === currentSlideIndex);
    });

    dots.forEach((d, idx) => {
      d.classList.toggle('active', idx === currentSlideIndex);
    });

    const activeSlide = slides[currentSlideIndex];
    if (activeSlide) {
      const slideOffsetLeft = activeSlide.offsetLeft;
      const slideWidth = activeSlide.offsetWidth;
      const trackWidth = track.scrollWidth;

      const targetX = (trackWidth / 2) - (slideOffsetLeft + slideWidth / 2);
      track.style.transform = `translateX(calc(-50% + ${targetX}px))`;
    }

    // Once a visitor steers the slider themselves, it stays where they put it
    if (userAction) stopAuto();
  }

  setTimeout(() => updateDoorway(0), 100);
  window.addEventListener('resize', () => updateDoorway(currentSlideIndex));

  if (prevBtn) prevBtn.addEventListener('click', () => updateDoorway(currentSlideIndex - 1, true));
  if (nextBtn) nextBtn.addEventListener('click', () => updateDoorway(currentSlideIndex + 1, true));

  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      updateDoorway(parseInt(dot.dataset.index, 10), true);
    });
  });

  slides.forEach((s, idx) => {
    s.addEventListener('click', (e) => {
      if (e.target.closest('.doorway-slide-learn-more') || e.target.closest('.statement-link')) return;
      if (idx !== currentSlideIndex) {
        e.preventDefault();
        updateDoorway(idx, true);
      }
    });
  });

  // Touch & Drag
  let startX = 0;
  let isDown = false;

  if (track) {
    track.addEventListener('mousedown', (e) => {
      isDown = true;
      startX = e.clientX;
    });

    window.addEventListener('mouseup', (e) => {
      if (!isDown) return;
      isDown = false;
      const diff = e.clientX - startX;
      if (diff > 50) updateDoorway(currentSlideIndex - 1, true);
      else if (diff < -50) updateDoorway(currentSlideIndex + 1, true);
    });

    track.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].clientX - startX;
      if (diff > 40) updateDoorway(currentSlideIndex - 1, true);
      else if (diff < -40) updateDoorway(currentSlideIndex + 1, true);
    }, { passive: true });
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let autoStopped = reduceMotion;

  // Visible pause/play control: autoplay that lasts longer than 5 seconds needs one
  const toggleBtn = document.getElementById('doorway-toggle');
  function syncToggle() {
    if (!toggleBtn) return;
    toggleBtn.dataset.playing = autoStopped ? 'false' : 'true';
    toggleBtn.setAttribute('aria-label', T(autoStopped ? 'js.slider.play' : 'js.slider.pause'));
  }

  function stopAuto() {
    autoStopped = true;
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = null;
    syncToggle();
  }

  function startAuto() {
    if (autoStopped || autoTimer) return;
    autoTimer = setInterval(() => {
      updateDoorway(currentSlideIndex + 1);
    }, 6000);
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      if (autoStopped) {
        autoStopped = false;
        syncToggle();
        startAuto();
      } else {
        stopAuto();
      }
    });
  }
  syncToggle();
  window.addEventListener('bh:lang', syncToggle);

  function pauseAuto() {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = null;
  }

  // Pause while the pointer or keyboard focus is on the slider, and while the tab is hidden
  const showcase = document.querySelector('.doorway-slideshow');
  if (showcase) {
    showcase.addEventListener('pointerenter', pauseAuto);
    showcase.addEventListener('pointerleave', startAuto);
    showcase.addEventListener('focusin', pauseAuto);
    showcase.addEventListener('focusout', startAuto);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAuto();
    else startAuto();
  });

  startAuto();

  // ========================================================================
  // 2. Apple / Samara Mega Navigation Panel
  // ========================================================================
  const nav = document.getElementById('main-navigation');
  const navIndicator = document.getElementById('nav-indicator');
  const navLinks = document.querySelectorAll('.main-navigation-menu-link');
  const panelContents = document.querySelectorAll('.main-navigation-panel-content');

  function moveIndicator(link) {
    if (!navIndicator || !link) return;
    const rect = link.getBoundingClientRect();
    const parentRect = link.parentElement.getBoundingClientRect();
    navIndicator.style.left = `${rect.left - parentRect.left}px`;
    navIndicator.style.width = `${rect.width}px`;
  }

  const activeLink = document.querySelector('.main-navigation-menu-link.active');
  if (activeLink) moveIndicator(activeLink);

  navLinks.forEach(link => {
    link.addEventListener('mouseenter', () => {
      moveIndicator(link);
      const targetPanelId = link.dataset.navTarget;

      if (targetPanelId) {
        nav.classList.add('is-panel-visible');
        panelContents.forEach(p => p.classList.toggle('active', p.id === targetPanelId));
      } else {
        nav.classList.remove('is-panel-visible');
      }
    });
  });

  if (nav) {
    nav.addEventListener('mouseleave', () => {
      nav.classList.remove('is-panel-visible');
      const curActive = document.querySelector('.main-navigation-menu-link.active');
      if (curActive) moveIndicator(curActive);
    });
  }

  // ========================================================================
  // 2b. Phone menu (hamburger). Closes on a link, on Escape and when the window grows past the phone layout.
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
