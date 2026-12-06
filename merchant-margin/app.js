'use strict';

(() => {
  const EXAMPLE = {
    gmv: 48000,
    averageTicket: 80,
    refundRate: 4.5,
    processorRate: 2.9,
    fixedFee: 0.30,
    chargebackRate: 0.6,
    otherRate: 8,
    fixedCosts: 12500
  };

  const fields = [
    { id: 'gmv', label: 'Gross merchandise value' },
    { id: 'averageTicket', label: 'Average ticket' },
    { id: 'refundRate', label: 'Refund rate' },
    { id: 'processorRate', label: 'Processor rate' },
    { id: 'fixedFee', label: 'Fixed processor fee' },
    { id: 'chargebackRate', label: 'Chargeback-loss rate' },
    { id: 'otherRate', label: 'Other variable costs' },
    { id: 'fixedCosts', label: 'Fixed period costs' }
  ];
  const outputIds = [
    'operatingContribution', 'operatingMargin', 'netContribution', 'processingCost',
    'processorTakeRate', 'contributionMargin', 'transactions', 'ticketMetric',
    'refundAmount', 'fixedCostsMetric', 'detailGmv', 'detailRefunds',
    'detailProcessing', 'detailChargebacks', 'detailOtherCosts', 'detailNet',
    'detailFixed', 'detailOperating'
  ];
  const currency = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2
  });
  const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const $ = (id) => document.getElementById(id);

  function money(value) {
    if (!Number.isFinite(value)) return '—';
    return currency.format(value);
  }

  function percentText(value) {
    if (!Number.isFinite(value)) return '—';
    return `${percent.format(value)}%`;
  }

  function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  function clearResults(message) {
    outputIds.forEach((id) => setText(id, '—'));
    $('chartRows').replaceChildren();
    $('chartSummary').textContent = message;
    $('chartTextAlternative').textContent = message;
    $('flowChart').setAttribute('aria-label', message);
    $('flowChartDesc').textContent = message;
  }

  function readInputs() {
    const values = {};
    const errors = [];

    fields.forEach((field) => {
      const input = $(field.id);
      const wrapper = input.closest('.field');
      const errorElement = $(`${field.id}Error`);
      const value = input.value.trim() === '' ? NaN : input.valueAsNumber;
      let error = '';

      if (!Number.isFinite(value)) {
        error = input.value.trim() === '' ? 'Enter a value.' : 'Enter a finite number.';
      } else if (value < 0) {
        error = 'Use zero or a positive value.';
      } else if (field.id === 'averageTicket' && value === 0) {
        error = 'Average ticket must be greater than zero to estimate transactions.';
      } else if (field.id === 'refundRate' && value > 100) {
        error = 'Refund rate must be between 0% and 100%.';
      }

      input.setAttribute('aria-invalid', error ? 'true' : 'false');
      wrapper.classList.toggle('invalid', Boolean(error));
      errorElement.textContent = error;
      if (error) errors.push(`${field.label}: ${error}`);
      values[field.id] = value;
    });
    return { values, errors };
  }

  function updateChart(rows, gmv) {
    const group = $('chartRows');
    group.replaceChildren();

    const max = Math.max(1, ...rows.map((row) => Math.abs(row.value)));
    const ns = 'http://www.w3.org/2000/svg';
    const zeroX = 348;
    const maxBarWidth = 126;
    const chartRows = rows.map((row, index) => {
      const y = 22 + index * 29;
      const width = Math.max(0, Math.abs(row.value) / max * maxBarWidth);
      const isCost = row.kind === 'cost';
      const isNegativeContribution = row.kind === 'contribution' && row.value < 0;
      const bar = document.createElementNS(ns, 'rect');
      bar.setAttribute('y', String(y - 8));
      bar.setAttribute('height', '10');
      bar.setAttribute('rx', '2');
      bar.setAttribute('width', String(width));
      bar.setAttribute('class', isCost ? 'chart-bar-cost' : (isNegativeContribution ? 'chart-bar-negative' : 'chart-bar-positive'));
      bar.setAttribute('x', String(isCost || isNegativeContribution ? zeroX - width : zeroX));
      bar.setAttribute('aria-hidden', 'true');
      group.appendChild(bar);

      const label = document.createElementNS(ns, 'text');
      label.setAttribute('class', 'chart-row-label');
      label.setAttribute('x', '8');
      label.setAttribute('y', String(y));
      label.textContent = row.label;
      group.appendChild(label);

      const amount = document.createElementNS(ns, 'text');
      amount.setAttribute('class', 'chart-value-label');
      amount.setAttribute('y', String(y));
      const valueX = isCost || isNegativeContribution ? zeroX - width - 7 : zeroX + width + 7;
      amount.setAttribute('x', String(valueX));
      amount.setAttribute('text-anchor', isCost || isNegativeContribution ? 'end' : 'start');
      amount.textContent = money(row.value);
      group.appendChild(amount);
      return `${row.label}: ${money(row.value)}${isCost ? ' cost outflow' : ''}`;
    });

    const alternative = `Illustrative period chart. ${chartRows.join('; ')}. Cost bars extend left of zero; contribution bars extend right when positive and left when negative. GMV is ${money(gmv)}.`;
    $('chartSummary').textContent = `Cost outflows extend left of zero; contribution extends right when positive. Largest absolute amount sets the scale. GMV: ${money(gmv)}.`;
    $('chartTextAlternative').textContent = alternative;
    $('flowChart').setAttribute('aria-label', alternative);
    $('flowChartDesc').textContent = alternative;
  }

  function render() {
    const { values, errors } = readInputs();
    if (errors.length) {
      $('validationMessage').textContent = errors.join(' ');
      clearResults('Results and chart are unavailable until all assumptions are valid.');
      return;
    }

    const {
      gmv, averageTicket, refundRate, processorRate, fixedFee,
      chargebackRate, otherRate, fixedCosts
    } = values;
    const transactions = gmv / averageTicket;
    const refunds = gmv * (refundRate / 100);
    const processing = gmv * (processorRate / 100) + transactions * fixedFee;
    const chargebacks = gmv * (chargebackRate / 100);
    const otherCosts = gmv * (otherRate / 100);
    const netContribution = gmv - refunds - processing - chargebacks - otherCosts;
    const operatingContribution = netContribution - fixedCosts;
    const computed = [transactions, refunds, processing, chargebacks, otherCosts, netContribution, operatingContribution];

    if (computed.some((value) => !Number.isFinite(value))) {
      $('validationMessage').textContent = 'Calculated values exceed the finite numeric range. Reduce one or more inputs.';
      clearResults('Results are unavailable because the calculated amounts exceed the supported numeric range.');
      return;
    }

    $('validationMessage').textContent = '';
    setText('operatingContribution', money(operatingContribution));
    setText('operatingMargin', gmv > 0 ? percentText(operatingContribution / gmv * 100) : '—');
    setText('netContribution', money(netContribution));
    setText('processingCost', money(processing));
    setText('processorTakeRate', gmv > 0 ? percentText(processing / gmv * 100) : '—');
    setText('contributionMargin', gmv > 0 ? percentText(netContribution / gmv * 100) : '—');
    setText('transactions', number.format(transactions));
    setText('ticketMetric', money(averageTicket));
    setText('refundAmount', money(refunds));
    setText('fixedCostsMetric', money(fixedCosts));

    setText('detailGmv', money(gmv));
    setText('detailRefunds', money(refunds));
    setText('detailProcessing', money(processing));
    setText('detailChargebacks', money(chargebacks));
    setText('detailOtherCosts', money(otherCosts));
    setText('detailNet', money(netContribution));
    setText('detailFixed', money(fixedCosts));
    setText('detailOperating', money(operatingContribution));

    updateChart([
      { label: 'Refunds', value: -refunds, kind: 'cost' },
      { label: 'Processing fees', value: -processing, kind: 'cost' },
      { label: 'Chargeback loss', value: -chargebacks, kind: 'cost' },
      { label: 'Other variable costs', value: -otherCosts, kind: 'cost' },
      { label: 'Net contribution', value: netContribution, kind: 'contribution' },
      { label: 'Fixed period costs', value: -fixedCosts, kind: 'cost' },
      { label: 'Operating contribution', value: operatingContribution, kind: 'contribution' }
    ], gmv);
  }

  fields.forEach(({ id }) => {
    $(id).addEventListener('input', render);
    $(id).addEventListener('change', render);
  });

  $('resetButton').addEventListener('click', () => {
    Object.entries(EXAMPLE).forEach(([id, value]) => { $(id).value = String(value); });
    render();
    $('gmv').focus();
  });

  render();
})();
