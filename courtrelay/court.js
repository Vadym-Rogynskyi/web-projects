// Orthographic projection. World coordinates in metres.
export function scene(inside,rain){
 const map=([x,y,z=0])=>[395+x*17-y*15,231+x*7.6+y*9.4-z*20].join(',')
 let out='<svg viewBox="0 0 800 470" aria-hidden="true"><defs><linearGradient id="grass" x2="80%" y2="100%"><stop stop-color="#46be88"/><stop offset="1" stop-color="#198060"/></linearGradient><pattern id="fence" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0H4V4" stroke="#082d27" stroke-width=".7" fill="none"/></pattern><filter id="blur"><feGaussianBlur stdDeviation="12"/></filter></defs>'
 const poly=(ps,c,attr='')=>out+='<polygon points="'+ps.map(map).join(' ')+'" fill="'+c+'" '+attr+'/>'
 const rect=(x,y,w,h,c,z=0,a='')=>poly([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],c,a)
 const line=(a,b,c='#f2ffda',w=2)=>out+='<polyline points="'+map(a)+' '+map(b)+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>'
 const ball=(x,y,z,r,c)=>out+='<circle cx="'+map([x,y,z]).split(',')[0]+'" cy="'+map([x,y,z]).split(',')[1]+'" r="'+r+'" fill="'+c+'"/>'
 const box=(x,y,w,h,z,a,b,d,base=0)=>{
  poly([[x,y+h,base],[x+w,y+h,base],[x+w,y+h,base+z],[x,y+h,base+z]],a)
  poly([[x+w,y,base],[x+w,y+h,base],[x+w,y+h,base+z],[x+w,y,base+z]],b)
  rect(x,y,w,h,d,base+z)
 }
 rect(-14.7,-8.2,30,17,'#001e18',-1.4,'filter="url(#blur)"')
 box(-15,-8,30,16,.65,'#136651','#0a4f40','#80d09c',-.82)
 box(-15,-8,30,16,.17,'#acdc83','#7ccc89',inside?'#5892ab':'url(#grass)',-.17)
 if(!inside)for(let x=-15;x<15;x+=3)rect(x,-8,1.5,16,'#afffbd',0,'opacity=".075"')
 rect(-11.885,-5.485,23.77,10.97,inside?'#2168b4':'#0b8167')
 for(let x of [-11.885,11.885])line([x,-5.485],[x,5.485])
 for(let x of [-6.4,6.4])line([x,-4.115],[x,4.115])
 for(let y of [-5.485,-4.115,4.115,5.485])line([-11.885,y],[11.885,y])
 line([-6.4,0],[6.4,0])
 for(let x of [-1,1])line([11.885*x,0],[11.58*x,0])
 for(let i=0;i<2;i++){
  const edge=(v,z)=>i?[v,-8,z]:[-15,v,z],n=i?15:8
  poly([edge(-n,0),edge(n,0),edge(n,2.15),edge(-n,2.15)],inside?'#224e61':'url(#fence)')
  line(edge(-n,2.15),edge(n,2.15),'#63be99',2)
  for(let j=-n;j<=n;j+=i?3:4){
   line(edge(j,0),edge(j,2.25),'#123f39',4)
   line(edge(j,0),edge(j,2.25),'#75dbaf',1)
  }
 }
 poly([[0,-6.3],[0,6.3],[1.6,6.9],[1.6,-5.7]],'#072d29','opacity=".24"')
 poly([[0,-6.3],[0,6.3],[0,6.3,1.07],[0,-6.3,1.07]],'#0e332f','opacity=".7"')
 for(let y=-6.3;y<=6.3;y+=.26)line([0,y],[0,y,1],'#e3f8de55',.7)
 for(let z=0;z<1;z+=.18)line([0,-6.3,z],[0,6.3,z],'#e3f8de55',.7)
 for(let y of [-6.3,6.3]){line([0,y],[0,y,1.16],'#092e28',5);line([0,y,1.07],[0,0,.91],'#fff',3)}
 for(let x of [-4,2]){
  for(let d of [0,1.6])box(x+d,6.9,.16,.48,.48,'#194e42','#195b4b','#fff')
  box(x,6.82,2,.6,.15,'#d7dc9a','#8c9c77','#ffffcf',.48)
  box(x,7.33,2,.1,.4,'#effbc0','#b3cd99','#fff',.75)
 }
 for(let [x,y,c] of [[-10,-2,'#defd48'],[-3,2,'#defd48'],[9,2,'#fff'],[3,-2,'#fff']]){
  line([x,y],[x+1.6,y+.45],'#00262055',9)
  line([x,y],[x,y,1.05],'#103c39',7)
  line([x,y,.52],[x,y,1.2],c,11)
  ball(x,y,1.55,5.5,'#ffe4b0');ball(x,y,1.72,5,c)
 }
 for(let i=0;i<3;i++){
  let x=[-15,-15,15][i],y=[8,-8,-8][i]
  line([x,y],[x,y,4.1],'#0a342e',6);line([x,y],[x,y,4.1],'#9fd2af',2)
  box(x-.6,y-.2,1.25,.36,.48,'#fbffe0','#b7d1ae','#ffffe6',4)
 }
 out+='<path d="M255 140 Q400 57 517 307" stroke="#e3ff65" stroke-dasharray="5 6" stroke-width="2.6" fill="none"/><circle cx="465" cy="216" r="9" fill="#deff4a" stroke="#faffaf" stroke-width="2"><animateMotion dur="2.7s" path="M-210 -76 Q-65 -159 52 91" repeatCount="indefinite"/></circle>'
 if(rain&&!inside) for(let i=0;i<65;i++)out+='<path d="M'+(i*67%800)+' '+(i*103%470)+'l-7 16" stroke="#bad6f1" opacity=".45"><animateTransform attributeName="transform" type="translate" from="0 -35" to="-26 30" dur=".65s" repeatCount="indefinite"/></path>'
 return out+'</svg>'
}
