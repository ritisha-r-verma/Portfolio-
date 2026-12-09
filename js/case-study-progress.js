(function () {
  const scrollEl = document.getElementById('caseScroll');
  const labelEl = document.getElementById('sectionLabel');
  const track = document.getElementById('progressTrack');
  const handle = document.getElementById('progressHandle');
  const fillEl = document.getElementById('progressFill');
  const markersEl = document.getElementById('progressMarkers');
  const sections = Array.from(document.querySelectorAll('.case-section'));

  function isMobileMode() {
    return getComputedStyle(scrollEl).overflowY === 'visible';
  }

  function scrollDoc() {
    return document.scrollingElement || document.documentElement;
  }

  function getViewportHeight() {
    return isMobileMode() ? window.innerHeight : scrollEl.clientHeight;
  }

  function getViewportTop() {
    return isMobileMode() ? 0 : scrollEl.getBoundingClientRect().top;
  }

  function getScrollTop() {
    return isMobileMode() ? scrollDoc().scrollTop : scrollEl.scrollTop;
  }

  function getMaxScroll() {
    const el = isMobileMode() ? scrollDoc() : scrollEl;
    return el.scrollHeight - el.clientHeight;
  }

  function setScrollTop(v) {
    if (isMobileMode()) {
      scrollDoc().scrollTop = v;
    } else {
      scrollEl.scrollTop = v;
    }
  }

  let activeIndex = -1;

  function setActive(index) {
    if (index === activeIndex) return;
    activeIndex = index;
    labelEl.textContent = sections[index].dataset.name;
  }

  function updateActiveSection() {
    const max = getMaxScroll();
    if (max > 0 && getScrollTop() >= max - 1) {
      setActive(sections.length - 1);
      return;
    }
    const triggerY = getViewportTop() + getViewportHeight() * 0.3;
    let index = 0;
    sections.forEach((sec, i) => {
      if (sec.getBoundingClientRect().top <= triggerY) {
        index = i;
      }
    });
    setActive(index);
  }

  function trackMetrics() {
    const rect = track.getBoundingClientRect();
    const handleWidth = handle.offsetWidth;
    return { rect, usable: Math.max(0, rect.width - handleWidth) };
  }

  function sectionScrollOffset(section) {
    if (isMobileMode()) {
      return section.getBoundingClientRect().top + scrollDoc().scrollTop;
    }
    return (
      section.getBoundingClientRect().top -
      scrollEl.getBoundingClientRect().top +
      scrollEl.scrollTop
    );
  }

  function layoutMarkers() {
    const max = getMaxScroll();
    const trackWidth = track.getBoundingClientRect().width;
    markersEl.innerHTML = '';
    sections.forEach((sec) => {
      const pct = max > 0 ? sectionScrollOffset(sec) / max : 0;
      const dot = document.createElement('div');
      dot.className = 'progress-marker';
      markersEl.appendChild(dot);
      const half = dot.offsetWidth / 2;
      const left = Math.min(Math.max(pct * trackWidth, half), trackWidth - half);
      dot.style.left = left + 'px';
    });
  }

  function positionHandle(pct) {
    const { usable, rect } = trackMetrics();
    const left = usable * pct;
    handle.style.left = left + 'px';
    fillEl.style.width = pct * 100 + '%';

    const handleCenter = left + handle.offsetWidth / 2;
    const tooltipHalf = labelEl.offsetWidth / 2;
    const clampedCenter = Math.min(
      Math.max(handleCenter, tooltipHalf),
      rect.width - tooltipHalf
    );
    labelEl.style.left = clampedCenter + 'px';
  }

  function pctFromClientX(clientX) {
    const { rect, usable } = trackMetrics();
    const handleWidth = handle.offsetWidth;
    let x = clientX - rect.left - handleWidth / 2;
    x = Math.max(0, Math.min(usable, x));
    return usable > 0 ? x / usable : 0;
  }

  function refresh() {
    const max = getMaxScroll();
    const pct = max > 0 ? getScrollTop() / max : 0;
    updateActiveSection();
    positionHandle(pct);
  }

  let dragging = false;

  function applyScroll(pct) {
    setScrollTop(pct * getMaxScroll());
    updateActiveSection();
    positionHandle(pct);
  }

  function startDrag(clientX) {
    dragging = true;
    handle.classList.add('is-dragging');
    applyScroll(pctFromClientX(clientX));
  }

  function moveDrag(clientX) {
    if (!dragging) return;
    applyScroll(pctFromClientX(clientX));
  }

  function endDrag() {
    dragging = false;
    handle.classList.remove('is-dragging');
  }

  track.addEventListener('mousedown', (e) => {
    startDrag(e.clientX);
    e.preventDefault();
  });
  window.addEventListener('mousemove', (e) => moveDrag(e.clientX));
  window.addEventListener('mouseup', endDrag);

  track.addEventListener('touchstart', (e) => startDrag(e.touches[0].clientX), { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (dragging) moveDrag(e.touches[0].clientX);
  }, { passive: true });
  window.addEventListener('touchend', endDrag);

  scrollEl.addEventListener('scroll', refresh, { passive: true });
  window.addEventListener('scroll', refresh, { passive: true });
  window.addEventListener('resize', () => {
    layoutMarkers();
    refresh();
  });

  layoutMarkers();
  refresh();
})();
