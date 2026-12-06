(() => {
  'use strict';

  const EXAMPLE = { price: 48, variableCost: 19, fixedCost: 14500, volume: 620, targetProfit: 12000 };
  const ids = {
    price: 'price', variableCost: 'variable-cost', fixedCost: 'fixed-cost',
    volume: 'volume', targetProfit: 'target-profit'
  };
  const fields = Object.fromEntries(Object.entries(ids).map(([key, id]) => [key, document.getElementById(id)]));
  const out = {
    contribution: document.getElementById('contribution-result'),
    contributionContext: document.getElementById('contribution-context'),
    margin: document.getElementById('margin-result'),
    breakEven: document.getElementById('breakeven-result'),
    operating: document.getElementById('operating-result'),
    target: document.getElementById('target-result'),
    status: document.getElementById('result-status'),
    chartGrid: document.getElementById('chart-grid'),
    chartLines: document.getElementById('chart-lines'),
    chartMarkers: document.getElementById('chart-markers'),
    chartLabels: document.getElementById('chart-labels'),
    chartDesc: document.getElementById('chart-svg-desc'),
    chartSummary: document.getElementById('chart-summary')
  };
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

  function readNumber(input) {
    if (input.value.trim() === '') return { valid: false, reason: 'blank' };
    const value = input.valueAsNumber;
    if (!Number.isFinite(value)) return { valid: false, reason: 'invalid' };
    return { valid: true, value };
  }

  function fmtMoney(value) {
    return Number.isFinite(value) ? money.format(value) : 'Unavailable';
  }

  function putUnavailable(node, explanation) {
    node.textContent = 'Unavailable';
    if (explanation) node.setAttribute('aria-label', `Unavailable. ${explanation}`);
    else node.removeAttribute('aria-label');
  }

  function setValue(node, value, formatted) {
    if (!Number.isFinite(value)) {
      putUnavailable(node, 'The calculation is outside the supported numeric range.');
      return false;
    }
    node.textContent = formatted;
    node.removeAttribute('aria-label');
    return true;
  }

  function svg(tag, attributes = {}, text = '') {
    const element = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
    if (text) element.textContent = text;
    return element;
  }

  function shortMoney(value) {
    const abs = Math.abs(value);
    if (abs >= 1e9) return `${value < 0 ? '−' : ''}$${decimal.format(abs / 1e9)}B`;
    if (abs >= 1e6) return `${value < 0 ? '−' : ''}$${decimal.format(abs / 1e6)}M`;
    if (abs >= 1000) return `${value < 0 ? '−' : ''}$${decimal.format(abs / 1000)}k`;
    return `${value < 0 ? '−' : ''}$${decimal.format(abs)}`;
  }

  function drawUnavailableChart(message) {
    out.chartGrid.replaceChildren();
    out.chartLines.replaceChildren();
    out.chartMarkers.replaceChildren();
    out.chartLabels.replaceChildren(svg('text', { x: 380, y: 145, 'text-anchor': 'middle', class: 'chart-empty' }, message));
    out.chartDesc.textContent = message;
    out.chartSummary.textContent = message;
  }

  function drawChart(price, variableCost, fixedCost, volume, contribution, breakEven) {
    if (![price, variableCost, fixedCost, volume].every(Number.isFinite) || price <= 0 || variableCost < 0 || fixedCost < 0) {
      drawUnavailableChart('Chart unavailable: enter a positive selling price and non-negative unit and fixed costs.');
      return;
    }
    const maxUnits = Math.max(10, volume * 1.3, (contribution > 0 && Number.isFinite(breakEven) ? breakEven * 1.3 : 0));
    const revenueMax = price * maxUnits;
    const costMax = fixedCost + variableCost * maxUnits;
    const maxY = Math.max(1, revenueMax, costMax);
    if (![maxUnits, maxY].every(Number.isFinite) || maxUnits <= 0) {
      drawUnavailableChart('Chart unavailable: values exceed the supported display range.');
      return;
    }

    const width = 760, height = 300;
    const left = 72, right = 28, top = 18, bottom = 42;
    const plotW = width - left - right, plotH = height - top - bottom;
    const x = units => left + (units / maxUnits) * plotW;
    const y = amount => top + plotH - (amount / maxY) * plotH;
    const pointRevenue = units => price * units;
    const pointCost = units => fixedCost + variableCost * units;
    const grid = [], lines = [], markers = [], labels = [];
    const tickCount = 4;

    for (let i = 0; i <= tickCount; i += 1) {
      const fraction = i / tickCount;
      const yy = top + fraction * plotH;
      const value = maxY * (1 - fraction);
      grid.push(svg('line', { x1: left, y1: yy, x2: width - right, y2: yy, class: i === tickCount ? 'chart-axis-line' : 'chart-grid-line' }));
      labels.push(svg('text', { x: left - 9, y: yy + 4, 'text-anchor': 'end', class: 'chart-svg-text' }, shortMoney(value)));
    }
    grid.push(svg('line', { x1: left, y1: top, x2: left, y2: top + plotH, class: 'chart-axis-line' }));
    const xTicks = [0, maxUnits / 2, maxUnits];
    xTicks.forEach((units, index) => {
      const xx = x(units);
      grid.push(svg('line', { x1: xx, y1: top + plotH, x2: xx, y2: top + plotH + 4, class: 'chart-axis-line' }));
      labels.push(svg('text', { x: xx, y: top + plotH + 20, 'text-anchor': index === 0 ? 'start' : index === 2 ? 'end' : 'middle', class: 'chart-svg-text' }, `${decimal.format(units)} units`));
    });

    lines.push(svg('path', { d: `M ${x(0)} ${y(0)} L ${x(maxUnits)} ${y(pointRevenue(maxUnits))}`, class: 'chart-line-revenue' }));
    lines.push(svg('path', { d: `M ${x(0)} ${y(pointCost(0))} L ${x(maxUnits)} ${y(pointCost(maxUnits))}`, class: 'chart-line-cost' }));

    if (contribution > 0 && Number.isFinite(breakEven) && breakEven <= maxUnits) {
      const crossX = x(breakEven), crossY = y(price * breakEven);
      markers.push(svg('line', { x1: crossX, y1: crossY, x2: crossX, y2: top + plotH, class: 'chart-break-even' }));
      markers.push(svg('circle', { cx: crossX, cy: crossY, r: 5, class: 'chart-dot-break' }));
      const anchor = crossX > width * .72 ? 'end' : 'start';
      const labelX = crossX > width * .72 ? crossX - 9 : crossX + 9;
      labels.push(svg('text', { x: labelX, y: Math.max(top + 12, crossY - 10), 'text-anchor': anchor, class: 'chart-svg-strong' }, `Break-even · ${whole.format(breakEven)}`));
    }

    if (volume >= 0 && volume <= maxUnits) {
      const plannedX = x(volume);
      markers.push(svg('circle', { cx: plannedX, cy: y(pointRevenue(volume)), r: 4, class: 'chart-dot-revenue' }));
      markers.push(svg('circle', { cx: plannedX, cy: y(pointCost(volume)), r: 4, class: 'chart-dot-cost' }));
    }
    out.chartGrid.replaceChildren(...grid);
    out.chartLines.replaceChildren(...lines);
    out.chartMarkers.replaceChildren(...markers);
    out.chartLabels.replaceChildren(...labels);

    const hasBreakEven = contribution > 0 && Number.isFinite(breakEven);
    const summary = hasBreakEven
      ? `At ${whole.format(breakEven)} units, revenue and total cost meet at ${fmtMoney(price * breakEven)}. At planned volume ${decimal.format(volume)} units, revenue is ${fmtMoney(price * volume)} and total cost is ${fmtMoney(fixedCost + variableCost * volume)}.`
      : `Revenue and total cost are shown for the illustrative volume range. Break-even is unavailable because contribution per unit is zero or negative.`;
    out.chartDesc.textContent = summary;
    out.chartSummary.textContent = summary;
  }

  function calculate() {
    const values = Object.fromEntries(Object.entries(fields).map(([key, input]) => [key, readNumber(input)]));
    const warnings = [];
    const allProvided = Object.values(values).every(item => item.valid);
    const fixedCost = values.fixedCost.valid ? values.fixedCost.value : NaN;
    const price = values.price.valid ? values.price.value : NaN;
    const variableCost = values.variableCost.valid ? values.variableCost.value : NaN;
    const volume = values.volume.valid ? values.volume.value : NaN;
    const targetProfit = values.targetProfit.valid ? values.targetProfit.value : NaN;
    const contribution = price - variableCost;
    const contributionValid = values.price.valid && values.variableCost.valid && variableCost >= 0 && Number.isFinite(contribution);
    const positiveContribution = contributionValid && contribution > 0;
    const validFixedCost = values.fixedCost.valid && fixedCost >= 0;
    const validVolume = values.volume.valid && volume > 0;

    if (!values.price.valid) warnings.push(values.price.reason === 'blank' ? 'Enter a selling price.' : 'Selling price is not a valid finite number.');
    else if (price <= 0) warnings.push('Selling price must be positive for a contribution margin percentage.');
    if (!values.variableCost.valid) warnings.push('Enter a valid variable cost per unit.');
    else if (variableCost < 0) warnings.push('Variable cost cannot be negative in this model.');
    if (!values.fixedCost.valid) warnings.push('Enter valid fixed costs.');
    else if (fixedCost < 0) warnings.push('Fixed costs cannot be negative in this model.');
    if (!values.volume.valid) warnings.push('Enter a valid planned volume.');
    else if (volume <= 0) warnings.push('Planned volume must be positive for a target price.');
    if (!values.targetProfit.valid) warnings.push('Enter a valid target operating profit.');

    if (contributionValid) setValue(out.contribution, contribution, fmtMoney(contribution));
    else putUnavailable(out.contribution, 'Enter finite price and variable cost values.');
    if (contributionValid && values.price.valid && price > 0) {
      setValue(out.margin, contribution / price * 100, `${percent.format(contribution / price * 100)}%`);
    } else {
      putUnavailable(out.margin, 'A positive selling price and valid variable cost are required.');
    }
    if (positiveContribution && validFixedCost) {
      const breakEven = Math.ceil(fixedCost / contribution);
      setValue(out.breakEven, breakEven, `${whole.format(breakEven)} units`);
    } else {
      putUnavailable(out.breakEven, 'Break-even units require non-negative fixed costs and positive contribution per unit.');
    }

    let operatingProfit = NaN;
    if (contributionValid && validFixedCost && values.volume.valid && volume >= 0) {
      operatingProfit = volume * contribution - fixedCost;
      setValue(out.operating, operatingProfit, fmtMoney(operatingProfit));
    } else {
      putUnavailable(out.operating, 'A finite price, variable cost, volume, and non-negative fixed cost are required.');
    }

    if (values.variableCost.valid && variableCost >= 0 && validFixedCost && validVolume && values.targetProfit.valid) {
      const requiredPrice = variableCost + (fixedCost + targetProfit) / volume;
      setValue(out.target, requiredPrice, `${fmtMoney(requiredPrice)} / unit`);
    } else {
      putUnavailable(out.target, 'A positive planned volume and valid cost and target values are required.');
    }

    out.contributionContext.textContent = contributionValid ? 'Price less variable cost per unit' : 'Enter valid price and variable cost';
    out.status.classList.toggle('warning', warnings.length > 0);
    out.status.textContent = warnings.length ? warnings.join(' ') : 'Illustrative model ready. Results are not forecasts.';

    const breakEvenValue = positiveContribution && validFixedCost ? fixedCost / contribution : NaN;
    if (!allProvided && (!values.price.valid || !values.variableCost.valid || !validFixedCost || !values.volume.valid)) {
      const chartPrice = values.price.valid ? price : NaN;
      drawChart(chartPrice, variableCost, fixedCost, volume, contribution, breakEvenValue);
    } else {
      drawChart(price, variableCost, fixedCost, volume, contribution, breakEvenValue);
    }
  }

  Object.values(fields).forEach(input => {
    input.addEventListener('input', calculate);
    input.addEventListener('change', calculate);
  });
  document.getElementById('reset-button').addEventListener('click', () => {
    for (const [key, input] of Object.entries(fields)) input.value = String(EXAMPLE[key]);
    calculate();
    fields.price.focus();
  });

  calculate();
})();
