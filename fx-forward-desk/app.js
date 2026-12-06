(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const ids = ['base-code', 'quote-code', 'spot', 'base-rate', 'quote-rate', 'term', 'amount', 'future-spot', 'hedge-ratio'];
  const fields = Object.fromEntries(ids.map((id) => [id, $(id)]));
  const defaults = Object.fromEntries(ids.map((id) => [id, fields[id].value]));
  const validation = $('validation');
  const numberFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const cleanCode = (value) => value.trim().toUpperCase();
  const asNumber = (id) => {
    const value = fields[id].value.trim();
    if (value === '') return NaN;
    return Number(value);
  };
  const fmt = (value, digits = 4) => new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);
  const money = (value, code) => `${numberFormat.format(value)} ${code}`;
  const signed = (value, digits = 4) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${fmt(Math.abs(value), digits)}`;
  const pct = (value, digits = 2) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${fmt(Math.abs(value), digits)}%`;

  function showErrors(errors) {
    if (!errors.length) {
      validation.hidden = true;
      validation.replaceChildren();
      return;
    }
    const lead = document.createElement('strong');
    lead.textContent = 'Cannot calculate this scenario yet.';
    const list = document.createElement('ul');
    errors.forEach((message) => {
      const item = document.createElement('li');
      item.textContent = message;
      list.append(item);
    });
    validation.replaceChildren(lead, list);
    validation.hidden = false;
  }

  function updateCodes(base, quote) {
    $('spot-unit').textContent = `${quote} per ${base}`;
    $('future-spot-unit').textContent = `${quote} per ${base}`;
    $('amount-unit').textContent = base;
    $('amount-suffix').textContent = base;
    $('outcome-currency').textContent = quote;
  }

  function clearResults(base, quote) {
    $('forward-pair-label').textContent = `${base} / ${quote} · unavailable`;
    $('forward-value').textContent = '—';
    $('forward-display-unit').textContent = `${quote} per ${base}`;
    $('forward-difference').textContent = '—';
    $('forward-percent').textContent = 'unavailable';
    $('base-factor').textContent = '—';
    $('quote-factor').textContent = '—';
    ['unhedged-result', 'fully-hedged-result', 'chosen-result'].forEach((id) => { $(id).textContent = 'Unavailable'; });
    $('chosen-delta').textContent = 'Unavailable';
    $('chosen-ratio-label').textContent = `${Number.isFinite(asNumber('hedge-ratio')) ? fmt(asNumber('hedge-ratio'), 0) : '—'}%`;
    $('outcome-detail').textContent = 'Resolve input issues to compare the receivable outcomes.';
    $('chart-title').textContent = 'Receivable conversion outcome comparison unavailable';
    $('chart-desc').textContent = 'A valid scenario is required before outcome bars can be calculated.';
    $('outcome-chart').innerHTML = '<title id="chart-title">Receivable conversion outcome comparison unavailable</title><desc id="chart-desc">A valid scenario is required before outcome bars can be calculated.</desc><text x="380" y="130" text-anchor="middle" fill="#7d8399" font-size="13">Outcome chart unavailable until inputs are valid</text>';
    $('ruler-note').textContent = 'Ruler unavailable until the forward scenario is valid.';
    $('spot-ruler-label').textContent = 'Spot —';
    $('forward-ruler-label').textContent = 'Forward —';
    $('ruler-connector').setAttribute('x1', '250');
    $('ruler-connector').setAttribute('x2', '350');
    $('spot-marker').setAttribute('cx', '250');
    $('forward-marker').setAttribute('cx', '350');
  }

  function setRuler(spot, forward, base, quote) {
    const low = Math.min(spot, forward);
    const high = Math.max(spot, forward);
    const padding = Math.max((high - low) * 0.5, Math.abs(spot) * 0.035, 0.000001);
    const min = Math.max(0, low - padding);
    const max = high + padding;
    const span = max - min || Math.max(Math.abs(spot) * 0.1, 1e-6);
    const xFor = (value) => 50 + ((value - min) / span) * 500;
    const sx = xFor(spot);
    const fx = xFor(forward);
    $('ruler-connector').setAttribute('x1', sx.toFixed(2));
    $('ruler-connector').setAttribute('x2', fx.toFixed(2));
    $('spot-marker').setAttribute('cx', sx.toFixed(2));
    $('forward-marker').setAttribute('cx', fx.toFixed(2));
    const spotLabel = $('spot-ruler-label');
    const forwardLabel = $('forward-ruler-label');
    spotLabel.setAttribute('x', sx.toFixed(2));
    forwardLabel.setAttribute('x', fx.toFixed(2));
    const overlap = Math.abs(fx - sx) < 108;
    spotLabel.setAttribute('y', overlap ? '82' : '80');
    forwardLabel.setAttribute('y', overlap ? '21' : '22');
    spotLabel.textContent = `Spot ${fmt(spot, 4)}`;
    forwardLabel.textContent = `Forward ${fmt(forward, 4)}`;
    $('ruler-note').textContent = `${quote} per ${base}; illustrative spot to modelled forward, not a market quote.`;
  }

  function drawChart(items, quote) {
    const svg = $('outcome-chart');
    const width = 760;
    const x0 = 235;
    const maxWidth = 425;
    const max = Math.max(...items.map((item) => item.value));
    const safeMax = max > 0 ? max : 1;
    const grid = [0, 0.25, 0.5, 0.75, 1].map((fraction) => {
      const x = x0 + maxWidth * fraction;
      return `<line x1="${x}" y1="33" x2="${x}" y2="229" stroke="#eceef4" stroke-width="1"/><text x="${x}" y="253" text-anchor="${fraction === 0 ? 'start' : fraction === 1 ? 'end' : 'middle'}" fill="#969bae" font-size="9">${numberFormat.format(safeMax * fraction)}</text>`;
    }).join('');
    const color = { unhedged: '#bfc3d3', fully: '#454fc0', chosen: '#9eba39' };
    const bars = items.map((item, index) => {
      const y = 55 + index * 62;
      const barWidth = Math.max(item.value / safeMax * maxWidth, 2);
      const label = item.name;
      const amountLabel = numberFormat.format(item.value);
      const textX = Math.min(x0 + barWidth + 9, width - 14);
      const anchor = textX > width - 125 ? 'end' : 'start';
      const finalX = anchor === 'end' ? width - 12 : textX;
      return `<text x="12" y="${y + 16}" fill="#4d5373" font-size="12" font-weight="600">${label}</text><rect x="${x0}" y="${y}" width="${barWidth.toFixed(2)}" height="25" rx="5" fill="${color[item.key]}"/><text x="${finalX}" y="${y + 17}" text-anchor="${anchor}" fill="#333960" font-size="10" font-weight="650">${amountLabel} ${quote}</text>`;
    }).join('');
    svg.innerHTML = `<title id="chart-title">Receivable conversion outcome comparison</title><desc id="chart-desc">Horizontal bars compare the scenario converted amounts for unhedged, fully hedged, and the chosen hedge-ratio receivable.</desc>${grid}${bars}`;
  }

  function calculate() {
    const base = cleanCode(fields['base-code'].value);
    const quote = cleanCode(fields['quote-code'].value);
    updateCodes(base || 'BASE', quote || 'QUOTE');
    const errors = [];
    if (!/^[A-Z]{3}$/.test(base)) errors.push('Base currency must be a three-letter code.');
    if (!/^[A-Z]{3}$/.test(quote)) errors.push('Quote currency must be a three-letter code.');
    if (base && quote && base === quote) errors.push('Choose different base and quote currency codes.');

    const spot = asNumber('spot');
    const baseRatePct = asNumber('base-rate');
    const quoteRatePct = asNumber('quote-rate');
    const term = asNumber('term');
    const amount = asNumber('amount');
    const futureSpot = asNumber('future-spot');
    const hedgePct = asNumber('hedge-ratio');
    const values = [spot, baseRatePct, quoteRatePct, term, amount, futureSpot, hedgePct];
    if (values.some((value) => !Number.isFinite(value))) errors.push('Enter a finite number in every numeric field.');
    if (Number.isFinite(spot) && spot <= 0) errors.push('Spot must be greater than zero.');
    if (Number.isFinite(futureSpot) && futureSpot <= 0) errors.push('Future spot scenario must be greater than zero.');
    if (Number.isFinite(amount) && amount <= 0) errors.push('Receivable amount must be greater than zero.');
    if (Number.isFinite(term) && term <= 0) errors.push('Term must be greater than zero years.');
    if (Number.isFinite(hedgePct) && (hedgePct < 0 || hedgePct > 100)) errors.push('Chosen hedge ratio must be between 0% and 100%.');

    const baseFactor = 1 + (baseRatePct / 100) * term;
    const quoteFactor = 1 + (quoteRatePct / 100) * term;
    if (Number.isFinite(baseFactor) && baseFactor === 0) errors.push('Base accrual factor is zero, so the forward-rate denominator is undefined.');
    if (Number.isFinite(baseFactor) && baseFactor < 0) errors.push('Base accrual factor is negative; this simple model does not treat that as a valid forward scenario.');
    if (Number.isFinite(quoteFactor) && quoteFactor <= 0) errors.push('Quote accrual factor must be greater than zero for a positive implied exchange rate.');
    if (Number.isFinite(baseFactor) && baseFactor !== 0 && !Number.isFinite(quoteFactor / baseFactor * spot)) errors.push('Implied forward rate is outside the finite numeric range.');

    showErrors(errors);
    if (errors.length) {
      clearResults(base || 'BASE', quote || 'QUOTE');
      return;
    }

    const forward = spot * quoteFactor / baseFactor;
    if (!(forward > 0) || !Number.isFinite(forward)) {
      showErrors(['Implied forward rate is unavailable because the input combination does not produce a finite positive rate.']);
      clearResults(base, quote);
      return;
    }

    const hedge = hedgePct / 100;
    const unhedged = amount * futureSpot;
    const fullyHedged = amount * forward;
    const chosen = amount * (hedge * forward + (1 - hedge) * futureSpot);
    const delta = chosen - fullyHedged;
    const difference = forward - spot;
    const relativeDifference = (forward / spot - 1) * 100;
    const hedgedAmount = amount * hedge;
    const floatingAmount = amount - hedgedAmount;

    if (![unhedged, fullyHedged, chosen, delta].every(Number.isFinite)) {
      showErrors(['Outcome amount exceeds the finite numeric range. Reduce the notional or rate inputs.']);
      clearResults(base, quote);
      return;
    }

    $('forward-pair-label').textContent = `${base} / ${quote} · ${fmt(term, 4)}Y`;
    $('forward-value').textContent = fmt(forward, 5);
    $('forward-display-unit').textContent = `${quote} per ${base}`;
    $('forward-difference').textContent = signed(difference, 5);
    $('forward-percent').textContent = `${pct(relativeDifference)} vs spot`;
    $('base-factor').textContent = fmt(baseFactor, 6);
    $('quote-factor').textContent = fmt(quoteFactor, 6);
    $('unhedged-result').textContent = money(unhedged, quote);
    $('fully-hedged-result').textContent = money(fullyHedged, quote);
    $('chosen-result').textContent = money(chosen, quote);
    $('chosen-ratio-label').textContent = `${fmt(hedgePct, 0)}%`;
    $('chosen-delta').textContent = `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${money(Math.abs(delta), quote)}`;
    $('outcome-detail').textContent = `${numberFormat.format(hedgedAmount)} ${base} at forward · ${numberFormat.format(floatingAmount)} ${base} at scenario spot`;
    setRuler(spot, forward, base, quote);
    drawChart([
      { key: 'unhedged', name: 'Unhedged', value: unhedged },
      { key: 'fully', name: 'Fully hedged', value: fullyHedged },
      { key: 'chosen', name: `Chosen · ${fmt(hedgePct, 0)}%`, value: chosen }
    ], quote);
  }

  fields['base-code'].addEventListener('input', () => {
    fields['base-code'].value = fields['base-code'].value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    calculate();
  });
  fields['quote-code'].addEventListener('input', () => {
    fields['quote-code'].value = fields['quote-code'].value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    calculate();
  });
  ['spot', 'base-rate', 'quote-rate', 'term', 'amount', 'future-spot', 'hedge-ratio'].forEach((id) => {
    fields[id].addEventListener('input', calculate);
    fields[id].addEventListener('change', calculate);
  });
  $('reset-button').addEventListener('click', () => {
    Object.entries(defaults).forEach(([id, value]) => { fields[id].value = value; });
    calculate();
    fields.spot.focus();
  });

  calculate();
})();
