(() => {
  'use strict';

  const form = document.getElementById('assumptions-form');
  const resetButton = document.getElementById('reset-button');
  const validationMessage = document.getElementById('validation-message');
  const numberFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const exampleValues = Object.fromEntries(Array.from(form.elements).filter(el => el.name).map(el => [el.name, el.value]));

  const value = name => Number(form.elements.namedItem(name).value);
  const amount = n => Number.isFinite(n) ? numberFormat.format(n) : 'Unavailable';
  const signed = n => n < 0 ? `(${amount(Math.abs(n))})` : amount(n);
  const clean = n => Math.abs(n) < 0.0000001 ? 0 : n;
  const escapeHtml = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function table(rows, heading) {
    const body = rows.map(row => {
      if (row.type === 'section') return `<tr class="section"><td colspan="2">${escapeHtml(row.label)}</td></tr>`;
      return `<tr class="${row.type || ''}"><td>${escapeHtml(row.label)}</td><td>${row.value == null ? '—' : signed(row.value)}</td></tr>`;
    }).join('');
    return `<table class="statement-table"><caption class="sr-only">${escapeHtml(heading)}</caption><thead><tr><th scope="col">${escapeHtml(heading)}</th><th scope="col">$m</th></tr></thead><tbody>${body}</tbody></table>`;
  }

  function unavailable() {
    document.getElementById('kpi-revenue').textContent = 'Unavailable';
    document.getElementById('kpi-netincome').textContent = 'Unavailable';
    document.getElementById('kpi-cash').textContent = 'Unavailable';
    document.getElementById('kpi-check').textContent = 'Unavailable';
    document.getElementById('kpi-check-caption').textContent = 'Correct invalid inputs to calculate';
    document.getElementById('method-check').textContent = 'Unavailable';
    document.getElementById('income-table').innerHTML = table([{label:'Forecast unavailable',value:null}], 'Income statement');
    document.getElementById('cashflow-table').innerHTML = table([{label:'Forecast unavailable',value:null}], 'Cash-flow statement');
    document.getElementById('balance-table').innerHTML = table([{label:'Forecast unavailable',value:null}], 'Balance sheet');
    document.getElementById('flow-chart').innerHTML = '<p class="chart-unavailable">Chart unavailable until all inputs are valid.</p>';
    document.getElementById('chart-caption').textContent = 'One or more assumptions are invalid or incomplete.';
  }

  function renderChart(data) {
    const bars = [
      { label: 'Revenue', value: data.revenue, color: '#183a55' },
      { label: 'Operating profit', value: data.operatingProfit, color: '#66899a' },
      { label: 'Net income', value: data.netIncome, color: '#b98939' },
      { label: 'Change in cash', value: data.netChangeCash, color: '#62816f' }
    ];
    const W = 680, left = 148, right = 625, plot = right - left, rowH = 33, top = 12;
    const low = Math.min(0, ...bars.map(b => b.value));
    const high = Math.max(0, ...bars.map(b => b.value));
    const span = high - low;
    const pad = span > 0 ? span * 0.12 : Math.max(Math.abs(high) * 0.12, 1);
    const min = low - pad, max = high + pad;
    const xpos = n => left + ((n - min) / (max - min)) * plot;
    const zeroX = xpos(0);
    const grid = Array.from({length:5}, (_,i) => {
      const val = min + (max-min)*i/4;
      const x = xpos(val);
      return `<line x1="${x}" y1="5" x2="${x}" y2="${top + rowH*bars.length - 3}" stroke="#cfc8bb" stroke-width="1"/><text x="${x}" y="${top + rowH*bars.length + 12}" text-anchor="middle" fill="#777d78" font-size="8" font-family="ui-monospace,monospace">${escapeHtml(numberFormat.format(val))}</text>`;
    }).join('');
    const marks = bars.map((b,i) => {
      const y = top + i * rowH;
      const x = xpos(b.value);
      const rectX = Math.min(x, zeroX), width = Math.max(1, Math.abs(x-zeroX));
      const textX = b.value >= 0 ? Math.min(x+5, right+31) : Math.max(x-5, left-5);
      const anchor = b.value >= 0 ? 'start' : 'end';
      return `<text x="0" y="${y+12}" fill="#50616a" font-size="9" font-family="system-ui,sans-serif">${escapeHtml(b.label)}</text><rect x="${rectX}" y="${y+2}" width="${width}" height="13" fill="${b.color}" rx="1"/><text x="${textX}" y="${y+12}" text-anchor="${anchor}" fill="#243b47" font-size="9" font-family="ui-monospace,monospace">${escapeHtml(amount(b.value))}</text>`;
    }).join('');
    document.getElementById('flow-chart').innerHTML = `<svg class="flow-bars" viewBox="0 0 ${W} 166" role="img" aria-labelledby="chart-svg-title chart-svg-desc"><title id="chart-svg-title">Forecast revenue, operating profit, net income, and change in cash</title><desc id="chart-svg-desc">Horizontal bars use the same dollar-in-millions scale. Revenue ${amount(data.revenue)}, operating profit ${amount(data.operatingProfit)}, net income ${amount(data.netIncome)}, and change in cash ${amount(data.netChangeCash)}.</desc>${grid}<line x1="${zeroX}" y1="3" x2="${zeroX}" y2="${top+rowH*bars.length-3}" stroke="#8b713f" stroke-width="1.4"/>${marks}</svg>`;
    document.getElementById('chart-caption').textContent = 'Live model outputs · one shared $m scale · the vertical rule is zero.';
  }

  function calculate() {
    const inputs = Array.from(form.querySelectorAll('input[type="number"]'));
    const invalid = inputs.filter(input => {
      const bad = !input.validity.valid || input.value.trim() === '' || !Number.isFinite(Number(input.value));
      input.setAttribute('aria-invalid', String(bad));
      return bad;
    });
    if (invalid.length) {
      validationMessage.hidden = false;
      validationMessage.textContent = `Forecast unavailable. Enter valid values within the displayed bounds for: ${invalid.map(el => el.labels[0]?.textContent.trim() || el.name).join(', ')}.`;
      unavailable();
      return;
    }

    const priorRevenue = value('priorRevenue');
    const growth = value('growth') / 100;
    const revenue = priorRevenue * (1 + growth);
    const operatingProfit = revenue * value('opMargin') / 100;
    const targetDA = revenue * value('daRate') / 100;
    const capex = revenue * value('capexRate') / 100;
    const openingPPE = value('openingPPE');
    const da = Math.min(targetDA, openingPPE + capex);
    const closingPPE = Math.max(0, openingPPE + capex - da);

    const arDays = value('arDays'), inventoryDays = value('inventoryDays'), apDays = value('apDays');
    const openingAR = priorRevenue * arDays / 365;
    const openingInventory = priorRevenue * inventoryDays / 365;
    const openingAP = priorRevenue * apDays / 365;
    const closingAR = revenue * arDays / 365;
    const closingInventory = revenue * inventoryDays / 365;
    const closingAP = revenue * apDays / 365;
    const openingNWC = openingAR + openingInventory - openingAP;
    const closingNWC = closingAR + closingInventory - closingAP;
    const changeNWC = closingNWC - openingNWC;

    const openingCash = value('openingCash'), openingDebt = value('openingDebt');
    const requestedBorrowing = value('netBorrowing');
    const netBorrowing = Math.max(requestedBorrowing, -openingDebt);
    const closingDebt = openingDebt + netBorrowing;
    const interest = ((openingDebt + closingDebt) / 2) * value('interestRate') / 100;
    const pretax = operatingProfit - interest;
    const taxes = Math.max(0, pretax) * value('taxRate') / 100;
    const netIncome = pretax - taxes;
    const distributions = value('distributions');
    const cashFromOperations = netIncome + da - changeNWC;
    const netChangeCash = cashFromOperations - capex + netBorrowing - distributions;
    const closingCash = openingCash + netChangeCash;

    const openingAssets = openingCash + openingAR + openingInventory + openingPPE;
    const openingLiabilities = openingAP + openingDebt;
    const openingEquity = openingAssets - openingLiabilities;
    const equityChange = netIncome - distributions;
    const closingEquity = openingEquity + equityChange;
    const totalAssets = closingCash + closingAR + closingInventory + closingPPE;
    const totalLiabilities = closingAP + closingDebt;
    const totalLiabilitiesEquity = totalLiabilities + closingEquity;
    const balanceCheck = clean(totalAssets - totalLiabilitiesEquity);

    const data = { revenue, operatingProfit, netIncome, netChangeCash };
    document.getElementById('kpi-revenue').textContent = amount(revenue);
    document.getElementById('kpi-netincome').textContent = amount(netIncome);
    document.getElementById('kpi-cash').textContent = amount(closingCash);
    document.getElementById('kpi-check').textContent = amount(balanceCheck);
    document.getElementById('kpi-check-caption').textContent = Math.abs(balanceCheck) < 0.005 ? 'Arithmetic balances · within rounding' : 'Assets less liabilities & equity · residual';
    document.getElementById('method-check').textContent = `${amount(balanceCheck)} $m`;

    document.getElementById('income-table').innerHTML = table([
      {label:'Revenue',value:revenue,type:'emphasis'},
      {label:'Operating profit',value:operatingProfit,type:'subtotal'},
      {label:'Interest expense',value:-interest,type:'detail'},
      {label:'Pre-tax income',value:pretax,type:'subtotal'},
      {label:'Illustrative taxes',value:-taxes,type:'detail'},
      {label:'Net income',value:netIncome,type:'subtotal emphasis'},
      {type:'section',label:'NON-CASH MEMO'},
      {label:'Depreciation & amortization',value:da,type:'detail'}
    ], 'Income statement');

    document.getElementById('cashflow-table').innerHTML = table([
      {type:'section',label:'OPERATING ACTIVITIES'},
      {label:'Net income',value:netIncome,type:'detail'},
      {label:'Add: depreciation & amortization',value:da,type:'detail'},
      {label:'Change in receivables · cash impact',value:-(closingAR-openingAR),type:'detail'},
      {label:'Change in inventory · cash impact',value:-(closingInventory-openingInventory),type:'detail'},
      {label:'Change in payables · cash impact',value:closingAP-openingAP,type:'detail'},
      {label:'Net cash from operations',value:cashFromOperations,type:'subtotal'},
      {type:'section',label:'INVESTING & FINANCING'},
      {label:'Capital expenditure',value:-capex,type:'detail'},
      {label:'Net borrowing / (repayment)',value:netBorrowing,type:'detail'},
      {label:'Owner distributions',value:-distributions,type:'detail'},
      {label:'Net change in cash',value:netChangeCash,type:'subtotal'},
      {label:'Opening cash',value:openingCash,type:'detail'},
      {label:'Closing cash',value:closingCash,type:'subtotal emphasis'}
    ], 'Cash-flow statement');

    document.getElementById('balance-table').innerHTML = table([
      {type:'section',label:'ASSETS'},
      {label:'Cash & cash equivalents',value:closingCash,type:'detail'},
      {label:'Accounts receivable',value:closingAR,type:'detail'},
      {label:'Inventory',value:closingInventory,type:'detail'},
      {label:'Net PP&E',value:closingPPE,type:'detail'},
      {label:'Total assets',value:totalAssets,type:'subtotal'},
      {type:'section',label:'LIABILITIES & EQUITY'},
      {label:'Accounts payable',value:closingAP,type:'detail'},
      {label:'Debt',value:closingDebt,type:'detail'},
      {label:'Total liabilities',value:totalLiabilities,type:'subtotal'},
      {label:'Opening equity · balancing plug',value:openingEquity,type:'detail'},
      {label:'Net income less distributions',value:equityChange,type:'detail'},
      {label:'Closing equity',value:closingEquity,type:'subtotal'},
      {label:'Total liabilities & equity',value:totalLiabilitiesEquity,type:'subtotal'},
      {label:'Assets less liabilities & equity',value:balanceCheck,type:'emphasis'}
    ], 'Closing balance sheet');

    const notices = [];
    if (requestedBorrowing < -openingDebt) notices.push(`Repayment was capped at ${amount(-openingDebt)} $m so closing debt does not fall below zero.`);
    if (da < targetDA - 1e-9) notices.push(`D&A was capped at available net PP&E plus capex (${amount(da)} $m); no negative PP&E is shown.`);
    if (Math.abs(balanceCheck) >= 0.005) notices.push(`A residual of ${amount(balanceCheck)} $m remains in the balance check; inspect simplified assumptions and omitted accounts.`);
    if (notices.length) {
      validationMessage.hidden = false;
      validationMessage.textContent = notices.join(' ');
      validationMessage.setAttribute('role', 'status');
      validationMessage.setAttribute('aria-live', 'polite');
    } else {
      validationMessage.hidden = true;
      validationMessage.textContent = '';
      validationMessage.setAttribute('role', 'alert');
      validationMessage.setAttribute('aria-live', 'assertive');
    }
    renderChart(data);
  }

  form.addEventListener('input', calculate);
  form.addEventListener('change', calculate);
  resetButton.addEventListener('click', () => {
    for (const input of form.querySelectorAll('input[name]')) input.value = exampleValues[input.name];
    calculate();
    document.getElementById('priorRevenue').focus();
  });

  calculate();
})();
