const get=id=>document.getElementById(id),[plate,firstSeed,slug]=PLATE;
let seed=firstSeed,swapped=false,timer=null,frame=0,svg='';
function render(){
 cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
 const a=+get('a').value,b=+get('b').value;
 svg=printPlate(plate,a,b,seed,swapped);get('art').innerHTML=svg;get('av').value=a;get('bv').value=b;
 get('ink').setAttribute('aria-pressed',swapped);get('status').textContent='Edition '+seed+' · 1280 × 960 px';
 });
}
function stop(){clearInterval(timer);timer=null;get('auto').textContent='Auto editions';get('auto').setAttribute('aria-pressed','false')}
function next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;render()}
get('a').oninput=get('b').oninput=()=>{stop();render()};get('ink').onclick=()=>{stop();swapped=!swapped;render()};get('new').onclick=()=>{stop();next()};
get('auto').onclick=()=>{if(timer!==null){stop();return}next();timer=setInterval(next,2800);get('auto').textContent='Pause editions';get('auto').setAttribute('aria-pressed','true')};
get('reset').onclick=()=>{stop();for(const id of ['a','b'])get(id).value=get(id).defaultValue;seed=firstSeed;swapped=false;render()};
get('save').onclick=()=>{stop();const source=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'})),img=new Image();
 const filename=slug+'-'+seed+'-'+get('a').value+'-'+get('b').value+(swapped?'-reverse':'')+'.png';
 img.onload=()=>{URL.revokeObjectURL(source);const c=document.createElement('canvas');c.width=1280;c.height=960;c.getContext('2d').drawImage(img,0,0,1280,960);c.toBlob(blob=>{if(!blob){get('status').textContent='Export failed. Please try again.';return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.download=filename;a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);get('status').textContent='PNG ready · 1280 × 960 px'},'image/png')};
 img.onerror=()=>{URL.revokeObjectURL(source);get('status').textContent='Export failed. Please try again.'};img.src=source;
};document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});render();
