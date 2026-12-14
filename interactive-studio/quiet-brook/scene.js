import * as T from 'three';
import {GLTFLoader} from './vendor/examples/jsm/loaders/GLTFLoader.js';
import {OrbitControls} from './vendor/examples/jsm/controls/OrbitControls.js';
const $=s=>document.querySelector(s),canvas=$('canvas'),loader=$('.loader'),buttons=[...document.querySelectorAll('.dock button')];
async function init(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene();scene.background=new T.Color(0xdbe2d0);scene.fog=new T.FogExp2(0xdbe2d0,.012);
 const camera=new T.PerspectiveCamera(37,1,.12,140),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=true;orbit.dampingFactor=.09;orbit.enablePan=false;orbit.maxPolarAngle=Math.PI*.464;orbit.minPolarAngle=.2;orbit.minDistance=3;orbit.maxDistance=46;
 const ambient=new T.HemisphereLight(0xfff4d7,0xb4c2a8,1.55);scene.add(ambient);
 const sun=new T.DirectionalLight(0xffedc3,2.1);sun.position.set(-10,18,8);scene.add(sun);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:46});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0005;sun.shadow.normalBias=.025;
 const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:0xc4ceba,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.68;floor.receiveShadow=true;scene.add(floor);
 const uniforms={water:{value:0},time:{value:0},wind:{value:.7}},verts='varying vec3 vBrook;\nuniform float clock;\n';
 const wave=`float heightAt(vec2 p,float t){return .014*sin(p.y*3.5-t*2.8+sin(p.x*2.5))+.009*sin(p.x*4.8+p.y*2.6-t*2.)+.004*sin(p.x*8.-p.y*4.8+t*3.1);}
 float mid(float z){return 1.13*sin(z*.44)+.14*z;}
`;
 function water(){const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.22,metalness:.05,side:T.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.clock=uniforms.water;s.vertexShader=verts+wave+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBrook=position;transformed.y+=heightAt(position.xz,clock);');
 s.fragmentShader=verts+wave+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 p=vBrook.xz;float h=heightAt(p,clock);
 float shore=abs(p.x-mid(p.y))/(1.49+.24*cos(p.y*.78));
 vec3 deep=vec3(.036,.235,.205),shallow=vec3(.29,.52,.355);
 float bed=sin(p.x*8.+sin(p.y*6.))*sin(p.y*8.5+cos(p.x*7.));
 float caustic=pow(max(0.,cos(11.*p.x+sin(5.*p.y-clock)+sin(9.*p.x+2.*p.y-clock*.7))),12.);
 float current=p.y-clock*.78,thread=sin(18.*(p.x-mid(p.y))+.8*sin(2.*current)+.5*sin(4.*p.y+clock));
 float glint=pow(max(0.,thread),24.)*smoothstep(.73,1.,sin(current*4.8+p.x*3.+sin(p.x*8.)));
 diffuseColor.rgb=mix(deep,shallow,smoothstep(.20,1.05,shore))*(.93+.08*bed*shore)+caustic*.045+glint*vec3(.32,.40,.32);
 diffuseColor.rgb+=smoothstep(.967,1.03,shore+.012*sin(p.y*11.-clock))*.20;
 `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 float dx=(heightAt(p+vec2(.025,0),clock)-h)/.025,dz=(heightAt(p+vec2(0,.025),clock)-h)/.025;
 normal=normalize(mat3(viewMatrix)*vec3(-dx,1.,-dz));
 `).replace('#include <opaque_fragment>',`float fres=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);outgoingLight=mix(outgoingLight,vec3(.64,.79,.72),fres*.65);
 #include <opaque_fragment>`)};return m}
 const {scene:land}=await new GLTFLoader().loadAsync('./woodland.glb');scene.add(land);land.traverse(o=>{if(!o.isMesh)return;o.receiveShadow=true;o.castShadow=o.name!=='Water'&&o.name!=='Grasses'&&o.name!=='Flowers';
 if(o.name==='Water'){o.material=water();return}if(['Canopies','Grasses','Flowers'].includes(o.name)){o.material=o.material.clone();o.material.onBeforeCompile=s=>{s.uniforms.clock=uniforms.time;s.uniforms.windStrength=uniforms.wind;s.vertexShader='uniform float clock,windStrength;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 transformed.x+=windStrength*(sin(position.z*.9+clock*1.42)+.4*sin(position.x*1.3+clock*2.1))*${o.name==='Canopies'?'.012*max(0.,position.y-1.)':'.018'};`)}}});renderer.shadowMap.needsUpdate=true;
 let quality=Math.min(devicePixelRatio,1.6),view=0,travel=null,paused=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const V=(a)=>new T.Vector3(...a);function pose(i){const portrait=innerWidth/innerHeight<.94,dist=portrait?Math.max(1.18,.88*innerHeight/innerWidth):1;return [[V([14*dist,12*dist,17*dist]),V([0,1,0])],[V([3.8,2.8,5.4]),V([-.3,.35,-.4])],[V([1.9,3.35,-.35]),V([-2.3,.8,-2.9])]][i]}
 function compose(){const w=canvas.clientWidth,h=canvas.clientHeight;camera.aspect=w/h;camera.setViewOffset(w,h,view===0&&w/h>1.15?-w*.09:0,0,w,h);camera.updateProjectionMatrix();renderer.setPixelRatio(quality);renderer.setSize(w,h,false)}
 function choose(i,immediate=false){view=i;compose();const [pos,target]=pose(i);if(immediate||paused){camera.position.copy(pos);orbit.target.copy(target);travel=null}else travel={start:performance.now(),from:camera.position.clone(),target:orbit.target.clone(),pos,to:target};buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))}
 choose(0,true);buttons.forEach((b,i)=>b.onclick=()=>choose(i));orbit.addEventListener('start',()=>travel=null);addEventListener('resize',()=>choose(view,true));
 canvas.onkeydown=e=>{const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'];if(!keys.includes(e.key))return;e.preventDefault();travel=null;const s=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));if(e.key==='ArrowLeft')s.theta-=.12;if(e.key==='ArrowRight')s.theta+=.12;if(e.key==='ArrowUp')s.phi-=.1;if(e.key==='ArrowDown')s.phi+=.1;s.phi=T.MathUtils.clamp(s.phi,orbit.minPolarAngle,orbit.maxPolarAngle);if('+=-'.includes(e.key))s.radius=T.MathUtils.clamp(s.radius*(e.key==='-'?1.12:.90),3,46);camera.position.setFromSpherical(s).add(orbit.target)};
 $('.settings').onclick=()=>{const p=$('#settings');p.hidden=!p.hidden;$('.settings').setAttribute('aria-expanded',!p.hidden)};const setPause=()=>{$('#motion').textContent=paused?'Продолжить анимацию':'Остановить анимацию';$('#motion').setAttribute('aria-pressed',paused)};setPause();$('#motion').onclick=()=>{paused=!paused;setPause()};
 let speed=1;$('#flow').oninput=e=>speed=+e.target.value;$('#wind').oninput=e=>uniforms.wind.value=+e.target.value;
 let last=0,start=0,n=0;loader.hidden=true;canvas.dataset.ready='true';
 function frame(now){const dt=last?Math.min(.05,(now-last)/1000):0;last=now;if(!paused){uniforms.time.value+=dt;uniforms.water.value+=dt*speed}if(travel){let k=Math.min(1,(now-travel.start)/900);k=k*k*(3-2*k);camera.position.lerpVectors(travel.from,travel.pos,k);orbit.target.lerpVectors(travel.target,travel.to,k);if(k===1)travel=null}orbit.update();if(!start)start=now;n++;if(now-start>=1500){const fps=Math.round(n*1000/(now-start));$('#rate').value=fps+' кадр/с';if(fps<48&&quality>.7){quality=Math.max(.7,quality*.84);compose()}canvas.dataset.fps=fps;canvas.dataset.calls=renderer.info.render.calls;canvas.dataset.triangles=renderer.info.render.triangles;start=now;n=0}renderer.render(scene,camera)}
 renderer.setAnimationLoop(frame);document.addEventListener('visibilitychange',()=>{last=start=n=0;renderer.setAnimationLoop(document.hidden?null:frame)});
}
init().catch(e=>{loader.querySelector('span').textContent='Не удалось открыть 3D-сцену. Проверьте, включён ли WebGL, и обновите страницу.';console.error(e)});
