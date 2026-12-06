(() => {
  'use strict';

  const fields = [
    { id: 'opening', label: 'Opening ARR' },
    { id: 'new-arr', label: 'New ARR' },
    { id: 'expansion', label: 'Expansion ARR' },
    { id: 'contraction', label: 'Contraction ARR' },
    { id: 'churn', label: 'Churned ARR' }
  ];
  const defaults = { opening: '1200000', 'new-arr': '240000', expansion: '120000', contraction: '45000', churn: '60000' };
  const maxInput = 1_000_000_000_000;
  const form = document.getElementById('bridge-form');
  const closingOutput = document.getElementById('closing-result');
  const closingCaption = document.getElementById('closing-caption');
  const nrrOutput = document.getElementById('nrr-result');
  const grrOutput = document.getElementById('grr-result');
  const resultStatus = document.getElementById('result-status');
  const equationOutput = document.getElementById('reconciliation-equation');
  const chartDescription = document.getElementById('chart-description');
  const chartSummary = document.getElementById('chart-summary');
  const chartDrawing = document.getElementById('chart-drawing');
  const resetButton = document.getElementById('reset-example');
  const numberFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 0 });
  const percentFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 0 });
  const money = (value) => `${value < 0 ? '−' : ''}$${numberFormatter.format(Math.abs(value))}`;
  const percent = (value) => `${percentFormatter.format(value * 100)}%`;
  const svgNS = 'http://www.w3.org/2000/svg';

  function parseField(field) {
    const input = document.getElementById(field.id);
    const error = document.getElementById(`${field.id === 'new-arr' ? 'new' : field.id}-error`);
    const raw = input.value.trim();
    let message = '';
    let value = null;
    if (!raw) {
      message = 'Enter an amount, or use 0.';
    } else if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw)) {
      message = 'Use non-negative digits and up to 2 decimal places (no commas).';
    } else {
      value = Number(raw);
      if (!Number.isFinite(value)) {
        message = 'Enter a finite numeric amount.';
        value = null;
      } else if (value > maxInput) {
        message = 'Each input must be $1 trillion or less.';
        value = null;
      }
    }
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    error.textContent = message;
    error.hidden = !message;
    return { value, valid: !message };
  }

  function appendSvg(tag, attrs, text, parent = chartDrawing) {
    const element = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
    if (text !== undefined) element.textContent = text;
    parent.appendChild(element);
    return element;
  }

  function renderChart(values) {
    chartDrawing.replaceChildren();
    const { opening, addedNew, expansion, contraction, churn, closing } = values;
    const deltas = [addedNew, expansion, -contraction, -churn];
    const running = [opening];
    deltas.forEach((delta) => running.push(running[running.length - 1] + delta));
    const totals = [opening, ...running.slice(1), closing];
    const minValue = Math.min(0, ...running);
    const maxValue = Math.max(0, ...running);
    const span = maxValue - minValue;
    const pad = span === 0 ? Math.max(Math.abs(maxValue) * 0.12, 1) : span * 0.12;
    const low = minValue - pad;
    const high = maxValue + pad;
    const plotTop = 36;
    const plotBottom = 226;
    const plotHeight = plotBottom - plotTop;
    const y = (value) => plotBottom - ((value - low) / (high - low)) * plotHeight;
    const zeroY = y(0);
    const xs = [74, 193, 312, 431, 550, 680];
    const barWidth = 52;
    const labels = ['Opening', 'New ARR', 'Expansion', 'Contraction', 'Churn', 'Closing'];
    const barValues = [opening, addedNew, expansion, -contraction, -churn, closing];
    const colors = ['#174f43', '#87aa7d', '#87aa7d', '#c46e57', '#c46e57', '#174f43'];

    appendSvg('line', { x1: 34, y1: zeroY, x2: 724, y2: zeroY, stroke: '#cfd4cc', 'stroke-width': 1 });
    for (let i = 0; i < running.length - 1; i += 1) {
      const x1 = xs[i] + barWidth / 2;
      const x2 = xs[i + 1] - barWidth / 2;
      appendSvg('line', { x1, y1: y(running[i]), x2, y2: y(running[i]), stroke: '#b7beb7', 'stroke-width': 1, 'stroke-dasharray': '3 4' });
    }

    const rects = [
      { from: 0, to: opening },
      { from: opening, to: running[1] },
      { from: running[1], to: running[2] },
      { from: running[2], to: running[3] },
      { from: running[3], to: running[4] },
      { from: 0, to: closing }
    ];
    rects.forEach((bar, index) => {
      const top = Math.min(y(bar.from), y(bar.to));
      const height = Math.max(2, Math.abs(y(bar.to) - y(bar.from)));
      appendSvg('rect', { x: xs[index] - barWidth / 2, y: top, width: barWidth, height, fill: colors[index], rx: 1 });
      const val = barValues[index];
      const labelText = index === 0 || index === 5 ? money(totals[index === 0 ? 0 : totals.length - 1]) : `${val > 0 ? '+' : '−'}${money(Math.abs(val))}`;
      const textY = val >= 0 ? Math.max(17, top - 7) : Math.min(248, top + height + 14);
      appendSvg('text', { x: xs[index], y: textY, 'text-anchor': 'middle', fill: '#33433a', 'font-size': 10, 'font-family': 'ui-sans-serif,system-ui,sans-serif', 'font-weight': 650 }, labelText);
      appendSvg('text', { x: xs[index], y: 274, 'text-anchor': 'middle', fill: '#65736b', 'font-size': 10, 'font-family': 'ui-sans-serif,system-ui,sans-serif' }, labels[index]);
    });
    const accessible = `Opening ARR ${money(opening)}; new ARR plus ${money(addedNew)}; expansion ARR plus ${money(expansion)}; contraction ARR minus ${money(contraction)}; churned ARR minus ${money(churn)}; closing ARR ${money(closing)}.`;
    chartDescription.textContent = accessible;
    chartSummary.textContent = accessible;
  }

  function update() {
    const parsed = fields.map(parseField);
    const valid = parsed.every((item) => item.valid);
    form.setAttribute('aria-invalid', valid ? 'false' : 'true');
    if (!valid) {
      closingOutput.textContent = '—';
      closingCaption.textContent = 'Correct the highlighted inputs to calculate a closing balance.';
      nrrOutput.textContent = 'N/A';
      grrOutput.textContent = 'N/A';
      resultStatus.textContent = 'Results unavailable until every input is a valid non-negative dollar amount.';
      equationOutput.textContent = 'Calculation unavailable — review highlighted inputs.';
      chartSummary.textContent = 'Chart unavailable until all inputs are valid.';
      chartDescription.textContent = 'Chart unavailable until all five input values are valid non-negative amounts.';
      chartDrawing.replaceChildren();
      appendSvg('text', { x: 380, y: 156, 'text-anchor': 'middle', fill: '#65736b', 'font-size': 13, 'font-family': 'ui-sans-serif,system-ui,sans-serif' }, 'Enter valid amounts to draw the bridge.');
      return;
    }

    const [opening, addedNew, expansion, contraction, churn] = parsed.map((item) => item.value);
    const closing = opening + addedNew + expansion - contraction - churn;
    const nrrNumerator = opening + expansion - contraction - churn;
    const grrNumerator = opening - contraction - churn;
    closingOutput.textContent = money(closing);
    closingCaption.textContent = `From opening ARR of ${money(opening)}`;
    nrrOutput.textContent = opening === 0 ? 'N/A' : percent(nrrNumerator / opening);
    grrOutput.textContent = opening === 0 ? 'N/A' : percent(grrNumerator / opening);
    resultStatus.textContent = opening === 0
      ? 'NRR and GRR are undefined because opening ARR is zero; no division by zero is performed.'
      : 'Retention is measured on opening ARR; new business is excluded.';
    equationOutput.replaceChildren();
    equationOutput.append(document.createTextNode(`${money(opening)} + ${money(addedNew)} + ${money(expansion)} − ${money(contraction)} − ${money(churn)} = `));
    const strong = document.createElement('strong');
    strong.textContent = money(closing);
    equationOutput.append(strong);
    renderChart({ opening, addedNew, expansion, contraction, churn, closing });
  }

  fields.forEach((field) => document.getElementById(field.id).addEventListener('input', update));
  resetButton.addEventListener('click', () => {
    fields.forEach((field) => { document.getElementById(field.id).value = defaults[field.id]; });
    update();
    document.getElementById('opening').focus();
  });
  update();
})();
