(() => {
  'use strict';

  const defaults = { entryEbitda: 50, entryMultiple: 8, debtSources: 250, fcfConversion: 55, ebitdaGrowth: 5, holdingYears: 5, exitMultiple: 8 };
  const cases = {
    base: { ...defaults },
    upside: { entryEbitda: 50, entryMultiple: 8, debtSources: 275, fcfConversion: 65, ebitdaGrowth: 8, holdingYears: 5, exitMultiple: 9 },
    downside: { entryEbitda: 50, entryMultiple: 8, debtSources: 225, fcfConversion: 45, ebitdaGrowth: 1, holdingYears: 5, exitMultiple: 7 }
  };
  const inputIds = { entryEbitda: 'entry-ebitda', entryMultiple: 'entry-multiple', debtSources: 'debt-sources', fcfConversion: 'fcf-conversion', ebitdaGrowth: 'ebitda-growth', holdingYears: 'holding-years', exitMultiple: 'exit-multiple' };
  const errors = { entryEbitda: 'Enter EBITDA from 0 to 1,000,000 $MM.', entryMultiple: 'Enter a multiple from 0 to 100×.', debtSources: 'Enter debt sources from 0 to 1,000,000 $MM.', fcfConversion: 'Enter a conversion from 0% to 100%.', ebitdaGrowth: 'Enter annual growth from -100% to 100%.', holdingYears: 'Enter a whole-number period from 1 to 10 years.', exitMultiple: 'Enter a multiple from 0 to 100×.' };
  const $ = id => document.getElementById(id);
  const numberFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const money = value => Number.isFinite(value) ? `$${numberFmt.format(value)}` : 'Unavailable';
  const multiple = value => Number.isFinite(value) ? `${value.toFixed(2)}×` : 'Unavailable';
  const percent = value => Number.isFinite(value) ? `${(value * 100).toFixed(1)}%` : 'Unavailable';
  const esc = value => String(value);
  let currentCase = 'base';

  function readInputs() {
    const values = {};
    const issues = {};
    for (const [key, id] of Object.entries(inputIds)) {
      const input = $(id);
      const raw = input.value.trim();
      const value = raw === '' ? NaN : Number(raw);
      const min = Number(input.min);
      const max = input.max === '' ? Infinity : Number(input.max);
      const step = Number(input.step);
      let invalid = !Number.isFinite(value) || value < min || value > max;
      if (!invalid && step === 1 && !Number.isInteger(value)) invalid = true;
      if (key === 'ebitdaGrowth' && value < -100) invalid = true;
      if (invalid) {
        issues[key] = errors[key];
        input.setAttribute('aria-invalid', 'true');
        $(`${id}-error`).textContent = errors[key];
      } else {
        values[key] = value;
        input.removeAttribute('aria-invalid');
        $(`${id}-error`).textContent = '';
      }
    }
    return { values, issues };
  }

  function calculate(v) {
    const entryEV = v.entryEbitda * v.entryMultiple;
    const uses = entryEV;
    const sponsorEquity = uses - v.debtSources;
    let ebitda = v.entryEbitda;
    let debt = v.debtSources;
    const schedule = [{ year: 0, ebitda, sweep: 0, repayment: 0, debt }];
    for (let year = 1; year <= v.holdingYears; year += 1) {
      ebitda *= 1 + v.ebitdaGrowth / 100;
      const sweep = ebitda * v.fcfConversion / 100;
      const repayment = Math.min(sweep, debt);
      debt = Math.max(0, debt - repayment);
      schedule.push({ year, ebitda, sweep, repayment, debt });
    }
    const exitEbitda = schedule[schedule.length - 1].ebitda;
    const exitEV = exitEbitda * v.exitMultiple;
    const exitNetDebt = debt;
    const proceeds = exitEV - exitNetDebt;
    let moic = NaN;
    let irr = NaN;
    let moicReason = 'Unavailable: sponsor equity must be positive.';
    let irrReason = 'Unavailable: meaningful MOIC is required.';
    if (sponsorEquity > 0) {
      moic = proceeds / sponsorEquity;
      moicReason = proceeds < 0 ? 'Not meaningful: exit proceeds are negative.' : '';
      if (proceeds >= 0) {
        irr = Math.pow(moic, 1 / v.holdingYears) - 1;
        irrReason = '';
      } else {
        moic = NaN;
      }
    }
    return { entryEV, uses, sponsorEquity, schedule, exitEbitda, exitEV, exitNetDebt, proceeds, moic, irr, moicReason, irrReason };
  }

  function setText(id, value) { $(id).textContent = value; }
  function setWidth(id, ratio) { $(id).style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`; }

  function renderChart(schedule) {
    const group = $('chart-content');
    const w = 620, h = 230, left = 42, right = 12, top = 14, bottom = 28;
    const plotW = w - left - right, plotH = h - top - bottom;
    const maxValue = Math.max(1, ...schedule.map(r => Math.max(r.ebitda, r.debt))) * 1.12;
    const n = schedule.length;
    const band = plotW / n;
    const barWidth = Math.min(17, band * .28);
    const y = value => top + plotH - value / maxValue * plotH;
    let svg = '';
    for (let tick = 0; tick <= 4; tick += 1) {
      const val = maxValue * tick / 4;
      const yy = y(val);
      svg += `<line class="chart-grid" x1="${left}" y1="${yy}" x2="${w-right}" y2="${yy}"/><text class="chart-axis" x="${left-7}" y="${yy+3}" text-anchor="end">${val.toFixed(0)}</text>`;
    }
    schedule.forEach((r, index) => {
      const center = left + band * (index + .5);
      const eH = r.ebitda / maxValue * plotH;
      const dH = r.debt / maxValue * plotH;
      svg += `<rect class="chart-bar-ebitda" x="${center-barWidth-2}" y="${y(r.ebitda)}" width="${barWidth}" height="${Math.max(0,eH)}" rx="2"><title>Year ${r.year} EBITDA: ${money(r.ebitda)} million</title></rect>`;
      svg += `<rect class="chart-bar-debt" x="${center+2}" y="${y(r.debt)}" width="${barWidth}" height="${Math.max(0,dH)}" rx="2"><title>Year ${r.year} ending debt: ${money(r.debt)} million</title></rect>`;
      svg += `<text class="chart-axis" x="${center}" y="${h-8}" text-anchor="middle">Y${r.year}</text>`;
    });
    group.innerHTML = svg;
  }

  function update() {
    const { values, issues } = readInputs();
    $('validation-summary').textContent = Object.keys(issues).length ? `${Object.keys(issues).length} invalid assumption${Object.keys(issues).length === 1 ? '' : 's'}. Correct highlighted inputs to update the model.` : 'All assumptions valid. Outputs updated.';
    if (Object.keys(issues).length) {
      for (const id of ['metric-equity','metric-moic','metric-irr','metric-proceeds','entry-ev','uses-ev','uses-total','sources-debt','sources-equity','sources-total','exit-ev','exit-debt','exit-equity','exit-moic','exit-irr']) setText(id, 'Unavailable');
      $('schedule-body').innerHTML = '<tr><td colspan="5">Correct invalid inputs to calculate schedule.</td></tr>';
      $('chart-content').innerHTML = '<text class="chart-axis" x="310" y="112" text-anchor="middle">Correct invalid assumptions to draw chart.</text>';
      setWidth('uses-bar', 0); setWidth('source-debt-bar', 0); setWidth('source-equity-bar', 0); setWidth('exit-ev-bar', 0); setWidth('exit-debt-bar', 0); setWidth('proceeds-bar', 0);
      $('proceeds-bar').classList.remove('negative');
      setText('balance-caption', 'Model paused until all assumptions are valid.');
      setText('sweep-note', 'The model does not calculate while any input is invalid.');
      setText('return-note', 'Correct assumptions to see return metric availability.');
      return;
    }

    const r = calculate(values);
    const sourcesTotal = values.debtSources + r.sponsorEquity;
    setText('metric-equity', money(r.sponsorEquity));
    setText('metric-moic', Number.isFinite(r.moic) ? multiple(r.moic) : 'N/M');
    setText('metric-irr', Number.isFinite(r.irr) ? percent(r.irr) : 'N/M');
    setText('metric-proceeds', money(r.proceeds));
    setText('entry-ev', money(r.entryEV)); setText('uses-ev', money(r.entryEV)); setText('uses-total', money(r.uses));
    setText('sources-debt', money(values.debtSources)); setText('sources-equity', money(r.sponsorEquity)); setText('sources-total', money(sourcesTotal));
    const denominator = Math.max(r.uses, sourcesTotal, 0);
    setWidth('uses-bar', denominator ? r.uses / denominator : 0);
    setWidth('source-debt-bar', denominator ? values.debtSources / denominator : 0);
    setWidth('source-equity-bar', denominator ? Math.max(0, r.sponsorEquity) / denominator : 0);
    setText('balance-caption', r.sponsorEquity < 0 ? 'Sources exceed uses: implied sponsor equity is negative; return metrics are unavailable.' : r.sponsorEquity === 0 ? 'Sources equal uses; zero sponsor equity makes MOIC and IRR unavailable.' : 'Sources equal uses · fees excluded · all values illustrative');
    setText('exit-ev', money(r.exitEV)); setText('exit-debt', money(r.exitNetDebt)); setText('exit-equity', money(r.proceeds));
    setText('exit-moic', Number.isFinite(r.moic) ? multiple(r.moic) : 'N/M'); setText('exit-irr', Number.isFinite(r.irr) ? percent(r.irr) : 'N/M');
    const exitScale = Math.max(r.exitEV, r.exitNetDebt, Math.abs(r.proceeds), 1);
    setWidth('exit-ev-bar', r.exitEV / exitScale); setWidth('exit-debt-bar', r.exitNetDebt / exitScale); setWidth('proceeds-bar', Math.abs(r.proceeds) / exitScale);
    $('proceeds-bar').classList.toggle('negative', r.proceeds < 0);
    setText('sweep-note', `Yearly sweep = EBITDA × ${(values.fcfConversion).toFixed(1)}% FCF conversion. Debt repayment is capped at opening balance; any FCF beyond zero debt is not accumulated.`);
    const reasons = [];
    if (!(r.sponsorEquity > 0)) reasons.push('sponsor equity is not positive');
    else if (r.proceeds < 0) reasons.push('exit equity proceeds are negative, so a meaningful gross MOIC/IRR is unavailable');
    setText('return-note', reasons.length ? `${reasons.join('; ')}. Proceeds are still shown per the simplified exit formula.` : `Positive sponsor equity and non-negative proceeds. Gross returns assume one entry and one exit after ${values.holdingYears} years.`);
    $('schedule-body').innerHTML = r.schedule.map(row => `<tr><td>Year ${row.year}</td><td>${numberFmt.format(row.ebitda)}</td><td>${numberFmt.format(row.sweep)}</td><td>${numberFmt.format(row.repayment)}</td><td>${numberFmt.format(row.debt)}</td></tr>`).join('');
    renderChart(r.schedule);
  }

  $('assumptions-form').addEventListener('input', () => { currentCase = 'custom'; $('case-select').value = 'custom'; update(); });
  $('case-select').addEventListener('change', event => {
    const selected = event.target.value;
    currentCase = selected;
    if (cases[selected]) {
      for (const [key, value] of Object.entries(cases[selected])) $(inputIds[key]).value = value;
    }
    update();
  });
  $('reset-button').addEventListener('click', () => {
    currentCase = 'base';
    for (const [key, value] of Object.entries(defaults)) $(inputIds[key]).value = value;
    $('case-select').value = 'base';
    update();
  });
  update();
})();
