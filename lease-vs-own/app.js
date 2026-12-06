(() => {
  'use strict';

  const fields = [
    { id: 'purchase-price', errorId: 'purchase-error', label: 'Purchase price', kind: 'money' },
    { id: 'residual-value', errorId: 'residual-error', label: 'Residual resale value', kind: 'money' },
    { id: 'own-maintenance', errorId: 'own-maintenance-error', label: 'Annual ownership maintenance', kind: 'money' },
    { id: 'lease-payment', errorId: 'lease-payment-error', label: 'Annual lease payment', kind: 'money' },
    { id: 'lease-maintenance', errorId: 'lease-maintenance-error', label: 'Annual lease maintenance', kind: 'money' },
    { id: 'upfront-fee', errorId: 'upfront-error', label: 'Upfront lease fee', kind: 'money' },
    { id: 'discount-rate', errorId: 'discount-error', label: 'Annual discount rate', kind: 'rate' },
    { id: 'term-years', errorId: 'term-error', label: 'Term', kind: 'term' }
  ];
  const examples = {
    'purchase-price': '48000',
    'residual-value': '18000',
    'own-maintenance': '2000',
    'lease-payment': '13200',
    'lease-maintenance': '500',
    'upfront-fee': '2000',
    'discount-rate': '5',
    'term-years': '5'
  };
  const form = document.getElementById('assumptions-form');
  const resultContent = document.getElementById('result-content');
  const unavailableState = document.getElementById('unavailable-state');
  const money = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2
  });
  const compactMoney = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1
  });

  function formatMoney(value) {
    return money.format(value);
  }

  function readInputs() {
    const values = {};
    const errors = [];
    fields.forEach((field) => {
      const input = document.getElementById(field.id);
      const errorNode = document.getElementById(field.errorId);
      const raw = input.value.trim();
      let error = '';
      let value = Number(raw);

      if (raw === '' || !Number.isFinite(value)) {
        error = 'Enter a finite number.';
      } else if (field.kind === 'term' && (!Number.isInteger(value) || value < 1 || value > 15)) {
        error = 'Use a whole number from 1 to 15.';
      } else if (field.kind !== 'term' && value < 0) {
        error = 'Enter zero or a positive number.';
      }

      input.setAttribute('aria-invalid', error ? 'true' : 'false');
      if (errorNode) errorNode.textContent = error;
      if (error) errors.push(`${field.label}: ${error}`);
      values[field.id] = value;
    });
    return { values, errors };
  }

  function presentUnavailable(errors, calculationFailed) {
    resultContent.hidden = true;
    unavailableState.hidden = false;
    const message = document.getElementById('unavailable-message');
    if (calculationFailed) {
      message.textContent = 'These inputs produce a value outside the calculator’s supported numeric range. Try smaller finite amounts or a less extreme discount rate.';
    } else {
      message.textContent = `${errors[0]} Correct the highlighted input${errors.length === 1 ? '' : 's'} to see the comparison.`;
    }
  }

  function setBar(rectId, value, zeroX, maxMagnitude) {
    const rect = document.getElementById(rectId);
    const endpoint = 104 + (value - chartMinimum) / (chartMaximum - chartMinimum || 1) * 304;
    const width = Math.abs(endpoint - zeroX);
    rect.setAttribute('x', String(Math.min(endpoint, zeroX)));
    rect.setAttribute('width', String(width));
  }

  let chartMinimum = 0;
  let chartMaximum = 1;
  function updateChart(leaseCost, ownCost) {
    chartMinimum = Math.min(0, leaseCost, ownCost);
    chartMaximum = Math.max(0, leaseCost, ownCost);
    if (chartMinimum === chartMaximum) chartMaximum = 1;
    const zeroX = 104 + (0 - chartMinimum) / (chartMaximum - chartMinimum) * 304;
    const maxMagnitude = Math.max(Math.abs(chartMinimum), Math.abs(chartMaximum));
    const axis = document.querySelector('.chart-axis');
    axis.setAttribute('x1', String(zeroX));
    axis.setAttribute('x2', String(zeroX));
    setBar('lease-bar', leaseCost, zeroX, maxMagnitude);
    setBar('own-bar', ownCost, zeroX, maxMagnitude);
    document.getElementById('lease-chart-value').textContent = compactMoney.format(leaseCost);
    document.getElementById('own-chart-value').textContent = compactMoney.format(ownCost);
    document.getElementById('chart-minimum').textContent = compactMoney.format(chartMinimum);
    document.getElementById('chart-maximum').textContent = compactMoney.format(chartMaximum);
    document.getElementById('chart-minimum').setAttribute('x', '104');
    document.getElementById('chart-maximum').setAttribute('x', '408');
    document.getElementById('chart-maximum').setAttribute('text-anchor', 'end');
    document.getElementById('chart-description').textContent = `Lease present-value cost: ${formatMoney(leaseCost)}. Own present-value cost: ${formatMoney(ownCost)}. The horizontal scale runs from ${formatMoney(chartMinimum)} to ${formatMoney(chartMaximum)}; the vertical line marks zero.`;
    document.getElementById('chart-text').textContent = `Lease: ${formatMoney(leaseCost)} present value. Own: ${formatMoney(ownCost)} present value. The chart scale includes zero and expands to include negative values if the modeled resale credit exceeds modeled ownership costs.`;
  }

  function calculate() {
    const { values, errors } = readInputs();
    if (errors.length) {
      presentUnavailable(errors, false);
      return;
    }

    const term = values['term-years'];
    const rate = values['discount-rate'] / 100;
    let leaseCost = values['upfront-fee'];
    let ownCost = values['purchase-price'];
    for (let year = 1; year <= term; year += 1) {
      const factor = rate === 0 ? 1 : Math.pow(1 + rate, -year);
      leaseCost += (values['lease-payment'] + values['lease-maintenance']) * factor;
      ownCost += values['own-maintenance'] * factor;
      if (year === term) ownCost -= values['residual-value'] * factor;
    }
    if (!Number.isFinite(leaseCost) || !Number.isFinite(ownCost)) {
      presentUnavailable([], true);
      return;
    }
    const exactDifference = ownCost - leaseCost;
    const possibleMinimum = Math.min(0, leaseCost, ownCost);
    const possibleMaximum = Math.max(0, leaseCost, ownCost);
    if (!Number.isFinite(exactDifference) || !Number.isFinite(possibleMaximum - possibleMinimum)) {
      presentUnavailable([], true);
      return;
    }

    resultContent.hidden = false;
    unavailableState.hidden = true;
    document.getElementById('lease-cost').textContent = formatMoney(leaseCost);
    document.getElementById('own-cost').textContent = formatMoney(ownCost);

    const verdictCard = document.getElementById('verdict-card');
    const icon = document.getElementById('verdict-icon');
    const label = document.getElementById('verdict-label');
    const title = document.getElementById('verdict-title');
    const detail = document.getElementById('verdict-detail');
    const difference = document.getElementById('difference-value');
    verdictCard.classList.remove('tie-state');

    if (exactDifference > 0.005) {
      label.textContent = 'Lower present value';
      title.textContent = 'Lease costs less';
      detail.textContent = 'Compared with owning, based on these inputs.';
      icon.textContent = '↘';
      difference.textContent = formatMoney(exactDifference);
    } else if (exactDifference < -0.005) {
      label.textContent = 'Lower present value';
      title.textContent = 'Owning costs less';
      detail.textContent = 'Compared with leasing, based on these inputs.';
      icon.textContent = '↘';
      difference.textContent = formatMoney(Math.abs(exactDifference));
    } else {
      label.textContent = 'Same to the nearest cent';
      title.textContent = 'A modeled tie';
      detail.textContent = 'The present-value costs round to the same amount.';
      icon.textContent = '=';
      difference.textContent = formatMoney(0);
      verdictCard.classList.add('tie-state');
    }
    updateChart(leaseCost, ownCost);
  }

  fields.forEach((field) => {
    document.getElementById(field.id).addEventListener('input', calculate);
    document.getElementById(field.id).addEventListener('change', calculate);
  });
  document.getElementById('reset-button').addEventListener('click', () => {
    Object.entries(examples).forEach(([id, value]) => {
      document.getElementById(id).value = value;
    });
    calculate();
    document.getElementById('purchase-price').focus();
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  calculate();
})();
