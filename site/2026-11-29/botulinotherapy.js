(() => {
  const root = document.getElementById('fc-botulinotherapy');
  if (!root || root.hasAttribute('data-fc-bt-motion') || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.setAttribute('data-fc-bt-visible', '');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.06 });

  root.setAttribute('data-fc-bt-motion', '');
  root.querySelectorAll('[data-fc-bt-reveal]').forEach((section) => observer.observe(section));
})();
