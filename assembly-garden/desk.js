(()=>{const el=id=>document.getElementById(id),parts=gardenModel(STUDY.id),stage=el('view');
 let time=1,yaw=.66,pitch=.48,cut=false,blue=false,playing=false,last=0,raf=0,drag=null,dirty=false,svg='';
 function paint(){
   let result=gardenFrame(parts,time,yaw,pitch,cut);
   if(blue){result=result.replace('fill="url(#bg)"','fill="#183947"').replace('fill="url(#shade)"','fill="#183947"').replaceAll(/fill="rgb\([^)]+\)" stroke="rgb\([^)]+\)"/g,'fill="#20414e" stroke="#b4d6cf"').replaceAll('#685b47','#183947')}
   svg=result;stage.innerHTML=svg;el('time').value=Math.round(time*100);el('pct').value=Math.round(time*100)+'%';
   const chapter=Math.min(3,Math.max(0,Math.ceil(time*4)-1));el('chapter').textContent=time===0?'Garden plot':STUDY.stages[chapter]+(cut&&chapter===3?' · hidden':'');
   el('play').textContent=playing?'Pause':time>=1?'Replay build':'Play build';el('play').setAttribute('aria-pressed',playing);
   el('peel').textContent=cut?'Show outer layer':'Hide outer layer';el('peel').setAttribute('aria-pressed',cut);el('drawing').setAttribute('aria-pressed',blue);
   document.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',time>0&&+b.dataset.stage===chapter))
 }
 function tick(now){raf=0;if(playing&&!document.hidden){if(last&&now-last<70){schedule();return}if(last)time=Math.min(1,time+Math.min(160,now-last)/11000);last=now;if(time>=1)playing=false;dirty=true}if(dirty){dirty=false;paint()}if(playing&&!document.hidden)schedule()}
 function schedule(){if(!raf)raf=requestAnimationFrame(tick)}
 function refresh(){dirty=true;schedule()}
 el('play').onclick=()=>{if(!playing&&time>=1)time=0;playing=!playing;last=0;refresh()};
 el('time').oninput=()=>{playing=false;time=+el('time').value/100;refresh()};
 el('peel').onclick=()=>{cut=!cut;refresh()};el('drawing').onclick=()=>{blue=!blue;refresh()};
 document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{playing=false;cut=false;time=(+b.dataset.stage+1)/4;refresh()});
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{[yaw,pitch]=({ax:[.66,.48],plan:[0,1.53],side:[.015,.07]})[b.dataset.view];refresh()});
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};stage.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch=Math.max(.04,Math.min(1.54,pitch+(e.clientY-drag[1])*.007));drag=[e.clientX,e.clientY];refresh()};stage.onpointerup=stage.onpointercancel=()=>drag=null;
 stage.onkeydown=e=>{const v={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key];if(v){e.preventDefault();yaw+=v[0];pitch=Math.max(.04,Math.min(1.54,pitch+v[1]));refresh()}};
 el('save').onclick=()=>{paint();const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download='assembly-'+STUDY.id+'-'+Math.round(time*100)+'.svg';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)};
 document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden&&playing)schedule()});paint()
})();
