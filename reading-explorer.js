(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const flow = document.querySelector('.probe-flow');
  if (flow && !motion.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      flow.classList.add('is-tracing');
      observer.disconnect();
    });
    observer.observe(flow);
  }
})();
