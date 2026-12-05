const get=id=>document.getElementById(id),city=cityRenderer(get('city'));
const rules={fifo:'Earliest arrival first',harbor:'Harbor priority',market:'Market priority'};
let shift=[],t=0,running=!matchMedia('(prefers-reduced-motion: reduce)').matches,last=0,previousBoard='';
function clock(time){const s=Math.round(time*60);return '22:'+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function updateBoard(){
 const arrived=shift.filter(n=>n.arrival<=t),waiting=arrived.filter(n=>n.start>t),cleared=arrived.filter(n=>n.end<=t);
 const active=arrived.find(n=>n.start<=t&&n.end>t),upcoming=shift.filter(n=>n.start>t).sort((a,b)=>a.start-b.start).slice(0,3);
 get('clock').textContent=clock(t);get('time').value=t;get('waiting').textContent=waiting.length;get('cleared').textContent=cleared.length;
 get('signal').textContent=active?active.id+' has the crossing until '+clock(active.end)+'.':'Crossing clear.';
 const html=upcoming.map(n=>'<div class="arrival"><b class="'+(n.line==='harbor'?'amber':'mint')+'">'+n.id+' · '+n.line.toUpperCase()+'</b><span>Dispatch '+clock(n.start)+'</span></div>').join('')||'<small>No further dispatches scheduled.</small>';
 if(html!==previousBoard){get('board').innerHTML=html;previousBoard=html}
}
function controls(){get('play').textContent=running?'Pause':t>=30?'Replay':'Play'}
function draw(){city.render(shift,t);updateBoard();controls()}
function recalculate(){
 const h=+get('harbor').value,m=+get('market').value;
 get('hv').textContent=h+' min';get('mv').textContent=m+' min';
 let data=Object.keys(rules).map(rule=>{
  const schedule=buildSchedule(h,m,rule);if(rule===get('rule').value)shift=schedule;
  return [rule,...['harbor','market'].map(line=>{const ns=schedule.filter(n=>n.line===line);return ns.reduce((sum,n)=>sum+n.start-n.arrival,0)/ns.length})];
 });const max=Math.max(1,...data.flatMap(row=>row.slice(1)));
 get('results').innerHTML=data.map(([rule,a,b])=>'<div class="result"><b>'+rules[rule]+'</b>'+[a,b].map((v,i)=>'<div class="bars"><span>'+(i?'Market':'Harbor')+'</span><span class="track"><i style="width:'+100*v/max+'%"></i></span><span>'+v.toFixed(1)+' min</span></div>').join('')+'</div>').join('');draw();
}
get('play').onclick=()=>{if(t>=30)t=0;running=!running;last=0;draw()};
get('restart').onclick=()=>{t=0;last=0;draw()};
get('time').oninput=()=>{running=false;t=+get('time').value;draw()};
get('camera').onclick=()=>{city.turn();draw()};
get('harbor').oninput=get('market').oninput=get('rule').onchange=recalculate;
new ResizeObserver(()=>draw()).observe(get('city'));
document.addEventListener('visibilitychange',()=>last=0);
function frame(now){if(!document.hidden&&running&&(!last||now-last>65)){if(last)t=Math.min(30,t+Math.min(now-last,250)/1400);last=now;if(t>=30)running=false;draw()}requestAnimationFrame(frame)}
recalculate();requestAnimationFrame(frame);
