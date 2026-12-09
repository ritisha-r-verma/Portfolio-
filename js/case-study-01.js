// Hover/tap hotspot tags: reveal on hover or tap and stay revealed.
(function () {
  document.querySelectorAll('.cs-hotspot').forEach((hotspot) => {
    const reveal = () => hotspot.classList.add('is-revealed');
    hotspot.addEventListener('mouseenter', reveal);
    hotspot.addEventListener('click', reveal);
  });
})();

// Hidden-disabilities count clip: plays at half speed, only while hovered (or tapped on touch devices).
(function () {
  const video = document.getElementById('hiddenDisabilitiesVideo');
  if (!video) return;
  video.playbackRate = 0.5;
  const wrapper = video.closest('.cs-video-graphic');
  wrapper.addEventListener('mouseenter', () => video.play());
  wrapper.addEventListener('mouseleave', () => video.pause());
  wrapper.addEventListener('click', () => {
    if (video.paused) video.play(); else video.pause();
  });
})();

// Flip cards: hover-flip handled in CSS on devices with real hover; everywhere
// else (touch), tap toggles the flip instead.
(function () {
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll('.cs-flip-card').forEach((card) => {
    card.addEventListener('click', () => card.classList.toggle('is-flipped'));
  });
})();

// Pattern assembly: the sticky illustration frame assembles tile-by-tile as
// each of the four text steps becomes the active one, and unwinds in reverse
// on the way back up. The activation point (rootMargin) is the one place to
// adjust if a step feels like it fires too early/late.
(function () {
  const frame = document.getElementById('patternFrame');
  const steps = document.querySelectorAll('.cs-pattern-step');
  const heading = document.querySelector('.cs-pattern-heading');
  if (!frame || !steps.length || !('IntersectionObserver' in window)) return;

  let activeStep = 0;

  function applyState(step) {
    if (step === activeStep) return;
    activeStep = step;
    frame.dataset.patternState = String(step);
    steps.forEach((el) => {
      const n = Number(el.dataset.step);
      el.classList.toggle('is-active', n === step);
      el.classList.toggle('is-complete', n < step);
    });
    // The heading stops being sticky once the last tile is revealed, so it
    // scrolls away normally with the rest of step 4 instead of staying
    // pinned for the whole section.
    if (heading) heading.classList.toggle('cs-pattern-heading--released', step === 4);
  }

  const ACTIVATION_ROOT_MARGIN = '-45% 0px -45% 0px';

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const n = Number(entry.target.dataset.step);
      if (entry.isIntersecting) {
        applyState(n);
      } else if (n === 1 && entry.boundingClientRect.top > 0) {
        // Step 1 exited downward past the activation band: scrolled back
        // above the whole section, so reset the frame to its empty state.
        applyState(0);
      }
    });
  }, {
    rootMargin: ACTIVATION_ROOT_MARGIN,
    threshold: 0,
  });

  steps.forEach((step) => observer.observe(step));
})();

// Design principles: the pinned list highlights whichever principle's scroll
// step is in the middle of the screen and swaps the definition beside it; a
// click on a principle selects it and scrolls to its step. While that
// click-triggered scroll is in flight the observer is ignored, so the
// highlight doesn't flicker through the principles in between.
(function () {
  const tabs = document.querySelectorAll('.cs-principle-tab');
  const panels = document.querySelectorAll('.cs-principle-panel');
  const steps = document.querySelectorAll('.cs-principles-step');
  if (!tabs.length || !panels.length) return;

  let lockTimer = null;

  function setActive(n) {
    const key = String(n);
    tabs.forEach((tab) => {
      const on = tab.dataset.step === key;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panels.forEach((panel) => panel.classList.toggle('is-active', panel.dataset.step === key));
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      setActive(tab.dataset.step);
      const step = document.querySelector('.cs-principles-step[data-step="' + tab.dataset.step + '"]');
      if (!step || step.offsetParent === null) return;
      window.clearTimeout(lockTimer);
      lockTimer = window.setTimeout(() => { lockTimer = null; }, 900);
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      step.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
    });
  });

  if (!steps.length || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver((entries) => {
    if (lockTimer) return;
    entries.forEach((entry) => {
      if (entry.isIntersecting) setActive(entry.target.dataset.step);
    });
  }, {
    rootMargin: '-45% 0px -45% 0px',
    threshold: 0,
  });

  steps.forEach((step) => observer.observe(step));
})();

// "My Role" modal: a native <dialog>, so Esc, focus handling and the dimmed
// backdrop come built in; clicking the backdrop (outside the panel) and the
// close button also dismiss it.
(function () {
  const dialog = document.getElementById('roleDialog');
  const openBtn = document.getElementById('roleOpen');
  const closeBtn = document.getElementById('roleClose');
  if (!dialog || !openBtn || typeof dialog.showModal !== 'function') return;

  openBtn.addEventListener('click', () => dialog.showModal());
  if (closeBtn) closeBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
})();

// Parallax: the image slides up inside its (text-height) frame as the row
// scrolls through the view — from showing its top as the row enters at the
// bottom, to showing its bottom as the row leaves at the top. Skipped on small
// screens and for reduced motion, where the CSS keeps the image static.
(function () {
  const frame = document.querySelector('.cs-parallax');
  const img = frame && frame.querySelector('.cs-parallax-img');
  const scroller = frame && frame.closest('.case-scroll');
  if (!frame || !img || !scroller) return;

  const staticMq = window.matchMedia('(max-width: 860px), (max-aspect-ratio: 3/4), (prefers-reduced-motion: reduce)');
  let ticking = false;

  function update() {
    ticking = false;
    if (staticMq.matches) {
      img.style.transform = '';
      return;
    }
    const s = scroller.getBoundingClientRect();
    const f = frame.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (s.bottom - f.top) / (s.height + f.height)));
    const travel = Math.max(0, img.offsetHeight - frame.clientHeight);
    img.style.transform = 'translateY(' + (-progress * travel).toFixed(1) + 'px)';
  }

  function request() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }

  scroller.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  window.addEventListener('load', request, { passive: true });
  img.addEventListener('load', request, { passive: true });
  if (typeof staticMq.addEventListener === 'function') staticMq.addEventListener('change', request);
  update();
})();

