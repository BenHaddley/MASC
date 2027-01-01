import {sources,task} from './curriculum.ts'
import {defaults,type Config} from './model.ts'
import type {Files} from './program.ts'
import type {Report,Frame,Log} from './engine.ts'
export type Snapshot={name:string,files:Files,c:Config,id:string,passed:string[],checks:string[],notes:Files}
export type Version=Snapshot&{title:string,description:string,date:string,stable:boolean}
export type RecordRun={date:string,version:string,source:Snapshot,history:Frame[],logs:Log[],reports:Report[],samples:Frame[]}
export type Project=Snapshot&{versions:Version[],runs:RecordRun[],branch:string}
export type Store={schema:2,projects:Project[],index:number,mode:string,advanced:boolean}
export function create():Store{
 return {schema:2,mode:'Guided',advanced:false,index:0,projects:[{name:'MASC-01 Nautilus',files:sources(),c:structuredClone(defaults),id:'inspection',passed:[],checks:[],notes:{},versions:[],runs:[],branch:'main'}]}
}
export function snapshot(p:Project):Snapshot{
 const {name,files,c,id,passed,checks,notes}=p
 return {name,files,c,id,passed,checks,notes}
}
export function migrate(raw:Store):Store{
 if(!raw||![1,2].includes(raw.schema)||!raw.projects?.[raw.index])throw Error('Invalid or newer Nautilus project')
 const seed=create()
 for(const p of raw.projects){
 if(!p.files||Object.values(p.files).some(v=>typeof v!=='string')||typeof p.name!=='string')throw Error('Unreadable files')
 const c={...defaults,...p.c,hardware:{...defaults.hardware,...p.c?.hardware}}
 for(const key of ['route','polygon','apps','subscriptions'] as const)if(!Array.isArray(c[key]))throw Error('Unreadable configuration')
 Object.assign(p,{...seed.projects[0],...p,id:task(p.id).id,c,files:{...sources(),...p.files}})
 }
 return {...seed,...raw,schema:2}
}
async function open(){
 return new Promise<IDBDatabase>((ok,fail)=>{
 const request=indexedDB.open('MASC-Nautilus',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('desk')
 request.onsuccess=()=>ok(request.result)
 request.onerror=()=>fail(request.error)
 })
}
let db:IDBDatabase
export async function load(){
 db??=await open()
 const read=(key:string)=>new Promise<Store|undefined>((ok,fail)=>{
 const r=db.transaction('desk').objectStore('desk').get(key)
 r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)
 })
 const s=await read('current')
 if(s===undefined)return {desk:create(),message:'New vehicle'}
 try{return {desk:migrate(s),message:'Saved'}}catch{
 const backup=await read('backup')
 if(!backup)throw Error('Corrupt project and no backup')
 return {desk:migrate(backup),message:'Recovered backup'}
 }
}
export function persist(s:Store){
 return new Promise<void>((ok,fail)=>{
 const t=db.transaction('desk','readwrite')
 const o=t.objectStore('desk')
 const r=o.get('current')
 r.onsuccess=()=>{
 if(r.result)try{migrate(r.result);o.put(r.result,'backup')}catch{/* retain usable backup */}
 o.put(s,'current')
 }
 t.oncomplete=()=>ok();t.onabort=()=>fail(t.error)
 })
}
