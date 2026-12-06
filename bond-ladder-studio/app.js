(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const rungList = $('#rung-list');
  const scheduleBody = $('#schedule-body');
  const scheduleFoot = $('#schedule-foot');
  const chart = $('#cashflow-chart');
  const status = $('#editor-status');
  const maxRungs = 30;
  const palette = ['#65ddc2', '#59b4d7', '#a6c982', '#d0a5e4', '#e7b873', '#7ab5df'];
  const example = [
    { face: 10000, rate: 3.5, frequency: 2, years: 1 },
    { face: 12000, rate: 4.0, frequency: 2, years: 2 },
    { face: 15000, rate: 4.4, frequency: 4, years: 3 },
    { face: 18000, rate: 4.8, frequency: 2, years: 4 },
    { face: 20000, rate: 5.1, frequency: 1, years: 5 }
  ];
  let rungSerial = 0;
  const numberFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const centsFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const formatMoney = (value) => numberFormat.format(value);
  const formatMoneyPrecise = (value) => centsFormat.format(value);

  function createInput(label, field, value, min, max, step, suffix = '') {
    const input = document.createElement('input');
    input.className = 'editor-input';
    input.type = 'number';
    input.inputMode = 'decimal';
    input.name = field;
    input.value = String(value);
    input.min = String(min);
    if (max !== null) input.max = String(max);
    input.step = String(step);
    input.required = true;
    input.setAttribute('aria-label', label + suffix);
    input.dataset.field = field;
    return input;
  }

  function makeRung(data = { face: 10000, rate: 4, frequency: 2, years: 1 }) {
    if (rungList.children.length >= maxRungs) return;
    rungSerial += 1;
    const index = rungSerial;
    const tr = document.createElement('tr');
    tr.dataset.rung = String(index);
    tr.style.setProperty('--pip', palette[(index - 1) % palette.length]);

    const labelCell = document.createElement('th');
    labelCell.scope = 'row';
    const label = document.createElement('span');
    label.className = 'rung-label';
    const pip = document.createElement('i');
    pip.className = 'rung-pip';
    pip.setAttribute('aria-hidden', 'true');
    const labelText = document.createElement('span');
    labelText.textContent = String(index).padStart(2, '0');
    label.append(pip, labelText);
    labelCell.append(label);
    tr.append(labelCell);

    const inputs = [
      createInput(`Rung ${index} face value in US dollars`, 'face', data.face, 0, 1000000000000, 0.01),
      createInput(`Rung ${index} annual coupon rate in percent`, 'rate', data.rate, 0, 100, 0.01),
      createInput(`Rung ${index} coupon payments per year`, 'frequency', data.frequency, 1, 12, 1),
      createInput(`Rung ${index} years to maturity`, 'years', data.years, 1, 30, 1)
    ];
    inputs[2].classList.add('frequency-select');
    for (const [i, input] of inputs.entries()) {
      const td = document.createElement('td');
      if (i === 2) {
        const select = document.createElement('select');
        select.className = 'editor-input frequency-select';
        select.name = 'frequency';
        select.dataset.field = 'frequency';
        select.setAttribute('aria-label', `Rung ${index} coupon payments per year`);
        for (const [n, text] of [[1, 'Annual'], [2, 'Semiannual'], [4, 'Quarterly'], [12, 'Monthly']]) {
          const option = document.createElement('option');
          option.value = String(n);
          option.textContent = text;
          if (n === Number(data.frequency)) option.selected = true;
          select.append(option);
        }
        td.append(select);
      } else {
        td.append(input);
      }
      tr.append(td);
    }
    const periodicCell = document.createElement('td');
    const periodicOutput = document.createElement('output');
    periodicOutput.className = 'periodic-output';
    periodicOutput.dataset.periodic = 'true';
    periodicOutput.textContent = '—';
    periodicOutput.setAttribute('aria-label', `Rung ${index} coupon amount per payment in US dollars`);
    periodicCell.append(periodicOutput);
    tr.append(periodicCell);
    const removeCell = document.createElement('td');
    const remove = document.createElement('button');
    remove.className = 'remove-button';
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove rung ${index}`);
    remove.addEventListener('click', () => { tr.remove(); recalculate(); });
    removeCell.append(remove);
    tr.append(removeCell);
    rungList.append(tr);
  }

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('error', isError);
  }

  function getRungs() {
    const rows = [...rungList.querySelectorAll('tr')];
    let invalid = false;
    const rungs = rows.map((row, i) => {
      const get = (field) => row.querySelector(`[data-field="${field}"]`);
      const fields = [get('face'), get('rate'), get('frequency'), get('years')];
      const values = fields.map((field) => field.value === '' ? NaN : Number(field.value));
      const [face, rate, frequency, years] = values;
      const valid = Number.isFinite(face) && Number.isFinite(rate) && Number.isFinite(frequency) && Number.isFinite(years)
        && face >= 0 && face <= 1e12 && rate >= 0 && rate <= 100
        && [1, 2, 4, 12].includes(frequency) && Number.isInteger(years) && years >= 1 && years <= 30;
      fields.forEach((field) => {
        if (field) field.setAttribute('aria-invalid', String(!valid));
      });
      if (!valid) invalid = true;
      return valid ? { face, rate: rate / 100, ratePercent: rate, frequency, years, index: i + 1 } : null;
    });
    return { rows, invalid, rungs: invalid ? [] : rungs.filter(Boolean) };
  }

  function calculate(rungs) {
    const totalFace = rungs.reduce((sum, rung) => sum + rung.face, 0);
    const weightedYears = rungs.reduce((sum, rung) => sum + rung.face * rung.years, 0);
    const maxYear = rungs.reduce((max, rung) => Math.max(max, rung.years), 0);
    const annual = Array.from({ length: maxYear }, (_, i) => ({ year: i + 1, coupons: 0, principal: 0, total: 0, maturities: 0 }));
    const rungDetails = rungs.map((rung) => {
      const periodic = rung.face * rung.rate / rung.frequency;
      const annualCoupon = periodic * rung.frequency;
      for (let year = 1; year <= rung.years; year += 1) annual[year - 1].coupons += annualCoupon;
      annual[rung.years - 1].principal += rung.face;
      annual[rung.years - 1].maturities += 1;
      return { ...rung, periodic, annualCoupon };
    });
    annual.forEach((year) => { year.total = year.coupons + year.principal; });
    return {
      rungs: rungDetails,
      totalFace,
      weightedAverageMaturity: totalFace > 0 ? weightedYears / totalFace : null,
      annual,
      firstMaturity: rungs.length ? Math.min(...rungs.map((rung) => rung.years)) : null
    };
  }

  function setMetric(id, value) { $(id).textContent = value; }

  function updateMetrics(data, hasRows) {
    if (!hasRows) {
      setMetric('#metric-face', '—');
      setMetric('#metric-wam', '—');
      setMetric('#metric-next', '—');
      setMetric('#metric-first', '—');
      return;
    }
    setMetric('#metric-face', formatMoney(data.totalFace));
    setMetric('#metric-wam', data.weightedAverageMaturity === null ? 'N/A' : `${data.weightedAverageMaturity.toFixed(2)} yr`);
    setMetric('#metric-next', formatMoney(data.annual[0]?.total ?? 0));
    setMetric('#metric-first', data.firstMaturity === null ? '—' : `${data.firstMaturity} yr`);
  }

  function svgElement(name, attrs = {}) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    return node;
  }

  function drawChart(annual) {
    const height = 220;
    const left = 38;
    const right = 14;
    const top = 12;
    const bottom = 36;
    const chartHeight = height - top - bottom;
    const count = Math.max(annual.length, 1);
    const slot = Math.max(27, 790 / count);
    const width = left + right + slot * count;
    chart.replaceChildren();
    chart.setAttribute('viewBox', `0 0 ${width} ${height}`);
    chart.setAttribute('width', String(width));
    chart.setAttribute('height', String(height));
    const title = svgElement('title', { id: 'svg-title' });
    title.textContent = 'Annual scheduled coupon and principal cash flows';
    const desc = svgElement('desc', { id: 'svg-desc' });
    desc.textContent = annual.length ? `Stacked annual columns show coupons and maturity principal for ${annual.length} years. Exact values appear in the schedule table below.` : 'No rungs are currently defined. Add a rung to display the annual cash-flow calendar.';
    chart.append(title, desc);

    if (!annual.length) {
      const label = svgElement('text', { x: width / 2, y: 106, fill: '#91aeb1', 'font-size': 12, 'text-anchor': 'middle' });
      label.textContent = 'Add a rung to map your cash flows';
      chart.append(label);
      $('#chart-note').textContent = 'No schedule available until at least one rung is added.';
      return;
    }
    const maxValue = Math.max(...annual.map((item) => item.total));
    const scaleMax = maxValue > 0 ? maxValue * 1.14 : 1;
    const gridValues = [0, 0.5, 1];
    gridValues.forEach((fraction) => {
      const y = top + chartHeight * (1 - fraction);
      const line = svgElement('line', { x1: left, y1: y, x2: width - right, y2: y, stroke: 'rgba(163,201,201,.13)', 'stroke-width': 1 });
      chart.append(line);
      if (fraction > 0) {
        const text = svgElement('text', { x: left - 8, y: y + 3, fill: '#78969d', 'font-size': 8, 'text-anchor': 'end' });
        text.textContent = formatCompact(scaleMax * fraction);
        chart.append(text);
      }
    });

    annual.forEach((item, index) => {
      const center = left + slot * index + slot / 2;
      const barWidth = Math.min(23, slot * 0.56);
      const couponHeight = item.coupons / scaleMax * chartHeight;
      const principalHeight = item.principal / scaleMax * chartHeight;
      const baseY = top + chartHeight;
      if (couponHeight > 0) {
        const coupon = svgElement('rect', { x: center - barWidth / 2, y: baseY - couponHeight, width: barWidth, height: Math.max(couponHeight, 1), rx: 3, fill: '#5ce0c0', opacity: '.91' });
        const titleNode = svgElement('title');
        titleNode.textContent = `Year ${item.year}: coupons ${formatMoneyPrecise(item.coupons)}`;
        coupon.append(titleNode);
        chart.append(coupon);
      }
      if (principalHeight > 0) {
        const principal = svgElement('rect', { x: center - barWidth / 2, y: baseY - couponHeight - principalHeight, width: barWidth, height: Math.max(principalHeight, 1), rx: 3, fill: '#58b8dd', opacity: '.94' });
        const titleNode = svgElement('title');
        titleNode.textContent = `Year ${item.year}: principal ${formatMoneyPrecise(item.principal)}`;
        principal.append(titleNode);
        chart.append(principal);
      }
      const hit = svgElement('rect', { x: center - slot / 2, y: top, width: slot, height: chartHeight + 20, fill: 'transparent', tabindex: 0, role: 'img', 'aria-label': `Year ${item.year}: coupons ${formatMoneyPrecise(item.coupons)}, principal ${formatMoneyPrecise(item.principal)}, total ${formatMoneyPrecise(item.total)}` });
      const hitTitle = svgElement('title');
      hitTitle.textContent = `Year ${item.year} — coupons ${formatMoneyPrecise(item.coupons)}; principal ${formatMoneyPrecise(item.principal)}; total ${formatMoneyPrecise(item.total)}`;
      hit.append(hitTitle);
      chart.append(hit);
      const yearLabel = svgElement('text', { x: center, y: height - 13, fill: '#8ca6aa', 'font-size': count > 20 ? 8 : 9, 'text-anchor': 'middle' });
      yearLabel.textContent = `Y${item.year}`;
      chart.append(yearLabel);
    });
    const note = annual.some((item) => item.principal > 0)
      ? `Annual buckets · principal steps back in years ${annual.filter((item) => item.principal > 0).map((item) => item.year).join(', ')}.`
      : 'Coupon cash flows shown; no principal is scheduled from the entered zero-face rungs.';
    $('#chart-note').textContent = note;
  }

  function formatCompact(value) {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(value >= 10000000 ? 0 : 1)}m`;
    if (value >= 1000) return `$${(value / 1000).toFixed(value >= 100000 ? 0 : 1)}k`;
    if (value >= 1) return `$${Math.round(value)}`;
    return '$0';
  }

  function renderSchedule(data) {
    scheduleBody.replaceChildren();
    scheduleFoot.replaceChildren();
    if (!data.annual.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 5;
      td.className = 'empty-cell';
      td.textContent = 'Add a rung to create an annual cash-flow schedule.';
      tr.append(td);
      scheduleBody.append(tr);
      return;
    }
    data.annual.forEach((item) => {
      const tr = document.createElement('tr');
      const values = [
        { text: `Year ${item.year}`, className: 'year-cell' },
        { text: formatMoney(item.coupons) },
        { text: formatMoney(item.principal) },
        { text: formatMoney(item.total) },
        { text: String(item.maturities) }
      ];
      values.forEach((value, index) => {
        const td = document.createElement('td');
        td.textContent = value.text;
        if (value.className) td.className = value.className;
        if (index === 4 && item.maturities > 0) {
          td.textContent = '';
          const chip = document.createElement('span');
          chip.className = 'maturity-chip';
          chip.textContent = String(item.maturities);
          chip.setAttribute('aria-label', `${item.maturities} ${item.maturities === 1 ? 'rung' : 'rungs'} mature`);
          td.append(chip);
        }
        tr.append(td);
      });
      scheduleBody.append(tr);
    });
    const totalCoupon = data.annual.reduce((sum, item) => sum + item.coupons, 0);
    const totalPrincipal = data.annual.reduce((sum, item) => sum + item.principal, 0);
    const totalFlow = totalCoupon + totalPrincipal;
    const tr = document.createElement('tr');
    ['All years', formatMoney(totalCoupon), formatMoney(totalPrincipal), formatMoney(totalFlow), ''].forEach((value) => {
      const td = document.createElement('td');
      td.textContent = value;
      tr.append(td);
    });
    scheduleFoot.append(tr);
  }

  function updateFrequencyHelp() {
    const count = rungList.children.length;
    $('#rung-count').textContent = `${count} ${count === 1 ? 'rung' : 'rungs'}`;
    $('#add-rung').disabled = count >= maxRungs;
  }

  function recalculate() {
    updateFrequencyHelp();
    const parsed = getRungs();
    if (parsed.invalid) {
      setStatus('Check highlighted fields: face $0–$1T, coupon 0–100%, supported frequency and maturity 1–30 years.', true);
      ['#metric-face', '#metric-wam', '#metric-next', '#metric-first'].forEach((selector) => setMetric(selector, 'Check inputs'));
      rungList.querySelectorAll('[data-periodic]').forEach((output) => { output.textContent = '—'; });
      chart.replaceChildren();
      chart.setAttribute('viewBox', '0 0 700 220');
      chart.setAttribute('width', '700');
      chart.setAttribute('height', '220');
      const title = svgElement('title', { id: 'svg-title' }); title.textContent = 'Cash-flow chart unavailable';
      const desc = svgElement('desc', { id: 'svg-desc' }); desc.textContent = 'Correct the invalid rung input values to calculate the chart.';
      chart.append(title, desc);
      const error = svgElement('text', { x: 350, y: 112, fill: '#ff9c91', 'font-size': 12, 'text-anchor': 'middle' }); error.textContent = 'Correct highlighted inputs to continue';
      chart.append(error);
      $('#chart-note').textContent = 'Chart and schedule are unavailable until all values are valid.';
      scheduleBody.replaceChildren(); scheduleFoot.replaceChildren();
      const row = document.createElement('tr'); const cell = document.createElement('td');
      cell.colSpan = 5; cell.className = 'empty-cell'; cell.textContent = 'Resolve invalid inputs to view the schedule.'; row.append(cell); scheduleBody.append(row);
      return;
    }
    const data = calculate(parsed.rungs);
    [...rungList.children].forEach((row, index) => {
      const output = row.querySelector('[data-periodic]');
      if (output) output.textContent = formatMoneyPrecise(data.rungs[index].periodic);
    });
    updateMetrics(data, parsed.rows.length > 0);
    renderSchedule(data);
    drawChart(data.annual);
    setStatus(parsed.rows.length ? 'Illustrative, synthetic assumptions · USD · par purchase' : 'No rungs defined · add a rung to calculate a schedule');
  }

  rungList.addEventListener('input', recalculate);
  rungList.addEventListener('change', recalculate);
  $('#add-rung').addEventListener('click', () => {
    makeRung({ face: 10000, rate: 4, frequency: 2, years: Math.min(rungList.children.length + 1, 30) });
    recalculate();
  });
  $('#reset-example').addEventListener('click', () => {
    rungList.replaceChildren();
    rungSerial = 0;
    example.forEach((rung) => makeRung({ ...rung }));
    recalculate();
    $('#editor-title').focus?.();
  });

  example.forEach((rung) => makeRung({ ...rung }));
  recalculate();
})();
