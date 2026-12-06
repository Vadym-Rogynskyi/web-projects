(() => {
  'use strict';

  const defaults = {
    founderShares: 7000000,
    otherShares: 1000000,
    poolShares: 500000,
    valuation: 12000000,
    investment: 3000000,
    poolTarget: 12
  };
  const ids = Object.keys(defaults);
  const fields = Object.fromEntries(ids.map(id => [id, document.getElementById(id.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`))]));
  const validation = document.getElementById('validation');
  const resultsContent = document.getElementById('results-content');
  const unavailable = document.getElementById('unavailable');
  const ledgerBody = document.getElementById('ledger-body');
  const chart = document.getElementById('ownership-chart');
  const svgNS = 'http://www.w3.org/2000/svg';
  const colors = {
    founders: '#6649c5',
    existing: '#a995de',
    pool: '#55a991',
    investor: '#e5ab58'
  };
  const priceFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 4 });
  const sharesFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const percentFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function readInputs() {
    const values = {};
    for (const key of ids) {
      const field = fields[key];
      const raw = field.value.trim();
      if (raw === '') return { error: `${fieldLabels[key]} is required.` };
      const value = Number(raw);
      if (!Number.isFinite(value)) return { error: `${fieldLabels[key]} must be a finite number.` };
      values[key] = value;
    }
    if (values.founderShares < 0 || values.otherShares < 0 || values.poolShares < 0) {
      return { error: 'Share counts cannot be negative. Use zero for a group with no shares.' };
    }
    if (values.valuation <= 0) return { error: 'Pre-money valuation must be greater than zero to calculate a price per share.' };
    if (values.investment <= 0) return { error: 'New investment must be greater than zero to calculate investor shares.' };
    if (values.poolTarget < 0 || values.poolTarget >= 100) return { error: 'Pool target must be at least 0% and less than 100%.' };
    const currentFD = values.founderShares + values.otherShares + values.poolShares;
    if (!Number.isFinite(currentFD) || currentFD <= 0) return { error: 'Current fully diluted shares must have a finite total greater than zero.' };
    return { values, currentFD };
  }

  const fieldLabels = {
    founderShares: 'Founder shares',
    otherShares: 'Other existing holder shares',
    poolShares: 'Existing option-pool shares',
    valuation: 'Pre-money valuation',
    investment: 'New investment',
    poolTarget: 'Pool target'
  };

  function fail(message) {
    validation.textContent = message;
    validation.hidden = false;
    resultsContent.hidden = true;
    unavailable.hidden = false;
  }

  function setText(id, text) {
    document.getElementById(id).textContent = text;
  }

  function shareText(value) {
    return `${formatShares(value)} shares`;
  }

  function formatShares(value) {
    return value !== 0 && Math.abs(value) < 0.005 ? `${value < 0 ? '−' : ''}<0.01` : sharesFormat.format(value);
  }

  function pctText(value) {
    const percent = value * 100;
    return `${percent > 0 && percent < 0.005 ? '<0.01' : percentFormat.format(percent)}%`;
  }

  function ppText(value) {
    if (value !== 0 && Math.abs(value) < 0.005) return `${value < 0 ? '−' : '+'}<0.01 pp`;
    return `${value > 0 ? '+' : ''}${percentFormat.format(value)} pp`;
  }

  function calc() {
    const input = readInputs();
    if (input.error) {
      fail(input.error);
      return;
    }
    const v = input.values;
    const currentFD = input.currentFD;
    const target = v.poolTarget / 100;
    // Solve (existing pool + top-up) / (current FD + top-up) = target.
    const rawTopup = (target * currentFD - v.poolShares) / (1 - target);
    const topup = Math.max(0, rawTopup);
    const preMoneyFD = currentFD + topup;
    if (![topup, preMoneyFD].every(Number.isFinite) || preMoneyFD <= 0) {
      fail('This pool target produces a share count outside the calculator’s numeric range. Use a lower target or smaller share counts.');
      return;
    }
    const price = v.valuation / preMoneyFD;
    const investorShares = v.investment / price;
    const postFD = preMoneyFD + investorShares;
    const newPool = v.poolShares + topup;
    const poolPrePct = newPool / preMoneyFD;
    if (![price, investorShares, postFD, poolPrePct].every(Number.isFinite) || price <= 0 || postFD <= 0) {
      fail('The calculation is outside the available numeric range. Try smaller or more typical scenario values.');
      return;
    }

    const holders = [
      { key: 'founders', name: 'Founders', shares: v.founderShares, currentShares: v.founderShares, color: colors.founders },
      { key: 'existing', name: 'Other existing holders', shares: v.otherShares, currentShares: v.otherShares, color: colors.existing },
      { key: 'pool', name: 'Option pool', shares: newPool, currentShares: v.poolShares, color: colors.pool },
      { key: 'investor', name: 'New investor', shares: investorShares, currentShares: 0, color: colors.investor }
    ].map(holder => ({
      ...holder,
      postPct: holder.shares / postFD,
      currentPct: holder.currentShares / currentFD
    }));
    if (holders.some(holder => !Number.isFinite(holder.postPct))) {
      fail('Ownership percentages could not be represented for these assumptions. Try smaller share counts.');
      return;
    }

    validation.hidden = true;
    resultsContent.hidden = false;
    unavailable.hidden = true;
    setText('investor-ownership', pctText(investorShares / postFD));
    setText('investor-detail', `${shareText(investorShares)} issued in this round`);
    setText('price-per-share', price > 0 && price < 0.005 ? '<$0.01' : priceFormat.format(price));
    setText('pool-topup', shareText(topup));
    setText('pool-detail', topup > 0
      ? `${pctText(poolPrePct)} of pre-money FD · target ${percentFormat.format(v.poolTarget)}%`
      : `No top-up · actual pre-money pool ${pctText(poolPrePct)}`);
    setText('post-shares', formatShares(postFD));
    renderLedger(holders);
    renderChart([
      { label: 'Current', total: currentFD, holders: [
        { key: 'founders', shares: v.founderShares }, { key: 'existing', shares: v.otherShares },
        { key: 'pool', shares: v.poolShares }, { key: 'investor', shares: 0 }
      ] },
      { label: 'Pre-money\nafter pool', total: preMoneyFD, holders: [
        { key: 'founders', shares: v.founderShares }, { key: 'existing', shares: v.otherShares },
        { key: 'pool', shares: newPool }, { key: 'investor', shares: 0 }
      ] },
      { label: 'Post-round', total: postFD, holders: [
        { key: 'founders', shares: v.founderShares }, { key: 'existing', shares: v.otherShares },
        { key: 'pool', shares: newPool }, { key: 'investor', shares: investorShares }
      ] }
    ]);
  }

  function renderLedger(holders) {
    ledgerBody.replaceChildren();
    for (const holder of holders) {
      const row = document.createElement('tr');
      const nameCell = document.createElement('td');
      const nameWrap = document.createElement('span');
      nameWrap.className = 'holder-name';
      const dot = document.createElement('i');
      dot.className = 'holder-dot';
      dot.style.backgroundColor = holder.color;
      dot.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.textContent = holder.name;
      nameWrap.append(dot, name);
      nameCell.append(nameWrap);

      const sharesCell = document.createElement('td');
      sharesCell.className = 'numeric';
      sharesCell.textContent = formatShares(holder.shares);
      const ownershipCell = document.createElement('td');
      ownershipCell.className = 'numeric';
      ownershipCell.textContent = pctText(holder.postPct);
      const changeCell = document.createElement('td');
      changeCell.className = 'numeric delta';
      const delta = (holder.postPct - holder.currentPct) * 100;
      changeCell.textContent = ppText(delta);
      row.append(nameCell, sharesCell, ownershipCell, changeCell);
      ledgerBody.append(row);
    }
  }

  function svgElement(tag, attrs = {}, text = '') {
    const element = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
    if (text) element.textContent = text;
    return element;
  }

  function renderChart(stages) {
    chart.replaceChildren();
    const title = svgElement('title', { id: 'chart-title' }, 'Ownership at three financing stages');
    const desc = svgElement('desc', { id: 'chart-desc' }, 'Stacked bars compare current ownership, pre-money ownership after the pool top-up, and post-round ownership. Segment widths are calculated from each stage’s fully diluted shares.');
    chart.append(title, desc);
    const plotX = 188;
    const plotW = 650;
    const barH = 31;
    const ys = [30, 84, 138];
    stages.forEach((stage, stageIndex) => {
      const y = ys[stageIndex];
      const labelLines = stage.label.split('\n');
      labelLines.forEach((line, lineIndex) => {
        chart.append(svgElement('text', { x: 0, y: y + 19 + (lineIndex ? 12 : 0), class: 'chart-label' }, line));
      });
      let x = plotX;
      stage.holders.forEach(holder => {
        const share = holder.shares / stage.total;
        const width = plotW * share;
        if (width <= 0) return;
        const rect = svgElement('rect', { x, y, width, height: barH, rx: 2, fill: colors[holder.key] });
        const tip = svgElement('title', {}, `${holder.key === 'existing' ? 'Other existing holders' : holder.key === 'pool' ? 'Option pool' : holder.key === 'investor' ? 'New investor' : 'Founders'}: ${pctText(share)}`);
        rect.append(tip);
        chart.append(rect);
        if (width > 46) {
          chart.append(svgElement('text', { x: x + width / 2, y: y + 20, 'text-anchor': 'middle', class: 'chart-pct' }, pctText(share)));
        }
        x += width;
      });
    });
    [0, 25, 50, 75, 100].forEach(tick => {
      const x = plotX + plotW * tick / 100;
      chart.append(svgElement('line', { x1: x, y1: 174, x2: x, y2: 178, stroke: '#dcd7e4', 'stroke-width': 1 }));
      chart.append(svgElement('text', { x, y: 194, 'text-anchor': tick === 0 ? 'start' : tick === 100 ? 'end' : 'middle', class: 'chart-axis' }, `${tick}%`));
    });
  }

  for (const field of Object.values(fields)) field.addEventListener('input', calc);
  document.getElementById('reset-button').addEventListener('click', () => {
    for (const key of ids) fields[key].value = String(defaults[key]);
    calc();
    fields.founderShares.focus();
  });
  calc();
})();
