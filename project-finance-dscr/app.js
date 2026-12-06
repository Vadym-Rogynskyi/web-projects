(() => {
  'use strict';

  const defaults = Object.freeze({ cfads: 48, growth: 1, targetDscr: 1.35, rate: 6.25, tenor: 18, construction: 2 });
  const limits = {
    cfads: { min: 0, max: 1e9, label: 'Year 1 CFADS', unit: 'USD M', integer: false },
    growth: { min: -100, max: 100, label: 'Annual CFADS growth', unit: '%', integer: false },
    targetDscr: { min: 0.01, max: 100, label: 'Target DSCR', unit: '×', integer: false },
    rate: { min: 0, max: 100, label: 'Annual interest rate', unit: '%', integer: false },
    tenor: { min: 1, max: 40, label: 'Amortization tenor', unit: 'years', integer: true },
    construction: { min: 0, max: 10, label: 'Construction phase', unit: 'years', integer: true }
  };
  const inputs = Object.fromEntries(Object.keys(defaults).map(key => [key, document.getElementById(key === 'targetDscr' ? 'target-dscr' : key)]));
  const formatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const compactFormatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const number = value => Number.isFinite(value) ? value : null;
  const format = value => number(value) === null ? '—' : formatter.format(value);
  const output = id => document.getElementById(id);

  function validate() {
    const values = {};
    let valid = true;
    const errors = {};
    for (const [key, input] of Object.entries(inputs)) {
      const config = limits[key];
      const raw = input.value.trim();
      const value = raw === '' ? NaN : Number(raw);
      let message = '';
      if (!Number.isFinite(value)) message = 'Enter a finite number.';
      else if (value < config.min || value > config.max) message = `Enter ${config.min}–${config.max} ${config.unit}.`;
      else if (config.integer && !Number.isInteger(value)) message = 'Enter a whole number.';
      if (message) {
        valid = false;
        errors[key] = message;
      } else values[key] = value;
      const field = input.closest('.field');
      field.classList.toggle('invalid', Boolean(message));
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      output(`${input.id}-error`).textContent = message;
    }
    return { valid, values, errors };
  }

  function annuityFactor(rate, periods) {
    if (rate === 0) return periods;
    // expm1 avoids avoidable loss of precision at small positive rates.
    const denominator = -Math.expm1(-periods * Math.log1p(rate));
    return denominator / rate;
  }

  function calculate(values) {
    const periodicRate = values.rate / 100;
    const capacity = values.cfads / values.targetDscr;
    const factor = annuityFactor(periodicRate, values.tenor);
    const debt = capacity * factor;
    if (![capacity, factor, debt].every(Number.isFinite)) throw new Error('The result exceeds the model’s numeric range. Reduce the assumptions and try again.');
    const payment = periodicRate === 0 ? debt / values.tenor : debt * periodicRate / -Math.expm1(-values.tenor * Math.log1p(periodicRate));
    if (!Number.isFinite(payment)) throw new Error('Annual debt service cannot be represented for these assumptions.');
    let opening = debt;
    let previousCfads = values.cfads;
    const schedule = [];
    let minDscr = Infinity;
    let minPeriod = null;
    for (let year = 1; year <= values.tenor; year += 1) {
      const cfads = year === 1 ? values.cfads : previousCfads * (1 + values.growth / 100);
      if (!Number.isFinite(cfads)) throw new Error(`CFADS cannot be represented in year ${year}.`);
      const interest = opening * periodicRate;
      let principal = payment - interest;
      // In the final period, use the remaining modeled balance to remove floating point residue.
      if (year === values.tenor) principal = opening;
      principal = Math.max(0, Math.min(opening, principal));
      const debtService = principal + interest;
      const dscr = debtService === 0 ? null : cfads / debtService;
      if (dscr !== null && Number.isFinite(dscr) && dscr < minDscr) {
        minDscr = dscr;
        minPeriod = year;
      }
      schedule.push({ year, cfads, opening, principal, interest, debtService, dscr });
      opening = Math.max(0, opening - principal);
      previousCfads = cfads;
    }
    return { capacity, debt, payment, schedule, minDscr: minDscr === Infinity ? null : minDscr, minPeriod };
  }

  function renderSchedule(schedule) {
    const body = output('schedule-body');
    if (!schedule.length) {
      body.innerHTML = '<tr><td colspan="7" class="empty-cell">Enter valid assumptions to view the schedule.</td></tr>';
      return;
    }
    const fragment = document.createDocumentFragment();
    for (const row of schedule) {
      const tr = document.createElement('tr');
      const cells = [
        { text: `Year ${row.year}` },
        { text: format(row.cfads) },
        { text: format(row.opening) },
        { text: format(row.principal) },
        { text: format(row.interest) },
        { text: format(row.debtService) },
        { text: row.dscr === null ? 'n/a' : `${format(row.dscr)}×`, className: row.dscr === null ? 'undefined-cell' : 'dscr-cell' }
      ];
      for (const cell of cells) {
        const td = document.createElement('td');
        td.textContent = cell.text;
        if (cell.className) td.className = cell.className;
        tr.appendChild(td);
      }
      fragment.appendChild(tr);
    }
    body.replaceChildren(fragment);
  }

  function renderChart(schedule) {
    const chart = output('service-chart');
    if (!schedule.length) {
      chart.replaceChildren();
      chart.setAttribute('aria-label', 'Annual CFADS and debt service chart unavailable because assumptions are invalid.');
      return;
    }
    const maximum = Math.max(...schedule.flatMap(row => [row.cfads, row.debtService]), 0);
    if (!(maximum > 0) || !Number.isFinite(maximum)) {
      chart.replaceChildren();
      chart.setAttribute('aria-label', 'Annual CFADS and debt service values are both zero; chart scale is undefined.');
      return;
    }
    const fragment = document.createDocumentFragment();
    schedule.forEach(row => {
      const period = document.createElement('div');
      period.className = 'chart-period';
      period.setAttribute('aria-hidden', 'true');
      const bars = document.createElement('div');
      bars.className = 'chart-bars';
      for (const [name, value] of [['cfads', row.cfads], ['service', row.debtService]]) {
        const bar = document.createElement('i');
        bar.className = `chart-bar ${name}`;
        bar.style.height = `${Math.max(value > 0 ? 2 : 0, Math.min(100, value / maximum * 100))}%`;
        bars.appendChild(bar);
      }
      period.appendChild(bars);
      fragment.appendChild(period);
    });
    chart.replaceChildren(fragment);
    chart.setAttribute('aria-label', `Bar chart across ${schedule.length} annual periods. Maximum plotted value ${format(maximum)} USD million. Teal bars show CFADS; rust bars show debt service.`);
  }

  function renderGauge(minDscr, minPeriod, schedule) {
    const gauge = output('dscr-gauge');
    const minOut = output('min-dscr');
    const year1Out = output('year1-dscr');
    const periodOut = output('min-period-label');
    const note = output('gauge-note');
    const needle = gauge.querySelector('.gauge-needle');
    const firstDscr = schedule[0]?.dscr ?? null;
    year1Out.textContent = firstDscr === null ? 'n/a' : `${format(firstDscr)} ×`;
    if (minDscr === null || minPeriod === null) {
      minOut.textContent = 'n/a';
      periodOut.textContent = 'No service';
      gauge.style.setProperty('--gauge-progress', '0deg');
      needle.style.transform = 'translateX(-50%) rotate(0deg)';
      gauge.setAttribute('aria-label', 'Minimum DSCR is undefined because annual debt service is zero.');
      note.textContent = 'DSCR is undefined when scheduled debt service is zero.';
      return;
    }
    minOut.textContent = compactFormatter.format(minDscr);
    periodOut.textContent = `Year ${minPeriod}`;
    // Display scale saturates at 2.0x for legibility; the numeric output is not capped.
    const progress = Math.max(0, Math.min(1, minDscr / 2));
    const degrees = progress * 270;
    gauge.style.setProperty('--gauge-progress', `${degrees}deg`);
    needle.style.transform = `translateX(-50%) rotate(${-135 + degrees}deg)`;
    gauge.setAttribute('aria-label', `Minimum DSCR ${format(minDscr)} times in year ${minPeriod}; gauge display scale runs from zero to two times and saturates above two.`);
    note.textContent = minDscr < 1 ? 'Minimum coverage is below 1.00× in the modeled schedule.' : minDscr < 1.2 ? 'Minimum coverage is at least 1.00× but below 1.20×.' : 'Coverage is the ratio of modeled CFADS to scheduled debt service.';
  }

  function render() {
    const { valid, values } = validate();
    const globalError = output('global-error');
    if (!valid) {
      globalError.hidden = false;
      globalError.textContent = 'Some assumptions need attention. Results are withheld until every field is valid.';
      output('debt-size').textContent = '—';
      output('capacity').textContent = '—';
      output('chart-end-label').textContent = '—';
      output('construction-label').textContent = '—';
      output('operation-label').textContent = '—';
      renderSchedule([]);
      renderChart([]);
      renderGauge(null, null, []);
      return;
    }
    try {
      const result = calculate(values);
      globalError.hidden = true;
      output('debt-size').textContent = format(result.debt);
      output('capacity').textContent = format(result.capacity);
      output('construction-label').textContent = `${values.construction} ${values.construction === 1 ? 'year' : 'years'}`;
      output('operation-label').textContent = `${values.tenor} annual ${values.tenor === 1 ? 'period' : 'periods'}`;
      output('chart-end-label').textContent = `YEAR ${values.tenor}`;
      renderSchedule(result.schedule);
      renderChart(result.schedule);
      renderGauge(result.minDscr, result.minPeriod, result.schedule);
    } catch (error) {
      globalError.hidden = false;
      globalError.textContent = error instanceof Error ? error.message : 'Calculation unavailable for these assumptions.';
      output('debt-size').textContent = '—';
      output('capacity').textContent = '—';
      output('construction-label').textContent = `${values.construction} ${values.construction === 1 ? 'year' : 'years'}`;
      output('operation-label').textContent = `${values.tenor} annual ${values.tenor === 1 ? 'period' : 'periods'}`;
      output('chart-end-label').textContent = `YEAR ${values.tenor}`;
      renderSchedule([]);
      renderChart([]);
      renderGauge(null, null, []);
    }
  }

  Object.values(inputs).forEach(input => input.addEventListener('input', render));
  output('reset-button').addEventListener('click', () => {
    for (const [key, value] of Object.entries(defaults)) inputs[key].value = String(value);
    render();
    inputs.cfads.focus();
  });
  render();
})();
