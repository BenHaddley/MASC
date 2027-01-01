import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
const dir=process.env.MASC_SHOTS||'/private/tmp/masc-study'
mkdirSync(dir,{recursive:true})
const name=process.argv[2]||'station'
const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1672,height:941}})
p.on('pageerror',e=>console.error(e))
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1800))})
await p.goto((process.env.MASC_URL||'http://localhost:5173/MASC/')+'#/lab/heading')
await p.waitForSelector('.dock header')
await p.waitForSelector('.sea[data-ready]',{timeout:10000}).catch(()=>{})
const shot=async label=>{
await p.waitForTimeout(350)
console.log(label,await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight,document.querySelector('.sea')?.dataset,[...document.querySelectorAll('.dleft,.dview,.consoleBox,.graphBox,.meters,.cm-line:nth-child(14)')].map(el=>[el.className,...['x','y','width','height'].map(k=>Math.round(el.getBoundingClientRect()[k]))])]))
await p.screenshot({path:dir+'/'+label+'.png'})
}
await p.mouse.move(1,1)
await p.locator('.live.connected').waitFor({timeout:25000}).catch(()=>{});await p.waitForTimeout(1200)
console.log(await p.locator('.terminal').innerText())
if(process.argv[3]){
 await p.getByRole('button',{name:'Run and debug'}).click()
 await p.getByLabel('Pause at mission second').fill('30')
 await p.getByRole('button',{name:'Close panel'}).click()
 await p.getByLabel('Simulation speed').selectOption('10×')
 await p.getByText('Paused',{exact:true}).first().waitFor({timeout:20000})
 await p.getByLabel('Simulation speed').selectOption('1×')
 await p.mouse.move(0,0)
}
await shot(name)
} finally {await browser.close()}
