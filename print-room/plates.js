/* Pure vector plates: the preview and the downloadable print use the same drawing. */
function printPlate(id,a,b,seed,alternate=false){
 const W=640,H=480,TAU=Math.PI*2;
 const palettes=[
 ['#e7d4ac','#182f39','#be5139','#eaa85f','#668980'],['#182d38','#f4d9a4','#eb6d51','#d1ac75','#648c8c'],
 ['#efcfa1','#252837','#d65d47','#ed9950','#73898b'],['#101c34','#d6ddc2','#f4aa69','#55a6aa','#687094'],
 ['#eddec2','#253e42','#ce643e','#e9ae6f','#6e9691'],['#ffe6b3','#244344','#df6648','#eba34f','#7aada0'],
 ['#182638','#f0ddb1','#ef825e','#88adad','#57617e'],['#f2e6d1','#20343e','#f05e49','#e0a749','#527e89'],
 ['#f0dabc','#203f48','#ce5e47','#dca56d','#82a59a'],['#172d39','#f1d5a7','#f28a67','#70aaa4','#536c87']];
 let [paper,ink,red,gold,teal]=palettes[id];
 if(alternate){[red,teal]=[teal,red];[gold,ink]=[ink,gold]}
 let rand=seed>>>0;const random=()=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296);
 const phase=(seed%997)/997*TAU, n=x=>Number(x.toFixed(2)),pieces=[];
 const points=p=>p.map(q=>q.map(n).join(',')).join(' ');
 const rect=(x,y,w,h,c)=>pieces.push('<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" fill="'+c+'"/>');
 const circle=(x,y,r,c)=>pieces.push('<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+n(r)+'" fill="'+c+'"/>');
 const poly=(p,c)=>pieces.push('<polygon points="'+points(p)+'" fill="'+c+'"/>');
 const stroke=(p,c,w=1)=>pieces.push('<polyline points="'+points(p)+'" fill="none" stroke="'+c+'" stroke-width="'+n(w)+'" stroke-linecap="round" stroke-linejoin="round"/>');
 const wave=(count,fn)=>Array.from({length:count+1},(_,i)=>fn(i/count));
 rect(0,0,W,H,paper);
 if(id===0){ // Landscape built from progressively nearer ink bands.
  circle(443+20*Math.sin(phase),116,64,gold);
  for(let j=0;j<a;j++){
   const ridge=t=>125+j*240/a+(22+b*.52)*(Math.sin(t*7+j*.84+phase)*.65+Math.sin(t*15-j*.8+phase)*.32+Math.cos(t*27+j)*.14);
   const p=wave(150,t=>[640*t,ridge(t)]);poly([...p,[640,480],[0,480]],[teal,gold,red,ink][j%4]);
   for(let k=1;k<8;k++)stroke(p.map(([x,y])=>[x,y+k*2.8+Math.sin(x/60+k)*k*.35]),paper,.6)
  }
 }else if(id===1){ // Radial engraved shell with paired curved ribs.
  const cx=330,cy=245,rev=2.28+b/130;
  const shell=(t,offset=0)=>{const ang=t*rev*TAU+phase,r=7+188*t**1.5+offset;return [cx+r*Math.cos(ang)*1.17,cy+r*Math.sin(ang)]};
  for(let j=0;j<a;j++){const t=j/a,u=(j+1)/a;
   const rib=v=>{const p=shell(t+(u-t)*v),q=shell(Math.max(0,t-1/rev)+(u-t)*v);return [p,q]};
   poly([...wave(6,v=>rib(v)[0]),...wave(6,v=>rib(1-v)[1])],[ink,gold,red,teal][Math.floor(j/8)%4]);
   const [p,q]=rib(0);stroke(wave(10,v=>[p[0]+(q[0]-p[0])*v+Math.sin(v*Math.PI)*7,p[1]+(q[1]-p[1])*v-8*Math.sin(v*Math.PI)]),paper,1.1)
  }
  stroke(wave(420,t=>shell(t)),ink,2.3)
 }else if(id===2){ // Perspective buildings with discrete lighted windows.
  circle(461,106,63,gold);
  const tower=(x,y,w,d,h,j)=>{poly([[x,y],[x+w,y+9],[x+w,y+9-h],[x,y-h]],ink);poly([[x+w,y+9],[x+w+d,y],[x+w+d,y-h],[x+w,y+9-h]],teal);poly([[x,y-h],[x+d,y-h-9],[x+w+d,y-h],[x+w,y-h+9]],red);
   for(let yy=10;yy<h-8;yy+=10)for(let xx=4;xx<w-4;xx+=7)if(random()>.3)rect(x+xx,y-h+yy+xx/w*9,3,4,random()>.35?gold:paper)};
  for(let layer=0;layer<3;layer++){const pitch=680/a;for(let j=0;j<a;j++){let x=-30+j*pitch+layer*12,y=250+layer*107+17*Math.sin(j*2+phase);tower(x,y,pitch*.70,pitch*.26,28+random()*(55+b*1.25)+layer*6,j)}}
 }else if(id===3){ // Mesh of a torus transformed into camera space.
  const at=(u,v)=>{let x=(124+49*Math.cos(v))*Math.cos(u),y=(124+49*Math.cos(v))*Math.sin(u),z=49*Math.sin(v),ang=b/100*1.46+.15;let yy=y*Math.cos(ang)-z*Math.sin(ang),zz=y*Math.sin(ang)+z*Math.cos(ang),p=1+zz/1100;return [320+(x*.96-yy*.26)*p*1.35,240+(x*.26+yy*.96)*p*1.12,zz]};
  const fs=[];for(let i=0;i<a;i++)for(let j=0;j<18;j++){let vs=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([x,y])=>at(x/a*TAU+phase,y/18*TAU));fs.push([vs.reduce((s,p)=>s+p[2],0),vs.map(p=>p.slice(0,2)),i,j])}
  fs.sort((x,y)=>x[0]-y[0]);for(const [z,p,i,j] of fs){poly(p,j%9<3?teal:j%9<6?red:gold);stroke([...p,p[0]],paper,1.3)}
 }else if(id===4){ // Block-printed canopy: recursive branches and pointed leaves.
  function branch(x,y,len,angle,depth){
   const ex=x+len*Math.cos(angle),ey=y+len*Math.sin(angle);stroke([[x,y],[ex,ey]],ink,depth*1.65+.7);
   if(depth<4){const s=9+random()*9;for(let side of [-1,1]){const an=angle+side*.92,dx=Math.cos(an),dy=Math.sin(an),px=-dy,py=dx;poly([[ex,ey],[ex+dx*s*.55+px*s*.28,ey+dy*s*.55+py*s*.28],[ex+dx*s,ey+dy*s],[ex+dx*s*.55-px*s*.24,ey+dy*s*.55-py*s*.24]],random()>.3?teal:red)}}
   if(depth<=0)return;const spread=.24+b*.007;branch(ex,ey,len*(.68+random()*.12),angle-spread*(.8+random()*.55),depth-1);branch(ex,ey,len*(.68+random()*.12),angle+spread*(.8+random()*.55),depth-1)
  }
  circle(444,128,64,gold);branch(320,463,93,-Math.PI/2,a);
 }else if(id===5){ // Curved striped ribbons occlude one another at alternate crossings.
  const gap=640/a,amp=b*.26;
  const band=(i,horiz)=>wave(100,t=>{const p=i*gap+gap/2+amp*Math.sin(TAU*t*2+i*.45+phase);return horiz?[640*t,p]:[p,480*t]});
  for(let i=-1;i<a+1;i++){let p=band(i,false);stroke(p,ink,gap*.64);stroke(p,i%2?teal:red,gap*.51);stroke(p,paper,gap*.08)}
  for(let j=-1;j<Math.ceil(480/gap)+1;j++){let p=band(j,true);stroke(p,ink,gap*.62);stroke(p,j%2?gold:teal,gap*.49);stroke(p,paper,gap*.07);
   for(let i=0;i<a;i++)if((i+j)%2===0){const vert=band(i,false).filter(([x,y])=>Math.abs(y-(j*gap+gap/2+amp*Math.sin(TAU*(x/640)*2+j*.45+phase)))<gap*.39);if(vert.length>1){stroke(vert,ink,gap*.64);stroke(vert,i%2?teal:red,gap*.51);stroke(vert,paper,gap*.08)}}}
 }else if(id===6){ // Long exposures of a periodic pen trajectory.
  for(let j=0;j<a;j++){const k=j/a,shift=phase+k*.55;const p=wave(640,t=>[320+225*Math.sin(3*t*TAU+shift)+20*Math.sin(7*t*TAU+k),240+151*Math.sin(2*t*TAU+b*.045+k*.8)+21*Math.cos(5*t*TAU+shift)]);stroke(p,[teal,red,ink,gold][Math.floor(k*4)],1.05)}
 }else if(id===7){ // Halftone disc from samples of a synthetic light field.
  const pitch=365/a;for(let row=0;row<a;row++)for(let col=0;col<a;col++){const x=(col+.5)/a*2-1,y=(row+.5)/a*2-1,r=x*x+y*y;if(r>=1)continue;const z=Math.sqrt(1-r),az=phase+b/100*TAU,light=Math.max(0,x*Math.cos(az)*.7+y*Math.sin(az)*.7+z*.65),rad=pitch*(.13+.43*(1-light));let X=320+x*183,Y=240+y*183;circle(X+pitch*.25,Y-pitch*.22,rad,red);circle(X,Y,rad,ink)}
 }else if(id===8){ // Perspective terrain divided into triangular facets.
  const fs=[],grid=Array.from({length:a+1},(_,i)=>Array.from({length:a+1},(_,j)=>{const x=i/a*2-1,y=j/a*2-1;let z=Math.exp(-1.8*(x*x+y*y))*(.54+.3*Math.cos(x*4+phase)*Math.sin(y*4-phase)+.16*Math.sin(8*x+2*y));return [320+(x-y)*137,310+(x+y)*70-z*(65+b*1.3),z]}));
  for(let i=0;i<a;i++)for(let j=0;j<a;j++){let p=grid[i][j],q=grid[i+1][j],r=grid[i+1][j+1],s=grid[i][j+1];for(let vs of [[p,q,r],[p,r,s]])fs.push([i+j,vs])}
  for(const [,vs] of fs.sort((x,y)=>x[0]-y[0])){const slope=vs[1][2]-vs[0][2],p=vs.map(v=>v.slice(0,2));poly(p,slope>.022?red:slope>0?gold:slope>-.022?teal:ink);stroke([...p,p[0]],paper,.65)}
 }else{ // Nested guilloché rosettes.
  for(let i=0;i<a;i++){const f=i/(a-1);const p=wave(900,t=>{let ang=t*TAU,r=40+f*122+(15+f*20)*Math.cos(ang*9+phase+f*b*.055);return [320+r*Math.cos(ang)*1.16,240+r*Math.sin(ang)]});stroke(p,[ink,gold,red,teal][Math.min(3,Math.floor(f*4))],1.45)}
 }
 // A deterministic grain screen gives the broad ink areas a lithographic surface.
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="1280" height="960" role="img" aria-label="Generated print"><defs><pattern id="grain" width="7" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".56" fill="#fff" opacity=".22"/><circle cx="5" cy="7" r=".51" fill="#000" opacity=".22"/></pattern></defs>'+pieces.join('')+'<rect width="640" height="480" fill="url(#grain)"/></svg>';
}
if(typeof module!=='undefined')module.exports=printPlate;
