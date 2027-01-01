import {test,expect,type Page} from '@playwright/test'
import {authored,solutions} from '../src/core/lessons.ts'
import {plans,plan,dateNumber} from '../src/core/calendar.ts'
import {award,blank} from '../src/core/progress.ts'
import {example} from '../src/core/teaching.ts'
const key='masc-core-2'
const go=async(page:Page,n:number)=>{
 await page.goto('#/learn/'+plans[n-1].lessonId)
 await expect(page.locator('article.read h1')).toBeVisible()
}
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
test.use({serviceWorkers:'block'})
test.beforeEach(async({page})=>{
 await page.route('https://www.youtube.com/**',route=>route.abort())
})
test('pilot instruments, diagnosis and three independent paths',async({page})=>{
 for(const [n,wrong,clue,answer] of [
  [24,'2500','square metres','50 m'],[52,'-358','long arc','+2°'],[97,'20','old measurement','6'],[98,'-5','Raw','5'],[99,'-5','Wrap','5'],[115,'1','cross','2'],[116,'10 m²','Check the unit','10 m'],[124,'358','Distance','0'],[147,'4.25','first reply bit','4.75 s'],[152,'1','arrivals','1.5']
 ] as const){
  await go(page,n)
  await button(page,'Mission trial').click()
  const modal=page.getByRole('dialog')
  await modal.getByLabel('Result in').fill(wrong)
  await button(page,'Check result').click()
  await expect(modal.locator('.observation')).toContainText(clue)
  await button(page,'Retry this case').click()
  await modal.getByLabel('Result in').fill(answer)
  await button(page,'Check result').click()
  await expect(modal.locator('.observation')).toContainText('Matched')
  if(n===147){
    await modal.getByLabel('Bitrate').press('End')
    await expect(modal).toContainText('last bit 2.875 s')
  }
  if(n===152){
    await modal.getByLabel('B starts').press('End')
    await expect(modal).toContainText('Guard clear')
  }
  if(n===52){
    await button(page,'Swap headings').click()
    await expect(modal).toContainText('wrapped -2°')
  }
  await button(page,'Save & close').click()
 }
})
test('direct, assisted and new learners can resume their own copy with video down', async({page})=>{
 await go(page,24)
 await page.locator('.read .choice').first().click()
 await button(page,'Show me how').click()
 await expect(page.locator('.namedSteps')).toContainText('Return metres')
 await page.locator('.read .choice').nth(1).click()
 await button(page,'Try a change').click()
 const input=page.getByLabel('Result in')
 await input.fill('18')
 await button(page,'Reveal clue 1').click()
 await page.reload()
 await page.getByRole('button',{name:'Resume changed conditions'}).click()
 await expect(input).toHaveValue('18')
 await button(page,'Reveal clue 2').click()
 await button(page,'Reveal clue 3').click()
 await button(page,'See solution').click()
 await input.fill('10')
 await button(page,'Check result').click()
 await expect(page.locator('.observation')).toContainText('with help')
 await button(page,'Fresh conditions').click()
 await expect(input).toHaveValue('')
 await expect(page.locator('.trialPanel .hint')).toHaveCount(0)
 await input.fill('25')
 await button(page,'Check result').click()
 await expect(page.locator('.observation')).toContainText('independent')
 await button(page,'Save & close').click()
 await go(page,52)
 await button(page,'Try a change').click()
 await input.fill('-10')
 await button(page,'Save & close').click()
 await page.goto('#/learn')
 await page.getByRole('button',{name:/Resume practice/}).click()
 await expect(input).toHaveValue('-10')
 const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key)
 expect(saved.xp).toBe(0)
 expect(saved.practice.predictions.l2.map((r:{assisted:boolean})=>r.assisted)).toEqual([false,true])
})
test('reuse compiled range and steering checkpoints without touching drafts or XP',async({page})=>{
 test.setTimeout(150000)
 let core=blank()
 for(const id of ['l2','f4']){
  const task=authored.find(l=>l.id===id)!.task
  if(task.kind!=='code') throw Error('Expected code')
  core=award(core,id,{at:new Date().toISOString(),revision:'test-'+id,evidence:['simulation']},solutions(task))
  core.drafts[id]={[task.file]:'unfinished'}
 }
 await page.addInitScript(({key,core})=>localStorage.setItem(key,JSON.stringify(core)),{key,core})
 for(const [n,answer,name,message] of [[116,'10','range function','Both agree'],[99,'5','controller','12, 3.6']] as const){
  await go(page,n)
  await button(page,'Mission trial').click()
  await page.getByLabel('Result in').fill(answer)
  await button(page,'Check result').click()
  await button(page,'Test saved '+name).click()
  await expect(page.getByRole('dialog')).toContainText(message,{timeout:65000})
  await button(page,'Save & close').click()
 }
 const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key)
 expect(saved.checkpoints).toEqual(core.checkpoints)
 expect(saved.drafts).toEqual(core.drafts)
 expect(saved.xp).toBe(20)
})
