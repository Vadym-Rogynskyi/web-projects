import * as T from './lib/three.js'
export {T}
export const pi=Math.PI,tau=pi*2,{sin,cos,sqrt,abs,pow,floor}=Math, v=(...p)=>new T.Vector3(...p)
let seed=8491
export const rand=()=> (seed=seed*16807%2147483647)/2147483647, pick=l=>l[floor(rand()*l.length)]
export function put(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
export const group=(g,...p)=>put(g,new T.Group(),...p)
let mats=new Map(),geo=new Map()
export function mat(c){if(c?.isMaterial)return c
if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.68}));return mats.get(c)}
export function basic(color,opacity=1){return new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide})}
export function mesh(g,shape,c,...p){return put(g,new T.Mesh(shape,mat(c)),...p)}
function shape(id,f){if(!geo.has(id))geo.set(id,f());return geo.get(id)}
export function box(g,c,w,h,d,x=0,y=0,z=0,r=0){
const o=mesh(g,r?shape([w,h,d,r].join(),()=>new T.RoundedBoxGeometry(w,h,d,2,r)):shape('b',()=>new T.BoxGeometry()),c,x,y,z)
if(!r)o.scale.set(w,h,d);return o}
export function cyl(g,c,r,h,x=0,y=0,z=0,r2=r,n=32){
let q=mesh(g,shape('c'+n+':'+r2/r,()=>new T.CylinderGeometry(1,r2/r,1,n)),c,x,y,z);q.scale.set(r,h,r);return q}
export function ball(g,c,w,h,d,x=0,y=0,z=0,n=24){let o=mesh(g,shape('s'+n,()=>new T.SphereGeometry(1,n,n)),c,x,y,z);o.scale.set(w,h,d);return o}
export function ring(g,c,r,t,...p){return mesh(g,shape([r,t,'t'].join(),()=>new T.TorusGeometry(r,t,10,96)),c,...p)}
export function bar(g,c,r,a,b,n=8){let A=v(...a),B=v(...b),o=cyl(g,c,r,A.distanceTo(B),...A.clone().lerp(B,.5).toArray(),r,n);o.quaternion.setFromUnitVectors(v(0,1,0),B.sub(A).normalize());return o}
export function tube(g,c,r,P,closed=false){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(P.map(a=>v(...a)),closed),Math.max(28,P.length*4),r,8,closed),c)}
export function tex(w,h,paint){let el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d'),w,h);let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export function decal(g,map,w,h,...p){return mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide}),...p)}
// Collapse rigid colored parts into one draw call per geometry.
export function batch(g){
let list=new Map()
g.updateWorldMatrix(true,true);let inv=g.matrixWorld.clone().invert()
g.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial&&!o.material.map&&!o.isInstancedMesh){
let a=list.get(o.geometry)||[];a.push(o);list.set(o.geometry,a)}})
for(let [geom,items] of list){if(items.length<3)continue
let inst=new T.InstancedMesh(geom,mat(0xffffff),items.length)
items.forEach((o,i)=>{inst.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));inst.setColorAt(i,o.material.color);o.removeFromParent()});g.add(inst)}
return g}
export function terrain(g,cols,rows,f,color){
let coords=[],colors=[],pts=[]
for(let j=0;j<=rows;j++){pts[j]=[];for(let i=0;i<=cols;i++)pts[j][i]=f(i/cols,j/rows,i,j)}
function tri(a,b,c){coords.push(...a,...b,...c);let k=new T.Color(color(a,b,c));for(let i=0;i<3;i++)colors.push(k.r,k.g,k.b)}
for(let j=1;j<=rows;j++)for(let i=1;i<=cols;i++){let a=pts[j-1][i-1],b=pts[j-1][i],c=pts[j][i],d=pts[j][i-1];tri(a,b,d);tri(b,c,d)}
let buf=new T.BufferGeometry();buf.setAttribute('position',new T.Float32BufferAttribute(coords,3));buf.setAttribute('color',new T.Float32BufferAttribute(colors,3));buf.computeVertexNormals()
return mesh(g,buf,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}))}
export function pine(g,x,y,z,h,snow=false,green=pick([0x163c40,0x285657,0x0f3035])){
cyl(g,0x463737,.04*h,h*.45,x,y+h*.18,z,.06*h,5)
for(let i=0;i<3;i++){let r=.21-i*.037,u=.36+i*.195
cyl(g,green,.004*h,.47*h,x,y+u*h,z,r*h,7)
if(snow)cyl(g,0xe6f4ff,.003*h,.412*h,x,y+(u+.052)*h,z,r*h*.91,7)}}
export function world(canvas,p){
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.08,650),sun=put(scene,new T.DirectionalLight(0xfff3db,2.08),-7,11,6)
scene.add(new T.HemisphereLight(0xfffaff,0x9bb1d4,1.88))
scene.fog=new T.FogExp2(p.horizon,.009)
let state={scene,camera,sun,renderer,w:0,h:0,small:false,yaw:0,pitch:0,view:0,t:0,zoom:1}
state.pose=(positions,target=[0,0,0],scale=1,fx=.692,fy=.487)=>{
let pos=positions[state.view],a=v(...pos).multiplyScalar(scale*state.zoom)
a.applyAxisAngle(v(1,0,0),state.pitch);a.applyAxisAngle(v(0,1,0),state.yaw)
let center=v(...target)
camera.position.copy(center).add(a);camera.lookAt(center)
const w=state.w,h=state.h
camera.setViewOffset(w,h,(.5-(state.small?.5:fx))*w,(.5-(state.small?.505:fy))*h,w,h)
camera.updateProjectionMatrix()}
state.resize=()=>{let w=state.w=innerWidth,h=state.h=canvas.clientHeight;state.small=innerWidth<=760||innerHeight>innerWidth*.97;renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(3400000/(w*h))));renderer.setSize(w,h,false);camera.aspect=w/h}
state.fit=()=>state.small?Math.max(1.73,1.03*state.h/state.w):Math.max(1,1.49*state.h/state.w)
state.resize();return state}

