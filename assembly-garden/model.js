// Dimensions are model-space units. Each part belongs to one assembly chapter.
function gardenModel(id){
 const parts=[],pi=Math.PI,T=2*pi,sin=Math.sin,cos=Math.cos;
 const chalk='#f1dfbb',wood='#be8457',light='#e7bd82',iron='#344c52',clay='#b9664c',sage='#829d82',blue='#75999a',dark='#586659';
 let chapter=-1;
 function part(faces,col){parts.push({faces,col,chapter,index:parts.length})}
 function box(x,y,z,w,h,d,c,ang=0){let v=[];for(let i=0;i<8;i++){let a=(i&1?.5:-.5)*w,b=(i&4?.5:-.5)*d;v.push([x+a*cos(ang)-b*sin(ang),y+(i&2?h:0),z+a*sin(ang)+b*cos(ang)])}
 part([[0,1,3,2],[4,6,7,5],[0,2,6,4],[1,5,7,3],[2,3,7,6],[0,4,5,1]].map(f=>f.map(i=>v[i])),c)}
 function panel(a,b,c,d,color){part([[a,b,c,d],[d,c,b,a]],color)}
 function beam(a,b,width,col){let sub=b.map((v,i)=>v-a[i]),len=Math.hypot(...sub),u=sub.map(x=>x/len),ref=Math.abs(u[1])>.92?[1,0,0]:[0,1,0];
 const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
 let n=cross(u,ref),nl=Math.hypot(...n);n=n.map(x=>x/nl);let m=cross(u,n);
 const ring=p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([s,t])=>p.map((v,i)=>v+width*(s*n[i]+t*m[i])/2));let r=ring(a),s=ring(b);
 part([r,s,...r.map((p,i)=>[p,r[(i+1)%4],s[(i+1)%4],s[i]])],col)}
 function drum(x,y,z,r,h,col,N=14,top=r){let bottom=[],high=[];for(let i=0;i<N;i++){let a=i*T/N;bottom.push([x+cos(a)*r,y,z+sin(a)*r]);high.push([x+cos(a)*top,y+h,z+sin(a)*top])}part([high,...bottom.map((p,i)=>[p,bottom[(i+1)%N],high[(i+1)%N],high[i]])],col)}
 function tree(x,z,s,i){drum(x,0,z,.10*s,1.4*s,wood,6);for(let j=0;j<3;j++)drum(x, (.65+j*.43)*s,z,(.84-j*.16)*s,.85*s,[dark,sage,'#aab18b'][(i+j)%3],8,.16*s)}
 function person(x,z){drum(x,.03,z,.12,.51,clay,7,.09);drum(x,.54,z,.09,.13,chalk,7,.07)}
 const ground=['#c8c8ac','#b7c7b1','#d1bca1','#c1bcaa','#d4c4a4','#b2c5b7','#cabaa9','#b6bfa0','#cec4b3','#c6c6ac'][id];
 box(0,-.6,0,14,.58,11,'#b39679');box(0,-.075,0,14,.10,11,ground);
 box(0,.03,4.05,13,.035,1.25,'#ddceb4');for(let j=0;j<11;j++)box(-6+j*1.2,.068,4.05,.025,.014,1.24,'#afab93');
 for(let [x,z,s,i] of [[-5.9,-3.7,1.13,0],[-6.15,-1.4,.84,1],[5.9,-3.7,.98,2],[6.05,-2.2,.69,0]])tree(x,z,s,i);
 person(-4,4);person(3.8,4.3);
 const stage=n=>chapter=n;
 if(id===0){stage(0);box(0,.05,0,9,.28,5.9,chalk);stage(1);
 for(let x=-4;x<=4;x+=1)for(let z of [-2.45,2.45])box(x,.33,z,.18,2.7,.18,wood);
 stage(2);for(let x=-4;x<=4;x+=1){beam([x,3,-2.5],[x,4,0],.23,light);beam([x,4,0],[x,3,2.5],.23,light)}
 stage(3);for(let z=-2.7;z<=2.7;z+=.34)box(0,4-Math.abs(z)*.4,z,9.1,.14,.20,clay)}
 if(id===1){stage(0);for(let x of [-4.8,4.8])box(x,.05,0,1.6,.72,3.1,chalk);stage(1);
 for(let z of [-1,1]){for(let i=0;i<14;i++){let f=i/14,g=(i+1)/14;beam([-5+10*f,.76+2.6*sin(pi*f),z],[-5+10*g,.76+2.6*sin(pi*g),z],.31,wood)}}
 stage(2);for(let i=0;i<27;i++){let f=i/26;box(-5+10*f,.80+2.6*sin(pi*f),0,.37,.13,2.5,light)}
 stage(3);for(let z of [-1.18,1.18])for(let i=0;i<10;i++){let f=i/10,g=(i+1)/10;beam([-5+10*f,.92+2.6*sin(pi*f),z],[-5+10*f,1.7+2.6*sin(pi*f),z],.09,iron);beam([-5+10*f,1.7+2.6*sin(pi*f),z],[-5+10*g,1.7+2.6*sin(pi*g),z],.09,iron)}}
 if(id===2){stage(0);drum(0,.04,0,4.4,.24,chalk,30);stage(1);for(let i=0;i<18;i++){let a=(i/18)*T;drum(3.5*cos(a),.28,3.5*sin(a),.15,2.45,wood,8)}
 stage(2);for(let i=0;i<24;i++){let a=i*T/24,b=(i+1)*T/24;beam([3.8*cos(a),2.72,3.8*sin(a)],[1.4*cos(b),3.65,1.4*sin(b)],.22,wood)}
 stage(3);for(let i=0;i<24;i++){let a=i*T/24,b=(i+1)*T/24;panel([4*cos(a),2.82,4*sin(a)],[4*cos(b),2.82,4*sin(b)],[1.28*cos(b),3.77,1.28*sin(b)],[1.28*cos(a),3.77,1.28*sin(a)],i%3?light:clay)}}
 if(id===3){stage(0);box(0,.04,0,5,.3,5,chalk);stage(1);for(let x of [-1.75,1.75])for(let z of [-1.75,1.75])beam([x,.34,z],[x*.75,5.65,z*.75],.18,iron);
 stage(2);for(let j=0;j<3;j++){let a=1.75-j*.14,b=a-.14,y=.45+j*1.65;for(let s of [-1,1]){beam([-a,y,s*a],[b,y+1.65,s*b],.1,wood);beam([s*a,y,a],[s*b,y+1.65,-b],.1,wood)}}
 stage(3);for(let j=0;j<3;j++)box(0,2+j*1.7,0,3.75-j*.12,.16,3.75-j*.12,light);box(0,6.1,0,3.8,.19,3.8,clay);for(const x of [-1.3,1.3])for(const z of [-1.3,1.3])box(x,5.55,z,.10,.55,.10,iron)}
 if(id===4){stage(0);box(0,.04,0,9,.3,5.6,chalk);stage(1);for(let x of [-4,-2,0,2,4])for(let z of [-2.4,2.4])box(x,.34,z,.16,2.45,.16,iron);
 stage(2);for(let i=0;i<4;i++){let x=-4+i*2;for(let z of [-2.55,2.55]){beam([x,2.8,z],[x+1.6,3.9,z],.17,iron);beam([x+1.6,3.9,z],[x+2,2.8,z],.13,iron)}}
 stage(3);for(let i=0;i<4;i++){let x=-4+i*2;panel([x,2.87,-2.7],[x+1.6,3.97,-2.7],[x+1.6,3.97,2.7],[x,2.87,2.7],clay);panel([x+1.6,3.97,-2.7],[x+2,2.87,-2.7],[x+2,2.87,2.7],[x+1.6,3.97,2.7],blue)}}
 if(id===5){stage(0);for(let i=0;i<4;i++)box(0,.05+i*.40,-i*.65,9-i*.7,.4,6-i*.8,i%2?light:chalk);stage(1);for(let x of [-3.1,0,3.1])box(x,1.65,-2.1,.17,1.8,.17,iron);stage(2);box(0,3.45,-2.1,7,.15,1.7,wood);stage(3);for(let i=0;i<22;i++)box(-3.55+i*.34,3.6,-2.1,.20,.15,2.2,clay)}
 if(id===6){stage(0);box(0,.04,0,8,.26,5.5,chalk);stage(1);for(let x of [-3,0,3])for(let z of [-1.9,1.9])box(x,.30,z,.19,2.55,.19,wood);
 const p=(x,z)=>[x,3.35+.085*x*z,z];stage(2);for(let i=0;i<=12;i++){let x=-4+i*8/12;beam(p(x,-2.6),p(x,2.6),.09,iron)}stage(3);for(let j=0;j<18;j++){let z=-2.7+j*.30;panel(p(-4,z),p(4,z),p(4,z+.22),p(-4,z+.22),j%4?light:clay)}}
 if(id===7){stage(0);drum(0,.04,0,3.8,.22,chalk,32);stage(1);for(let i=0;i<12;i++){let a=i*T/12;beam([3.4*cos(a),.26,3.4*sin(a)],[2.5*cos(a),2.55,2.5*sin(a)],.20,wood)}
 stage(2);for(let i=0;i<12;i++){let a=i*T/12,b=(i+1)*T/12;beam([2.5*cos(a),2.55,2.5*sin(a)],[2.5*cos(b),2.55,2.5*sin(b)],.19,iron);beam([2.5*cos(a),2.55,2.5*sin(a)],[0,4.55,0],.16,wood)}
 stage(3);for(let i=0;i<12;i++){let a=i*T/12,b=(i+.88)*T/12;part([[[2.8*cos(a),2.5,2.8*sin(a)],[2.8*cos(b),2.5,2.8*sin(b)],[0,4.65,0]]],i%3===0?blue:sage)}}
 if(id===8){stage(0);for(let j=0;j<3;j++)box(0,.04+j*.27,0,8.8-j*.5,.27,5.8-j*.5,chalk);stage(1);for(let x of [-3.4,-1.7,0,1.7,3.4])for(let z of [-1.9,1.9]){drum(x,.85,z,.28,2.46,light,12,.22);box(x,3.28,z,.60,.17,.60,chalk)}
 stage(2);for(let z of [-1.9,1.9])box(0,3.45,z,7.7,.37,.68,wood);stage(3);for(let x=-3.65;x<=3.65;x+=.5)box(x,3.82,0,.29,.22,4.8,light)}
 if(id===9){stage(0);box(0,.04,0,8.3,.25,5.6,chalk);const arch=(x,a)=>[x,.28+3.35*sin(a),2.6*cos(a)];stage(1);for(let i=0;i<8;i++){let x=-3.6+i*1.02;for(let j=0;j<12;j++)beam(arch(x,j*pi/12),arch(x,(j+1)*pi/12),.15,wood)}
 stage(2);for(let j=1;j<12;j+=2)beam(arch(-3.8,j*pi/12),arch(3.8,j*pi/12),.14,iron);
 stage(3);for(let j=1;j<12;j+=2){let a=j*pi/12,b=(j+.65)*pi/12;panel(arch(-3.9,a),arch(3.9,a),arch(3.9,b),arch(-3.9,b),j%4===1?blue:light)}}
 return parts;
}
if(typeof module!=='undefined')module.exports=gardenModel;
