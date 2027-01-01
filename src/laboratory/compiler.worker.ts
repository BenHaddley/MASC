import {compile} from './program'
self.onmessage=async ({data})=>{
 try{
 const {runClang}=await import(/* @vite-ignore */ data.url)
 self.postMessage(await compile(runClang,data.files))
 }catch(e){self.postMessage({error:e instanceof Error?e.message:String(e)})}
}
