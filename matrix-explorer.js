(() => {
  const matrix = document.querySelector('.encoded-matrix');
  if (!matrix) return;

  const table = matrix.querySelector('.enc-table');
  const stage = matrix.querySelector('.enc-stage');
  const controls = matrix.querySelector('.enc-controls');
  const insight = matrix.querySelector('.enc-insight');
  const headers = Array.from(table.querySelectorAll('.enc-target'));
  const rows = Array.from(table.tBodies[0].rows);
  const groups = {
    properties: {
      targets: ['enc-mass', 'enc-material'],
      finding: 'All visual families carry mass information. Material is the only target evaluated across all eight families.'
    },
    states: {
      targets: ['enc-position', 'enc-lateral-velocity', 'enc-depth-velocity', 'enc-rotation-speed'],
      finding: 'Position is widely readable. For velocity, the strongest readout depends on the direction of motion.'
    },
    dynamics: {
      targets: ['enc-friction', 'enc-force'],
      finding: 'Temporal models expose dynamical parameters reliably across the tested scenes.'
    },
    events: {
      targets: ['enc-permanence', 'enc-non-penetration', 'enc-collision'],
      finding: 'Collision recognition is widespread. Detecting solid objects passing through one another remains difficult.'
    },
    prediction: {
      targets: ['enc-future-motion', 'enc-future-rotation'],
      finding: 'On Genesis, LTX-2.5 leads on future displacement, V-JEPA 2.1 on angular velocity, and Cosmos on accumulated rotation.'
    }
  };

  const tooltip = document.createElement('div');
  tooltip.className = 'enc-tooltip';
  tooltip.hidden = true;
  tooltip.setAttribute('aria-hidden', 'true');
  stage.append(tooltip);
  let current = null;
  let pinned = null;
  let activeHeader = null;
  let activeFamily = null;
  let stop = null;

  function resetTip() {
    current?.classList.remove('is-inspected');
    activeHeader?.classList.remove('is-inspected');
    activeFamily?.classList.remove('is-inspected');
    current = activeHeader = activeFamily = null;
    tooltip.hidden = true;
  }

  function inspect(button) {
    if (current === button) return;
    resetTip();
    const cell = button.closest('td');
    const family = cell.parentElement.cells[0];
    const target = headers[cell.cellIndex - 1];
    button.classList.add('is-inspected');
    family.classList.add('is-inspected');
    target.classList.add('is-inspected');
    current = button;
    activeFamily = family;
    activeHeader = target;
    tooltip.textContent = button.getAttribute('aria-label');
    tooltip.hidden = false;
    const area = stage.getBoundingClientRect();
    const dot = button.getBoundingClientRect();
    const idealLeft = dot.left + dot.width / 2 - area.left - tooltip.offsetWidth / 2;
    tooltip.style.left = Math.max(0, Math.min(idealLeft, area.width - tooltip.offsetWidth)) + 'px';
    const above = dot.top - area.top - tooltip.offsetHeight - 5;
    tooltip.style.top = (above >= 0 ? above : dot.bottom - area.top + 5) + 'px';
  }

  function setTabStop(button) {
    if (stop) stop.tabIndex = -1;
    if (button) button.tabIndex = 0;
    stop = button;
  }

  for (const row of rows) {
    for (const cell of Array.from(row.cells).slice(1)) {
      const disk = cell.querySelector('.enc-disk');
      if (!disk) continue;
      const button = document.createElement('button');
      button.className = 'enc-hit';
      button.type = 'button';
      button.tabIndex = -1;
      const target = headers[cell.cellIndex - 1].textContent;
      const amount = disk.getAttribute('aria-label');
      const percent = amount.match(/(\d+)%/);
      const level = percent ? 'Disk fill ≈ ' + percent[1] + '%' : amount;
      button.setAttribute('aria-label', row.cells[0].textContent + ' · ' + target + ' · ' + level);
      disk.setAttribute('aria-hidden', 'true');
      cell.append(button);
      button.append(disk);
    }
  }
  setTabStop(table.querySelector('.enc-hit'));

  function animateDots() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const disk of table.querySelectorAll('td:not([hidden]) .enc-disk')) {
      disk.getAnimations().forEach(animation => animation.cancel());
      disk.animate([{ transform: 'scale(.78)', opacity: .45 }, { transform: 'scale(1)', opacity: 1 }],
        { duration: 260, easing: 'ease-out', delay: disk.closest('td').cellIndex * 12 });
    }
  }

  controls.addEventListener('click', event => {
    const selected = event.target.closest('[data-target-group]');
    if (!selected || selected.getAttribute('aria-pressed') === 'true') return;
    pinned = null;
    resetTip();
    const group = groups[selected.dataset.targetGroup];
    for (const button of controls.querySelectorAll('[data-target-group]')) {
      button.setAttribute('aria-pressed', String(button === selected));
    }
    let visibleCount = 0;
    for (const [index, header] of headers.entries()) {
      const visible = !group || group.targets.includes(header.id);
      if (visible) visibleCount++;
      header.hidden = !visible;
      header.style.setProperty('--shown-target', visibleCount);
      for (const row of rows) {
        const cell = row.cells[index + 1];
        cell.hidden = !visible;
        cell.style.setProperty('--shown-target', visibleCount);
      }
    }
    let shownFamilies = 0;
    for (const row of rows) {
      row.hidden = !row.querySelector('td:not([hidden]) .enc-hit');
      if (!row.hidden) {
        shownFamilies++;
        row.style.setProperty('--mcol', shownFamilies + 1);
      }
    }
    matrix.classList.toggle('enc-filtered', Boolean(group));
    table.style.setProperty('--shown-families', shownFamilies);
    table.style.setProperty('--family-row', visibleCount + 1);
    insight.textContent = group?.finding || '';
    insight.hidden = !group;
    setTabStop(table.querySelector('td:not([hidden]) .enc-hit'));
    animateDots();
  });

  table.addEventListener('pointerover', event => {
    const button = event.target.closest('.enc-hit');
    if (button && !pinned && event.pointerType !== 'touch') inspect(button);
  });
  table.addEventListener('pointerout', event => {
    if (!pinned && !table.contains(document.activeElement) && !event.relatedTarget?.closest?.('.enc-hit')) resetTip();
  });
  table.addEventListener('focusin', event => {
    if (event.target.matches('.enc-hit')) {
      pinned = null;
      setTabStop(event.target);
      inspect(event.target);
    }
  });
  table.addEventListener('focusout', () => {
    pinned = null;
    resetTip();
  });
  table.addEventListener('click', event => {
    const button = event.target.closest('.enc-hit');
    if (!button) return;
    if (pinned === button) {
      pinned = null;
      resetTip();
    } else {
      pinned = button;
      setTabStop(button);
      inspect(button);
    }
  });
  document.addEventListener('pointerdown', event => {
    if (current && !event.target.closest('.enc-hit')) {
      pinned = null;
      resetTip();
    }
  });
  table.addEventListener('keydown', event => {
    const button = event.target.closest('.enc-hit');
    if (!button) return;
    if (event.key === 'Escape') {
      pinned = null;
      resetTip();
      return;
    }
    const directions = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
    if (!(event.key in directions)) return;
    event.preventDefault();
    let [dx, dy] = directions[event.key];
    if (getComputedStyle(table).display === 'grid') [dx, dy] = [dy, dx];
    const cell = button.closest('td');
    let x = cell.cellIndex;
    let y = cell.parentElement.sectionRowIndex;
    for (x += dx, y += dy; y >= 0 && y < rows.length && x > 0 && x <= headers.length; x += dx, y += dy) {
      const candidate = rows[y].cells[x];
      const next = candidate.querySelector('.enc-hit');
      if (!candidate.hidden && next) {
        next.focus();
        break;
      }
    }
  });
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (!current) return;
      const button = current;
      resetTip();
      inspect(button);
    }).observe(stage);
  }
  if ('IntersectionObserver' in window) {
    const enter = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      enter.disconnect();
      animateDots();
    });
    enter.observe(table);
  }
  controls.hidden = false;
})();
