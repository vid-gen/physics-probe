(() => {
  const figure = document.querySelector('#events .event-figure');
  if (!figure) return;

  const controls = figure.querySelector('.event-switch');
  const table = figure.querySelector('.range-table');
  const body = table.tBodies[0];
  const models = [...body.rows].map(row => ({
    row,
    collision: Number(row.querySelector('.coll-val').textContent),
    'non-penetration': Number(row.querySelector('.np-val').textContent)
  }));
  const headings = {
    collision: table.querySelector('.metric-coll'),
    'non-penetration': table.querySelector('.metric-np')
  };
  const status = figure.querySelector('.event-sort-status');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Map();

  // Preview each ranking with the same AUROC axis and model values as the table.
  function previewMark(name, attributes) {
    const mark = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) mark.setAttribute(key, value);
    return mark;
  }
  for (const button of controls.querySelectorAll('button')) {
    const view = button.dataset.eventView;
    const metrics = view === 'compare' ? Object.keys(headings) : [view];
    const preview = previewMark('svg', {viewBox: '0 0 102 24', 'aria-hidden': 'true', focusable: 'false'});
    metrics.forEach((metric, lane) => {
      const y = metrics.length === 1 ? 12 : 7 + lane * 10;
      preview.append(previewMark('path', {
        d: 'M3 ' + (y - 2) + 'v4m0-2h96m0-2v4', class: 'metric-baseline'
      }));
      for (const model of models) {
        const x = 3 + 96 * (model[metric] - .5) / .5;
        preview.append(previewMark('circle', {cx: x, cy: y, r: 2.5, class: 'preview-' + metric}));
      }
    });
    button.prepend(preview);
  }

  controls.addEventListener('click', event => {
    const button = event.target.closest('button[data-event-view]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const view = button.dataset.eventView;
    const ranked = view === 'compare' ? models : [...models].sort((a, b) => b[view] - a[view]);
    const animate = !reducedMotion.matches && typeof Element.prototype.animate === 'function';
    const before = animate ? new Map(models.map(({row}) => [row, row.getBoundingClientRect().top])) : null;
    animations.forEach(animation => animation.cancel());
    animations.clear();

    for (const {row} of ranked) body.append(row);
    figure.dataset.eventView = view;
    for (const control of controls.querySelectorAll('button')) {
      control.setAttribute('aria-pressed', String(control === button));
    }
    for (const [metric, heading] of Object.entries(headings)) {
      if (metric === view) heading.setAttribute('aria-sort', 'descending');
      else heading.removeAttribute('aria-sort');
    }
    status.textContent = view === 'compare' ? 'Both AUROC scores, in original model order.' :
      'Models ranked by ' + button.textContent.toLowerCase() + ' AUROC, highest first.';

    if (!animate) return;
    for (const {row} of ranked) {
      const distance = before.get(row) - row.getBoundingClientRect().top;
      if (Math.abs(distance) < 1) continue;
      const animation = row.animate(
        [{transform: 'translateY(' + distance + 'px)'}, {transform: 'translateY(0)'}],
        {duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)'}
      );
      animations.set(row, animation);
    }
  });
  figure.dataset.eventView = 'compare';
  controls.hidden = false;
})();

(() => {
  const figure = document.querySelector('#future-results');
  if (!figure) return;
  const table = figure.querySelector('.future-table');

  const rows = [...table.tBodies[0].rows];
  const metrics = [...table.tHead.rows[0].cells].slice(1);

  const controls = figure.querySelector('.future-switch');
  const views = [...controls.querySelectorAll('[data-future-view]')];
  const ranking = figure.querySelector('.future-ranking');
  const list = ranking.querySelector('ol');
  const target = ranking.querySelector('.future-target');
  const template = figure.querySelector('#future-rank-template');
  const status = figure.querySelector('.future-status');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const items = new Map(rows.map(row => {
    const item = template.content.firstElementChild.cloneNode(true);
    const name = item.querySelector('.future-model');
    for (const part of row.cells[0].childNodes) name.append(part.cloneNode(true));
    return [row, item];
  }));

  function showView(button, announce = true) {
    const view = button.dataset.futureView;
    const previous = new Map();
    if (!ranking.hidden && !reducedMotion.matches) {
      for (const item of list.children) {
        const track = item.querySelector('.future-track');
        const bar = track.firstElementChild;
        previous.set(item, {
          top: item.getBoundingClientRect().top,
          scale: bar.getBoundingClientRect().width / track.getBoundingClientRect().width
        });
      }
    }
    for (const option of views) option.setAttribute('aria-pressed', String(option === button));

    const metric = metrics.find(heading => heading.dataset.target === view);
    const column = metric.cellIndex;
    const ordered = [...rows].sort((a, b) => Number(b.cells[column].textContent) - Number(a.cells[column].textContent));
    const best = ordered[0].cells[column].textContent.trim();
    target.textContent = metric.dataset.question;
    for (const row of ordered) {
      const item = items.get(row);
      const score = row.cells[column].textContent.trim();
      item.getAnimations?.().forEach(animation => animation.cancel());
      item.classList.toggle('is-best', score === best);
      item.querySelector('.future-value').textContent = score;
      item.querySelector('.future-bar').style.setProperty('--score', previous.get(item)?.scale ?? score);
      list.append(item);
    }
    // Moving a row can restart its CSS transitions. Measure at the old bar length first.
    for (const [item, old] of previous) {
      const distance = old.top - item.getBoundingClientRect().top;
      item.querySelector('.future-bar').style.setProperty('--score', item.querySelector('.future-value').textContent);
      if (Math.abs(distance) > 1) item.animate?.(
        [{transform: 'translateY(' + distance + 'px)'}, {transform: 'translateY(0)'}],
        {duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)'}
      );
    }
    if (announce) {
      const leader = ordered[0].cells[0].firstChild.textContent.trim();
      status.textContent = button.textContent + ', highest score first. ' + leader + ' leads with ' + best + '.';
    }
  }

  for (const button of views) button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') !== 'true') showView(button);
  });
  showView(views[0], false);
  table.hidden = true;
  ranking.hidden = false;
  controls.hidden = false;
})();
