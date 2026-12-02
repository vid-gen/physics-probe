(() => {
  const figure = document.querySelector('.transfer-results');
  if (!figure) return;

  const controls = figure.querySelector('.transfer-switch');
  const buttons = [...controls.querySelectorAll('[data-condition]')];
  const rows = [...figure.querySelectorAll('.transfer-scores tbody tr')];
  const tableCaption = figure.querySelector('.transfer-scores caption');
  const description = figure.querySelector('#transfer-plot-desc');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const meanCaption = tableCaption.textContent;
  const meanDescription = description.textContent;
  let pinned = null;
  let preview = null;
  let frame = 0;

  function heights(polyline) {
    return Array.from(polyline.points, point => point.y);
  }

  // The existing SVG stores full-precision plot positions; the table shows three decimals.
  const series = rows.map(row => {
    const key = row.className;
    const scope = '.' + CSS.escape(key);
    const line = figure.querySelector('.transfer-means ' + scope + ' polyline');
    const shape = line.parentElement;
    const pointGroup = figure.querySelector('.transfer-points ' + scope);
    const scenarios = new Map([['mean', heights(line)]]);
    for (const trace of figure.querySelectorAll('.transfer-traces ' + scope + ' polyline')) {
      scenarios.set(trace.dataset.condition, heights(trace));
    }

    const hit = line.cloneNode(false);
    hit.classList.add('transfer-hit');
    shape.append(hit);

    const nameCell = row.querySelector('th');
    const model = nameCell.textContent.trim();
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Highlight ' + model);
    button.title = 'Highlight ' + model;
    button.setAttribute('aria-pressed', 'false');
    button.append(...nameCell.childNodes);
    nameCell.append(button);
    return { row, button, line, shape, hit, pointGroup, scenarios,
      dots: [...pointGroup.children], cells: [...row.querySelectorAll('td')],
      meanScores: [...row.querySelectorAll('td')].map(cell => cell.textContent) };
  });

  function highlight() {
    const active = pinned || preview;
    for (const item of series) {
      item.row.classList.toggle('transfer-active', item === active);
      item.shape.classList.toggle('transfer-muted', Boolean(active && item !== active));
      item.pointGroup.classList.toggle('transfer-muted', Boolean(active && item !== active));
      item.button.setAttribute('aria-pressed', String(item === pinned));
    }
  }

  for (const item of series) {
    for (const target of [item.row, item.hit]) {
      target.addEventListener('pointerenter', event => {
        if (event.pointerType === 'touch') return;
        preview = item;
        highlight();
      });
      target.addEventListener('pointerleave', () => {
        preview = null;
        highlight();
      });
    }
    item.button.addEventListener('focus', () => {
      preview = item;
      highlight();
    });
    item.button.addEventListener('blur', () => {
      preview = null;
      highlight();
    });
    function toggleModel() {
      pinned = pinned === item ? null : item;
      preview = null;
      highlight();
    }
    item.row.addEventListener('click', toggleModel);
    item.hit.addEventListener('click', toggleModel);
  }

  function moveSeries(item, values) {
    values.forEach((height, i) => {
      item.line.points.getItem(i).y = height;
      item.hit.points.getItem(i).y = height;
      item.dots[i].setAttribute('cy', height + '%');
    });
  }

  function select(button) {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const condition = button.dataset.condition;
    const mean = condition === 'mean';
    const label = button.textContent;
    for (const choice of buttons) choice.setAttribute('aria-pressed', String(choice === button));
    tableCaption.textContent = mean ? meanCaption : 'Probe scores for ' + label;
    description.textContent = mean ? meanDescription : 'Original, fixed and refitted probe scores for ' + label + '. The adjacent table gives the values.';

    cancelAnimationFrame(frame);
    const changes = series.map(item => {
      const end = item.scenarios.get(condition);
      const scores = mean ? item.meanScores : end.map(height => (1 - height / 100).toFixed(3));
      item.cells.forEach((cell, i) => { cell.textContent = scores[i]; });
      return { item, start: heights(item.line), end };
    });
    const startTime = performance.now();
    function draw(now) {
      const progress = motion.matches ? 1 : Math.max(0, Math.min(1, (now - startTime) / 260));
      const eased = 1 - (1 - progress) ** 3;
      for (const {item, start, end} of changes) {
        moveSeries(item, end.map((v, i) => start[i] + (v - start[i]) * eased));
      }
      if (progress < 1) frame = requestAnimationFrame(draw);
    }
    draw(startTime);
  }

  for (const button of buttons) button.addEventListener('click', () => select(button));
  figure.classList.add('transfer-interactive');
  controls.hidden = false;
})();
