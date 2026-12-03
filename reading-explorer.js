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

(() => {
  const button = document.querySelector('.citation-copy');
  const citation = document.getElementById('resource-bibtex');
  const status = document.querySelector('.citation-status');
  if (!button || !citation || !status) return;

  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(citation.textContent);
      status.textContent = 'BibTeX copied.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(citation);
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Citation selected. Use Copy to copy the text.';
    }
  });
})();
