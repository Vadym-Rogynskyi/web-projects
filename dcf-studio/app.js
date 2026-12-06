(() => {
  'use strict';
  const EXAMPLE = { fcfs: [38, 44, 51, 58, 65], wacc: 9, growth: 2.5, netDebt: 180, shares: 100, method: 'growth', exitMultiple: 12 };
  const $ = (id) => document.getElementById(id);
  const numberFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const shareFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  const compactFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 0 });
  const fcfInputs = $('fcfInputs');

  EXAMPLE.fcfs.forEach((value, i) => {
    const cell = document.createElement('div');
    cell.className = 'fcf-cell';
    cell.innerHTML = `<label for="fcf${i + 1}">Year ${i + 1}</label><div class="input-wrap"><input id="fcf${i + 1}" type="number" inputmode="decimal" step="1" value="${value}" aria-label="Year ${i + 1} free cash flow in USD millions"><span>m</span></div>`;
    fcfInputs.appendChild(cell);
  });
  const inputIds = ['wacc', 'growth', 'netDebt', 'shares', 'exitMultiple', ...EXAMPLE.fcfs.map((_, i) => `fcf${i + 1}`)];
  const asNumber = (id) => {
    const el = $(id);
    if (el.value.trim() === '') return NaN;
    const n = Number(el.value);
    return Number.isFinite(n) ? n : NaN;
  };
  const fmtM = (n) => Number.isFinite(n) ? numberFmt.format(n) : '—';
  const fmtShare = (n) => Number.isFinite(n) ? shareFmt.format(n) : '—';
  const percent = (n) => `${numberFmt.format(n)}%`;
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function modelInputs() {
    return {
      fcfs: EXAMPLE.fcfs.map((_, i) => asNumber(`fcf${i + 1}`)),
      wacc: asNumber('wacc') / 100,
      growth: asNumber('growth') / 100,
      waccPct: asNumber('wacc'), growthPct: asNumber('growth'),
      netDebt: asNumber('netDebt'), shares: asNumber('shares'),
      method: $('terminalMethod').value, exitMultiple: asNumber('exitMultiple')
    };
  }
  function validate(m) {
    const errs = [];
    inputIds.forEach(id => {
      const el = $(id), empty = el.value.trim() === '', val = Number(el.value);
      const invalid = empty || !Number.isFinite(val);
      el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
      if (invalid) errs.push(`${el.getAttribute('aria-label') || el.labels?.[0]?.textContent || id} must be a finite number.`);
    });
    if (Number.isFinite(m.waccPct) && (m.waccPct <= -100 || m.waccPct > 1000)) errs.push('WACC must be greater than −100% and no more than 1,000% for this model.');
    if (Number.isFinite(m.growthPct) && (m.growthPct <= -100 || m.growthPct > 1000)) errs.push('Terminal growth must be greater than −100% and no more than 1,000%.');
    if (Number.isFinite(m.wacc) && Number.isFinite(m.growth) && m.wacc <= m.growth) errs.push('WACC must be greater than terminal growth (g). The Gordon growth denominator must be positive.');
    if (Number.isFinite(m.shares) && m.shares <= 0) errs.push('Diluted shares must be greater than zero to calculate value per share.');
    if (Number.isFinite(m.exitMultiple) && m.exitMultiple < 0) errs.push('Exit multiple cannot be negative.');
    if (m.method === 'multiple' && Number.isFinite(m.exitMultiple) && m.exitMultiple < 0) errs.push('A non-negative exit multiple is required for the selected method.');
    return [...new Set(errs)];
  }
  function formatCell(n) { return Number.isFinite(n) ? fmtM(n) : '—'; }
  function setText(id, text) { $(id).textContent = text; }
  function pvExplicit(m, rate = m.wacc) {
    return m.fcfs.reduce((sum, fcf, i) => sum + fcf / Math.pow(1 + rate, i + 1), 0);
  }
  function terminalValue(m, method = m.method, rate = m.wacc, growth = m.growth) {
    const finalFcf = m.fcfs[m.fcfs.length - 1];
    if (method === 'multiple') return finalFcf * m.exitMultiple;
    if (rate <= growth) return NaN;
    return finalFcf * (1 + growth) / (rate - growth);
  }
  function calc(m, method = m.method, rate = m.wacc, growth = m.growth) {
    const tv = terminalValue(m, method, rate, growth);
    const pvTV = tv / Math.pow(1 + rate, m.fcfs.length);
    const explicit = pvExplicit(m, rate);
    const ev = explicit + pvTV;
    const equity = ev - m.netDebt;
    return { tv, pvTV, explicit, ev, equity, perShare: m.shares > 0 ? equity / m.shares : NaN };
  }
  function updateSchedule(m, valid) {
    const body = $('scheduleBody'), foot = $('scheduleFoot');
    if (!valid) { body.innerHTML = '<tr><td colspan="5">Unavailable until assumptions are valid.</td></tr>'; foot.innerHTML = ''; return; }
    let cum = 0;
    body.innerHTML = m.fcfs.map((fcf, i) => {
      const df = 1 / Math.pow(1 + m.wacc, i + 1), pv = fcf * df;
      cum += pv;
      return `<tr><td>Year ${i + 1}</td><td>${fmtM(fcf)}</td><td>${numberFmt.format(df)}</td><td>${fmtM(pv)}</td><td>${fmtM(cum)}</td></tr>`;
    }).join('');
    foot.innerHTML = `<tr><td>Explicit total</td><td>${fmtM(m.fcfs.reduce((a,b)=>a+b,0))}</td><td>—</td><td>${fmtM(cum)}</td><td>${fmtM(cum)}</td></tr>`;
  }
  function updateChart(values, valid) {
    const chart = $('bridgeChart');
    if (!valid) { chart.setAttribute('aria-label','Valuation bridge unavailable because assumptions are invalid.'); chart.innerHTML='<div class="chart-unavailable">Enter valid assumptions to view the valuation bridge.</div>'; return; }
    const bars = [
      { label:'PV · FCF', value:values.explicit, color:'#74ddd1' },
      { label:'PV · TV', value:values.pvTV, color:'#bdc2b4' },
      { label:'EV', value:values.ev, color:'#e8e5d9' },
      { label:'Equity', value:values.equity, color:'#74ddd1' }
    ];
    const maxAbs = Math.max(1, ...bars.map(b => Math.abs(b.value)));
    chart.setAttribute('aria-label', `Valuation bridge in USD millions: present value of explicit cash flows ${fmtM(values.explicit)}, present value of terminal value ${fmtM(values.pvTV)}, enterprise value ${fmtM(values.ev)}, implied equity value ${fmtM(values.equity)}.`);
    chart.innerHTML = bars.map(b => {
      const height = Math.max(2, Math.abs(b.value) / maxAbs * 78);
      return `<div class="chart-bar-group"><span class="chart-bar-value">${esc(compactFmt.format(b.value))}</span><div class="chart-bar" style="--bar-height:${height}px;--bar-color:${b.color}" aria-hidden="true"></div><span class="chart-bar-label">${b.label}</span></div>`;
    }).join('');
  }
  function updateSensitivity(m) {
    const waccs = [-2,-1,0,1,2].map(d => m.waccPct + d), growths = [-1, -.5, 0, .5, 1].map(d => m.growthPct + d);
    $('sensitivityHead').innerHTML = `<tr><th scope="col">WACC \ g</th>${growths.map(g=>`<th scope="col">${percent(g)}</th>`).join('')}</tr>`;
    const grid = [], baseCol = growths.findIndex(g => Math.abs(g-m.growthPct)<1e-8), baseRow = waccs.findIndex(w => Math.abs(w-m.waccPct)<1e-8);
    waccs.forEach((w, ri) => growths.forEach((g, ci) => {
      if (w <= g || w <= -100 || g <= -100 || !Number.isFinite(m.shares) || m.shares <= 0) { grid.push({ri,ci,v:NaN}); return; }
      const result = calc(m, 'growth', w/100, g/100);
      grid.push({ri,ci,v:result.perShare});
    }));
    const finite = grid.map(x=>x.v).filter(Number.isFinite), min=Math.min(...finite), max=Math.max(...finite);
    $('sensitivityBody').innerHTML = waccs.map((w,ri) => `<tr><th scope="row">${percent(w)}</th>${growths.map((g,ci)=>{
      const item=grid.find(x=>x.ri===ri&&x.ci===ci), invalid=!Number.isFinite(item.v), isBase=ri===baseRow&&ci===baseCol;
      let color='';
      if (!invalid && max>min) { const t=(item.v-min)/(max-min); color=` style="background:${t<.45?`rgba(39,62,59,${.72+t*.25})`:t<.75?`rgba(43,91,82,${.8+t*.13})`:`rgba(56,125,111,${.82+t*.16})`}"`; }
      return `<td${invalid?' class="invalid-cell"':`${isBase?' class="base-cell':''}${Number.isFinite(item.v)&&item.v<0?' negative-cell':''}`}"${color} ${invalid?'aria-label="Unavailable: WACC must exceed growth"':`aria-label="${fmtShare(item.v)} dollars per diluted share${isBase?', base case':''}"`}>${invalid?'—':fmtShare(item.v)}</td>`;
    }).join('')}</tr>`).join('');
  }
  function recalculate() {
    const m = modelInputs(), errs=validate(m), valid=errs.length===0;
    const validation=$('validation');
    validation.hidden=valid;
    validation.textContent=errs.join(' ');
    $('exitField').hidden=m.method!=='multiple';
    document.querySelector('.summary-status').classList.toggle('invalid',!valid);
    $('statusDot').classList.toggle('invalid',!valid);
    if (!valid) {
      ['headlinePerShare','headlineEV','headlineEquity','pvExplicit','pvTerminal','bridgeEV','bridgeEquity','bridgeDebt'].forEach(id=>setText(id,'—'));
      setText('statusText','Check inputs'); setText('statusDetail','Outputs unavailable');
      updateSchedule(m,false); updateChart(null,false); updateSensitivity(m);
      $('bridgeFootnote').textContent='Unavailable · resolve input issues to calculate.';
      return;
    }
    const v=calc(m);
    const overflow=[v.tv,v.pvTV,v.explicit,v.ev,v.equity,v.perShare].some(x=>!Number.isFinite(x));
    if (overflow) {
      validation.hidden=false; validation.textContent='The selected assumptions produce a non-finite result. Adjust extreme values; outputs are unavailable.';
      ['headlinePerShare','headlineEV','headlineEquity','pvExplicit','pvTerminal','bridgeEV','bridgeEquity','bridgeDebt'].forEach(id=>setText(id,'—'));
      setText('statusText','Unavailable'); setText('statusDetail','Mathematical overflow'); updateSchedule(m,false); updateChart(null,false); updateSensitivity(m); return;
    }
    setText('headlinePerShare',`$${fmtShare(v.perShare)}`); setText('headlineEV',fmtM(v.ev)); setText('headlineEquity',fmtM(v.equity));
    setText('pvExplicit',fmtM(v.explicit)); setText('pvTerminal',fmtM(v.pvTV)); setText('bridgeEV',fmtM(v.ev)); setText('bridgeDebt',`− ${fmtM(m.netDebt)}`); setText('bridgeEquity',fmtM(v.equity));
    setText('statusText','Scenario ready'); setText('statusDetail',m.method==='growth'?'Perpetuity growth selected':'Exit-multiple cross-check selected');
    setText('bridgeFootnote',`Terminal method: ${m.method==='growth'?'perpetuity growth':'exit multiple'} · discounted from Year 5 · USD millions.`);
    updateSchedule(m,true); updateChart(v,true); updateSensitivity(m);
  }
  $('resetButton').addEventListener('click', () => {
    EXAMPLE.fcfs.forEach((v,i)=>{ $(`fcf${i+1}`).value=v; });
    $('wacc').value=EXAMPLE.wacc; $('growth').value=EXAMPLE.growth; $('netDebt').value=EXAMPLE.netDebt; $('shares').value=EXAMPLE.shares;
    $('terminalMethod').value=EXAMPLE.method; $('exitMultiple').value=EXAMPLE.exitMultiple; recalculate(); $('wacc').focus();
  });
  inputIds.forEach(id => $(id).addEventListener('input', recalculate));
  $('terminalMethod').addEventListener('change',recalculate);
  recalculate();
})();
