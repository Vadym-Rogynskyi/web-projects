function gardenFrame(parts,time,yaw=.66,pitch=.48,cut=false){
 const c=Math.cos(yaw),s=Math.sin(yaw),A=Math.cos(pitch),B=Math.sin(pitch);
 const view=[s*A,B,c*A],sun=[-.42,.82,.39],bg='#f0e9da';
 function proj([x,y,z]){let d=x*s+z*c;return [350+(x*c-z*s)*34,237+(d*B-y*A)*34,d*A+y*B]}
 function coords(poly){return poly.map(p=>p.slice(0,2).map(n=>n.toFixed(1)).join(',')).join(' ')}
 function shape(poly,fill){return '<polygon points="'+coords(poly)+'" fill="'+fill+'" stroke="'+fill+'" stroke-width=".44" stroke-linejoin="round"/>'}
 const base=[],faces=[],shadows=[];
 for(const obj of parts){
   let stage=obj.chapter;
   if(cut&&stage===3)continue;
   const t=stage<0?1:Math.min(1,Math.max(0,(time*4-stage-(obj.index%7)*.035)/.75));
   if(t===0)continue;
   const lift=(1-t)*(1-t)*1.8;
   for(const f of obj.faces){
     let [p,q,r]=f,u=q.map((v,i)=>v-p[i]),v=r.map((n,i)=>n-p[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];let len=Math.hypot(...n)||1;n=n.map(k=>k/len);
     if(n.reduce((sum,x,i)=>sum+x*view[i],0)<0)n=n.map(k=>-k);
     let light=.66+.40*Math.max(0,n.reduce((sum,x,i)=>sum+x*sun[i],0));
     let rgb=[1,3,5].map(i=>Math.round(Math.min(255,parseInt(obj.col.slice(i,i+2),16)*light)));
     let pts=f.map(([x,y,z])=>proj([x,y+lift,z])),depth=pts.reduce((a,p)=>a+p[2],0)/pts.length;
     (obj.index<14?base:faces).push([depth,shape(pts,'rgb('+rgb.join(',')+')')]);
     if(obj.index>=14&&f.length>=3&&n[1]>.15)shadows.push(shape(f.map(([x,y,z])=>proj([x+.45*y,.07,z-.28*y])),'#685b47'));
   }
 }
 const paint=arr=>arr.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 428" width="1050" height="642" role="img" aria-label="Architectural assembly model"><defs><radialGradient id="bg"><stop stop-color="#fff9e8"/><stop offset="1" stop-color="'+bg+'"/></radialGradient><radialGradient id="shade"><stop stop-color="#8e7a5f" stop-opacity=".50"/><stop offset="1" stop-color="#8e7a5f" stop-opacity="0"/></radialGradient></defs><rect width="700" height="428" fill="url(#bg)"/><ellipse cx="366" cy="276" rx="287" ry="98" fill="url(#shade)"/>'+paint(base)+'<g opacity=".18">'+shadows.join('')+'</g>'+paint(faces)+'</svg>';
}
if(typeof module!=='undefined')module.exports=gardenFrame;
