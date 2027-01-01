import {useEffect,useState,useRef} from 'react'
import {Play,Pause,RotateCcw,Save,StepForward,Square,BookOpen,FolderTree,SlidersHorizontal,ChevronRight,Check,Terminal,Anchor} from 'lucide-react'
import {unit} from '../course'
import {tasks,task,fileOf,starter} from './curriculum'
import {type Store,type Snapshot,load,persist,snapshot} from './storage'
import {header,entry} from './program'
import {Simulation,round,type Report} from './engine'
import {useTank,type Action} from './useTank'
import {sites} from './model'
import Editor from './Editor'
import Chart from './Chart'
import './station.css'
export default function Station({id}:{id:string}){
 const [data,open]=useState<Store>(),[notice,say]=useState('Opening project…')
 useEffect(()=>{load().then(({desk,message})=>{open(desk);say(message)}).catch(()=>say('Storage unavailable. Reopen with IndexedDB enabled. Your saved data has not been overwritten.'))},[])
 if(!data)return <main className="dock">{notice} <a href="#/">Course</a></main>
 return <Workbench init={data} id={id} notice={notice}/>
}
function Workbench({init,id,notice}:{init:Store,id:string,notice:string}){
 const [desk,replace]=useState(init),[saveMsg,mark]=useState(notice)
 const p=desk.projects[desk.index],t=task(p.id),c=p.c
 const [file,select]=useState(fileOf(p.id==='inspection'?'startup':p.id)),[panel,open]=useState('Guide'),[stage,read]=useState(0),[hint,reveal]=useState(0),[help,say]=useState(''),[manual,adjust]=useState({MOTOR:0,RUDDER:0,THRUST:0,PLANES:0})
 const latest=useRef(desk),revision=useRef(0),timer=useRef(0)
 function commit(value=latest.current){
 clearTimeout(timer.current);const n=++revision.current
 persist(value).then(()=>{if(revision.current===n)mark('Saved')}).catch(()=>mark('Save failed · Export now'))
 }
 function edit(change:Partial<typeof p>,outer:Partial<Store>={}){
 const old=latest.current
 const next={...old,projects:old.projects.map((x,i)=>i===old.index?{...x,...change}:x),...outer}
 latest.current=next;replace(next);mark('Saving…');revision.current++
 clearTimeout(timer.current);timer.current=window.setTimeout(()=>commit(),220)
 }
 useEffect(()=>{const flush=()=>{if(revision.current)commit()};window.addEventListener('pagehide',flush);return ()=>{flush();window.removeEventListener('pagehide',flush)}},[])
 function result(s:Snapshot,r:Report[]){
 if(r.every(v=>v.passed))edit({passed:[...new Set([...latest.current.projects[latest.current.index].passed,s.id])]})
 }
 const tank=useTank(result)
 const running=tank.status==='Running',busy=['Testing','Compiling'].includes(tank.status)
 const f=tank.frames[0]??new Simulation({id:t.id,c}).boats[0].frame()
 function choose(key:string){
 const next=task(key)
 tank.reset();edit({id:next.id});select(fileOf(next.module?next.id:'startup'));open('Guide');read(0);reveal(0);say('')
 }
 useEffect(()=>{if(id&&tasks.some(t=>t.id===id))choose(id)},[id])
 function build(action:Action){
 const current=latest.current.projects[latest.current.index]
 try{new Simulation({id:current.id,c:current.c});tank.build(snapshot(current),action,action==='Manual'?manual:undefined);say('')}
 catch(e){say(String(e))}
 }
 const code=file==='vehicle.hpp'?header:file==='main.cpp'?entry:p.files[file]||''
 const l=unit(t.lesson)
 const visible=tasks.slice(1,Math.max(2,tasks.indexOf(t)+1,...p.passed.map(k=>tasks.indexOf(task(k))+1)))
 return <main className="dock">
 <header><a className="dbrand" href="#/"><img src="./wave.svg" alt=""/>MASC</a><span className="dtitle">Virtual Robotics Lab</span><ChevronRight size={16}/>
 <select aria-label="Laboratory" value={p.id} onChange={e=>choose(e.target.value)}>{tasks.map((x,i)=><option key={x.id} value={x.id}>{p.passed.includes(x.id)?'✓ ':''}{String(i).padStart(2,'0')} / {x.title}</option>)}</select>
 <div className="dspace"/><button onClick={()=>commit()} title="Save"><Save size={16}/>{saveMsg}</button>
 <button onClick={()=>build('Compile')} disabled={busy}>Compile</button>
 <button className="dprimary" disabled={busy} onClick={()=>build('Run')}><Play size={16} fill="currentColor"/>Build &amp; Run</button>
 <button title="Pause or resume" aria-label="Pause or resume" onClick={tank.toggle} disabled={!running&&tank.status!=='Paused'}>{running?<Pause/>:<Play/>}</button>
 <button title="Single step" aria-label="Single step" onClick={tank.step} disabled={tank.status!=='Paused'}><StepForward/></button>
 <button aria-label="Stop" title="Stop" onClick={tank.stop}><Square/></button>
 <button aria-label="Reset" title="Reset" onClick={tank.reset}><RotateCcw/></button>
 </header>
 <div className="dbody">
 <nav>{[BookOpen,FolderTree,SlidersHorizontal,Anchor].map((Icon,i)=>{const label=['Guide','Files','Manual','Vessel'][i];return <button key={label} onClick={()=>open(panel===label?'':label)} className={panel===label?'on':''}><Icon/>{label}</button>})}</nav>
 <div className="dleft">
 <div className="dbar"><select aria-label="Source file" value={file} onChange={e=>select(e.target.value)}>{[...visible.map(t=>fileOf(t.id)),'vehicle.hpp','main.cpp'].map(k=><option key={k}>{k}</option>)}</select>
 <button onClick={()=>{const x=tasks.find(x=>fileOf(x.id)===file);if(x&&confirm('Restore this file to its starter?'))edit({files:{...p.files,[file]:starter(x)}})}}>Starter</button>
 <button className="testBtn" disabled={busy||!t.module} onClick={()=>build('Assess')}>Assess</button></div>
 <Editor file={file} value={code} change={v=>edit({files:{...p.files,[file]:v}})} readOnly={!(file in p.files)} save={()=>commit()} build={()=>build('Run')} log={tank.log} explain={v=>say(v+' · '+t.goal)}/>
 <section className="terminal"><div className="dbar"><Terminal size={16}/>Console</div>
 {help&&<button onClick={()=>say('')}>{help} ×</button>}
 <pre className={tank.status==='Error'||tank.status==='Interrupted'?'bad':''}>{tank.log}</pre>
 {tank.reports.map((r,i)=><p key={i} className={r.passed?'good':'bad'}>{r.passed?'Pass':'Retry'} · Seed {r.seed} · {r.detail} / {r.expected} {!r.passed&&r.advice}</p>)}
 {tank.logs.map((m,i)=><div key={i}>{round(m.t)}s ▸ {m.msg}</div>)}
 </section>
 </div>
 <div className="dright">
 <div className="dbar"><b>Navigation chart</b><div className="dspace"/><span className="good" role="status">{tank.status}</span>
 <select aria-label="Simulation speed" value={tank.rate} onChange={e=>tank.speed(+e.target.value)}>{[.25,.5,1,2,5,10].map(n=><option key={n} value={n}>{n}×</option>)}</select></div>
 <div className="dview"><Chart c={c} f={f} frames={tank.frames.length?tank.frames:[f]} history={tank.history} samples={tank.samples} route={tank.route.length?tank.route:c.route}/></div>
 <div className="meters">{Object.entries({'Time':f.t.toFixed(2)+' s','Heading':round(f.h)+'°','Depth':round(f.z)+' m','Speed':round(f.speed)+' m/s','Battery':round(f.battery)+'%'}).map(([k,v])=><div key={k}>{k} <strong data-meter={k}>{v}</strong></div>)}</div>
 {panel&&<section className="dbottom">
 {panel==='Guide'&&<>
 <div className="dbar"><b>{t.title}</b><div className="dspace"/><a href={'#/lesson/'+l.id}>{l.title} ↗</a></div>
 <p>{t.goal}</p><p>{stage+1} / {t.steps.length} · {t.steps[stage]}</p>
 {t.hints.slice(0,hint).map(h=><p key={h} className="good">{h}</p>)}
 <div className="dbar"><button disabled={!stage} onClick={()=>read(stage-1)}>Back</button>
 <button onClick={()=>reveal(hint+1)} disabled={hint>=t.hints.length}>Hint</button>
 <button onClick={()=>open('Manual')}>Manual</button>
 {stage<t.steps.length-1?<button className="dprimary" onClick={()=>read(stage+1)}>Next step →</button>:tasks[tasks.indexOf(t)+1]&&<button className="dprimary" onClick={()=>choose(tasks[tasks.indexOf(t)+1].id)}>Next exercise →</button>}</div>
 </>}
 {panel==='Files'&&<><b>{p.name} / src</b>{visible.map(x=><button key={x.id} onClick={()=>select(fileOf(x.id))}>{p.passed.includes(x.id)&&<Check/>}{fileOf(x.id)}</button>)}<a href="#/heading">Standalone heading exercise ↗</a></>}
 {panel==='Vessel'&&<><label>Vehicle name<input value={p.name} onChange={e=>edit({name:e.target.value})}/></label><a href="#/heading">Standalone heading exercise ↗</a></>}
 {panel==='Manual'&&<><button className="dprimary" onClick={()=>build('Manual')}>Start manual test</button>{Object.entries(manual).map(([key,v])=><label key={key}>{key} {round(v*100)}%<input type="range" min={key==='MOTOR'?0:-1} max="1" step=".05" value={v} onChange={e=>{const m={...manual,[key]:+e.target.value};adjust(m);tank.update({manual:m})}}/></label>)}</>}
 </section>}
 </div>
 </div>
 <footer><span className="good">{p.name}</span> · {p.branch} · {p.passed.length} passed<div className="dspace"/>{sites[c.site]} · C++17 · 20 Hz</footer>
 </main>
}
