(() => {
  const index = document.querySelector('#introduction .intro-findings');
  if (!index) return;
  const orbit = index.querySelector('.finding-orbit');
  const controls = orbit.querySelector('.orbit-stops');
  const buttons = Array.from(controls.querySelectorAll('button'));
  const rows = Array.from(index.querySelectorAll('ol > li'));
  let active = -1;
  function preview(i) {
    if (i === active) return;
    active = i;
    orbit.dataset.finding = String(i + 1);
    orbit.style.setProperty('--orbit-angle', (72 * i) + 'deg');
    buttons.forEach((button, j) => {
      button.setAttribute('aria-pressed', String(j === i));
      rows[j].toggleAttribute('data-preview', i === j);
    });
  }
  buttons.forEach((button, i) => {
    button.addEventListener('click', () => preview(i));
    button.addEventListener('keydown', event => {
      const destination = {ArrowRight:(i+1)%buttons.length, ArrowLeft:(i+buttons.length-1)%buttons.length, Home:0, End:buttons.length-1};
      if (!(event.key in destination)) return;
      event.preventDefault();
      const next = destination[event.key];
      preview(next);
      buttons[next].focus();
    });
    rows[i].addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') preview(i);
    });
    rows[i].addEventListener('focusin', () => preview(i));
  });
  preview(0);
  controls.hidden = false;
})();
