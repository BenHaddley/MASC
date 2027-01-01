import {Simulation} from './engine'
import {assess} from './assess'
let sim:Simulation
self.onmessage=({data})=>{
 try{
 const {trial,mod,manual,count,delta}=data
 if(data.assess){self.postMessage({reports:[0,1].map(i=>assess(trial,mod,i))});return}
 if(trial)sim=new Simulation(trial,mod,manual)
 if(delta)sim.update(delta)
 sim.step(count||0)
 self.postMessage({frames:sim.boats.map(b=>b.frame()),history:sim.boats[0].history.splice(0),logs:sim.boats.flatMap(b=>b.logs.splice(0)),route:sim.boats[0].route,samples:sim.boats.flatMap(b=>b.samples.splice(0)),packets:sim.boats.flatMap(b=>b.packets.slice(-20).map(p=>({...p})))})
 }catch(e){self.postMessage({error:'Controller stopped. '+String(e)})}
}
