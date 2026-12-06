(() => {
  'use strict';

  const exampleSegments = [
    { name: 'Small business', ead: 1250000, pd: 2.4, lgd: 42 },
    { name: 'Consumer lending', ead: 820000, pd: 1.6, lgd: 58 },
    { name: 'Commercial real estate', ead: 2100000, pd: 3.1, lgd: 35 }
  ];
  const exampleScenario = { name: 'Illustrative base case', horizon: '12-month scenario', currency: 'USD' };
  const body = document.getElementById('segments-body');
  const chart = document.getElementById('loss-chart');
  const validation = document.getElementById('validation-message');
  const currencyField = document.getElementById('currency');
  const segmentCount = document.getElementById('segment-count');
  let nextId = 1;
  let segments = [];

  function makeSegment(values = {}) {
    return { id: nextId++, name: values.name ?? 'New segment', ead: values.ead ?? 0, pd: values.pd ?? 0, lgd: values.lgd ?? 0 };
  }

  function formatMoney(value, currency) {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(value);
    } catch (_) {
      return `${currency} ${new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(value)}`;
    }
  }

  function formatRate(value) {
    return `${new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(value)}%`;
  }

  function displayInputValue(value) {
    return typeof value === 'number' ? String(value) : value;
  }

  function createInput(type, className, value, label, attributes = {}) {
    const input = document.createElement('input');
    input.type = type;
    input.className = className;
    input.value = displayInputValue(value);
    input.setAttribute('aria-label', label);
    for (const [key, val] of Object.entries(attributes)) input.setAttribute(key, val);
    return input;
  }

  function renderRows() {
    body.replaceChildren();
    segments.forEach(segment => {
      const row = document.createElement('tr');
      row.dataset.id = String(segment.id);
      const nameCell = document.createElement('td');
      const name = createInput('text', 'segment-name-input', segment.name, `Segment name, row ${segment.id}`, { maxlength: '50', autocomplete: 'off' });
      name.addEventListener('input', () => { segment.name = name.value; recalculate(); });
      nameCell.append(name);
      row.append(nameCell);

      const eadCell = document.createElement('td');
      const ead = createInput('number', 'number-input', segment.ead, `Exposure at default for ${segment.name}`, { min: '0', step: 'any', inputmode: 'decimal' });
      ead.addEventListener('input', () => { segment.ead = ead.value; recalculate(); });
      eadCell.append(ead);
      row.append(eadCell);

      for (const key of ['pd', 'lgd']) {
        const cell = document.createElement('td');
        const wrap = document.createElement('div');
        wrap.className = 'percent-wrap';
        const input = createInput('number', 'number-input', segment[key], `${key === 'pd' ? 'Probability of default' : 'Loss given default'} percentage for ${segment.name}`, { min: '0', max: '100', step: 'any', inputmode: 'decimal' });
        input.addEventListener('input', () => { segment[key] = input.value; recalculate(); });
        const percent = document.createElement('span');
        percent.className = 'percent-sign';
        percent.textContent = '%';
        wrap.append(input, percent);
        cell.append(wrap);
        row.append(cell);
      }

      const lossCell = document.createElement('td');
      lossCell.className = 'row-loss';
      lossCell.dataset.loss = 'true';
      lossCell.textContent = '—';
      row.append(lossCell);

      const actionCell = document.createElement('td');
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Remove ${segment.name || 'unnamed segment'}`);
      remove.disabled = segments.length <= 1;
      remove.addEventListener('click', () => {
        if (segments.length <= 1) return;
        segments = segments.filter(item => item.id !== segment.id);
        renderRows();
        recalculate();
      });
      actionCell.append(remove);
      row.append(actionCell);
      body.append(row);
    });
    segmentCount.textContent = String(segments.length);
  }

  function readNumber(value) {
    if (typeof value !== 'number' && String(value).trim() === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function calculateSegment(segment) {
    const ead = readNumber(segment.ead);
    const pdPercent = readNumber(segment.pd);
    const lgdPercent = readNumber(segment.lgd);
    const errors = [];
    if (!segment.name.trim()) errors.push('enter a segment name');
    if (ead === null || ead < 0) errors.push('EAD must be a finite amount of zero or more');
    if (pdPercent === null || pdPercent < 0 || pdPercent > 100) errors.push('PD must be between 0 and 100%');
    if (lgdPercent === null || lgdPercent < 0 || lgdPercent > 100) errors.push('LGD must be between 0 and 100%');
    if (errors.length) return { errors, ead: null, loss: null };
    const pd = pdPercent / 100;
    const lgd = lgdPercent / 100;
    const loss = ead * pd * lgd;
    if (!Number.isFinite(loss)) return { errors: ['calculated loss exceeds the supported numeric range'], ead: null, loss: null };
    return { errors: [], ead, loss };
  }

  function renderChart(results, currency, complete) {
    chart.replaceChildren();
    chart.setAttribute('aria-label', complete ? 'Expected loss by segment; bars are scaled to the largest segment loss.' : 'Expected loss by valid segment only; incomplete inputs mean these bars do not represent the complete portfolio.');
    const valid = results.filter(result => result.errors.length === 0);
    if (!valid.length) {
      const empty = document.createElement('p');
      empty.className = 'chart-empty';
      empty.textContent = 'Enter valid segment assumptions to display the loss profile.';
      chart.append(empty);
      return;
    }
    const maxLoss = Math.max(...valid.map(result => result.loss));
    valid.forEach(result => {
      const row = document.createElement('div');
      row.className = 'bar-row';
      const label = document.createElement('span');
      label.className = 'bar-label';
      label.textContent = result.segment.name.trim() || 'Unnamed segment';
      label.title = label.textContent;
      const track = document.createElement('div');
      track.className = 'bar-track';
      track.setAttribute('aria-hidden', 'true');
      const fill = document.createElement('div');
      fill.className = 'bar-fill';
      const width = maxLoss === 0 ? 0 : (result.loss / maxLoss) * 100;
      fill.style.width = `${width}%`;
      track.append(fill);
      const amount = document.createElement('span');
      amount.className = 'bar-value';
      amount.textContent = formatMoney(result.loss, currency);
      row.append(label, track, amount);
      chart.append(row);
    });
    if (!complete) {
      const note = document.createElement('div');
      note.className = 'chart-footnote';
      note.textContent = 'Showing valid segments only; at least one input row needs correction.';
      chart.append(note);
    }
  }

  function recalculate() {
    const currency = currencyField.value;
    const results = segments.map(segment => ({ segment, ...calculateSegment(segment) }));
    const invalid = results.filter(result => result.errors.length > 0);
    let aggregateEad = 0;
    let aggregateLoss = 0;
    let aggregateSafe = invalid.length === 0;
    for (const result of results) {
      const row = body.querySelector(`tr[data-id="${result.segment.id}"]`);
      if (!row) continue;
      row.classList.toggle('row-error', result.errors.length > 0);
      const lossCell = row.querySelector('[data-loss]');
      if (result.errors.length) {
        lossCell.textContent = 'Unavailable';
        lossCell.classList.add('muted');
        for (const input of row.querySelectorAll('input')) input.setAttribute('aria-invalid', 'true');
      } else {
        lossCell.textContent = formatMoney(result.loss, currency);
        lossCell.classList.remove('muted');
        for (const input of row.querySelectorAll('input')) input.removeAttribute('aria-invalid');
        aggregateEad += result.ead;
        aggregateLoss += result.loss;
      }
    }
    if (!Number.isFinite(aggregateEad) || !Number.isFinite(aggregateLoss)) aggregateSafe = false;

    const totalLoss = document.getElementById('total-loss');
    const totalEad = document.getElementById('total-ead');
    const rate = document.getElementById('weighted-rate');
    const lossSub = document.getElementById('total-loss-sub');
    if (aggregateSafe) {
      totalLoss.textContent = formatMoney(aggregateLoss, currency);
      totalEad.textContent = formatMoney(aggregateEad, currency);
      rate.textContent = aggregateEad === 0 ? 'Undefined' : formatRate((aggregateLoss / aggregateEad) * 100);
      lossSub.textContent = 'Across all valid segments';
      rate.setAttribute('aria-label', aggregateEad === 0 ? 'Undefined because total exposure is zero' : `Weighted loss rate ${rate.textContent}`);
    } else {
      totalLoss.textContent = 'Unavailable';
      totalEad.textContent = 'Unavailable';
      rate.textContent = 'Unavailable';
      lossSub.textContent = 'Correct all segment inputs to calculate totals';
      rate.removeAttribute('aria-label');
    }

    validation.textContent = invalid.length
      ? `${invalid.length} segment${invalid.length === 1 ? '' : 's'} need${invalid.length === 1 ? 's' : ''} attention: ${invalid.map(item => `${item.segment.name.trim() || 'Unnamed segment'} — ${item.errors.join('; ')}`).join(' · ')}`
      : '';
    document.getElementById('scenario-name').value = document.getElementById('scenario-name').value;
    const scenarioName = document.getElementById('scenario-name').value.trim() || 'Untitled scenario';
    document.querySelector('.scenario-result-name').textContent = scenarioName;
    document.getElementById('result-horizon').textContent = document.getElementById('horizon').value.trim() || 'Not specified';
    document.getElementById('chart-unit').textContent = `${currency} · expected loss`;
    segmentCount.textContent = String(segments.length);
    renderChart(results, currency, aggregateSafe);
  }

  function loadExample() {
    document.getElementById('scenario-name').value = exampleScenario.name;
    document.getElementById('horizon').value = exampleScenario.horizon;
    currencyField.value = exampleScenario.currency;
    segments = exampleSegments.map(values => makeSegment({ ...values }));
    renderRows();
    recalculate();
  }

  document.getElementById('add-segment').addEventListener('click', () => {
    segments.push(makeSegment());
    renderRows();
    recalculate();
    const lastName = body.querySelector('tr:last-child .segment-name-input');
    if (lastName) lastName.focus();
  });
  document.getElementById('reset-example').addEventListener('click', loadExample);
  document.getElementById('scenario-name').addEventListener('input', recalculate);
  document.getElementById('horizon').addEventListener('input', recalculate);
  currencyField.addEventListener('change', recalculate);

  loadExample();
})();
