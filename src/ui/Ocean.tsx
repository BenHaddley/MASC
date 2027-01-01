import {useEffect,useRef,useState,type RefObject} from 'react'
import * as T from 'three'
import type {Boat} from '../controller'

function vehicle(){
 const craft=new T.Group()
 const mat=(color:number,metalness=.25,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const gold=mat(0xffc018),trim=mat(0x172d3b,.78,.25),alloy=mat(0xb7d1d7,.65,.26)
 function add(g:T.BufferGeometry,m:T.Material,x:number,y=0,z=0){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);craft.add(obj);return obj
 }
 function barrel(x:number,r:number,r2:number,length:number,m:T.Material){
 const mesh=add(new T.CylinderGeometry(r2,r,length,56),m,x)
 mesh.rotation.z=-Math.PI/2;return mesh
 }
 function ball(x:number,y:number,z:number,r:number,m:T.Material){
 return add(new T.SphereGeometry(r,36,22),m,x,y,z)
 }
 barrel(.16,.54,.54,3.3,gold);barrel(-1.97,.22,.535,1,gold)
 ball(1.8,0,0,.54,gold).scale.x=1.28
 barrel(-.12,.545,.545,1.15,mat(0xe4eceb,.18))
 for(const x of [-1.51,-.72,.48,1.48]){
 barrel(x,.55,.55,.066,trim)
 for(let i=0;i<14;i++)ball(x,Math.sin(i*.45)*.55,Math.cos(i*.45)*.55,.017,alloy)
 }
 for(const z of [-.53,.53]){
 const label=document.createElement('canvas');label.width=512;label.height=126
 const ctx=label.getContext('2d')!;ctx.font='bold 87px Arial';ctx.fillStyle='#132137';ctx.fillText('MASC-01',44,96)
 const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace
 const badge=add(new T.PlaneGeometry(1.12,.27),new T.MeshBasicMaterial({transparent:true,map:tex}),-.11,.04,z*1.034);if(z<0)badge.rotation.y=Math.PI
 }
 const glass=mat(0x163957,.72,.15)
 for(const z of [-.205,.205]){
 ball(2.4,-.045,z,.107,alloy)
 ball(2.451,-.045,z,.08,new T.MeshBasicMaterial({color:0xd8ffff}))
 }
 ball(2.46,.09,0,.126,trim);ball(2.528,.09,0,.086,glass)
 ball(.92,.535,0,.15,glass)
 for(const x of [-1.1,.91])add(new T.CylinderGeometry(.18,.18,.06,32),trim,x,.54)
 add(new T.CylinderGeometry(.03,.048,.35),trim,-1.1,.7)
 for(let i=0;i<4;i++){
 const fin=add(new T.BoxGeometry(.46,.69,.055),gold,-1.98)
 fin.position.y=Math.cos(i*Math.PI/2)*.58;fin.position.z=Math.sin(i*Math.PI/2)*.58;fin.rotation.x=i*Math.PI/2;fin.rotateZ(.26)
 }
 barrel(-2.57,.097,.097,.45,trim)
 add(new T.TorusGeometry(.49,.044,14,48),gold,-2.74).rotation.y=Math.PI/2
 const rotor=new T.Group()
 for(let i=0;i<5;i++){
 const blade=new T.Mesh(new T.SphereGeometry(1,12,8),trim)
 const a=i*2*Math.PI/5
 blade.scale.set(.05,.226,.083);blade.position.set(0,.232*Math.cos(a),.232*Math.sin(a));blade.rotation.x=a;blade.rotateY(.54);rotor.add(blade)
 }
 rotor.position.x=-2.74;craft.add(rotor)
 return {craft,rotor}
}
const vertex=`varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`
const water=`varying vec3 v;uniform float t;
void main(){
vec3 ray=normalize(v-cameraPosition);
float y=ray.y;
vec2 p=ray.xz/(.44+abs(y))*.95;
float a=sin(p.x*7.+t*.3+sin(p.y*9.))*sin(14.*p.y+sin(p.x*10.+t*.2));
float caustic=pow(.5+.5*cos(19.*a+sin(13.*p.x)),7.);
float beam=pow(.5+.5*sin(27.*ray.x-8.*y+sin(17.*ray.x+t*.21)),4.)*.12;
float light=clamp((y+.31)*1.63,0.,1.);
vec3 col=mix(vec3(.01,.11,.21),vec3(.025,.62,.74),light);
col+=vec3(.34,.75,.8)*(beam*(light+.15)+caustic*smoothstep(.12,.42,y)*.58);
gl_FragColor=vec4(col,1.);}`
export default function Ocean({boat,view}:{boat:RefObject<Boat>,view:string}){
 const ref=useRef<HTMLDivElement>(null),[failed,fail]=useState(false)
 useEffect(()=>{
 const host=ref.current!
 let renderer:T.WebGLRenderer
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:false})}catch{fail(true);return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));host.appendChild(renderer.domElement)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.05,140)
 scene.fog=new T.FogExp2(0x087b98,.036)
 const t={value:0}
 const sky=new T.Mesh(new T.SphereGeometry(94,40,24),new T.ShaderMaterial({side:T.BackSide,uniforms:{t},vertexShader:vertex,fragmentShader:water}))
 scene.add(sky)
 const geo=new T.PlaneGeometry(180,180,144,144)
 geo.rotateX(-Math.PI/2)
 const pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),z=pos.getZ(i)
 pos.setY(i,-2.65+.36*Math.sin(x*.6+Math.sin(z*.8))+.34*Math.sin(z*.7))
 }
 const sand=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{t},vertexShader:vertex,fragmentShader:`varying vec3 v;uniform float t;
 void main(){
 vec2 p=v.xz*1.5;float a=sin(p.x+sin(p.y+t*.2))+cos(p.y+sin(p.x+t*.23));
 float q=pow(1.-min(1.,abs(a)),5.);
 float w=.5+.5*sin(p.y*30.+3.*sin(p.x)+sin(p.y*.6));
 vec3 col=vec3(.11,.33,.36)+(.13*w+.32*q+v.y*.055+.17)*vec3(.58,.77,.69);
 gl_FragColor=vec4(mix(col,vec3(.02,.26,.35),smoothstep(4.,26.,distance(cameraPosition,v))),1.);
 }`}))
 scene.add(sand)
 const {craft,rotor}=vehicle()
 scene.add(craft,new T.HemisphereLight(0xe0ffff,0x468db0,2.25))
 const sun=new T.DirectionalLight(0xfffff6,3.7);sun.position.set(3,6,4);scene.add(sun)
 let seed=3;const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const stones=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x24444c,flatShading:true}),460)
 const item=new T.Object3D()
 for(let i=0;i<460;i++){
 const x=random()*85-20,z=random()*42-30,s=(Math.abs(z)>6?.4+random()*1.9:.12+random()*.35)
 item.position.set(x,-2.58,z);item.rotation.set(random(),random(),random());item.scale.set(1.4*s,s,s);item.updateMatrix();stones.setMatrixAt(i,item.matrix)
 }
 scene.add(stones)
 const bubbles=new T.BufferGeometry();const coords=[]
 for(let i=0;i<3900;i++)coords.push(random()*95-26,random()*14-3,random()*40-24)
 bubbles.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 const particles=new T.Points(bubbles,new T.PointsMaterial({size:.019,color:0xdaffff,transparent:true,opacity:.44}))
 scene.add(particles)
 const resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h)})
 resize.observe(host)
 let id=0
 function frame(){
 const b=boat.current;t.value=b.time;const h=b.h*Math.PI/180
 craft.position.set(b.x,.045*Math.sin(b.time*1.5),-b.y)
 craft.rotation.set(0,Math.PI/2-h,-.027*Math.cos(b.time),'YXZ')
 rotor.rotation.x=b.time*12;particles.position.y=.4*Math.sin(t.value*.25)
 const offset=view==='Chase'?new T.Vector3(-6.6,1.65,2.7):view==='Overhead'?new T.Vector3(0,9,0.1):new T.Vector3(3.1,.86,6.45)
 if(view!=='Overhead')offset.applyAxisAngle(new T.Vector3(0,1,0),craft.rotation.y)
 offset.multiplyScalar(Math.max(1,1.22/(cam.aspect*.76)))
 cam.position.copy(craft.position).add(offset);cam.lookAt(craft.position);sky.position.copy(cam.position)
 renderer.render(scene,cam);id=requestAnimationFrame(frame)
 }
 frame()
 return()=>{cancelAnimationFrame(id);resize.disconnect();scene.traverse((o:any)=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});renderer.dispose();renderer.domElement.remove()}
 },[view,boat])
 return <div className={'ocean'+(failed?' failed':'')} ref={ref}>{failed&&<p>WebGL unavailable. Use Chart or Sensors to follow the live mission.</p>}</div>
}
