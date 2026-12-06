(() => {
  'use strict';

  const ids = [
    'ebitda', 'debt', 'cash', 'interest', 'maxLeverage', 'minCoverage',
    'incrementalRate', 'resetButton', 'validationMessage', 'capacityValue', 'capacityUnit',
    'capacityCaption', 'currentLeverage', 'leverageHeadroomText',
    'currentCoverage', 'interestHeadroomText', 'headroomChart', 'chartTitle',
    'chartDescription', 'leverageBar', 'interestBar', 'leverageBarValue',
    'interestBarValue', 'chartTextAlt'
  ];
  const el = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));
  const inputIds = ['ebitda', 'debt', 'cash', 'interest', 'maxLeverage', 'minCoverage', 'incrementalRate'];
  const inputEls = inputIds.map((id) => el[id]);
  const defaults = Object.fromEntries(inputIds.map((id) => [id, el[id].value]));
  const formatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const formatMoney = (value) => `$${formatter.format(value)}m`;
  const formatMultiple = (value) => `${formatter.format(value)}×`;

  function markUnavailable(message) {
    el.validationMessage.textContent = message;
    el.validationMessage.hidden = false;
    el.capacityValue.firstChild.nodeValue = 'Unavailable';
    el.capacityUnit.hidden = true;
    el.capacityCaption.textContent = 'Correct the highlighted inputs to calculate.';
    el.currentLeverage.textContent = '—';
    el.leverageHeadroomText.textContent = 'Unavailable';
    el.currentCoverage.textContent = '—';
    el.interestHeadroomText.textContent = 'Unavailable';
    el.leverageBar.setAttribute('width', '0');
    el.interestBar.setAttribute('width', '0');
    el.leverageBarValue.textContent = 'Unavailable';
    el.interestBarValue.textContent = 'Unavailable';
    el.leverageBarValue.setAttribute('x', '115');
    el.interestBarValue.setAttribute('x', '115');
    document.getElementById('capacityMarker').setAttribute('x1', '105');
    document.getElementById('capacityMarker').setAttribute('x2', '105');
    el.chartTitle.textContent = 'Debt capacity comparison unavailable';
    el.chartDescription.textContent = 'Correct the inputs to display leverage and interest-cap headroom.';
    el.chartTextAlt.textContent = 'Headroom chart unavailable until all inputs are valid.';
  }

  function validate() {
    const errors = [];
    const values = {};
    const constraints = {
      ebitda: { minimum: 0, strict: true, label: 'EBITDA must be greater than zero.' },
      debt: { minimum: 0, label: 'Total debt cannot be negative.' },
      cash: { minimum: 0, label: 'Unrestricted cash cannot be negative.' },
      interest: { minimum: 0, label: 'Annual cash interest cannot be negative.' },
      maxLeverage: { minimum: 0, strict: true, label: 'Maximum net leverage must be greater than zero.' },
      minCoverage: { minimum: 0, strict: true, label: 'Minimum interest coverage must be greater than zero.' },
      incrementalRate: { minimum: 0, strict: true, label: 'Incremental debt rate must be greater than 0%.' }
    };

    for (const id of inputIds) {
      const input = el[id];
      const value = input.value.trim() === '' ? NaN : Number(input.value);
      const rule = constraints[id];
      values[id] = value;
      const below = Number.isFinite(value) && (rule.strict ? value <= rule.minimum : value < rule.minimum);
      if (!Number.isFinite(value)) {
        errors.push(`${input.labels[0].textContent.trim().replace(/\s+[×$%m]+$/, '')} needs a finite number.`);
        input.setAttribute('aria-invalid', 'true');
      } else if (below) {
        errors.push(rule.label);
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.removeAttribute('aria-invalid');
      }
    }

    if (Number.isFinite(values.debt) && Number.isFinite(values.cash) && values.cash > values.debt) {
      errors.push('Unrestricted cash cannot exceed total debt.');
      el.cash.setAttribute('aria-invalid', 'true');
      el.debt.setAttribute('aria-invalid', 'true');
    }
    return { values, errors };
  }

  function calculate() {
    const { values: v, errors } = validate();
    if (errors.length) {
      markUnavailable(errors.join(' '));
      return;
    }

    const netDebt = Math.max(v.debt - v.cash, 0);
    const leverage = netDebt / v.ebitda;
    const coverage = v.interest === 0 ? null : v.ebitda / v.interest;
    const leverageHeadroom = Math.max(0, v.maxLeverage * v.ebitda - netDebt);
    const rate = v.incrementalRate / 100;
    const interestHeadroom = Math.max(0, (v.ebitda / v.minCoverage - v.interest) / rate);
    const capacity = Math.min(leverageHeadroom, interestHeadroom);
    const calculated = [netDebt, leverage, leverageHeadroom, interestHeadroom, capacity];
    if (calculated.some((value) => !Number.isFinite(value))) {
      markUnavailable('These inputs produce a value outside the calculator’s supported numeric range. Try smaller figures.');
      return;
    }

    el.validationMessage.hidden = true;
    el.validationMessage.textContent = '';
    el.capacityValue.firstChild.nodeValue = formatMoney(capacity).replace(/m$/, '');
    el.capacityUnit.hidden = false;
    el.capacityCaption.textContent = Math.abs(leverageHeadroom - interestHeadroom) < 1e-9
      ? 'Both covenant tests set the same headroom'
      : leverageHeadroom < interestHeadroom
        ? 'Limited by net leverage headroom'
        : 'Limited by interest-cap headroom';
    el.currentLeverage.textContent = formatMultiple(leverage);
    el.leverageHeadroomText.textContent = `${formatMoney(leverageHeadroom)} leverage headroom`;
    el.currentCoverage.textContent = coverage === null ? 'Undefined' : formatMultiple(coverage);
    el.interestHeadroomText.textContent = `${formatMoney(interestHeadroom)} interest-cap headroom`;

    const largestHeadroom = Math.max(leverageHeadroom, interestHeadroom);
    const chartWidth = 340;
    const scale = largestHeadroom > 0 ? chartWidth / largestHeadroom : 0;
    const leverageWidth = leverageHeadroom * scale;
    const interestWidth = interestHeadroom * scale;
    const capacityX = 105 + capacity * scale;
    el.leverageBar.setAttribute('width', String(leverageWidth));
    el.interestBar.setAttribute('width', String(interestWidth));
    el.leverageBarValue.textContent = formatMoney(leverageHeadroom);
    el.interestBarValue.textContent = formatMoney(interestHeadroom);
    el.leverageBarValue.setAttribute('x', String(Math.min(455, 112 + leverageWidth)));
    el.interestBarValue.setAttribute('x', String(Math.min(455, 112 + interestWidth)));
    document.getElementById('capacityMarker').setAttribute('x1', String(capacityX));
    document.getElementById('capacityMarker').setAttribute('x2', String(capacityX));

    const limiter = leverageHeadroom <= interestHeadroom ? 'leverage' : 'interest coverage';
    const capacityText = formatMoney(capacity);
    const leverageText = formatMoney(leverageHeadroom);
    const interestText = formatMoney(interestHeadroom);
    el.chartTitle.textContent = 'Debt capacity headroom comparison';
    el.chartDescription.textContent = `Illustrative leverage headroom is ${leverageText}; interest-cap headroom is ${interestText}. The lower amount, ${capacityText}, sets illustrative capacity.`;
    el.chartTextAlt.textContent = `Leverage headroom: ${leverageText}. Interest-cap headroom: ${interestText}. Illustrative capacity: ${capacityText}, limited by ${limiter}.`;
  }

  inputEls.forEach((input) => input.addEventListener('input', calculate));
  el.resetButton.addEventListener('click', () => {
    for (const id of inputIds) {
      el[id].value = defaults[id];
      el[id].removeAttribute('aria-invalid');
    }
    calculate();
    el.ebitda.focus();
  });

  calculate();
})();
