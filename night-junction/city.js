function cityRenderer(canvas){
 const ctx=canvas.getContext('2d'),pi=Math.PI;let front=false,cacheKey='',backdrop,buildings=[];
 let w,h,scale,ox,oy,items;
 function xy(x,y,z){return [ox+(front?z-x:x-z)*scale,oy+((x+z)*(front?.57:.40)-y)*scale]}
 function polygon(coords,color){ctx.beginPath();coords.forEach((v,i)=>{const [x,y]=xy(...v);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle=color;ctx.fill()}
 function line(a,b,col,width=1){ctx.beginPath();ctx.moveTo(...xy(...a));ctx.lineTo(...xy(...b));ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke()}
 function faces(x,z,W,D,H,y,palette){
  let X=x+W,Z=z+D,Y=y+H;
  polygon([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],palette[1]);
  polygon([[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z]],palette[2]);
  polygon([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],palette[0]);
 }
 function item(x,z,fn){items.push({depth:x+z,fn})}
 function glow(x,y,z,c,size){const [u,v]=xy(x,y,z),r=size*scale;const g=ctx.createRadialGradient(u,v,0,u,v,r);g.addColorStop(0,c+'bb');g.addColorStop(.22,c+'55');g.addColorStop(1,c+'00');ctx.fillStyle=g;ctx.fillRect(u-r,v-r,2*r,2*r)}
 function terrain(){
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#10142e');g.addColorStop(.4,'#3d3956');g.addColorStop(.69,'#33405b');g.addColorStop(1,'#101f33');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(let i=0;i<95;i++){ctx.fillStyle=i%4?'#b7c3d177':'#f9dabc';ctx.fillRect(((i*71.37)%101)/101*w,((i*13.71)%29)/100*h,1.2,1.2)}
  for(let layer=0;layer<2;layer++){const base=h*(.34+layer*.10);ctx.fillStyle=layer?"#26334b":"#31344c";ctx.fillRect(0,base-1,w,h-base+1);const bw=Math.max(12,w/44);for(let j=-1;j<48;j++){let ht=(.025+.14*Math.abs(Math.sin(j*27.8+layer*2)))*h;ctx.fillStyle=layer?'#26334b':'#31344c';ctx.fillRect(j*bw,base-ht,bw-2,ht);for(let k=0;k<ht/9-1;k++)for(let c=0;c<3;c++)if((j+k*3+c*7)%5===0){ctx.fillStyle=layer?'#c5a77b90':'#a1a6c677';ctx.fillRect(j*bw+c*bw/4+2,base-ht+k*9+3,2,2)}}}
  faces(-30,-26,60,52,2.1,-2.1,['#33404a','#223040','#172737']);
  for(let j=-28;j<30;j+=3)line([j,0,-26],[j,0,26],'#53647944');
  for(let j=-25;j<26;j+=3)line([-30,0,j],[30,0,j],'#50647944');
  // The quay and its service streets frame the crossing.
  for(const [xa,xb] of [[-30,-3],[3,30]]){
   polygon([[xa,.04,18],[xb,.04,18],[xb,.04,25],[xa,.04,25]],'#173641');
   for(let j=0;j<75;j++){const x=xa+((j*7.133)%1)*(xb-xa-1.8),z=18.4+((j*.721)%1)*6.1;line([x,.09,z],[x+.35+(j%4)*.24,.09,z],j%7===0?'#8a9491':'#2d5561',.7)}
   line([xa,.14,17.8],[xb,.14,17.8],'#949b8d',scale*.22);
   polygon([[xa,.04,12.8],[xb,.04,12.8],[xb,.04,16.6],[xa,.04,16.6]],'#263442');
   for(let x=xa+.8;x<xb-1;x+=3)line([x,.1,14.7],[x+1,.1,14.7],'#8c887b',scale*.13);
  }
  for(const axis of [0,1]){
   const q=(s,y,k)=>axis?[k,y,s]:[s,y,k];const len=axis?26:30;
   polygon([q(-len,.03,-2.4),q(len,.03,-2.4),q(len,.03,2.4),q(-len,.03,2.4)],'#1b2530');
   for(let t=-len+.4;t<len;t+=.75)line(q(t,.05,-1.75),q(t,.05,1.75),'#4a4750',Math.max(1,scale*.14));
   for(const k of [-1.28,1.28])line(q(-len,.12,k),q(len,.12,k),'#c3b8ab',Math.max(1,scale*.13));
  }
 }
 function architectural(x,z,W,D,H,seed){
  item(x+W/2,z+D/2,()=>{
   const pal=seed%2?['#56647a','#373c53','#27364b']:['#566d79','#394c5f','#28394c'];
   faces(x,z,W,D,H,0,pal);faces(x-.15,z-.15,W+.3,D+.3,.26,H,['#8995a0','#526377','#43596a']);
   for(let floor=1;floor<H-.6;floor+=1.7){
    for(let k=.65;k<W-.65;k+=1.18){let n=Math.floor(k*8+floor*11+seed);polygon([[x+k,floor,z+D],[x+k+.62,floor,z+D],[x+k+.62,floor+.76,z+D],[x+k,floor+.76,z+D]],n%7<4?['#edbd8d','#ffe0a6','#9fc8d1'][n%3]:'#253748')}
    for(let k=.55;k<D-.7;k+=1.3){let n=Math.floor(k*6+floor*9+seed);polygon([[x+W,floor,z+k],[x+W,floor,z+k+.65],[x+W,floor+.7,z+k+.65],[x+W,floor+.7,z+k]],n%5<2?'#d3b99c':'#1d3145')}
   }
   faces(x+.6,z+.8,Math.min(W-1,2.8),1.6,.85,H+.26,['#798a92','#4a5f6c','#3a4d5a']);
   if(H>9){line([x+W*.8,H,z+1],[x+W*.8,H+2.8,z+1],'#a3a4a8');glow(x+W*.8,H+2.8,z+1,'#ff775d',.8)}
  });
 }
 function platform(x,z,W,D){
 item(x+W/2,z+D/2,()=>{faces(x,z,W,D,.65,0,['#7c787b','#49515c','#394755']);line([x,.7,z+D-.35],[x+W,.7,z+D-.35],'#f8cd81',scale*.15);
 for(let u=1;u<W;u+=3.2){faces(x+u,z+1,.23,.23,2.9,.65,['#afb9b3','#86918a','#6e7c7a']);glow(x+u,3.35,z+1,'#ffcb87',1.15)}
 faces(x-.3,z-.25,W+.6,D-.3,.28,3.6,['#526e79','#f5c791','#283949']);});
 }
 function train(axis,s,col){
 const pos=(long,side)=>axis?[side,long]:[long,side];
 for(let car=0;car<2;car++){
 let at=s-car*3.25;const [x,z]=pos(at-2.9,-1.07),W=axis?2.14:2.9,D=axis?2.9:2.14;
 item(x+W/2,z+D/2,()=>{faces(x,z,W,D,.42,.19,['#3f5259','#17252b','#152127']);faces(x,z,W,D,1.05,.59,[col,'#88969b','#667a86']);faces(x,z,W,D,.28,1.64,['#d6d5c9',col,col]);for(let j=.35;j<2.5;j+=.68){const [a,b]=pos(at-2.9+j,1.08),[c,d]=pos(at-2.9+j+.43,1.08);polygon([[a,1,b],[c,1,d],[c,1.48,d],[a,1.48,b]],'#fff0bf')}
 if(!car){const [u,v]=pos(at,0);glow(u,.92,v,col,1.6);const [a,b]=pos(at+3,-1.6),[c,d]=pos(at+3,1.6);polygon([[u,.5,v],[a,.13,b],[c,.13,d]],'#ffe9ab36')}})}
 }
 function render(trains,t){
 const ratio=Math.min(2,devicePixelRatio||1);w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
 const key=[w,h,ratio,front].join('/');if(key!==cacheKey){cacheKey=key;canvas.width=w*ratio;canvas.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);scale=Math.min(w/110,h/55);ox=w/2;oy=h*.55;terrain();backdrop=document.createElement('canvas');backdrop.width=canvas.width;backdrop.height=canvas.height;backdrop.getContext('2d').drawImage(canvas,0,0);
 items=[];[[-25,-18,7,5,7],[-16,-22,6,6,11],[-8,-20,4,6,9],[4,-23,5,7,11],[12,-22,5,6,8],[20,-18,6,5,5],[-24,7,6,5,4],[-15,7,4,5,3]].forEach((v,i)=>architectural(...v,i+7));platform(-21,-5.8,15,2.8);platform(8,3.2,13,2.7);
 for(let j=0;j<9;j++){let x=j%2?25:-25,z=(j%5)*4-9;if(Math.abs(z)<3)continue;item(x,z,()=>{faces(x,z,.4,.4,1.5,0,['#695951','#574a46','#423e3c']);for(let k=0;k<3;k++)faces(x-1+k*.2,z-1+k*.2,2.4-k*.45,2.4-k*.45,1.05,1.1+k*.68,['#52726a','#35574f','#25463f'])})}for(let x of [-24,-16,-8,8,16,24]){item(x,17,()=>{faces(x,17,.15,.15,3.1,0,['#808b8e','#687583','#485563']);line([x,3.1,17],[x,3.1,16.25],'#adb8b6');glow(x,3.08,16.25,'#ffcc90',1.6);glow(x,.12,15.8,'#e9bb78',1.4)})}
 for(let n=0;n<5;n++){let x=5+(n%3)*3.9,z=7+Math.floor(n/3)*2.4;item(x+1.7,z+.9,()=>{faces(x,z,3.5,1.7,.7,0,['#986247','#815443','#553f3c']);faces(x+.7,z+.1,1.8,1.5,.5,.7,['#92a0a6','#426173','#37505b'])})}
 buildings=items;}
 ctx.drawImage(backdrop,0,0,w,h);items=buildings.slice();for(const [line,col] of [['harbor','#ffbc72'],['market','#7ddfd3']]){
 const axis=line==='market',track=trains.filter(n=>n.line===line),waiting=track.filter(n=>n.arrival<=t&&t<n.start);
 waiting.slice(0,3).forEach((n,i)=>train(axis,-4-i*8,col));
 track.filter(n=>n.start<=t&&t<n.end+1).forEach(n=>{let s=t<n.end?-4+(t-n.start)*6.5:9+(t-n.end)*24;if(s<29)train(axis,s,col)});
 const active=track.some(n=>n.start<=t&&t<n.end),x=axis?2.4:-3.7,z=axis?-3.7:2.4;item(x,z,()=>{faces(x,z,.26,.26,2.6,0,['#75888c','#596b77','#454e5a']);faces(x-.28,z-.28,.8,.8,1.05,2.45,['#66727c','#283d49','#23333e']);glow(x+.1,3,z+.15,active?'#88ffd2':'#ff685d',.85)})}
 items.sort((a,b)=>a.depth-b.depth).forEach(it=>it.fn());
 }
 return {render,turn(){front=!front}};
}
