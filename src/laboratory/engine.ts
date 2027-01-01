import {connect,type Signals} from './program.ts'
import {task,tasks} from './curriculum.ts'
import {type Config,type Point,dt,clip,wrap,dist,bearing,hull,move,Instruments,environment,balance} from './model.ts'
export type Frame=Signals
export type Trial={id:string,c:Config}
export type Log={t:number,msg:string,boat:number}
export type Report={seed:number,passed:boolean,detail:string,expected:string,advice:string}
export const round=(n:number)=>Math.round(n*100)/100
export type Delta={manual?:Signals,fault?:number,apps?:string[],poke?:Signals,control?:Partial<Config>}
export class Boat{
 a=hull()
 m:Signals={}
 u:Signals={}
 db:Signals={}
 custom:Signals={}
 active=''
 n=0
 x=0
 y=0
 id:string
 slot:number
 c:Config
 sense:Instruments
 code:()=>void=()=>{}
 prints:string[]=[]
 numbers:number[]=[]
 logs:Log[]=[]
 samples:Frame[]=[]
 route:Point[]=[]
 at=0
 manual:Signals|null=null
 effort:Signals={}
 history:Frame[]=[]
 bad=false
 constructor(trial:Trial,slot:number,mod?:WebAssembly.Module){
 const c=this.c=structuredClone(trial.c)
 balance(c)
 this.id=trial.id;this.slot=slot
 this.x=c.east+slot*6;this.y=c.north
 c.charge=slot?c.peerCharge:c.charge
 Object.assign(this.a,{x:this.x,y:this.y,z:c.depth,h:c.heading,battery:c.charge})
 this.sense=new Instruments(c.seed+slot)
 // Populate delayed sensor queues while moored before tick zero.
 for(let n=-60;n<0;n++)this.sense.sense(this.a,c,n)
 this.route=structuredClone(c.route)
 this.db={DESIRED_HEADING:c.target,DESIRED_DEPTH:c.demand,DESIRED_SPEED:c.speed,DEPLOY:1,RETURN:0}
 if(mod)this.code=connect(mod,{active:id=>this.enabled(id),read:k=>this.read(k),write:(k,v)=>this.write(k,v),print:v=>{
 if(this.active==='sensors'&&typeof v==='number')this.numbers.push(v)
 if(this.active==='startup'&&String(v).trim())this.prints.push(String(v))
 this.log(String(v))
 }})
 this.observe()
 }
 log(msg:string){
 if(this.logs.length<100)this.logs.push({msg:msg.slice(0,160),boat:this.slot,t:this.n*dt})
 }
 enabled(id:string){
 this.active=id
 if(this.id==='inspection')return false
 if(id==='startup'||id==='sensors')return !this.n && (id==='startup'||this.id!=='startup')
 const j=tasks.indexOf(task(id)),k=tasks.indexOf(task(this.id))
 if(j>k||!this.c.apps.includes('Control')||this.c.fault===9)return false
 return true
 }
 read(k:string){
 if(k==='TIME')return this.n*dt
 if(k==='DT')return dt
 if(k==='ID')return this.slot
 if(k==='KP')return this.c.kp
 if(k==='KI')return this.c.ki
 if(k==='KD')return this.c.kd
 if(k==='TEAM')return this.c.pair?2:1
 if(k==='NAV_X'&&this.c.fault===7)return 0
 if(['NAV_X','NAV_Y','NAV_HEADING','NAV_SPEED','NAV_DEPTH','TEMP'].includes(k)&&!this.c.subscriptions.includes(k))return 0
 return Object.hasOwn(this.db,k)?this.db[k]:0
 }
 write(k:string,v:number){
 if(!/^[A-Z][A-Z_0-9]{0,25}$/.test(k))return
 if(['MOTOR','RUDDER','PLANES','THRUST'].includes(k)){
 this.u[k]=clip(v,k==='MOTOR'?0:-1,1)
 }else if(['DESIRED_SPEED','DESIRED_DEPTH','DESIRED_HEADING','DEPLOY','RETURN'].includes(k)){
 this.db[k]=v
 }else if(!Object.hasOwn(this.m,k)&&Object.keys(this.custom).length<80){
 this.custom[k]=v
 }
 this.effort[this.active]=(this.effort[this.active]||0)+1
 }
 observe(){
 const {a,c,n}=this
 const m=this.m=c.apps.includes('Sensors')?this.sense.sense(a,c,n):{}
 if(c.apps.includes('Navigation')){
 this.x+=(m.DVL_X||0)*dt;this.y+=(m.DVL_Y||0)*dt
 if(this.sense.ages.AC_X===n*dt&&m.Acoustic_fix_OK!==0&&m.AC_X!=null){
 this.x+=.35*(m.AC_X-this.x);this.y+=.35*(m.AC_Y-this.y)
 }
 if(m.GPS_OK&&this.sense.ages.GPS_X===n*dt){this.x=m.GPS_X;this.y=m.GPS_Y}
 }
 const here:Point=[this.x,this.y],wp=this.route[this.at]||here
 this.db={...this.custom,...m,NAV_X:this.x,NAV_Y:this.y,BATTERY:a.battery,BEARING:bearing(here,wp),RANGE:dist(here,wp),INDEX:this.at,COMPLETE:+(this.at>=this.route.length),DESIRED_HEADING:this.db.DESIRED_HEADING,DESIRED_DEPTH:this.db.DESIRED_DEPTH,DESIRED_SPEED:this.db.DESIRED_SPEED,DEPLOY:this.db.DEPLOY,RETURN:this.db.RETURN}
 }
 tick(){
 this.u={}
 if(this.manual)this.u=this.manual
 else if(this.db.DEPLOY)this.code()
 if(this.c.fault===10)this.a.battery=this.c.charge=0
 move(this.a,this.c,this.u,this.n*dt,this.sense.power)
 this.n++
 this.observe()
 this.bad ||= Math.abs(this.a.x)>120||Math.abs(this.a.y)>120||!this.a.battery
 if(this.n%5===0)this.history.push(this.frame())
 }
 frame():Frame{
 const {a,db,m,c}=this
 return {...a,...m,...db,t:this.n*dt,error:wrap(db.DESIRED_HEADING-(m.NAV_HEADING??0)),de:db.DESIRED_DEPTH-(m.NAV_DEPTH??0),rpm:a.motor*1900,uncertainty:Math.hypot(this.x-a.x,this.y-a.y),samples:this.samples.length,wp:this.at,field:environment(c,a.x,a.y,a.z,this.n*dt).temp}
 }
}
export class Simulation{
 boats:Boat[]
 trial:Trial
 constructor(trial:Trial,mod?:WebAssembly.Module,manual?:Signals){
 this.trial=trial
 this.boats=Array.from({length:trial.c.pair?2:1},(_,i)=>new Boat(trial,i,mod))
 if(manual)this.boats[0].manual=manual
 }
 update(d:Delta){
 for(const b of this.boats){
 if(d.manual&&b.slot===0)b.manual=d.manual
 if(d.apps)b.c.apps=d.apps
 if(d.fault!=null)b.c.fault=d.fault
 if(d.control)Object.assign(b.c,d.control)
 if(d.poke)Object.assign(b.db,d.poke)
 }}
 step(count:number){
 for(let i=0;i<count;i++)for(const b of this.boats)b.tick()
 }
}
export function assess(trial:Trial,mod:WebAssembly.Module,index:number){
 const c=structuredClone(trial.c),id=trial.id
 c.seed=23+index*42;c.heading=index?330:15;c.depth=index?3:1
 const sim=new Simulation({id,c},mod)
 const b=sim.boats[0],initial=b.frame()
 sim.step(160)
 const a=b.a
 function result(ok:boolean,detail:string,expected:string,advice:string):Report{
 return {seed:c.seed,passed:!!ok&&!b.bad,detail,expected,advice:b.bad?'Battery depleted or outside ±120 m.':advice}
 }
 switch(id){
 case 'startup':return result(b.prints.length===1,b.prints.join(' ')||'No message','One message','Print once in startup().')
 case 'sensors':return result([initial.NAV_DEPTH,initial.NAV_HEADING,initial.TEMP].every((x,i)=>Math.abs(x-b.numbers[i])<.01),b.numbers.map(round).join(', ')||'No numbers','Depth, compass, CTD within 0.01','Print the instrument values individually in order.')
 case 'propulsion':return result(Math.abs(a.motor-.4)<.02&&a.speed>1&&b.effort.propulsion>=150,round(a.motor*100)+'% · '+round(a.speed)+' m/s','40 ± 2% and > 1 m/s','Apply the command every tick. Check efficiency.')
 default:return result(!!b.effort.steering&&wrap(a.h-c.heading)>25,round(wrap(a.h-c.heading))+'°','Right turn > 25°','Check motor output and rudder sign.')
 }
}
