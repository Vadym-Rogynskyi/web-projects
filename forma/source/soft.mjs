// Orthographic software renderer for browsers without WebGL 2.
// Project the same scene graph into a Canvas 2D color buffer with per-pixel depth.
import {Matrix4,Vector3,Color} from 'three'
export class Software {
 constructor(id){
  this.id=id
  this.domElement=document.createElement('canvas')
  this.ctx=this.domElement.getContext('2d',{alpha:false})
  this.shadowMap={}
  this.cache=new WeakMap()
  this.software=true
 }
 setPixelRatio(){}
 setSize(w,h){
  let r=Math.min(1.5,Math.sqrt(470000/(w*h)))
  if(this.w===Math.round(w*r)&&this.h===Math.round(h*r))return
  this.w=this.domElement.width=Math.round(w*r)
  this.h=this.domElement.height=Math.round(h*r)
  this.image=this.ctx.createImageData(this.w,this.h)
  this.depth=new Float32Array(this.w*this.h)
 }
 render(scene,cam){
  let {w,h,ctx,depth,image,id}=this,rgba=image.data
  depth.fill(-Infinity)
  let matrix=new Matrix4(),inst=new Matrix4(),mv=new Matrix4(),mvp=new Matrix4(),temp=new Matrix4()
  cam.updateMatrixWorld();scene.updateMatrixWorld()
  const project=new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  let bg=scene.background.clone().convertLinearToSRGB(),r=bg.r*255,g=bg.g*255,b=bg.b*255
  let light=scene.children.find(o=>o.isDirectionalLight),dir=light.position.clone().normalize()
  for(let i=0;i<rgba.length;i+=4){rgba[i]=r;rgba[i+1]=g;rgba[i+2]=b;rgba[i+3]=255}
  let lines=[],stars=[]
  function triangle(A,B,C,v,cr,cg,cb,speckle){
   let ax=v[A],ay=v[A+1],bx=v[B],by=v[B+1],cx=v[C],cy=v[C+1]
   let x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)))
   let y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)))
   if(x0>x1||y0>y1)return
   let ab=bx-ax,ac=cx-ax,eb=by-ay,ec=cy-ay,det=ab*ec-ac*eb
   if(Math.abs(det)<.00001)return
   let dx=ec/det,dy=-ac/det,ex=-eb/det,ey=ab/det,az=v[A+2],bz=v[B+2]-az,cz=v[C+2]-az,al=v[A+3],bl=v[B+3]-al,cl=v[C+3]-al
   for(let y=y0;y<=y1;y++){
    let u=(x0-ax)*dx+(y-ay)*dy,t=(x0-ax)*ex+(y-ay)*ey
    let j=y*w+x0
    for(let x=x0;x<=x1;x++,j++,u+=dx,t+=ex){
     if(u<-.00002||t<-.00002||u+t>1.00002)continue
     let z=az+u*bz+t*cz
     if(z<=depth[j])continue
     depth[j]=z
     let factor=al+u*bl+t*cl
     if(speckle)factor*=.89+.22*((Math.imul(j^(j>>>5),-1640531527)>>>8)&255)/255
     let q=j*4;rgba[q]=cr*factor;rgba[q+1]=cg*factor;rgba[q+2]=cb*factor
    }
   }
  }
  const lightLocal=new Vector3(),viewLocal=new Vector3(),half=new Vector3()
  let cached=this.cache
  function mesh(o,world){
   let geo=o.geometry,attr=geo.attributes,p=attr.position.array,n=attr.normal?.array,col=attr.color?.array,index=geo.index?.array
   if(!n||o.material.depthWrite===false)return
   let v=cached.get(geo);if(!v){v=new Float32Array(p.length/3*4);cached.set(geo,v)}
   let color=o.material.color.clone().convertLinearToSRGB()
   if(o.material.map&&id===0)color.setRGB(...(p.length>50?[.83,.96,.1]:[.14,.41,.85]))
   if(o.material.map&&id===5)color.setRGB(1,.44,.05)
   let cr=color.r*255,cg=color.g*255,cb=color.b*255
   let M=mvp.multiplyMatrices(project,world).elements
   temp.copy(world).invert();lightLocal.copy(dir).transformDirection(temp)
   viewLocal.setFromMatrixColumn(cam.matrixWorld,2).transformDirection(temp)
   half.copy(lightLocal).add(viewLocal).normalize()
   let gloss=o.material.roughness<.5
   for(let i=0,j=0;i<p.length;i+=3,j+=4){
    let x=p[i],y=p[i+1],z=p[i+2]
    v[j]=w*.5*(1+M[0]*x+M[4]*y+M[8]*z+M[12]);v[j+1]=h*.5*(1-M[1]*x-M[5]*y-M[9]*z-M[13]);v[j+2]=-(M[2]*x+M[6]*y+M[10]*z+M[14])
    let diffuse=n[i]*lightLocal.x+n[i+1]*lightLocal.y+n[i+2]*lightLocal.z
    let facing=n[i]*viewLocal.x+n[i+1]*viewLocal.y+n[i+2]*viewLocal.z
    let shine=gloss?Math.pow(Math.max(0,n[i]*half.x+n[i+1]*half.y+n[i+2]*half.z),32):0
    v[j+3]=.66+.39*Math.max(0,diffuse)+.08*Math.max(0,facing)+shine*.72
   }
   for(let k=0;k<(index?index.length:p.length/3);k+=3){
    let a=index?index[k]:k,b=index?index[k+1]:k+1,c=index?index[k+2]:k+2
    if(col){cr=255*Math.sqrt(col[3*a]);cg=255*Math.sqrt(col[3*a+1]);cb=255*Math.sqrt(col[3*a+2])}
    triangle(a*4,b*4,c*4,v,cr,cg,cb,!!o.material.map)
   }
  }
  function contact(){
   let poly=[],M=project.elements
   for(let i=0;i<=72;i++){
    let a=i*Math.PI/36,x=.84+1.3*Math.cos(a),y=-.991,z=.33+.96*Math.sin(a)
    poly.push(w*.5*(1+M[0]*x+M[4]*y+M[8]*z+M[12]),h*.5*(1-M[1]*x-M[5]*y-M[9]*z-M[13]),-(M[2]*x+M[6]*y+M[10]*z+M[14]),1)
    if(i>1)triangle(0,(i-1)*4,i*4,poly,19,56,134,true)
   }
  }
  if(id===0)contact()
  scene.traverseVisible(o=>{
   if(o.isLine&&!o.isLineSegments)lines.push(o)
   if(o.isPoints)stars.push(o)
   if(!o.isMesh)return
   if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,inst);mesh(o,matrix.multiplyMatrices(o.matrixWorld,inst))}}
   else mesh(o,o.matrixWorld)
  })
  ctx.putImageData(image,0,0)
  ctx.globalCompositeOperation='lighter'
  for(let o of [...stars,...lines]){
   let M=mv.multiplyMatrices(project,o.matrixWorld).elements
   let p=o.geometry.attributes.position.array,c=o.geometry.attributes.color?.array
   let dots=o.isPoints,width=o.material.size*h/this.domElement.clientHeight
   if(!dots){ctx.beginPath();ctx.strokeStyle=o.material.color.getStyle();ctx.lineWidth=1.3;ctx.globalAlpha=.89}
   let cloud=width>12
   for(let i=0;i<p.length;i+=3){
    let x=p[i],y=p[i+1],z=p[i+2],X=w*.5*(1+M[0]*x+M[4]*y+M[8]*z+M[12]),Y=h*.5*(1-M[1]*x-M[5]*y-M[9]*z-M[13])
    if(!dots){ctx.lineTo(X,Y);continue}
    if(X<0||Y<0||X>w||Y>h)continue
    let s=cloud?width*.24:Math.max(.9,width*.22)
    if(cloud){ctx.fillStyle='#826aff';ctx.globalAlpha=.035;ctx.beginPath();ctx.arc(X,Y,s,0,Math.PI*2);ctx.fill()}
    else{ctx.fillStyle=c[i]>.76?'#fff3de':c[i+1]>.44?'#6ddcff':'#8f7dff';ctx.globalAlpha=.28+c[i+2]*.52;ctx.fillRect(X,Y,s,s)}
   }
   if(!dots)ctx.stroke()
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
 }
}
