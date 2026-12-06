(() => {
  'use strict';

  const defaults = {
    'face-value': '50000',
    'advance-rate': '85',
    'discount-rate': '3',
    'fixed-fee': '250',
    'days-outstanding': '45',
    apr: '12'
  };
  const fields = [
    { id: 'face-value', errorId: 'face-error', label: 'Invoice face value', min: 0.01, max: 1_000_000_000_000, minText: 'Enter an invoice value greater than $0.', maxText: 'Maximum invoice value is $1 trillion.' },
    { id: 'advance-rate', errorId: 'advance-error', label: 'Advance rate', min: 0, max: 100, minText: 'Advance rate cannot be below 0%.', maxText: 'Advance rate cannot exceed 100%.' },
    { id: 'discount-rate', errorId: 'discount-error', label: 'Factoring discount', min: 0, max: 100, minText: 'Discount rate cannot be below 0%.', maxText: 'Discount rate cannot exceed 100%.' },
    { id: 'fixed-fee', errorId: 'fixed-error', label: 'Other fixed fee', min: 0, max: 1_000_000_000_000, minText: 'Fixed fee cannot be negative.', maxText: 'Maximum fixed fee is $1 trillion.' },
    { id: 'days-outstanding', errorId: 'days-error', min: 1, max: 3650, integer: true, label: 'Days outstanding', minText: 'Enter at least 1 day.', maxText: 'Maximum period is 3,650 days.', integerText: 'Enter a whole number of days.' },
    { id: 'apr', errorId: 'apr-error', label: 'Alternative credit-line APR', min: 0, max: 1000, minText: 'APR cannot be negative.', maxText: 'Maximum APR is 1,000%.' }
  ];
  const $ = (id) => document.getElementById(id);
  const form = $('calculator-form');
  const status = $('result-status');
  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (value) => Number.isFinite(value) ? currency.format(value) : 'Unavailable';

  function clearResults(message) {
    const unavailableIds = [
      'factor-cost', 'annualized-cost', 'loc-cost', 'period-days', 'display-apr',
      'difference-value', 'difference-caption', 'chart-factor-value', 'chart-loc-value',
      'alt-factor-value', 'alt-loc-value', 'advance-cash', 'fee-detail', 'net-cash',
      'reserve-cash'
    ];
    unavailableIds.forEach((id) => { $(id).textContent = 'Unavailable'; });
    $('factor-bar').style.width = '0%';
    $('loc-bar').style.width = '0%';
    $('cost-chart').setAttribute('aria-label', 'Cost comparison chart unavailable until inputs are valid.');
    $('difference-row').classList.add('unavailable');
    status.textContent = message;
    status.classList.add('error');
  }

  function validate() {
    let valid = true;
    const values = {};
    for (const field of fields) {
      const input = $(field.id);
      const error = $(field.errorId);
      const raw = input.value.trim();
      const value = raw === '' ? NaN : Number(raw);
      let message = '';
      if (raw === '' || !Number.isFinite(value)) message = 'Enter a finite number.';
      else if (value < field.min) message = field.minText;
      else if (value > field.max) message = field.maxText;
      else if (field.integer && !Number.isInteger(value)) message = field.integerText;
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      error.textContent = message;
      if (message) valid = false;
      else values[field.id] = value;
    }
    return { valid, values };
  }

  function update() {
    const { valid, values } = validate();
    if (!valid) {
      clearResults('Check the highlighted inputs. Dependent estimates are unavailable until all entries are valid.');
      return;
    }
    const face = values['face-value'];
    const advance = face * values['advance-rate'] / 100;
    const fee = face * values['discount-rate'] / 100 + values['fixed-fee'];
    const net = advance - fee;
    const reserve = face - advance;
    const days = values['days-outstanding'];
    const apr = values.apr / 100;
    const locInterest = advance * apr * days / 365;
    const annualized = net > 0 ? fee / net * 365 / days * 100 : NaN;
    const factorAvailable = net > 0;

    $('factor-cost').textContent = money(fee);
    $('annualized-cost').textContent = factorAvailable && Number.isFinite(annualized) ? `${percent.format(annualized)}%` : 'Unavailable';
    $('loc-cost').textContent = money(locInterest);
    $('period-days').textContent = String(days);
    $('display-apr').textContent = `${percent.format(values.apr)}%`;
    $('advance-cash').textContent = money(advance);
    $('fee-detail').textContent = `−${money(fee)}`;
    $('net-cash').textContent = factorAvailable ? money(net) : 'Unavailable';
    $('reserve-cash').textContent = money(reserve);

    if (factorAvailable) {
      const difference = fee - locInterest;
      $('difference-value').textContent = money(Math.abs(difference));
      $('difference-caption').textContent = difference > 0
        ? 'Factoring fee exceeds estimated line interest'
        : difference < 0
          ? 'Estimated line interest exceeds factoring fee'
          : 'The modeled costs are equal';
      $('difference-row').classList.remove('unavailable');
    } else {
      $('difference-value').textContent = 'Unavailable';
      $('difference-caption').textContent = 'Net funded cash must be positive to compare costs';
      $('difference-row').classList.add('unavailable');
    }

    $('chart-factor-value').textContent = factorAvailable ? money(fee) : 'Unavailable';
    $('chart-loc-value').textContent = money(locInterest);
    $('alt-factor-value').textContent = factorAvailable ? money(fee) : 'Unavailable';
    $('alt-loc-value').textContent = money(locInterest);
    const maxCost = Math.max(factorAvailable ? fee : 0, locInterest);
    const factorWidth = factorAvailable && maxCost > 0 ? fee / maxCost * 100 : 0;
    const locWidth = maxCost > 0 ? locInterest / maxCost * 100 : 0;
    $('factor-bar').style.width = `${factorWidth}%`;
    $('loc-bar').style.width = `${locWidth}%`;
    $('cost-chart').setAttribute('aria-label', `Cost comparison chart over ${days} days. Factoring fee ${factorAvailable ? money(fee) : 'unavailable because net funded cash is not positive'}; credit-line interest ${money(locInterest)}. Bars scale to the larger available cost.`);

    const factorText = factorAvailable ? money(fee) : 'Unavailable (net funded cash must be positive)';
    status.textContent = `Illustrative estimates for ${days} days. Factoring fee: ${factorText}; credit-line interest: ${money(locInterest)}.`;
    status.classList.remove('error');
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (event) => event.preventDefault());
  $('reset-button').addEventListener('click', () => {
    for (const [id, value] of Object.entries(defaults)) $(id).value = value;
    update();
    $('face-value').focus();
  });
  update();
})();
