(() => {
  'use strict';

  const inputIds = [
    'assets', 'baseline-nii', 'asset-repricing', 'asset-beta',
    'liabilities', 'liability-repricing', 'liability-beta', 'rate-shock'
  ];
  const elements = Object.fromEntries(inputIds.map((id) => [id, document.getElementById(id)]));
  const outputs = {
    shocked: document.getElementById('shocked-nii'),
    delta: document.getElementById('delta-nii'),
    nim: document.getElementById('nim'),
    baseline: document.getElementById('baseline-display'),
    scenario: document.getElementById('scenario-chip'),
    validation: document.getElementById('validation-message'),
    live: document.getElementById('live-summary'),
    bridgeText: document.getElementById('bridge-text'),
    chartTitle: document.getElementById('bridge-title'),
    chartDesc: document.getElementById('bridge-desc'),
    chart: document.getElementById('bridge-chart')
  };
  const defaults = {
    assets: '1000000000', 'baseline-nii': '32000000', 'asset-repricing': '55',
    'asset-beta': '75', liabilities: '850000000', 'liability-repricing': '62',
    'liability-beta': '40', 'rate-shock': '1.5'
  };
  const MAX_BALANCE = 1_000_000_000_000;
  const currencyFormatter = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0, minimumFractionDigits: 0
  });
  const decimalFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

  function money(value, signed = false) {
    if (!Number.isFinite(value)) return 'Unavailable';
    const formatted = currencyFormatter.format(Math.abs(value));
    if (value < 0) return `−${formatted}`;
    return signed && value > 0 ? `+${formatted}` : formatted;
  }

  function compactMoney(value) {
    if (!Number.isFinite(value)) return 'Unavailable';
    const magnitude = Math.abs(value);
    let scaled = value;
    let unit = '';
    if (magnitude >= 1e12) { scaled = value / 1e12; unit = 't'; }
    else if (magnitude >= 1e9) { scaled = value / 1e9; unit = 'b'; }
    else if (magnitude >= 1e6) { scaled = value / 1e6; unit = 'm'; }
    else if (magnitude >= 1e3) { scaled = value / 1e3; unit = 'k'; }
    const amount = unit ? decimalFormatter.format(Math.abs(scaled)) : currencyFormatter.format(Math.abs(scaled));
    const sign = value < 0 ? '−' : value > 0 ? '+' : '';
    return `${sign}$${amount}${unit}`;
  }

  function signedPercent(value) {
    const prefix = value > 0 ? '+' : value < 0 ? '−' : '';
    return `${prefix}${decimalFormatter.format(Math.abs(value))} pp`;
  }

  function clearFieldError(id, input) {
    const message = document.getElementById(`${id}-error`);
    if (message) message.textContent = '';
    input.removeAttribute('aria-invalid');
    const wrap = input.closest('.input-wrap');
    if (wrap) wrap.removeAttribute('aria-invalid');
  }

  function setFieldError(id, input, message) {
    const error = document.getElementById(`${id}-error`);
    if (error) error.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    const wrap = input.closest('.input-wrap');
    if (wrap) wrap.setAttribute('aria-invalid', 'true');
  }

  function unavailable(message) {
    outputs.shocked.textContent = 'Unavailable';
    outputs.delta.textContent = 'Unavailable';
    outputs.nim.textContent = 'Unavailable';
    outputs.baseline.textContent = 'Unavailable';
    outputs.validation.hidden = false;
    outputs.validation.textContent = message;
    outputs.bridgeText.textContent = 'Chart unavailable until all inputs are within their allowed ranges.';
    outputs.chartTitle.textContent = 'NII contribution chart unavailable';
    outputs.chartDesc.textContent = message;
    outputs.live.textContent = message;
    outputs.scenario.textContent = 'Scenario unavailable';
    renderChart(null);
  }

  function svgElement(name, attributes, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderChart(values) {
    const oldTitle = outputs.chart.querySelector('title');
    const oldDesc = outputs.chart.querySelector('desc');
    outputs.chart.replaceChildren();
    outputs.chart.append(oldTitle, oldDesc);
    const axisX = 390;
    outputs.chart.append(svgElement('line', { x1: axisX, y1: 18, x2: axisX, y2: 207, class: 'chart-axis' }));
    const rows = values ? [
      { label: 'Asset income', value: values.deltaIncome, y: 31, textY: 49, color: 'positive', key: 'income' },
      { label: 'Liability offset', value: -values.deltaExpense, y: 95, textY: 113, color: 'negative', key: 'liability' },
      { label: 'Net NII change', value: values.deltaNii, y: 159, textY: 177, color: values.deltaNii < 0 ? 'net-negative' : 'net-positive', key: 'net' }
    ] : [];
    const maxValue = values ? Math.max(...rows.map((row) => Math.abs(row.value)), 1) : 1;
    const barScale = 220 / maxValue;
    rows.forEach((row) => {
      const group = svgElement('g', { class: 'chart-row', 'data-row': row.key });
      group.append(svgElement('text', { x: 16, y: row.textY, class: row.key === 'net' ? 'chart-label chart-label-net' : 'chart-label' }, row.label));
      const width = Math.max(0, Math.abs(row.value) * barScale);
      group.append(svgElement('rect', {
        x: row.value < 0 ? axisX - width : axisX,
        y: row.y,
        width,
        height: 24,
        rx: 3,
        class: `chart-bar ${row.value < 0 && row.key === 'net' ? 'net-negative' : row.color}`
      }));
      group.append(svgElement('text', {
        x: 625, y: row.textY,
        class: row.key === 'net' ? 'chart-value chart-value-net' : 'chart-value'
      }, compactMoney(row.value)));
      outputs.chart.append(group);
    });
    if (!values) {
      outputs.chart.append(svgElement('text', { x: 380, y: 115, class: 'chart-value', 'text-anchor': 'middle' }, 'Chart unavailable'));
    }
  }

  function update() {
    const numbers = {};
    const errors = [];
    inputIds.forEach((id) => {
      const input = elements[id];
      const raw = input.value.trim();
      const value = raw === '' ? NaN : Number(raw);
      numbers[id] = value;
      clearFieldError(id, input);
      let message = '';
      if (raw === '' || !Number.isFinite(value)) {
        message = 'Enter a finite number.';
      } else if (value < Number(input.min) || value > Number(input.max)) {
        message = `Enter a value from ${input.min} to ${input.max}${id.includes('repricing') || id.includes('beta') ? '%' : ''}.`;
      } else if ((id === 'assets' || id === 'liabilities') && value > MAX_BALANCE) {
        message = 'Balance exceeds the supported maximum of $1 trillion.';
      }
      if (message) {
        setFieldError(id, input, message);
        errors.push(`${input.labels[0].textContent.trim().split(' USD')[0]}: ${message}`);
      }
    });

    if (errors.length) {
      unavailable(`Check the highlighted inputs. ${errors.join(' ')}`);
      return;
    }

    const assets = numbers.assets;
    const baselineNii = numbers['baseline-nii'];
    const assetShare = numbers['asset-repricing'] / 100;
    const assetBeta = numbers['asset-beta'] / 100;
    const liabilities = numbers.liabilities;
    const liabilityShare = numbers['liability-repricing'] / 100;
    const liabilityBeta = numbers['liability-beta'] / 100;
    const shock = numbers['rate-shock'] / 100;
    const deltaIncome = assets * assetShare * assetBeta * shock;
    const deltaExpense = liabilities * liabilityShare * liabilityBeta * shock;
    const deltaNii = deltaIncome - deltaExpense;
    const shockedNii = baselineNii + deltaNii;
    const nim = assets === 0 ? null : shockedNii / assets;
    const calculationValues = [deltaIncome, deltaExpense, deltaNii, shockedNii];
    if (calculationValues.some((value) => !Number.isFinite(value)) || (nim !== null && !Number.isFinite(nim))) {
      unavailable('The result is outside the calculator’s finite numeric range. Reduce the balance or shock inputs.');
      return;
    }

    outputs.validation.hidden = true;
    outputs.shocked.textContent = money(shockedNii);
    outputs.delta.textContent = money(deltaNii, true);
    outputs.baseline.textContent = money(baselineNii);
    outputs.nim.textContent = nim === null ? 'Unavailable' : `${decimalFormatter.format(nim * 100)}%`;
    outputs.scenario.textContent = `${signedPercent(numbers['rate-shock'])} scenario`;
    const nimNote = nim === null ? 'NIM unavailable because average interest-earning assets are zero.' : `Shocked NIM ${decimalFormatter.format(nim * 100)} percent.`;
    outputs.live.textContent = `Shocked net interest income ${money(shockedNii)}. Change ${money(deltaNii, true)}. ${nimNote}`;
    outputs.chartTitle.textContent = 'NII sensitivity contribution chart';
    outputs.chartDesc.textContent = `Asset income contribution ${money(deltaIncome, true)}; liability offset to NII ${money(-deltaExpense, true)}; net NII change ${money(deltaNii, true)}. Positive bars extend right of zero; negative bars extend left.`;
    outputs.bridgeText.textContent = `Asset income ${money(deltaIncome, true)} · liability offset ${money(-deltaExpense, true)} · net NII change ${money(deltaNii, true)}.`;
    renderChart({ deltaIncome, deltaExpense, deltaNii });
  }

  inputIds.forEach((id) => elements[id].addEventListener('input', update));
  document.getElementById('reset-example').addEventListener('click', () => {
    inputIds.forEach((id) => { elements[id].value = defaults[id]; });
    update();
    elements.assets.focus();
  });
  update();
})();
