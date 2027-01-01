import type {Frame} from './engine'
import type {Config,Point} from './model'
export type SceneProps={c:Config,f:Frame,frames:Frame[],history:Frame[],route:Point[],samples:Frame[],onPoint?:(p:Point)=>void}
export default function Chart({c,f,frames,history,route,samples,onPoint}:SceneProps){
 const r=Math.max(22,...[...c.polygon,...route,[f.x,f.y]].flat().map(x=>Math.abs(x||0)+4))
 const k=145/r, x=(v:number)=>300+k*v,y=(v:number)=>170-k*v
 const points=(p:Point[])=>p.map(([a,b])=>x(a)+','+y(b)).join(' ')
 return <svg viewBox="0 0 600 340" className="navChart" role="img" aria-label="Navigation chart in metres, north up" onClick={e=>{
 const svg=e.currentTarget,m=svg.getScreenCTM()?.inverse()
 if(m&&onPoint){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m);onPoint([Math.round((p.x-300)/k),Math.round((170-p.y)/k)])}
 }}>
 <defs><pattern id="mesh" width={k*5} height={k*5} patternUnits="userSpaceOnUse" x="300" y="170"><path d={`M0 ${k*5}V0H${k*5}`} stroke="#5295ae" strokeOpacity=".45" fill="none"/></pattern>
 <radialGradient id="deep"><stop stopColor="#14475c"/><stop offset="1" stopColor="#092737"/></radialGradient></defs>
 <rect width="600" height="340" fill="url(#deep)"/><rect width="600" height="340" fill="url(#mesh)"/>
 <g fill="#b9d6e5" fontSize="12"><text x="16" y="24">N ↑　·　East →　·　5 m grid</text><text x="15" y="324">● Actual　 · · · Estimated</text></g>
 {(onPoint||samples.length>0)&&<polygon points={points(c.polygon)} fill="#2a9ca52a" stroke="#9ae3fc" strokeDasharray="4 3"/>}
 {c.site>=2&&Array.from({length:8},(_,i)=><path key={i} d={`M0 ${40*i}q140 -60 300 0t300 0`} fill="none" stroke="#4ed4d8" opacity=".16"/>)}
 <polyline points={points(route)} stroke="#ffd059" strokeDasharray="4 6" fill="none"/>
 {route.map(([a,b],i)=><g key={i} transform={`translate(${x(a)} ${y(b)})`}><path d="M-9 -5v10M9 -5v10" stroke={i<f.wp?'#4cffcc':'#ffd75a'} strokeWidth={4}/><text x="13" fill="#ffdf90" fontSize={11}>{i+1}</text></g>)}
 {samples.map((s,i)=><circle key={i} cx={x(s.x)} cy={y(s.y)} r={k*c.footprint} fill="#29efbc" opacity=".15"/>)}
 {['x','NAV_X'].map((key,i)=><polyline key={i} points={points(history.map(p=>[p[key],p[i?'NAV_Y':'y']]))} stroke={i?'#f5d75b':'#3cefd1'} strokeDasharray={i?'4 4':''} strokeWidth="2" fill="none"/>)}
 {frames.map((p,i)=><g key={i} transform={`translate(${x(p.x)} ${y(p.y)}) rotate(${p.h})`}><circle r="24" stroke="#46c8bc" fill="#068c9a" fillOpacity=".17"/><path d="M0 -35V-17" stroke="#50f9e3" strokeWidth={2}/><path d="M-9 11H9L3 6H-3Z" fill="#ffc02a"/><rect x="-5" y="-14" rx="5" width="10" height="28" fill={i?'#ff926b':'#ffcf37'}/><rect x="-5" y="-5" width="10" height="9" fill="white"/></g>)}
 </svg>
}
