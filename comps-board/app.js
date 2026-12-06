(() => {
  'use strict';

  const EXAMPLE_PEERS = [
    {id:'p1',name:'Aster Cloud',ticker:'ASTR',marketCap:1840,debt:140,cash:220,revenue:520,ebitda:104,netIncome:58,selected:true},
    {id:'p2',name:'Beacon Logic',ticker:'BNCL',marketCap:1320,debt:90,cash:115,revenue:410,ebitda:82,netIncome:41,selected:true},
    {id:'p3',name:'Cedar Stack',ticker:'CDST',marketCap:960,debt:310,cash:80,revenue:360,ebitda:54,netIncome:22,selected:true},
    {id:'p4',name:'Delta Metric',ticker:'DLTM',marketCap:1480,debt:70,cash:290,revenue:470,ebitda:-18,netIncome:-46,selected:false},
    {id:'p5',name:'Ember Systems',ticker:'EMBR',marketCap:2210,debt:450,cash:180,revenue:610,ebitda:122,netIncome:0,selected:true}
  ];
  const EXAMPLE_TARGET = {name:'Northstar Systems',revenue:440,ebitda:88,netIncome:36,cash:95,debt:210};
  const FIELD_META = {
    marketCap:{label:'market capitalization',min:0}, debt:{label:'debt',min:0}, cash:{label:'cash',min:0},
    revenue:{label:'revenue',min:0}, ebitda:{label:'EBITDA'}, netIncome:{label:'net income'}
  };
  const METRICS = [
    {key:'evRevenue',medianId:'median-ev-revenue',rangeId:'range-ev-revenue',countId:'range-count-ev-revenue',label:'EV / Revenue'},
    {key:'evEbitda',medianId:'median-ev-ebitda',rangeId:'range-ev-ebitda',countId:'range-count-ev-ebitda',label:'EV / EBITDA'},
    {key:'pe',medianId:'median-pe',rangeId:'range-pe',countId:'range-count-pe',label:'P / E'}
  ];
  let peers = clone(EXAMPLE_PEERS);
  let sortState = {key:'name',direction:1};
  let idCounter = 6;

  function clone(value){return JSON.parse(JSON.stringify(value));}
  function el(id){return document.getElementById(id);}
  function esc(value){return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
  function inputNumber(value){if(value===null||value===undefined||String(value).trim()==='')return null;const n=Number(value);return Number.isFinite(n)?n:null;}
  function compact(value,digits=1){return new Intl.NumberFormat('en-US',{maximumFractionDigits:digits,minimumFractionDigits:0}).format(value);}
  function formatMultiple(value){return Number.isFinite(value)?`${compact(value,1)}×`:'—';}
  function formatMoney(value){if(!Number.isFinite(value))return '—';const abs=Math.abs(value);const digits=abs>=100?0:abs>=10?1:2;return `${value<0?'−':''}${compact(abs,digits)}`;}
  function peerValues(peer){
    const out={};
    for(const key of Object.keys(FIELD_META))out[key]=inputNumber(peer[key]);
    const missing=Object.keys(FIELD_META).filter(key=>out[key]===null);
    const negatives=Object.keys(FIELD_META).filter(key=>FIELD_META[key].min===0&&out[key]!==null&&out[key]<0);
    const valid=missing.length===0&&negatives.length===0;
    const ev=valid?out.marketCap+out.debt-out.cash:null;
    let evRevenue=null,evEbitda=null,pe=null;
    if(valid&&ev>0&&out.revenue>0)evRevenue=ev/out.revenue;
    if(valid&&ev>0&&out.ebitda>0)evEbitda=ev/out.ebitda;
    if(valid&&out.marketCap>0&&out.netIncome>0)pe=out.marketCap/out.netIncome;
    return {...out,ev,evRevenue,evEbitda,pe,valid,missing,negatives};
  }
  function reasonFor(peer,key){
    if(!peer.valid)return `Invalid ${peer.missing.length?`input: ${peer.missing.map(k=>FIELD_META[k].label).join(', ')}`:`negative ${peer.negatives.map(k=>FIELD_META[k].label).join(', ')}`}`;
    if(key==='evRevenue'){
      if(peer.ev<=0)return 'EV ≤ 0'; if(peer.revenue===0)return 'Revenue = 0'; if(peer.revenue<0)return 'Revenue < 0';
    }
    if(key==='evEbitda'){
      if(peer.ev<=0)return 'EV ≤ 0'; if(peer.ebitda===0)return 'EBITDA = 0'; if(peer.ebitda<0)return 'EBITDA < 0';
    }
    if(key==='pe'){
      if(peer.marketCap<=0)return 'Mkt cap ≤ 0'; if(peer.netIncome===0)return 'Earnings = 0'; if(peer.netIncome<0)return 'Earnings < 0';
    }
    return 'NM';
  }
  function renderTable(){
    const tbody=el('peer-body');
    const sorted=peers.slice().sort((a,b)=>{
      const av=sortValue(a,sortState.key),bv=sortValue(b,sortState.key);
      if(av===null&&bv===null)return 0;if(av===null)return 1;if(bv===null)return -1;
      return (typeof av==='string'?av.localeCompare(bv):av-bv)*sortState.direction;
    });
    tbody.innerHTML=sorted.map(peer=>{
      const calc=peerValues(peer);
      const textField=(field,label,value,css='')=>`<input class="peer-text ${css}" type="text" maxlength="${field==='name'?48:10}" data-id="${esc(peer.id)}" data-field="${field}" value="${esc(value??'')}" aria-label="${esc(label)} for ${esc(peer.name||'unnamed peer')}" autocomplete="off">`;
      const numField=(field,label)=>`<input class="peer-number" type="number" step="any" ${FIELD_META[field].min===0?'min="0"':''} inputmode="decimal" data-id="${esc(peer.id)}" data-field="${field}" value="${peer[field]===null||peer[field]===undefined?'':esc(peer[field])}" aria-label="${esc(label)} for ${esc(peer.name||'unnamed peer')}" autocomplete="off">`;
      const calcCell=(key,value)=>{
        if(value!==null&&Number.isFinite(value))return `<td class="calc-cell ${key==='ev'?'ev-cell':''}" data-out="${key}">${key==='ev'?formatMoney(value):formatMultiple(value)}</td>`;
        const why=reasonFor(calc,key);
        return `<td class="calc-cell na" data-out="${key}" title="${esc(why)}">NM<span class="cell-reason">${esc(why)}</span></td>`;
      };
      return `<tr class="peer-row ${peer.selected?'selected-row':''}" data-row="${esc(peer.id)}">
        <td><label class="peer-check-label"><input class="peer-check" type="checkbox" data-id="${esc(peer.id)}" ${peer.selected?'checked':''} aria-label="Include ${esc(peer.name||'unnamed peer')} in selected-peer valuation ranges"></label></td>
        <td class="company-cell"><div class="company-editor"><span class="ticker-dot" aria-hidden="true"></span>${textField('name','Company name',peer.name)}${textField('ticker','Synthetic ticker',peer.ticker,'ticker-input')}</div></td>
        <td>${numField('marketCap','Market capitalization')}</td><td>${numField('debt','Debt')}</td><td>${numField('cash','Cash')}</td><td>${numField('revenue','Revenue')}</td><td>${numField('ebitda','EBITDA')}</td><td>${numField('netIncome','Net income')}</td>
        ${calcCell('ev',calc.ev)}${calcCell('evRevenue',calc.evRevenue)}${calcCell('evEbitda',calc.evEbitda)}${calcCell('pe',calc.pe)}
        <td><button class="remove-button" type="button" data-remove="${esc(peer.id)}" aria-label="Remove ${esc(peer.name||'unnamed peer')}">×</button></td>
      </tr>`;
    }).join('');
    el('peer-count').textContent=`${peers.length} ${peers.length===1?'peer':'peers'}`;
    document.querySelectorAll('.sort-button').forEach(button=>{
      const active=button.dataset.sort===sortState.key;
      button.setAttribute('aria-sort',active?(sortState.direction===1?'ascending':'descending'):'none');
      const mark=button.querySelector('.sort-mark');if(mark)mark.textContent=active?(sortState.direction===1?'↑':'↓'):'↕';
    });
    const valid=peers.map(peerValues).filter(p=>p.valid);
    el('valid-count').textContent=`${valid.length} of ${peers.length} peers have valid base inputs`;
  }
  function sortValue(peer,key){
    const v=peerValues(peer);
    if(key==='name')return (peer.name||'').toLowerCase();
    if(key==='ev'||key==='evRevenue'||key==='evEbitda'||key==='pe')return v[key];
    return v[key]===undefined?null:v[key];
  }
  function median(values){if(!values.length)return null;const a=values.slice().sort((x,y)=>x-y);const m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;}
  function targetRead(){
    const fields={revenue:'target-revenue',ebitda:'target-ebitda',netIncome:'target-income',cash:'target-cash',debt:'target-debt'};
    const target={name:el('target-name').value.trim()||'Target company'};let valid=true;
    for(const [field,id] of Object.entries(fields)){
      const input=el(id),value=inputNumber(input.value);
      const required=(field==='revenue'||field==='cash'||field==='debt');
      const invalid=input.value.trim()===''||value===null||(required&&value<0);
      input.setAttribute('aria-invalid',invalid?'true':'false');
      target[field]=invalid?null:value;
      if(invalid)valid=false;
    }
    target.baseValid=valid;
    return target;
  }
  function metricPeerValue(peer,key){return peerValues(peer)[key];}
  function calcTargetRange(key,multipleValues,target){
    const validMultiples=multipleValues.filter(Number.isFinite);
    if(!validMultiples.length)return {value:null,count:0,reason:'No selected peers with a valid multiple'};
    const input=key==='evRevenue'?target.revenue:key==='evEbitda'?target.ebitda:target.netIncome;
    if(input===null)return {value:null,count:validMultiples.length,reason:`Target ${key==='evRevenue'?'revenue':key==='evEbitda'?'EBITDA':'net income'} is blank or invalid`};
    if(input<=0)return {value:null,count:validMultiples.length,reason:`Target ${key==='evRevenue'?'revenue':key==='evEbitda'?'EBITDA':'earnings'} must be positive`};
    const low=Math.min(...validMultiples)*input,high=Math.max(...validMultiples)*input;
    if(key==='pe')return {value:[low,high],count:validMultiples.length,reason:''};
    if(target.cash===null||target.debt===null)return {value:null,count:validMultiples.length,reason:'Target cash or debt is blank or invalid'};
    return {value:[low-target.debt+target.cash,high-target.debt+target.cash],count:validMultiples.length,reason:''};
  }
  function renderCalculations(){
    const target=targetRead();
    const all=peers.map(peerValues);
    const selected=peers.filter(peer=>peer.selected).map(peerValues);
    const statuses=[];
    for(const metric of METRICS){
      const values=all.map(p=>p[metric.key]).filter(Number.isFinite);
      const med=median(values);
      el(metric.medianId).textContent=med===null?'—':formatMultiple(med);
      el(metric.medianId).setAttribute('aria-label',med===null?`No valid peer median for ${metric.label}`:`Median ${metric.label} ${compact(med,2)} times across ${values.length} valid peers`);
      const range=calcTargetRange(metric.key,selected.map(p=>p[metric.key]),target);
      const rangeEl=el(metric.rangeId),countEl=el(metric.countId);
      if(range.value){rangeEl.textContent=`${formatMoney(range.value[0])} – ${formatMoney(range.value[1])}`;rangeEl.setAttribute('aria-label',`Implied equity value range ${formatMoney(range.value[0])} to ${formatMoney(range.value[1])} million dollars`);countEl.textContent=`${range.count} selected peer${range.count===1?'':'s'} · low–high`;
      }else{rangeEl.textContent='Unavailable';rangeEl.setAttribute('aria-label',`Implied equity range unavailable: ${range.reason}`);countEl.textContent=range.reason;statuses.push(`${metric.label}: ${range.reason}.`);}
      if(values.length===0)statuses.push(`${metric.label}: no valid peer multiples; median unavailable.`);
    }
    const validPeerCount=all.filter(p=>p.valid).length;
    el('snapshot-status').textContent=statuses.length?statuses.join(' '):`Valid peer medians use ${validPeerCount} peer${validPeerCount===1?'':'s'}; selected-peer ranges use the minimum and maximum qualifying multiple for each method. Amounts are USD millions.`;
    drawChart(all);
  }
  function drawChart(peerCalcs){
    const chart=el('distribution-chart');
    const data=peerCalcs.map((p,i)=>({peer:peers[i],calc:p,index:i})).filter(x=>Number.isFinite(x.calc.evEbitda));
    if(!data.length){chart.innerHTML='<div class="chart-empty" role="img" aria-label="No valid EV to EBITDA observations. Positive EBITDA and positive enterprise value are required.">No valid EV / EBITDA observations.<br>Positive EBITDA and positive enterprise value are required.</div>';return;}
    const vals=data.map(x=>x.calc.evEbitda),med=median(vals),maxVal=Math.max(...vals),minVal=Math.min(0,...vals),range=Math.max(maxVal-minVal,1),pad=42,w=760,h=150,axisY=111,left=pad,right=w-pad;
    const x=value=>left+(value-minVal)/range*(right-left);
    const labels=data.map((d,i)=>({d,y:36+(i%3)*20}));
    const ticks=5,axis=[];
    for(let i=0;i<=ticks;i++){const value=minVal+(maxVal-minVal)*i/ticks,px=left+(right-left)*i/ticks;axis.push(`<line x1="${px}" y1="${axisY}" x2="${px}" y2="${axisY+4}" stroke="#bfc3bc"/><text x="${px}" y="${axisY+19}" text-anchor="middle" fill="#858d85" font-size="10" font-family="system-ui">${compact(value,1)}×</text>`);if(i>0&&i<ticks)axis.push(`<line x1="${px}" y1="19" x2="${px}" y2="${axisY}" stroke="#efeee8"/>`);}
    const medianX=x(med);
    const medianLine=`<line x1="${medianX}" y1="15" x2="${medianX}" y2="${axisY}" stroke="#e87960" stroke-width="2"/><text x="${medianX}" y="11" text-anchor="middle" fill="#b85943" font-size="9" font-weight="700" font-family="system-ui">MEDIAN ${compact(med,1)}×</text>`;
    const dots=labels.map(({d,y})=>{
      const cx=x(d.calc.evEbitda),fill=d.peer.selected?'#254dd8':'#9aa39c',stroke=d.peer.selected?'#fffefa':'#fffefa',name=(d.peer.name||'Unnamed peer').replace(/[&<>"']/g,'');
      return `<g><circle cx="${cx}" cy="${y}" r="6" fill="${fill}" stroke="${stroke}" stroke-width="2"><title>${esc(name)}: ${compact(d.calc.evEbitda,2)}× EV / EBITDA${d.peer.selected?' · selected':''}</title></circle><text x="${cx}" y="${y-9}" text-anchor="middle" fill="#626c64" font-size="8" font-family="system-ui">${esc((d.peer.ticker||d.peer.name||'Peer').slice(0,10))}</text></g>`;
    }).join('');
    chart.innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="chart-svg-title chart-svg-desc"><title id="chart-svg-title">EV to EBITDA peer distribution</title><desc id="chart-svg-desc">${data.length} valid observations. Peer median is ${compact(med,2)} times. Cobalt dots are selected peers; gray dots are unselected.</desc><line x1="${left}" y1="${axisY}" x2="${right}" y2="${axisY}" stroke="#bfc3bc"/>${axis.join('')}${medianLine}${dots}</svg>`;
  }
  function renderAll(){renderTable();renderCalculations();}
  function onPeerInput(event){
    const input=event.target;
    const id=input.dataset.id,field=input.dataset.field;
    if(!id||!field)return;
    const peer=peers.find(item=>item.id===id);if(!peer)return;
    peer[field]=field==='name'||field==='ticker'?input.value:input.value===''?null:inputNumber(input.value);
    if(field==='name'||field==='ticker'){
      const row=input.closest('tr');const checkbox=row?.querySelector('.peer-check');
      if(checkbox)checkbox.setAttribute('aria-label',`Include ${peer.name||'unnamed peer'} in selected-peer valuation ranges`);
      const allInputs=row?.querySelectorAll('.peer-text,.peer-number');allInputs?.forEach(node=>node.setAttribute('aria-label',`${node.dataset.field==='name'?'Company name':node.dataset.field==='ticker'?'Synthetic ticker':FIELD_META[node.dataset.field]?.label||node.dataset.field} for ${peer.name||'unnamed peer'}`));
      if(field==='name'){const remove=row?.querySelector('.remove-button');if(remove)remove.setAttribute('aria-label',`Remove ${peer.name||'unnamed peer'}`);}
    }
    if(FIELD_META[field]){
      const n=inputNumber(input.value),minimum=FIELD_META[field].min;
      const invalid=input.value!==''&&(n===null||(minimum!==undefined&&n<minimum));
      input.setAttribute('aria-invalid',invalid?'true':'false');
      const row=input.closest('tr');
      row?.querySelectorAll('.peer-number').forEach(node=>{const v=inputNumber(node.value),min=FIELD_META[node.dataset.field]?.min;node.setAttribute('aria-invalid',node.value!==''&&(v===null||(min!==undefined&&v<min))?'true':'false');});
    }
    renderCalculations();
    if(FIELD_META[field])refreshRow(peer);
  }
  function refreshRow(peer){
    const row=document.querySelector(`[data-row="${CSS.escape(peer.id)}"]`);if(!row)return;
    const calc=peerValues(peer);
    for(const key of ['ev','evRevenue','evEbitda','pe']){
      const cell=row.querySelector(`[data-out="${key}"]`);if(!cell)continue;
      const value=calc[key];
      if(value!==null&&Number.isFinite(value)){cell.className=`calc-cell ${key==='ev'?'ev-cell':''}`;cell.removeAttribute('title');cell.textContent=key==='ev'?formatMoney(value):formatMultiple(value);}
      else{const why=reasonFor(calc,key);cell.className='calc-cell na';cell.title=why;cell.innerHTML=`NM<span class="cell-reason">${esc(why)}</span>`;}
    }
    const check=row.querySelector('.peer-check');row.classList.toggle('selected-row',Boolean(check?.checked));
    el('valid-count').textContent=`${peers.map(peerValues).filter(p=>p.valid).length} of ${peers.length} peers have valid base inputs`;
  }
  function bind(){
    el('peer-body').addEventListener('input',onPeerInput);
    el('peer-body').addEventListener('change',event=>{
      const input=event.target;if(input.matches('.peer-check')){const peer=peers.find(p=>p.id===input.dataset.id);if(peer){peer.selected=input.checked;input.closest('tr').classList.toggle('selected-row',input.checked);renderCalculations();}}
      if(input.matches('input[type="number"]'))onPeerInput(event);
    });
    el('peer-body').addEventListener('click',event=>{
      const button=event.target.closest('[data-remove]');if(!button)return;
      peers=peers.filter(peer=>peer.id!==button.dataset.remove);renderAll();
    });
    document.querySelectorAll('.sort-button').forEach(button=>button.addEventListener('click',()=>{
      const key=button.dataset.sort;
      sortState={key,direction:sortState.key===key?-sortState.direction:1};renderTable();
    }));
    el('target-form').addEventListener('input',renderCalculations);
    el('add-peer').addEventListener('click',()=>{
      const id=`p${idCounter++}`;
      peers.push({id,name:'New peer',ticker:'NEW',marketCap:0,debt:0,cash:0,revenue:0,ebitda:0,netIncome:0,selected:true});
      renderAll();
      const field=document.querySelector(`[data-id="${CSS.escape(id)}"][data-field="name"]`);field?.focus();field?.select();
    });
    el('reset-button').addEventListener('click',()=>{
      peers=clone(EXAMPLE_PEERS);idCounter=6;sortState={key:'name',direction:1};
      el('target-name').value=EXAMPLE_TARGET.name;
      el('target-revenue').value=EXAMPLE_TARGET.revenue;
      el('target-ebitda').value=EXAMPLE_TARGET.ebitda;
      el('target-income').value=EXAMPLE_TARGET.netIncome;
      el('target-cash').value=EXAMPLE_TARGET.cash;
      el('target-debt').value=EXAMPLE_TARGET.debt;
      document.querySelectorAll('#target-form input').forEach(input=>input.removeAttribute('aria-invalid'));
      el('peer-error').textContent='Example assumptions restored.';
      renderAll();
    });
  }
  bind();
  // Add constraints to synthetic rows through input attributes as well as calculation checks.
  renderAll();
})();
