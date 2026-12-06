(() => {
  'use strict';

  const sectors = [
    { name: 'Technology', pw: 30, rp: 12, bw: 25, rb: 10 },
    { name: 'Health care', pw: 20, rp: 7, bw: 20, rb: 8 },
    { name: 'Financials', pw: 15, rp: 5, bw: 20, rb: 4 },
    { name: 'Industrials', pw: 20, rp: 9, bw: 15, rb: 7 },
    { name: 'Consumer staples', pw: 10, rp: 3, bw: 10, rb: 4 },
    { name: 'Energy', pw: 5, rp: -2, bw: 10, rb: -1 }
  ];
  const initialSectors = sectors.map(item => ({ ...item }));
  const inputsRoot = document.getElementById('input-rows');
  const effectRows = document.getElementById('effect-rows');
  const validation = document.getElementById('validation-message');
  const waterfall = document.getElementById('waterfall-chart');
  const EPSILON_WEIGHT = 1e-8;
  const EPSILON_RECONCILIATION = 1e-9;

  const fields = [
    { key: 'pw', label: 'Portfolio weight', step: 'any', suffix: '%' },
    { key: 'rp', label: 'Portfolio sector return', step: 'any', suffix: '%' },
    { key: 'bw', label: 'Benchmark weight', step: 'any', suffix: '%' },
    { key: 'rb', label: 'Benchmark sector return', step: 'any', suffix: '%' }
  ];

  function buildRows() {
    inputsRoot.innerHTML = sectors.map((sector, index) => {
      const cells = fields.map(field => `<td><label class="sr-only" for="${field.key}-${index}">${sector.name} ${field.label} in percent</label><input class="cell-input" id="${field.key}-${index}" data-sector="${index}" data-key="${field.key}" type="number" step="${field.step}" value="${sector[field.key]}" inputmode="decimal" aria-label="${sector.name} ${field.label} (%)"></td>`).join('');
      return `<tr><th scope="row">${sector.name}</th>${cells}</tr>`;
    }).join('');
    inputsRoot.addEventListener('input', event => {
      const input = event.target.closest('input[data-sector]');
      if (!input) return;
      sectors[Number(input.dataset.sector)][input.dataset.key] = input.value;
      recalculate();
    });
  }

  function setText(id, value) { document.getElementById(id).textContent = value; }
  function sum(key) { return sectors.reduce((total, item) => total + item[key], 0); }
  function formatPct(value, digits = 2) {
    if (!Number.isFinite(value)) return 'Unavailable';
    return `${value > 0 ? '+' : ''}${value.toFixed(digits)}%`;
  }
  function formatPp(value, digits = 2) {
    if (!Number.isFinite(value)) return '—';
    return `${value > 0 ? '+' : ''}${value.toFixed(digits)}`;
  }
  function normalizeNumber(value) {
    if (typeof value === 'string' && value.trim() === '') return NaN;
    const n = Number(value);
    return Number.isFinite(n) ? n : NaN;
  }

  function recalculate() {
    const parsed = sectors.map(item => Object.fromEntries(fields.map(field => [field.key, normalizeNumber(item[field.key])] )));
    const missing = [];
    parsed.forEach((row, index) => fields.forEach(field => {
      if (!Number.isFinite(row[field.key])) missing.push(`${sectors[index].name}: ${field.label.toLowerCase()} is blank or not a finite number`);
    }));
    const valuesValid = missing.length === 0;
    const totalPw = valuesValid ? parsed.reduce((a, item) => a + item.pw, 0) : NaN;
    const totalBw = valuesValid ? parsed.reduce((a, item) => a + item.bw, 0) : NaN;
    const weightsValid = valuesValid && Math.abs(totalPw - 100) <= EPSILON_WEIGHT && Math.abs(totalBw - 100) <= EPSILON_WEIGHT;
    setText('total-pw', Number.isFinite(totalPw) ? `${totalPw.toFixed(2)}%` : '—');
    setText('total-bw', Number.isFinite(totalBw) ? `${totalBw.toFixed(2)}%` : '—');
    setText('portfolio-weight-total', Number.isFinite(totalPw) ? `Portfolio weights ${totalPw.toFixed(2)}%` : 'Portfolio weights —');
    setText('benchmark-weight-total', Number.isFinite(totalBw) ? `Benchmark weights ${totalBw.toFixed(2)}%` : 'Benchmark weights —');

    if (!valuesValid) {
      setText('portfolio-return', 'Unavailable'); setText('benchmark-return', 'Unavailable'); setText('active-return', 'Unavailable');
      setText('reconciliation-caption', 'Correct missing or invalid inputs');
      validation.textContent = `Attribution is unavailable until every field contains a finite number. ${missing.slice(0, 3).join('; ')}${missing.length > 3 ? `; and ${missing.length - 3} more` : ''}.`;
      clearResults(); return;
    }

    if (!weightsValid) {
      setText('portfolio-return', 'Unavailable'); setText('benchmark-return', 'Unavailable'); setText('active-return', 'Unavailable');
      setText('reconciliation-caption', 'Weights must each total 100%');
      const issues = [];
      if (Math.abs(totalPw - 100) > EPSILON_WEIGHT) issues.push(`portfolio weights total ${totalPw.toFixed(2)}%`);
      if (Math.abs(totalBw - 100) > EPSILON_WEIGHT) issues.push(`benchmark weights total ${totalBw.toFixed(2)}%`);
      validation.textContent = `Returns and effects are withheld because ${issues.join(' and ')}. Adjust the weight inputs so each total is 100% (within 0.00000001 percentage point).`;
      clearResults(); return;
    }

    validation.textContent = '';
    const portfolioReturn = parsed.reduce((a, item) => a + item.pw / 100 * item.rp, 0);
    const benchmarkReturn = parsed.reduce((a, item) => a + item.bw / 100 * item.rb, 0);
    const activeReturn = portfolioReturn - benchmarkReturn;
    const effects = parsed.map(item => {
      const weightDifference = (item.pw - item.bw) / 100;
      const returnDifference = item.rp - item.rb;
      return {
        allocation: weightDifference * (item.rb - benchmarkReturn),
        selection: (item.bw / 100) * returnDifference,
        interaction: weightDifference * returnDifference
      };
    });
    const totals = effects.reduce((acc, effect) => ({
      allocation: acc.allocation + effect.allocation,
      selection: acc.selection + effect.selection,
      interaction: acc.interaction + effect.interaction
    }), { allocation: 0, selection: 0, interaction: 0 });
    const totalEffects = totals.allocation + totals.selection + totals.interaction;
    const residual = totalEffects - activeReturn;
    const reconciles = Math.abs(residual) <= EPSILON_RECONCILIATION;
    const sectorNetEffects = effects.map(effect => effect.allocation + effect.selection + effect.interaction);
    const calculatedValues = [portfolioReturn, benchmarkReturn, activeReturn, totals.allocation, totals.selection, totals.interaction, totalEffects, residual, ...sectorNetEffects, ...effects.flatMap(effect => [effect.allocation, effect.selection, effect.interaction])];
    if (!calculatedValues.every(Number.isFinite)) {
      setText('portfolio-return', 'Unavailable'); setText('benchmark-return', 'Unavailable'); setText('active-return', 'Unavailable');
      setText('reconciliation-caption', 'Calculation exceeds numeric range');
      validation.textContent = 'The finite inputs produced an arithmetic result outside the browser’s reliable numeric range. Reduce the extreme values; no effects or chart are shown.';
      clearResults(); return;
    }

    setText('portfolio-return', formatPct(portfolioReturn));
    setText('benchmark-return', formatPct(benchmarkReturn));
    setText('active-return', formatPct(activeReturn));
    const caption = reconciles ? `Effects reconcile · ${formatPp(totalEffects)} pp` : `Unreconciled · ${formatPp(residual, 6)} pp residual`;
    setText('reconciliation-caption', caption);
    document.getElementById('active-return').classList.toggle('positive-text', activeReturn > 0);
    document.getElementById('active-return').classList.toggle('negative-text', activeReturn < 0);
    setText('rounding-note', reconciles
      ? `Allocation ${formatPp(totals.allocation)} pp + selection ${formatPp(totals.selection)} pp + interaction ${formatPp(totals.interaction)} pp = ${formatPp(totalEffects)} pp. Checked on unrounded values; displayed figures are rounded.`
      : `Unrounded effects differ from active return by ${formatPp(residual, 8)} pp; verify that input weights total exactly 100%.`);
    renderEffects(effects, totals);
    renderWaterfall(effects.map((effect, i) => ({ name: sectors[i].name, value: sectorNetEffects[i] })), activeReturn);
  }

  function clearResults() {
    effectRows.innerHTML = '<tr><td colspan="5" class="unavailable-cell">Effect map unavailable until all values are valid and each weight column totals 100%.</td></tr>';
    document.getElementById('effect-totals').innerHTML = '';
    waterfall.innerHTML = '<p class="chart-empty">Valid, fully invested weights are needed to draw the attribution waterfall.</p>';
    setText('rounding-note', 'Effects and portfolio returns are unavailable until all inputs are valid and both weight columns sum to 100%.');
    document.getElementById('active-return').classList.remove('positive-text', 'negative-text');
  }

  function effectSpan(value, maxAbs) {
    const magnitude = Math.abs(value);
    const intensity = magnitude < 1e-12 ? 0 : (0.10 + 0.48 * magnitude / (maxAbs || 1));
    const polarity = magnitude < 1e-12 ? 'zero' : value > 0 ? 'pos' : 'neg';
    return `<span class="effect-cell ${polarity}" style="--intensity:${intensity.toFixed(3)}">${formatPp(value)}</span>`;
  }
  function renderEffects(effects, totals) {
    const net = effects.map(item => item.allocation + item.selection + item.interaction);
    const maxByKey = {};
    ['allocation', 'selection', 'interaction'].forEach(key => { maxByKey[key] = Math.max(0, ...effects.map(item => Math.abs(item[key]))); });
    const maxNet = Math.max(0, ...net.map(Math.abs));
    effectRows.innerHTML = effects.map((effect, index) => `<tr><th scope="row">${sectors[index].name}</th><td>${effectSpan(effect.allocation, maxByKey.allocation)}</td><td>${effectSpan(effect.selection, maxByKey.selection)}</td><td>${effectSpan(effect.interaction, maxByKey.interaction)}</td><td class="net-cell">${formatPp(net[index])}</td></tr>`).join('');
    const totalNet = totals.allocation + totals.selection + totals.interaction;
    document.getElementById('effect-totals').innerHTML = `<tr><th scope="row">TOTAL</th><td>${formatPp(totals.allocation)}</td><td>${formatPp(totals.selection)}</td><td>${formatPp(totals.interaction)}</td><td>${formatPp(totalNet)}</td></tr>`;
  }

  function renderWaterfall(items, active) {
    const width = 460, height = 230, left = 39, right = 12, top = 17, bottom = 45;
    const plotHeight = height - top - bottom;
    const n = items.length + 2;
    const plotWidth = width - left - right;
    const gap = 7;
    const barWidth = Math.min(38, (plotWidth - gap * (n - 1)) / n);
    const usedWidth = n * barWidth + (n - 1) * gap;
    const offsetX = left + (plotWidth - usedWidth) / 2;
    const cumulative = [0];
    items.forEach(item => cumulative.push(cumulative[cumulative.length - 1] + item.value));
    const extent = Math.max(0.25, ...cumulative.map(Math.abs), Math.abs(active));
    const pad = extent * 0.15;
    const low = Math.min(0, ...cumulative, active) - pad;
    const high = Math.max(0, ...cumulative, active) + pad;
    if (!Number.isFinite(high - low) || high <= low) {
      waterfall.innerHTML = '<p class="chart-empty">Effect magnitudes exceed the chart’s reliable plotting range. The calculated values remain available in the table.</p>';
      return;
    }
    const y = value => top + (high - value) / (high - low) * plotHeight;
    const baseline = y(0);
    const labels = ['Start', ...items.map(item => item.name.replace('Consumer staples', 'Staples').replace('Health care', 'Health')), 'Active'];
    const rects = [];
    const connectors = [];
    const startX = index => offsetX + index * (barWidth + gap);
    const baseH = Math.max(1, Math.abs(y(0) - y(0)));
    rects.push(`<rect x="${startX(0)}" y="${Math.min(y(0), y(0.00001))}" width="${barWidth}" height="${Math.max(4, baseH)}" rx="1" fill="#9ca99d" aria-label="Start at zero percentage points"/>`);
    items.forEach((item, i) => {
      const before = cumulative[i];
      const after = cumulative[i + 1];
      const rectY = Math.min(y(before), y(after));
      const rectH = Math.max(1.5, Math.abs(y(before) - y(after)));
      const color = item.value >= 0 ? '#628d6d' : '#bf7665';
      rects.push(`<rect x="${startX(i + 1)}" y="${rectY}" width="${barWidth}" height="${rectH}" rx="1" fill="${color}"><title>${escapeHtml(item.name)} net effect: ${formatPp(item.value)} pp</title></rect>`);
      connectors.push(`<line x1="${startX(i) + barWidth}" y1="${y(before)}" x2="${startX(i + 1)}" y2="${y(before)}" stroke="#bdc4bb" stroke-width="1" stroke-dasharray="2 3"/>`);
    });
    const finalX = startX(n - 1);
    rects.push(`<rect x="${finalX}" y="${Math.min(y(0), y(active))}" width="${barWidth}" height="${Math.max(1.5, Math.abs(y(0) - y(active)))}" rx="1" fill="#d4ac64"><title>Portfolio active return: ${formatPp(active)} pp</title></rect>`);
    connectors.push(`<line x1="${startX(n - 2) + barWidth}" y1="${y(active)}" x2="${finalX}" y2="${y(active)}" stroke="#bdc4bb" stroke-width="1" stroke-dasharray="2 3"/>`);
    const grid = [high, (high + low) / 2, low].map(val => `<g><line x1="${left}" y1="${y(val)}" x2="${width - right}" y2="${y(val)}" stroke="${Math.abs(val) < 1e-9 ? '#8c9a8e' : '#e7e9e1'}" stroke-width="${Math.abs(val) < 1e-9 ? '1.2' : '1'}"/><text x="${left - 5}" y="${y(val) + 3}" text-anchor="end" fill="#88938a" font-size="8">${val.toFixed(1)}</text></g>`).join('');
    const xLabels = labels.map((label, index) => `<text x="${startX(index) + barWidth / 2}" y="${height - 25}" text-anchor="middle" fill="#77847a" font-size="${label.length > 9 ? 7 : 8}">${escapeHtml(label)}</text>`).join('');
    const pointLabels = `<text x="${startX(0) + barWidth / 2}" y="${baseline - 7}" text-anchor="middle" fill="#647267" font-size="8">0.00</text><text x="${finalX + barWidth / 2}" y="${y(active) - (active >= 0 ? 7 : -14)}" text-anchor="middle" fill="#78643c" font-size="8">${active > 0 ? '+' : ''}${active.toFixed(2)}</text>`;
    waterfall.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="waterfall-title waterfall-desc" xmlns="http://www.w3.org/2000/svg"><title id="waterfall-title">Sector contribution waterfall</title><desc id="waterfall-desc">Starting at zero percentage points, each sector adds or subtracts its net allocation, selection, and interaction effects. The final bar is active return of ${active.toFixed(4)} percentage points.</desc>${grid}${connectors.join('')}${rects.join('')}${pointLabels}${xLabels}</svg>`;
  }
  function escapeHtml(text) { return String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }

  document.getElementById('reset-button').addEventListener('click', () => {
    sectors.splice(0, sectors.length, ...initialSectors.map(item => ({ ...item })));
    document.querySelectorAll('.cell-input').forEach(input => { input.value = sectors[Number(input.dataset.sector)][input.dataset.key]; });
    recalculate();
    document.getElementById('reset-button').focus();
  });

  buildRows();
  recalculate();
})();
