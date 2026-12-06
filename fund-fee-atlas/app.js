(() => {
  'use strict';
  const presets = {
    globals: { assets: 100000, grossReturn: 6, costBps: 5, horizon: 20 },
    funds: [
      { name: 'Core profile', expense: 0.20, turnover: 35 },
      { name: 'Lean profile', expense: 0.08, turnover: 15 },
      { name: 'Active profile', expense: 0.65, turnover: 80 }
    ]
  };
  const colors = ['#087c80', '#c46548', '#c28a29'];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const fmt0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const fmt2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtCompact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
  const number = (id) => { const el = document.getElementById(id); return el.value.trim() === '' ? NaN : Number(el.value); };
  const esc = (s) => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const validNum = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
  const getInputs = () => {
    const global = { assets: number('assets'), gross: number('grossReturn') / 100, costPerDollar: number('costBps') / 10000, horizon: number('horizon') };
    const errors = [];
    if (!validNum(global.assets, 0, 1e15)) errors.push('Starting assets must be a finite amount from $0 to $1,000,000,000,000,000.');
    if (!validNum(number('grossReturn'), -99.9, 1000)) errors.push('Gross return must be between −99.9% and 1,000% per year.');
    if (!validNum(number('costBps'), 0, 10000)) errors.push('Cost per traded dollar must be between 0 and 10,000 basis points.');
    if (!Number.isInteger(global.horizon) || !validNum(global.horizon, 1, 50)) errors.push('Time horizon must be a whole number from 1 to 50 years.');
    const funds = $$('.fund-card').map(card => {
      const val = key => { const input = $(`[data-key="${key}"]`, card); return input.type === 'number' ? (input.value.trim() === '' ? NaN : Number(input.value)) : input.value.trim(); };
      return { name: val('name') || `Scenario ${card.dataset.fund}`, expense: val('expense') / 100, expenseInput: val('expense'), turnoverPct: val('turnover'), turnover: val('turnover') / 100, card };
    });
    funds.forEach((fund, i) => {
      const n = String.fromCharCode(65 + i);
      if (!validNum(fund.expenseInput, 0, 100)) errors.push(`Scenario ${n}: expense ratio must be between 0% and 100%.`);
      if (!validNum(fund.turnoverPct, 0, 10000)) errors.push(`Scenario ${n}: gross turnover must be between 0% and 10,000%.`);
    });
    return { global, funds, errors };
  };
  // Costs use average assets approximated as the midpoint between beginning assets and the gross-grown value in that year.
  const simulate = (starting, gross, expense, turnover, costPerDollar, horizon) => {
    let grossValue = starting, netValue = starting;
    const points = [{ year: 0, gross: starting, net: starting, gap: 0 }];
    let firstAnnual = null, unavailableAt = null, unavailableReason = null;
    for (let year = 1; year <= horizon; year++) {
      const grossStart = grossValue;
      grossValue = grossStart * (1 + gross);
      if (!Number.isFinite(grossValue)) {
        unavailableAt = year;
        unavailableReason = 'overflow';
        break;
      }
      const avgAssets = (grossStart + grossValue) / 2;
      const fee = avgAssets * expense;
      const trading = avgAssets * turnover * costPerDollar;
      if (year === 1) firstAnnual = { fee, trading, total: fee + trading, avgAssets };
      const netBeforeCosts = netValue * (1 + gross);
      // Reapply rates to this path's gross-grown value to keep the compounding recurrence internally consistent.
      const netAverage = (netValue + netBeforeCosts) / 2;
      const netCosts = netAverage * (expense + turnover * costPerDollar);
      const nextNet = netBeforeCosts - netCosts;
      if (!Number.isFinite(nextNet) || nextNet < 0) {
        unavailableAt = year;
        unavailableReason = Number.isFinite(nextNet) ? 'exhausted' : 'overflow';
        break;
      }
      netValue = nextNet;
      points.push({ year, gross: grossValue, net: netValue, gap: grossValue - netValue });
    }
    return { points, firstAnnual, unavailableAt, unavailableReason, grossValue: points.at(-1).gross, netValue: unavailableAt ? null : netValue };
  };
  const svgText = (x, y, text, attrs = '') => `<text x="${x}" y="${y}" ${attrs}>${esc(text)}</text>`;
  function renderWaterfall(funds, annual) {
    const svg = $('#waterfallChart');
    const width = 700, height = 264, left = 66, right = 18, top = 23, bottom = 44;
    const max = Math.max(1, ...annual.map(a => a.total));
    const scale = Math.pow(10, Math.floor(Math.log10(max)));
    const niceMax = Math.ceil(max / scale * 1.12) * scale;
    const plotH = height - top - bottom, plotW = width - left - right;
    const ticks = [0, .25, .5, .75, 1];
    let content = '';
    ticks.forEach(t => {
      const y = top + plotH * (1 - t);
      content += `<line x1="${left}" y1="${y}" x2="${width-right}" y2="${y}" stroke="#e7eef1" stroke-width="1"/>`;
      content += svgText(left - 8, y + 3, fmtCompact.format(niceMax*t), 'text-anchor="end" fill="#8796a0" font-size="9"');
    });
    const groupW = plotW / funds.length, barW = Math.min(55, groupW * .45);
    funds.forEach((fund, i) => {
      const a = annual[i], x = left + groupW * (i + .5) - barW/2;
      const totalH = a.total / niceMax * plotH, feeH = a.fee / niceMax * plotH, tradeH = a.trading / niceMax * plotH;
      const yFee = top + plotH - feeH, yTrade = yFee - tradeH;
      if (a.total === 0) {
        content += `<circle cx="${x+barW/2}" cy="${top+plotH}" r="3" fill="${colors[i]}"/>`;
      } else {
        content += `<rect x="${x}" y="${yFee}" width="${barW}" height="${Math.max(feeH,.5)}" rx="2" fill="#087c80"/>`;
        content += `<rect x="${x}" y="${yTrade}" width="${barW}" height="${Math.max(tradeH,.5)}" rx="2" fill="#dfad50"/>`;
      }
      const label = fund.name.length > 13 ? fund.name.slice(0, 12) + '…' : fund.name;
      content += svgText(x+barW/2, top+plotH+17, label, 'text-anchor="middle" fill="#425a6d" font-size="9" font-weight="600"');
      content += svgText(x+barW/2, Math.max(top+9, top+plotH-totalH-6), fmtCompact.format(a.total), 'text-anchor="middle" fill="#12273b" font-size="9" font-weight="700"');
    });
    svg.innerHTML = `<title id="waterfallTitle">Annual cost breakdown</title><desc id="waterfallDesc">Estimated first-year annual expenses and trading drag, based on starting assets as the average-assets proxy.</desc>${content}`;
  }
  function renderHorizonChart(funds, simulations, horizon) {
    const svg = $('#horizonChart');
    const width = 900, height = 330, left = 65, right = 25, top = 20, bottom = 45;
    const allGaps = simulations.flatMap(s => s.points.map(p => p.gap));
    const max = Math.max(0, ...allGaps);
    const ceiling = Math.max(max * 1.08, 1), plotW = width-left-right, plotH = height-top-bottom;
    const ticks = [0,.25,.5,.75,1];
    let out = '';
    ticks.forEach(t => {
      const y = top + plotH * (1-t);
      out += `<line x1="${left}" y1="${y}" x2="${width-right}" y2="${y}" stroke="#e7eef1"/>`;
      out += svgText(left-8,y+3,fmtCompact.format(ceiling*t),'text-anchor="end" fill="#8796a0" font-size="9"');
    });
    const xAt = year => left + year / horizon * plotW;
    const xTicks = [...new Set([0,1,Math.round(horizon/4),Math.round(horizon/2),Math.round(3*horizon/4),horizon])].sort((a,b)=>a-b);
    xTicks.forEach(year => { const x=xAt(year); out += `<line x1="${x}" y1="${top+plotH}" x2="${x}" y2="${top+plotH+4}" stroke="#aab8c0"/>` + svgText(x,top+plotH+19,`${year}y`,'text-anchor="middle" fill="#8796a0" font-size="9"'); });
    simulations.forEach((sim,i)=>{
      const pts=sim.points.map(p=>`${xAt(p.year)},${top+plotH-(p.gap/ceiling*plotH)}`).join(' ');
      out += `<polyline points="${pts}" fill="none" stroke="${colors[i]}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      const last=sim.points.at(-1); out += `<circle cx="${xAt(last.year)}" cy="${top+plotH-(last.gap/ceiling*plotH)}" r="3.5" fill="${colors[i]}"/>`;
    });
    svg.innerHTML = `<title id="horizonTitle">Ending-value difference over ${horizon} years</title><desc id="horizonDesc">Difference between the gross-before-cost scenario and each cost-adjusted scenario, in dollars. The vertical scale is dollars and the horizontal scale is years.</desc>${out}`;
  }
  function renderTable(funds, simulations, horizon) {
    const years=[...new Set([1,3,5,10,20,horizon].filter(y=>y<=horizon))].sort((a,b)=>a-b);
    $('#checkpointHead').innerHTML='<tr><th scope="col">Years</th>'+funds.map((f,i)=>`<th scope="col" style="color:${colors[i]}">${esc(f.name)} gap</th>`).join('')+'</tr>';
    $('#checkpointBody').innerHTML=years.map(year=>`<tr><th scope="row">${year}</th>${simulations.map(s=>{const p=s.points.find(p=>p.year===year);return `<td>${p?fmt0.format(p.gap):'Unavailable'}</td>`}).join('')}</tr>`).join('');
  }
  function render() {
    const {global,funds,errors}=getInputs();
    const err=$('#globalError');
    if(errors.length){err.textContent=errors.join(' ');err.hidden=false;$('#resultStatus').innerHTML='<span></span> Fix highlighted inputs';$('#endingCards').innerHTML='';$('#grossEnding').textContent='Unavailable';$('#differenceText').textContent='Unavailable';$('#horizonBadge').textContent='— years';$('#chartEmpty').hidden=false;$('#horizonChart').innerHTML='<title id="horizonTitle">Chart unavailable</title><desc id="horizonDesc">Correct invalid assumptions to display the chart.</desc>';$('#waterfallChart').innerHTML='<title id="waterfallTitle">Chart unavailable</title><desc id="waterfallDesc">Correct invalid assumptions to display the chart.</desc>';$('#checkpointHead').innerHTML='';$('#checkpointBody').innerHTML='';funds.forEach(f=>{$('[data-output="annual"]',f.card).textContent='Unavailable';$('[data-output="split"]',f.card).textContent='Correct inputs to calculate';});return;}
    err.hidden=true; $('#resultStatus').innerHTML='<span></span> Recalculates as you edit'; $('#horizonBadge').textContent=`${global.horizon} years`;
    const simulations=funds.map(f=>simulate(global.assets,global.gross,f.expense,f.turnover,global.costPerDollar,global.horizon));
    const grossEnd=global.assets*Math.pow(1+global.gross,global.horizon);
    $('#grossEnding').textContent=Number.isFinite(grossEnd)?fmt0.format(grossEnd):'Unavailable';
    $('#endingCards').innerHTML=funds.map((f,i)=>{const s=simulations[i];const value=s.netValue===null?'Unavailable':fmt0.format(s.netValue);const reason=s.unavailableAt?(s.unavailableReason==='exhausted'?` · modeled costs exhaust assets in year ${s.unavailableAt}`:` · value exceeds finite calculation range in year ${s.unavailableAt}`):'';return `<div class="ending-row"><i aria-hidden="true"></i><span>${esc(f.name)}${reason}</span><strong>${value}</strong></div>`;}).join('');
    const finiteDiffs=simulations.map(s=>s.netValue===null?null:grossEnd-s.netValue).filter(v=>v!==null&&Number.isFinite(v));
    $('#differenceText').textContent=finiteDiffs.length?`${fmt0.format(Math.max(...finiteDiffs))} maximum gap`:'Unavailable under selected assumptions';
    simulations.forEach((s,i)=>{
      const a=s.firstAnnual;
      $('[data-output="annual"]',funds[i].card).textContent=a?fmt0.format(a.total):'Unavailable';
      $('[data-output="split"]',funds[i].card).textContent=a?`Expense ${fmt2.format(a.fee)} · trading ${fmt2.format(a.trading)}`:'Unavailable';
    });
    renderWaterfall(funds,simulations.map(s=>s.firstAnnual));
    renderHorizonChart(funds,simulations,global.horizon);$('#chartEmpty').hidden=false;
    const legend=$('#lineLegend');legend.innerHTML=funds.map((f,i)=>`<span><i style="background:${colors[i]}"></i>${esc(f.name)}</span>`).join('');
    renderTable(funds,simulations,global.horizon);
  }
  function reset() {
    for(const [id,value] of Object.entries(presets.globals)) document.getElementById(id).value=value;
    $$('.fund-card').forEach((card,i)=>Object.entries(presets.funds[i]).forEach(([key,value])=>{const input=$(`[data-key="${key}"]`,card);input.value=value;}));
    render();
  }
  document.addEventListener('input',e=>{if(e.target.matches('input'))render();});
  $('#resetButton').addEventListener('click',reset);
  render();
})();
