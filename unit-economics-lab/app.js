(() => {
  'use strict';
  const defaults = { arpa: 120, margin: 80, churn: 4, cac: 480 };
  const fields = ['arpa', 'margin', 'churn', 'cac'];
  const byId = (id) => document.getElementById(id);
  const form = byId('assumption-form');
  const resetButton = byId('reset-button');
  const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const moneyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const wholeMoneyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const percentFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

  function money(value, whole = false) {
    return Number.isFinite(value) ? (whole ? wholeMoneyFormat : moneyFormat).format(value) : 'Unavailable';
  }
  function numeric(id) {
    const input = byId(id);
    const raw = input.value.trim();
    const value = raw === '' ? NaN : Number(raw);
    if (!Number.isFinite(value)) return { value, error: 'Enter a finite number.' };
    if (value < 0) return { value, error: 'Enter zero or a positive value.' };
    if ((id === 'margin' || id === 'churn') && value > 100) return { value, error: 'Enter a percentage from 0 to 100.' };
    return { value, error: '' };
  }
  function setResult(id, value, unavailable = false) {
    const node = byId(id);
    node.innerHTML = value;
    node.classList.toggle('unavailable', unavailable);
  }
  function text(id, value) { byId(id).textContent = value; }
  function formulaMoney(value) { return Number.isFinite(value) ? money(value) : 'Unavailable'; }

  function update() {
    const parsed = Object.fromEntries(fields.map((id) => [id, numeric(id)]));
    let valid = true;
    fields.forEach((id) => {
      const input = byId(id);
      const error = byId(`${id}-error`);
      const message = parsed[id].error;
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      error.textContent = message;
      error.hidden = !message;
      if (message) valid = false;
    });
    if (!valid) {
      setResult('payback-result', 'Check inputs', true);
      text('payback-caption', 'Correct the highlighted value(s) to calculate.');
      setResult('ltv-result', 'Check inputs', true);
      setResult('ratio-result', 'Check inputs', true);
      text('formula-gp', 'Unavailable until inputs are valid');
      text('formula-payback', 'Unavailable until inputs are valid');
      text('formula-ltv', 'Unavailable until inputs are valid');
      text('formula-ratio', 'Unavailable until inputs are valid');
      text('chart-summary', 'Chart unavailable until all inputs are valid.');
      text('chart-desc', 'Chart unavailable until all inputs are valid.');
      byId('payback-chart').classList.add('chart-unavailable');
      return;
    }
    byId('payback-chart').classList.remove('chart-unavailable');
    const arpa = parsed.arpa.value;
    const marginPct = parsed.margin.value;
    const churnPct = parsed.churn.value;
    const cac = parsed.cac.value;
    const grossProfit = arpa * (marginPct / 100);
    const churnRate = churnPct / 100;
    const payback = grossProfit === 0 ? null : cac / grossProfit;
    const ltv = churnRate === 0 ? null : grossProfit / churnRate;
    const ratio = ltv === null || cac === 0 ? null : ltv / cac;

    if (payback === null || !Number.isFinite(payback)) {
      setResult('payback-result', 'Unavailable', true);
      text('payback-caption', `Monthly gross profit: ${money(grossProfit)} · zero denominator`);
    } else {
      setResult('payback-result', `${numberFormat.format(payback)} <span>months</span>`);
      text('payback-caption', `Monthly gross profit: ${money(grossProfit)}`);
    }
    if (ltv === null || !Number.isFinite(ltv)) setResult('ltv-result', 'Unavailable', true);
    else setResult('ltv-result', money(ltv, Math.abs(ltv) >= 1000));
    if (ratio === null || !Number.isFinite(ratio)) setResult('ratio-result', 'Unavailable', true);
    else setResult('ratio-result', `${numberFormat.format(ratio)}<span class="ratio-x">×</span>`);

    text('formula-gp', `${money(arpa)} × ${percentFormat.format(marginPct)}% = ${money(grossProfit)}`);
    text('formula-payback', payback === null ? `${money(cac)} ÷ ${money(grossProfit)} = unavailable (zero denominator)` : `${money(cac)} ÷ ${money(grossProfit)} = ${numberFormat.format(payback)} mo`);
    text('formula-ltv', ltv === null ? `${money(grossProfit)} ÷ ${percentFormat.format(churnPct)}% = unavailable (zero denominator)` : `${money(grossProfit)} ÷ ${percentFormat.format(churnPct)}% = ${money(ltv)}`);
    text('formula-ratio', ratio === null ? `${ltv === null ? 'Unavailable' : money(ltv)} ÷ ${money(cac)} = unavailable (zero denominator)` : `${money(ltv)} ÷ ${money(cac)} = ${numberFormat.format(ratio)}×`);
    updateChart(grossProfit, cac, payback);
  }

  function updateChart(grossProfit, cac, payback) {
    const left = 44, right = 420, top = 22, bottom = 117;
    const width = right - left, height = bottom - top, months = 12;
    const maxValue = Math.max(grossProfit * months, cac, 1) * 1.16;
    const yFor = (value) => bottom - (Math.max(0, Math.min(value, maxValue)) / maxValue) * height;
    const thresholdY = yFor(cac);
    byId('cac-line').setAttribute('y1', String(thresholdY));
    byId('cac-line').setAttribute('y2', String(thresholdY));
    byId('cac-line-label').setAttribute('y', String(Math.max(top + 9, thresholdY - 6)));
    text('cac-line-label', `CAC · ${money(cac)}`);
    const points = Array.from({ length: months + 1 }, (_, month) => `${left + width * (month / months)},${yFor(grossProfit * month)}`);
    byId('profit-path').setAttribute('d', `M${points.join(' L')}`);
    const dot = byId('crossing-dot'), guide = byId('crossing-guide'), crossLabel = byId('crossing-label');
    if (payback !== null && Number.isFinite(payback) && payback <= months && grossProfit > 0) {
      const x = left + width * Math.max(0, payback / months);
      dot.setAttribute('cx', String(x)); dot.setAttribute('cy', String(thresholdY)); dot.setAttribute('visibility', 'visible');
      guide.setAttribute('x1', String(x)); guide.setAttribute('x2', String(x)); guide.setAttribute('y1', String(thresholdY)); guide.setAttribute('visibility', 'visible');
      crossLabel.setAttribute('x', String(x)); crossLabel.setAttribute('visibility', 'visible');
      text('crossing-label', `${numberFormat.format(payback)} mo`);
      text('chart-summary', `At ${money(grossProfit)} monthly gross profit, the model reaches ${money(cac)} of CAC in ${numberFormat.format(payback)} months.`);
    } else {
      dot.setAttribute('visibility', 'hidden'); guide.setAttribute('visibility', 'hidden'); crossLabel.setAttribute('visibility', 'hidden');
      if (payback === null) text('chart-summary', `Monthly gross profit is ${money(grossProfit)}; payback is unavailable because its denominator is zero.`);
      else text('chart-summary', `Payback is ${numberFormat.format(payback)} months, beyond the chart’s 12-month display window. The line shows cumulative gross profit.`);
    }
    text('chart-desc', byId('chart-summary').textContent);
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  resetButton.addEventListener('click', () => {
    fields.forEach((id) => { byId(id).value = String(defaults[id]); });
    update();
    byId('arpa').focus();
  });
  update();
})();
