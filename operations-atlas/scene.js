function drawScene(kind,a,b,color,turn=0){
  const blocks=[],features=[];
  const angle=.66+turn, cos=Math.cos(angle), sin=Math.sin(angle);
  function p(x,y,z){return [240+(x*cos-z*sin)*5,154+(x*sin+z*cos)*2.3-y*4.7]}
  function points(coords){return coords.map(q=>p(...q).map(n=>n.toFixed(1)).join(',')).join(' ')}
  function tint(c,k){return '#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('')}
  function polygon(verts,c){return '<polygon points="'+points(verts)+'" fill="'+c+'" stroke="#14201e" stroke-width=".5" stroke-linejoin="round"/>'}
  function box(x,z,w,d,h,c,y=0){
    const X=x+w,Z=z+d,Y=y+h;
    const corners=[[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]];
    let shapes='';
    if(cos>=0)shapes+=polygon([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],tint(c,.70));else shapes+=polygon([[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]],tint(c,.70));
    if(sin>=0)shapes+=polygon([[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z]],tint(c,.52));else shapes+=polygon([[x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z]],tint(c,.52));
    shapes+=polygon(corners,c);blocks.push([(x+w/2)*sin+(z+d/2)*cos+y*1.35,shapes]);
  }
  function stripe(x,z,w,d,c){features.push(polygon([[x,.08,z],[x+w,.08,z],[x+w,.08,z+d],[x,.08,z+d]],c))}
  function person(x,z,c){box(x,z,1.4,1.4,2.7,c);box(x+.15,z+.15,1.1,1.1,1,'#e8c8a1',2.7)}
  function crate(x,z,c,y=0){box(x,z,3,3,2.8,c,y);box(x+1.22,z,.55,3,.1,'#f5dbab',y+2.8)}
  box(-26,-17,52,34,1.5,'#768981',-1.6);
  if(kind==='service-desk'){for(let i=0;i<a;i++){let x=-22+i*5.7;box(x,-10,4.4,3,4,color);box(x+1,-9.5,2,.6,1.8,'#354c4a',4)}for(let i=0;i<Math.ceil(b/2);i++)person(-21+i%10*4.4,1+Math.floor(i/10)*3.3,i%3?color:'#acb6a9')}
  if(kind==='line-balance'){box(-23,-3,45,7,2,'#84918a');[a,b,60].forEach((t,i)=>{let x=-21+i*15;box(x,-7,10,12,4,'#6c8380');box(x+1,-6,8,10,t/12,color,4);box(x+2,-5,2,3,.5,'#e7ddaa',4+t/12)});}
  if(kind==='batch-clock'){for(let i=0;i<a;i++){let x=-22+(i%4)*11,z=-12+Math.floor(i/4)*9;box(x,z,9,6,1.5,'#6c7b77');box(x,z,9*b/(35+b),6,3.5,'#ebd6ab',1.5);box(x+9*b/(35+b),z,9*35/(35+b),6,3.5,color,1.5)}}
  if(kind==='dock-window'){for(let i=0;i<a;i++){let x=-23+i*7.9;box(x,-12,6,7,6,color);box(x+1,-5,4,2,4,'#52655d');box(x+1,0,4,8,3.6,'#cbd4c8');box(x+1,8,4,3,2.8,color);for(let j=0;j<Math.floor(240/b);j++)stripe(x+j%4*1.4,13+Math.floor(j/4),1,.7,color)}}
  if(kind==='stock-signal'){for(let i=0;i<3;i++){let z=-12+i*10;box(-22,z,44,5,.8,'#7a8980');for(let j=0;j<11;j++){let h=Math.ceil((a*b+30)/25);if(i*11+j<h)crate(-21+j*3.85,z+.6,color,.8)}}}
  if(kind==='return-loop'){[200,2*a,2*a*b/100].forEach((n,i)=>{let x=-22+i*15;box(x,-8,11,15,1,'#556d62');box(x+1,-7,9,13,n/12,i===2?color:'#b7bea7',1)})}
  if(kind==='court-sheet'){let cols=Math.min(a,5),w=42/cols;for(let i=0;i<a;i++){let x=-22+(i%cols)*w,z=-13+Math.floor(i/cols)*14;stripe(x,z,w-1,12,'#cfdda7');stripe(x+.4,z+.4,w-1.8,11.2,'#527959');stripe(x+.4,z+5.85,w-1.8,.30,'#ffffff');box(x+.15,z+5.9,w-1.3,.2,1,'#e9ecda');} }
  if(kind==='pick-path'){let gap=43/a,len=b*.65;for(let i=0;i<a;i++){let x=-22+i*gap;box(x,-len/2,Math.min(gap*.5,2.5),len,2,'#a58d6e');stripe(x+gap*.65,-len/2,.65,len,color);if(i<a-1)stripe(x+gap*.65,i%2?-len/2:len/2,gap,.65,color)}}
  if(kind==='refill-bench'){box(-10,-7,20,16,1,'#718b87');box(-9,-6,18,14,5,'#72aebe',1);box(-10,-7,1,16,12,'#b0ccc7');box(-10,-7,20,1,12,'#b0ccc7');box(-23,-6,13,2,2,color,10);box(10,4,12,2,2,'#d8ac88',2);for(let i=0;i<Math.ceil(a/5);i++)stripe(-24+i*1.6,-14,1,3,color);for(let i=0;i<Math.ceil(b/5);i++)stripe(12+i*1.6,10,1,3,'#e0ac8a')}
  if(kind==='seat-release'){const w=41/b,d=25/a;for(let i=0;i<a;i++)for(let j=0;j<b;j++)box(-21+j*w,-12+i*d,w*.68,d*.64,1.8,i*b+j<12?'#77867e':color);box(-11,-16,22,3,2,'#c3c2ac')}
  blocks.sort((a,b)=>a[0]-b[0]);return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 280" aria-hidden="true">'+blocks.filter(x=>x[1].includes('#768981')).map(x=>x[1]).join('')+features.join('')+blocks.filter(x=>!x[1].includes('#768981')).map(x=>x[1]).join('')+'</svg>'
}
if(typeof module!=='undefined')module.exports=drawScene;
