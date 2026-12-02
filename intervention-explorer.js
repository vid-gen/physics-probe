(() => {
  const figure = document.querySelector('.use-scatter');
  if (!figure) return;

  const tools = figure.querySelector('.intervention-tools');
  const inspector = figure.querySelector('.intervention-inspect');
  const plot = figure.querySelector('.use-scatter__plot');
  const modelSelect = tools.querySelector('select');
  const sceneButtons = [...tools.querySelectorAll('[data-scene]')];
  const points = [...figure.querySelectorAll('.use-scatter__points li')];
  const fields = {
    context: inspector.querySelector('[data-edit-context]'),
    name: inspector.querySelector('[data-edit-name]'),
    probe: inspector.querySelector('[data-edit-probe]'),
    loss: inspector.querySelector('[data-edit-loss]'),
    announcement: inspector.querySelector('[data-edit-announcement]')
  };
  const models = new Set(points.map(point => point.dataset.model));
  for (const model of models) modelSelect.add(new Option(model, model));

  let scene = '';
  let visible = points;
  let selected = points[0];
  let highlighted;

  // Use the same full-precision coordinates as the static plot.
  function metric(point, property) {
    const value = Number(point.style.getPropertyValue(property));
    return Math.abs(value) < .0005 ? '0.000' : value.toFixed(3).replace('-', '−');
  }

  function inspect(point) {
    if (highlighted === point) return;
    highlighted?.classList.remove('edit-highlight');
    highlighted = point;
    point.classList.add('edit-highlight');
    plot.style.setProperty('--inspect-r2', point.style.getPropertyValue('--readability'));
    plot.style.setProperty('--inspect-loss', point.style.getPropertyValue('--effect'));
    const {model, scene, cue} = point.dataset;
    fields.context.textContent = model + ' · ' + scene + ' scene';
    fields.name.textContent = cue[0].toUpperCase() + cue.slice(1);
    fields.probe.textContent = metric(point, '--readability');
    fields.loss.textContent = metric(point, '--effect');
  }

  function selectPoint(point, announce = false) {
    const previous = selected.querySelector('button');
    previous.tabIndex = -1;
    previous.setAttribute('aria-pressed', 'false');
    selected = point;
    const button = point.querySelector('button');
    button.tabIndex = 0;
    button.setAttribute('aria-pressed', 'true');
    inspect(point);
    if (announce) fields.announcement.textContent = button.textContent;
  }

  function step(offset) {
    const index = (visible.indexOf(selected) + offset + visible.length) % visible.length;
    return visible[index];
  }

  for (const point of points) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'edit-target';
    button.tabIndex = -1;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight ArrowUp ArrowDown Home End');
    button.append(point.querySelector('.use-scatter__available'));
    point.append(button);
    button.addEventListener('focus', () => selectPoint(point));
    button.addEventListener('click', () => selectPoint(point, true));
    button.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') inspect(point);
    });
    button.addEventListener('pointerleave', () => inspect(selected));
    button.addEventListener('keydown', event => {
      let next;
      switch (event.key) {
        case 'ArrowLeft': case 'ArrowUp': next = step(-1); break;
        case 'ArrowRight': case 'ArrowDown': next = step(1); break;
        case 'Home': next = visible[0]; break;
        case 'End': next = visible[visible.length - 1]; break;
        default: return;
      }
      event.preventDefault();
      next.querySelector('button').focus({preventScroll: true});
    });
  }

  function filter(announce = true) {
    const model = modelSelect.value;
    visible = points.filter(point => {
      const match = (!scene || point.dataset.scene === scene) && (!model || point.dataset.model === model);
      point.hidden = !match;
      return match;
    });
    for (const button of sceneButtons) {
      const value = button.dataset.scene;
      button.setAttribute('aria-pressed', String(value === scene));
      button.disabled = Boolean(value && model && !points.some(point =>
        point.dataset.scene === value && point.dataset.model === model));
    }
    for (const option of modelSelect.options) {
      option.disabled = Boolean(scene && option.value && !points.some(point =>
        point.dataset.scene === scene && point.dataset.model === option.value));
    }
    selectPoint(visible.includes(selected) ? selected : visible[0]);
    if (announce) {
      fields.announcement.textContent = visible.length + ' edits. ' + selected.querySelector('button').textContent;
    }
  }

  for (const button of sceneButtons) {
    button.addEventListener('click', () => {
      scene = button.dataset.scene;
      filter();
    });
  }
  modelSelect.addEventListener('change', () => filter());
  for (const button of inspector.querySelectorAll('[data-edit-step]')) {
    button.addEventListener('click', () => selectPoint(step(Number(button.dataset.editStep)), true));
  }
  filter(false);
  tools.hidden = false;
  inspector.hidden = false;

  const native = document.querySelector('.native-result');
  if (!native) return;
  const controls = native.querySelector('.native-switch');
  const table = native.querySelector('table');
  const cells = [...table.querySelectorAll('tbody td')];
  for (const cell of cells) {
    const text = cell.textContent.trim();
    const value = parseFloat(text) / (text.endsWith('%') ? 100 : 1);
    cell.style.setProperty('--metric-fill', value);
    const label = document.createElement('span');
    label.className = 'native-metric-label';
    label.setAttribute('aria-hidden', 'true');
    label.textContent = table.tHead.rows[0].cells[cell.cellIndex].textContent;
    cell.prepend(label);
  }
  function showNative(view) {
    for (const row of table.rows) {
      row.cells[1].hidden = view === 'exchange';
      row.cells[2].hidden = view === 'erasure';
    }
    for (const button of controls.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.nativeView === view));
    }
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-native-view]');
    if (button) showNative(button.dataset.nativeView);
  });
  table.classList.add('native-metrics');
  controls.hidden = false;
})();