// Mapping interface: the pinned phone shows whichever screen the text block
// in the middle of the view belongs to.
(function () {
  const images = document.querySelectorAll('.cs-screens-img');
  const blocks = document.querySelectorAll('.cs-screens-block');
  if (!images.length || !blocks.length || !('IntersectionObserver' in window)) return;

  function showScreen(n) {
    images.forEach((img) => {
      const on = img.dataset.screen === String(n);
      img.classList.toggle('is-active', on);
      // Only the visible screen can be tabbed to (for click-to-enlarge).
      if (img.classList.contains('cs-zoomable')) img.tabIndex = on ? 0 : -1;
    });
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) showScreen(entry.target.dataset.screen);
    });
  }, {
    rootMargin: '-45% 0px -45% 0px',
    threshold: 0,
  });

  blocks.forEach((block) => observer.observe(block));
})();

// Research results carousel: cycles through the four word-cloud images on
// its own, or via the dot indicators — and pauses on whichever image it's
// showing while the pointer is hovering it.
(function () {
  const container = document.querySelector('.cs-research-carousel');
  const track = document.querySelector('.cs-carousel-track');
  const slides = document.querySelectorAll('.cs-carousel-slide');
  const dots = document.querySelectorAll('.cs-carousel-dot');
  if (!container || !track || !slides.length) return;

  const AUTOPLAY_DELAY = 4000;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let index = 0;
  let timer = null;

  function goTo(i) {
    index = (i + slides.length) % slides.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((dot, n) => dot.classList.toggle('is-active', n === index));
  }

  function stop() {
    window.clearInterval(timer);
    timer = null;
  }

  function start() {
    if (reduceMotion) return;
    stop();
    timer = window.setInterval(() => goTo(index + 1), AUTOPLAY_DELAY);
  }

  // Choosing a dot restarts the clock so autoplay doesn't jump again
  // right after the reader just chose an image themselves.
  dots.forEach((dot, n) => dot.addEventListener('click', () => { goTo(n); start(); }));

  container.addEventListener('mouseenter', stop);
  container.addEventListener('mouseleave', start);

  start();
})();

// Click-to-enlarge: the research word clouds (carousel), the interview
// insights infographic, the testimonial strip and the phone, smartwatch and
// smart-glasses UI screens open in a full-screen overlay
// (a native <dialog>, so Esc and focus handling come built in). Clicking
// outside the picture or the close button closes it. A click that ends a drag
// or swipe doesn't open it. The marquee's duplicate images (aria-hidden, there
// only to make the loop seamless) open too, but aren't focusable.
(function () {
  const dialog = document.getElementById('csLightbox');
  const big = document.getElementById('csLightboxImg');
  const closeBtn = document.getElementById('csLightboxClose');
  if (!dialog || !big || typeof dialog.showModal !== 'function') return;

  const images = Array.from(document.querySelectorAll([
    '.cs-carousel-slide img',
    '.cs-gap-layout img[src*="interviewInsights"]',
    '.cs-marquee-track img',
    '.cs-screens-img',
    '.cs-device-img',
  ].join(',')));
  let opener = null;

  // Scale the picture to the largest size that fits the overlay's content box
  // (enlarging small ones such as the SVG infographic), keeping its proportions.
  function fit() {
    if (!dialog.open || !big.naturalWidth) return;
    const cs = getComputedStyle(dialog);
    const w = dialog.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = dialog.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const scale = Math.min(w / big.naturalWidth, h / big.naturalHeight);
    big.style.width = Math.floor(big.naturalWidth * scale) + 'px';
    big.style.height = Math.floor(big.naturalHeight * scale) + 'px';
    big.style.visibility = '';
  }

  function open(img, label) {
    opener = img;
    big.style.width = big.style.height = '';
    big.style.visibility = 'hidden'; // until fit() has sized it, to avoid a flash at full size
    big.alt = label;
    big.src = img.currentSrc || img.src;
    dialog.showModal();
    if (big.complete) fit();
  }

  big.addEventListener('load', fit);
  window.addEventListener('resize', fit);

  images.forEach((img) => {
    const hidden = img.getAttribute('aria-hidden') === 'true';
    // A duplicate takes its description from the visible image with the same file.
    const twin = hidden && images.find((o) => o !== img && o.src === img.src && o.alt);
    const label = img.alt || (twin && twin.alt) || '';
    img.classList.add('cs-zoomable');
    if (!hidden) {
      // The stacked phone screens: only the one showing is focusable.
      const inactiveScreen = img.classList.contains('cs-screens-img') && !img.classList.contains('is-active');
      img.tabIndex = inactiveScreen ? -1 : 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', 'Enlarge image: ' + label);
    }

    let start = null;
    img.addEventListener('pointerdown', (event) => { start = [event.clientX, event.clientY]; });
    img.addEventListener('click', (event) => {
      if (start && Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 6) return;
      open(img, label);
    });
    img.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open(img, label);
      }
    });
  });

  closeBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    big.removeAttribute('src');
    if (opener && opener.tabIndex >= 0) opener.focus({ preventScroll: true });
    opener = null;
  });
})();
