(() => {
 const get=id=>document.getElementById(id),canvas=get('canvas'),gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:false});
 function fallback(){canvas.hidden=true;get('system').textContent='Still edition · interactive rendering unavailable';document.querySelectorAll('.controls button,.controls input,[data-cue]').forEach(el=>el.disabled=true)}
 if(!gl){fallback();return}
 let program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,FRAG]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(program,s)}
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){fallback();return}gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,n,offset] of [['pos',3,0],['norm',3,12],['mat',1,24]]){const i=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,offset)}
 const uniform=name=>gl.getUniformLocation(program,name),u=Object.fromEntries(['yaw','pitch','aspect','zoom','pigment','accent'].map(k=>[k,uniform(k)]));
 for(const [key,col] of [['pigment',SITE.color],['accent',SITE.accent]])gl.uniform3fv(u[key],[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)/255));
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 let time=.18,yaw=.54,pitch=.21,play=!matchMedia('(prefers-reduced-motion:reduce)').matches,prev=0,drag=null,dirty=true,vertices=0,handle=0,onscreen=true;
 function paint(){
  const d=Math.min(1.7,devicePixelRatio||1),w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d);if(!w||!h)return;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
  if(dirty){const mesh=sculpture(SITE.id,time,+get('strength').value);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.DYNAMIC_DRAW);vertices=mesh.length/7;dirty=false}
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.yaw,yaw);gl.uniform1f(u.pitch,pitch);gl.uniform1f(u.aspect,w/h);gl.uniform1f(u.zoom,Math.min(3.49,3.4*w/h));gl.drawArrays(gl.TRIANGLES,0,vertices);
  get('time').value=Math.round(time*1000);get('clock').textContent=(time*12).toFixed(1)+' / 12 s';get('power').textContent=get('strength').value+'%';get('play').textContent=play?'Pause motion':'Play motion';get('play').setAttribute('aria-pressed',play)
 }
 function tick(stamp){handle=0;if(document.hidden||!onscreen)return;if(play&&prev&&stamp-prev>=40){time=(time+Math.min(100,stamp-prev)/12000)%1;dirty=true;prev=stamp;paint()}if(!prev)prev=stamp;if(play)queue()}
 function queue(){if(!handle&&play&&onscreen&&!document.hidden)handle=requestAnimationFrame(tick)}
 get('play').onclick=()=>{play=!play;prev=0;paint();queue()};
 get('time').oninput=()=>{play=false;time=+get('time').value/1000;dirty=true;paint()};
 get('strength').oninput=()=>{dirty=true;paint()};
 for(const btn of document.querySelectorAll('[data-view]'))btn.onclick=()=>{[yaw,pitch]=({studio:[.54,.21],above:[.6,1.15],profile:[1.52,.06]})[btn.dataset.view];paint()};
 for(const cue of document.querySelectorAll('[data-cue]'))cue.onclick=()=>{time=Number(cue.dataset.cue)/12;play=false;yaw=.54;pitch=.21;get('strength').value=65;dirty=true;paint();get('canvas').scrollIntoView({block:'center',behavior:'instant'})};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch=Math.max(-.35,Math.min(1.5,pitch+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];paint()};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 canvas.onkeydown=e=>{const delta={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];if(delta){e.preventDefault();yaw+=delta[0];pitch=Math.max(-.35,Math.min(1.5,pitch+delta[1]));paint()}};
 get('save').onclick=()=>{paint();const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;const ctx=c.getContext('2d'),bg=ctx.createRadialGradient(c.width/2,c.height/2,0,c.width/2,c.height/2,c.width*.7);bg.addColorStop(0,'#343a40');bg.addColorStop(1,'#0c1015');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(canvas,0,0);c.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=SITE.slug+'-'+(12*time).toFixed(1)+'s.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)},'image/png')};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();play=false;fallback();get('poster').hidden=false});
 new ResizeObserver(paint).observe(canvas);new IntersectionObserver(([e])=>{onscreen=e.isIntersecting;prev=0;queue()}).observe(canvas);document.addEventListener('visibilitychange',()=>{prev=0;queue()});paint();get('poster').hidden=true;queue();
})();
