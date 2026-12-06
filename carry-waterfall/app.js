(() => {
  'use strict';

  const defaults = { capital: 100000000, distributions: 180000000, hurdle: 8, years: 5, carry: 20 };
  const inputIds = ['capital', 'distributions', 'hurdle', 'years', 'carry'];
  const $ = (id) => document.getElementById(id);
  const form = $('waterfall-form');
  const errorEl = $('input-error');
  const fmtMoney = (value, digits = 1) => {
    if (!Number.isFinite(value)) return 'Unavailable';
    const abs = Math.abs(value);
    if (abs >= 1e9) return `${value < 0 ? '−' : ''}$${(abs / 1e9).toFixed(digits)}b`;
    if (abs >= 1e6) return `${value < 0 ? '−' : ''}$${(abs / 1e6).toFixed(digits)}m`;
    if (abs >= 1e3) return `${value < 0 ? '−' : ''}$${(abs / 1e3).toFixed(digits)}k`;
    return `${value < 0 ? '−' : ''}$${abs.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  };
  const fmtPct = (value, digits = 1) => Number.isFinite(value) ? `${value.toFixed(digits)}%` : 'Unavailable';
  const setText = (id, text) => { const node = $(id); if (node) node.textContent = text; };

  function readInputs() {
    const values = {};
    for (const id of inputIds) {
      const field = $(id);
      const value = field.value.trim() === '' ? NaN : Number(field.value);
      values[id] = value;
    }
    const problems = [];
    const specs = [
      ['capital', 'Contributed capital must be a finite amount greater than $0, up to $1 trillion.'],
      ['distributions', 'Total distributions must be a finite amount from $0 to $1 trillion.'],
      ['hurdle', 'Preferred-return hurdle must be between 0% and 100%.'],
      ['years', 'Hold period must be greater than 0 and no more than 100 years.'],
      ['carry', 'GP carry must be between 0% and 100%.']
    ];
    for (const [id, message] of specs) {
      const v = values[id];
      const valid = Number.isFinite(v) && v >= Number($(id).min) && v <= Number($(id).max);
      $(id).setAttribute('aria-invalid', String(!valid));
      if (!valid) problems.push(message);
    }
    return { values, problems };
  }

  function calculate({ capital, distributions, hurdle, years, carry }) {
    const rate = hurdle / 100;
    const carryRate = carry / 100;
    const pref = capital * (Math.pow(1 + rate, years) - 1);
    let remaining = distributions;
    const tier1 = Math.min(remaining, capital);
    remaining -= tier1;
    const tier2 = Math.min(remaining, pref);
    remaining -= tier2;
    const catchupAvailable = carry < 100;
    const catchupTarget = catchupAvailable ? pref * carryRate / (1 - carryRate) : null;
    const tier3 = catchupAvailable ? Math.min(remaining, catchupTarget) : 0;
    remaining -= tier3;
    const tier4 = remaining;
    const gpResidual = tier4 * carryRate;
    const lpResidual = tier4 * (1 - carryRate);
    const lpTotal = tier1 + tier2 + lpResidual;
    const gpTotal = tier3 + gpResidual;
    const lpProfit = lpTotal - capital;
    const grossMultiple = distributions / capital;
    const lpMultiple = lpTotal / capital;
    const irr = lpTotal > 0 ? Math.pow(lpMultiple, 1 / years) - 1 : (lpTotal === 0 ? -1 : NaN);
    return { capital, distributions, hurdle, years, carry, pref, tier1, tier2, tier3, tier4, remaining, catchupTarget, catchupAvailable, gpResidual, lpResidual, lpTotal, gpTotal, lpProfit, grossMultiple, lpMultiple, irr };
  }

  function setChart(model) {
    const svg = $('allocation-chart');
    const lpShare = model.distributions > 0 ? Math.max(0, Math.min(1, model.lpTotal / model.distributions)) : 0;
    const gpShare = model.distributions > 0 ? Math.max(0, Math.min(1, model.gpTotal / model.distributions)) : 0;
    const lpWidth = lpShare * 600;
    const gpWidth = gpShare * 600;
    const lpRect = svg.querySelector('.chart-lp');
    const gpPath = svg.querySelector('.chart-gp');
    const lpLabel = svg.querySelector('.chart-label-dark');
    const gpLabel = svg.querySelector('.chart-label-light');
    lpRect.setAttribute('x', '0');
    lpRect.setAttribute('width', String(lpWidth));
    lpRect.setAttribute('rx', lpWidth > 8 ? '4' : '0');
    const gpX = lpWidth;
    const gpEnd = Math.min(600, lpWidth + gpWidth);
    const gpHeight = 32;
    const gpD = gpWidth > 0
      ? `M${gpX} 10h${gpWidth}v28a4 4 0 0 1-4 4h-${Math.max(0, gpWidth - 4)}z`
      : 'M0 0';
    gpPath.setAttribute('d', gpD);
    lpLabel.setAttribute('x', String(Math.max(10, Math.min(lpWidth / 2, 584))));
    lpLabel.style.display = lpWidth >= 33 ? '' : 'none';
    gpLabel.setAttribute('x', String(Math.max(8, Math.min(gpX + gpWidth / 2, 592))));
    gpLabel.style.display = gpWidth >= 33 ? '' : 'none';
    const lpText = fmtMoney(model.lpTotal);
    const gpText = fmtMoney(model.gpTotal);
    const desc = `Of ${fmtMoney(model.distributions)} in total distributions, ${lpText} goes to LPs (${fmtPct(lpShare * 100)}) and ${gpText} to the GP (${fmtPct(gpShare * 100)}).`;
    svg.querySelector('desc').textContent = desc;
    setText('lp-share', fmtPct(lpShare * 100));
    setText('gp-share', fmtPct(gpShare * 100));
    setText('chart-text-alt', desc);
  }

  function render(model) {
    document.body.classList.remove('has-error');
    errorEl.hidden = true;
    $('status-pill').textContent = 'ILLUSTRATIVE';
    $('status-pill').classList.remove('status-warning');
    setText('lp-total', fmtMoney(model.lpTotal));
    setText('gp-total', fmtMoney(model.gpTotal));
    setText('lp-profit', fmtMoney(model.lpProfit));
    setText('gross-multiple', `${model.grossMultiple.toFixed(2)}×`);
    setText('lp-multiple', `${model.lpMultiple.toFixed(2)}×`);
    setText('lp-irr', fmtPct(model.irr * 100));
    setText('result-note-text', `The LP effective IRR assumes a single terminal payout after ${model.years} ${model.years === 1 ? 'year' : 'years'} and no interim cash flows.`);
    setText('tier1-paid', fmtMoney(model.tier1));
    setText('tier1-rem', fmtMoney(Math.max(0, model.distributions - model.tier1)));
    setText('tier2-rule', `Up to ${fmtMoney(model.pref)} accrued pref`);
    setText('tier2-paid', fmtMoney(model.tier2));
    setText('tier2-rem', fmtMoney(Math.max(0, model.distributions - model.tier1 - model.tier2)));
    if (model.catchupAvailable) {
      setText('tier3-rule', `Target ${fmtMoney(model.catchupTarget)} to GP`);
      setText('tier3-paid', fmtMoney(model.tier3));
      setText('tier3-rem', fmtMoney(Math.max(0, model.distributions - model.tier1 - model.tier2 - model.tier3)));
      setText('tier-footnote-text', 'Catch-up target = accrued preferred return × carry ÷ (1 − carry). At 100% carry the catch-up formula is undefined; catch-up is skipped and any remaining distributions are allocated under the 100% GP residual split.');
    } else {
      setText('tier3-rule', 'Unavailable at 100% carry; skipped');
      setText('tier3-paid', fmtMoney(0));
      setText('tier3-rem', fmtMoney(Math.max(0, model.distributions - model.tier1 - model.tier2)));
      setText('tier-footnote-text', 'At 100% carry, catch-up target = pref × carry ÷ (1 − carry) is undefined because the denominator is zero. Catch-up is skipped; any distributions remaining after capital and pref are paid 100% to GP under the residual split.');
    }
    setText('tier4-rule', `${100 - model.carry}% LP · ${model.carry}% GP`);
    setText('tier4-paid', fmtMoney(model.tier4));
    setText('tier4-rem', fmtMoney(0));
    setChart(model);
  }

  function showInvalid(problems) {
    document.body.classList.add('has-error');
    $('status-pill').textContent = 'CHECK INPUTS';
    $('status-pill').classList.add('status-warning');
    errorEl.textContent = problems[0];
    errorEl.hidden = false;
    setText('lp-total', 'Unavailable');
    setText('gp-total', 'Unavailable');
    setText('lp-profit', 'Unavailable');
    setText('gross-multiple', 'Unavailable');
    setText('lp-multiple', 'Unavailable');
    setText('lp-irr', 'Unavailable');
    setText('result-note-text', 'Correct the highlighted input values to calculate results.');
    setText('chart-text-alt', 'Chart unavailable until all inputs are valid.');
    $('allocation-chart').querySelector('desc').textContent = 'Chart unavailable until all inputs are valid.';
  }

  function update() {
    const { values, problems } = readInputs();
    if (problems.length) showInvalid(problems);
    else render(calculate(values));
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  $('reset-button').addEventListener('click', () => {
    for (const [id, value] of Object.entries(defaults)) $(id).value = String(value);
    update();
    $('capital').focus();
  });
  update();
})();
