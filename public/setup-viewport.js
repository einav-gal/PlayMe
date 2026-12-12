// Keep setup actions above browser controls and the on-screen keyboard.
(function () {
  function syncSetupViewport() {
    const viewport = window.visualViewport;
    // Preserve normal browser panning while the user is pinch-zooming.
    if (viewport && Math.abs(viewport.scale - 1) > 0.01) return;
    const height = viewport ? viewport.height : window.innerHeight;
    const top = viewport ? viewport.offsetTop : 0;
    document.documentElement.style.setProperty('--setup-viewport-height', `${height}px`);
    document.documentElement.style.setProperty('--setup-viewport-top', `${top}px`);
  }
  syncSetupViewport();
  window.addEventListener('resize', syncSetupViewport);
  window.addEventListener('pageshow', syncSetupViewport);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncSetupViewport);
    window.visualViewport.addEventListener('scroll', syncSetupViewport);
  }
})();
