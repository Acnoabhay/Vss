/* Interactive VSS paper identity. Visual-only: existing portal/auth/data logic is untouched. */
(()=>{"use strict";
const T=window.THREE,stage=document.getElementById("vssPaperStage"),canvas=document.getElementById("vssPaperCanvas");
if(!stage||!canvas)return;
if(!T){stage.classList.add("webgl-unavailable");return;}
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;let renderer;
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"high-performance"});}
catch(e){stage.classList.add("webgl-unavailable");return;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.1,40);camera.position.z=7.7;
const key=new T.DirectionalLight(0xfff7e8,2);key.position.set(-3,3,4);
const fill=new T.DirectionalLight(0x9fc9ff,.7);fill.position.set(3,-1,2);
const rim=new T.DirectionalLight(0xffc66b,1.1);rim.position.set(1,2,-3);scene.add(key,fill,rim,new T.AmbientLight(0xffffff,.5));
const c=document.createElement("canvas");c.width=900;c.height=1200;const x=c.getContext("2d");
function rr(a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
const bg=x.createLinearGradient(0,0,900,1200);bg.addColorStop(0,"#fffdf6");bg.addColorStop(.55,"#f0ecdf");bg.addColorStop(1,"#e4dece");
rr(18,18,864,1164,28);x.fillStyle=bg;x.fill();x.strokeStyle="rgba(143,105,44,.58)";x.lineWidth=3;rr(43,43,814,1114,18);x.stroke();
x.strokeStyle="rgba(143,105,44,.22)";x.lineWidth=1.5;rr(57,57,786,1086,12);x.stroke();x.textAlign="center";
x.fillStyle="#a51d2d";x.font="800 116px 'Inter Tight',Inter,sans-serif";x.fillText("VSS",450,245);
x.fillStyle="#7b6a4b";x.fillRect(320,285,260,3);x.fillStyle="#172b24";x.font="700 43px Inter,sans-serif";x.fillText("VIDYARTHI SEVA",450,390);x.fillText("SANGATHAN",450,447);
x.fillStyle="#66766a";x.font="600 21px Inter,sans-serif";x.fillText("INDEPENDENT STUDENT COMMUNITY",450,510);
x.fillStyle="#a51d2d";x.font="700 24px Inter,sans-serif";x.fillText("BY THE STUDENTS",450,665);x.fillStyle="#172b24";x.font="500 22px Inter,sans-serif";x.fillText("FOR THE STUDENTS",450,710);
x.strokeStyle="rgba(143,105,44,.4)";x.lineWidth=2;x.beginPath();x.moveTo(185,770);x.lineTo(715,770);x.stroke();
x.fillStyle="#5f6f61";x.font="500 19px Inter,sans-serif";x.fillText("SERVICE · UNITY · LEADERSHIP",450,835);x.fillText("PARTICIPATION · COMMUNITY · GROWTH",450,875);
const seal=x.createRadialGradient(450,1000,10,450,1000,82);seal.addColorStop(0,"#d6bd82");seal.addColorStop(1,"#a51d2d");x.fillStyle=seal;x.beginPath();x.arc(450,1000,76,0,Math.PI*2);x.fill();
x.fillStyle="#fffaf0";x.font="800 38px Inter,sans-serif";x.fillText("V",450,1014);x.fillStyle="#172b24";x.font="700 23px Inter,sans-serif";x.fillText("CGIT RAIPUR",450,1110);
x.fillStyle="#7b806f";x.font="500 15px Inter,sans-serif";x.fillText("A COMMON PLATFORM FOR STUDENT INITIATIVE",450,1140);
const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const u={uTime:{value:0}},mat=new T.MeshPhysicalMaterial({map,color:0xffffff,side:T.DoubleSide,roughness:.24,clearcoat:.9,clearcoatRoughness:.12});
mat.onBeforeCompile=s=>{s.uniforms.uTime=u.uTime;s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nuniform float uTime;").replace("#include <begin_vertex>","vec3 transformed = vec3(position.x + 0.035*sin(uv.y*4.0+uTime*.55)*uv.x, position.y + 0.025*sin(uv.x*5.0+uTime*.65), position.z + 0.15*sin(uv.x*5.2+uv.y*1.7+uTime*.42)*smoothstep(0.0,.92,uv.x));");};
mat.customProgramCacheKey=()=>"vss-paper-wave-v1";
const geometry=new T.PlaneGeometry(2.28,3.05,64,84),paper=new T.Mesh(geometry,mat),group=new T.Group();group.add(paper);scene.add(group);
let w=1,h=1,drag=false,lx=0,ly=0,yaw=-.16,pitch=.04,vx=0,vy=0,mx=0,my=0,raf=0,visible=true;const clock=new T.Clock();
function resize(){const r=stage.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();const vh=2*camera.position.z*Math.tan(T.MathUtils.degToRad(camera.fov)/2),vw=vh*camera.aspect;group.scale.setScalar(Math.min(vh*.72/3.05,vw*.76/2.28));}
const ro=new ResizeObserver(resize);ro.observe(stage);resize();
function pt(e){const r=stage.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
canvas.addEventListener("pointerdown",e=>{drag=true;const p=pt(e);lx=p.x;ly=p.y;vx=vy=0;canvas.setPointerCapture?.(e.pointerId);canvas.style.cursor="grabbing";});
canvas.addEventListener("pointermove",e=>{const p=pt(e);mx=(p.x/w-.5)*2;my=(p.y/h-.5)*2;if(drag){const dx=p.x-lx,dy=p.y-ly;lx=p.x;ly=p.y;yaw+=dx*.008;pitch=T.MathUtils.clamp(pitch-dy*.006,-.58,.58);vx=dx*.0009;vy=-dy*.0007;}else canvas.style.cursor="grab";});
const up=()=>{drag=false;canvas.style.cursor="grab";};canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",up);canvas.addEventListener("lostpointercapture",up);
document.addEventListener("visibilitychange",()=>{visible=!document.hidden;if(visible&&!reduced)animate();else cancelAnimationFrame(raf);});
function render(){const t=clock.getElapsedTime();u.uTime.value=reduced?2.2:t;if(!drag&&!reduced){yaw+=vx;pitch=T.MathUtils.clamp(pitch+vy,-.58,.58);vx*=.94;vy*=.9;if(Math.abs(vx)<.00002)vx=0;if(Math.abs(vy)<.00002)vy=0;}const idle=reduced?0:1;group.rotation.y=yaw+mx*.08+Math.sin(t*.22)*.035*idle;group.rotation.x=pitch-my*.06+Math.sin(t*.18)*.02*idle;group.rotation.z=Math.sin(t*.24)*.012*idle;group.position.y=Math.sin(t*.38)*.035*idle;renderer.render(scene,camera);}
function animate(){if(!visible||reduced)return;raf=requestAnimationFrame(animate);render();}
document.getElementById("vssPaperFallback")?.setAttribute("hidden","");render();if(!reduced)animate();
addEventListener("pagehide",()=>{cancelAnimationFrame(raf);ro.disconnect();geometry.dispose();mat.dispose();map.dispose();renderer.dispose();},{once:true});
})();