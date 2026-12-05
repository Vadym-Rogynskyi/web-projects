const get=id=>document.getElementById(id);
const presets=[...document.querySelectorAll('[data-preset]')];
const format=n=>n===null?'No fill':n.toLocaleString('en-US',{maximumFractionDigits:2});
let angle=0,timer=null,step=0;
function refresh(){
  const a=+get('a').value,b=+get('b').value,v=measure(a,b);
  get('aout').textContent=a;get('bout').textContent=b;
  get('insight').textContent=explain(lab.slug,a,b);get('value').textContent=format(v);get('unit').textContent=v===null?'':lab.unit;
  get('scene').innerHTML=drawScene(lab.slug,a,b,lab.color,angle);
  const rows=[...lab.presets.map(([name,x,y])=>[name,measure(x,y)]),['Your settings',v]];
  const max=Math.max(1,...rows.map(row=>row[1]||0));
  get('bars').replaceChildren(...rows.map(([name,num])=>{
    const row=document.createElement('div');row.className='barrow';
    const title=document.createElement('span'),amount=document.createElement('b'),track=document.createElement('div'),bar=document.createElement('i');
    title.textContent=name;amount.textContent=format(num)+(num===null?'':' '+lab.unit);
    track.className='track';bar.style.width=100*(num||0)/max+'%';track.append(bar);row.append(title,amount,track);return row;
  }));
  presets.forEach((button,i)=>button.setAttribute('aria-pressed',lab.presets[i][1]===a&&lab.presets[i][2]===b));
}
function stop(){clearInterval(timer);timer=null;get('play').textContent='Play sequence';get('play').setAttribute('aria-pressed',false)}
function choose(i){get('a').value=lab.presets[i][1];get('b').value=lab.presets[i][2];refresh()}
presets.forEach((button,i)=>button.onclick=()=>{stop();choose(i)});
for(const id of ['a','b'])get(id).oninput=()=>{stop();refresh()};
get('turn').onclick=()=>{angle+=Math.PI/4;refresh()};
get('play').onclick=()=>{if(timer!==null){stop();return}step=0;choose(step);get('play').textContent='Pause sequence';get('play').setAttribute('aria-pressed',true);timer=setInterval(()=>choose(step=(step+1)%lab.presets.length),2800)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});refresh();
