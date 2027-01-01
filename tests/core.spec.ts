import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { authored, challenge, legs, solutions, type Control, type RigTask, type Settings } from '../src/core/lessons.ts'
import { partList } from '../src/core/modules/tank.ts'
import type { ShellTask } from '../src/core/shell.ts'
import { program, type CodeTask } from '../src/core/lessons.ts'
import { actions, causes, limits, nexts, surprise } from '../src/core/findings.ts'
import { unzipSync, strFromU8 } from 'fflate'
const code = (id: string) => authored.find((l) => l.id === id)!.task as { solution: string; starter: string }
// A stand-in for YouTube with a fast clock, so the cut rules are tested without the network.
const fake = `window.YT={Player:class{constructor(el,o){this.f=document.createElement('iframe');el.replaceWith(this.f);this.p=0;this.s=-1;this.o=o;window.fake=this;
 setTimeout(()=>o.events.onReady({target:this}),20)}
 get t(){const n=performance.now();if(this.s===1)this.p+=(n-this.n)/100*(window.fakeRate||.1);this.n=n;return this.p} set t(v){this.p=v;this.n=performance.now()}
 getVideoData(){return {video_id:this.video}} getDuration(){return 36000}
 getIframe(){return this.f} loadVideoById(v){this.video=v.videoId;this.t=v.startSeconds;this.playVideo()}
 playVideo(){this.t=this.t;this.s=1;this.o.events.onStateChange({data:1})} pauseVideo(){this.t=this.t;this.s=2;this.o.events.onStateChange({data:2})}
 seekTo(t){this.t=t} getCurrentTime(){return this.t} getPlayerState(){return this.s} getPlaybackRate(){return 10*(window.fakeRate||.1)} destroy(){this.f.remove()}}};window.onYouTubeIframeAPIReady()`
async function stub(page: Page, body = fake) {
  await page.route('https://www.youtube.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body }))
}
async function write(page: Page, text: string) {
  await page.locator('.cm-content').fill(text)
}
test.describe('190-lesson path', () => {
  // The offline worker would answer before the stand-in does in WebKit.
  test.use({ serviceWorkers: 'block' })
  test.describe.configure({ mode: 'parallel' })
  test('range lesson compiles real C++, rejects wrong and broken code, and keeps the pass', async ({ page }) => {
    test.setTimeout(150000)
    await stub(page)
    await page.goto('#/learn/l2')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Range to a waypoint')
    await page.getByRole('button', { name: '70 m' }).click()
    await expect(page.getByText('The direct line is shorter')).toBeVisible()
    const results = page.getByLabel('Results', { exact: true })
    await page.getByRole('button', { name: 'Run', exact: true }).click()
    await expect(results).toContainText('Range 70 m', { timeout: 120000 })
    await expect(page.locator('figcaption')).toContainText('misses the waypoint')
    await write(page, code('l2').solution)
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(results).toContainText('Passed.', { timeout: 60000 })
    await expect(page.locator('figcaption')).toContainText('moves to the next waypoint')
    // A later build error must not inherit that pass.
    await write(page, code('l2').solution.replace('return', 'retrun'))
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(results).toContainText('error:', { timeout: 60000 })
    await expect(results).not.toContainText('Passed.')
    await page.reload()
    await expect(page.locator('.cm-content')).toContainText('retrun')
    await page.getByRole('button', { name: 'Last passing version' }).click()
    await expect(page.locator('.cm-content')).toContainText('std::hypot')
    await page.goto('#/learn')
    await expect(page.getByText('1 of 190 complete. 10 XP.')).toBeVisible()
  })
  test('heading lesson stops an endless loop and passes a fresh-reading controller', async ({ page }) => {
    test.setTimeout(150000)
    await stub(page)
    await page.goto('#/learn/f4')
    const results = page.getByLabel('Results', { exact: true })
    await write(page, 'double rudder(double, double) { volatile int i = 0; while (true) i = i + 1; return 0; }')
    await page.getByRole('button', { name: 'Run', exact: true }).click()
    await expect(results).toContainText('Stopped after 5 seconds', { timeout: 120000 })
    await write(page, code('f4').starter)
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(results).toContainText('Use measured in the error', { timeout: 60000 })
    await expect(page.locator('figcaption')).toContainText('off the top')
    await write(page, code('f4').solution)
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(results).toContainText('Passed.', { timeout: 60000 })
    await expect(page.locator('figcaption')).toContainText('settles')
  })
  test('acoustic lesson checks both crossings and changes its questions', async ({ page }) => {
    await stub(page)
    await page.goto('#/learn/l12')
    await expect(page.locator('figcaption')).toContainText('retries while the reply is still travelling')
    await page.getByRole('slider', { name: 'Timeout' }).fill('4.5')
    await expect(page.locator('figcaption')).toContainText('no needless retry')
    const boxes = page.locator('.linkTest input')
    const [a, b] = challenge(0)
    await boxes.nth(0).fill(String(legs(a).travel))
    await boxes.nth(1).fill('')
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(page.getByLabel('Results', { exact: true })).toContainText('covers one crossing')
    const [c, d] = challenge(1)
    await boxes.nth(0).fill(String(legs(c).reply))
    await boxes.nth(1).fill(String(legs(d).reply))
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(page.getByLabel('Results', { exact: true })).toContainText('Passed.')
    expect(legs(b).reply).not.toBe(legs(d).reply)
  })
  // Every lesson with code goes through the compiler or Python in the page, not only the native one.
  // Chromium runs them all. The other browsers run one group in six, since every lesson uses the same runner.
  const code2 = authored.filter((l) => l.task.kind === 'code' && !['l2', 'f4'].includes(l.id))
  for (let n = 0; n < code2.length; n += 5)
    test(`code lessons from ${code2[n].id} fail as given and pass when solved`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium' && n % 30 !== 0, 'Covered in Chromium')
      test.setTimeout(300000)
      await stub(page)
      for (const l of code2.slice(n, n + 5)) {
        await page.goto('#/learn/' + l.id)
        const results = page.getByLabel('Results', { exact: true })
        await page.getByRole('button', { name: 'Submit' }).click()
        await expect(results.locator('.no').first(), l.id).toBeVisible({ timeout: 120000 })
        await expect(results).not.toContainText('Passed.')
        for (const [name, text] of Object.entries(solutions(l.task as any))) {
          const tab = page.getByRole('button', { name, exact: true })
          if (await tab.count()) await tab.click()
          await write(page, text)
        }
        await page.getByRole('button', { name: 'Submit' }).click()
        await expect(results, l.id).toContainText('Passed.', { timeout: 60000 })
        if ((l.task as any).plot) await expect(page.locator('figcaption')).not.toContainText('Run your code')
      }
    })
  const set = async (page: Page, list: Control[], v: Settings) => {
    for (const c of list) {
      const box = page.getByLabel(c.label, { exact: true })
      if ('options' in c) await box.selectOption(String(v[c.id]))
      else await box.fill(String(v[c.id]))
    }
  }
  test('tank experiments pass by hand, and a blank answer does not', async ({ page }) => {
    test.setTimeout(120000)
    await stub(page)
    for (const l of authored.filter((l) => l.task.kind === 'rig')) {
      const t = l.task as RigTask
      const results = page.getByLabel('Results', { exact: true })
      await page.goto('#/learn/' + l.id)
      await page.getByRole('button', { name: 'Submit' }).click()
      await expect(results.locator('.no').first(), l.id).toBeVisible()
      const { runs, answers } = t.worked(1)
      for (const r of runs) {
        await set(page, t.controls, r)
        await page.getByRole('button', { name: 'Run', exact: true }).click()
      }
      await set(page, t.ask(1).items, answers)
      await page.getByRole('button', { name: 'Submit' }).click()
      await expect(results, l.id).toContainText('Passed.')
    }
  })
  test('parts are chosen by their jobs, and the pilot saves a replay', async ({ page }) => {
    await stub(page)
    await page.goto('#/learn/masc-002')
    const results = page.getByLabel('Results', { exact: true })
    await page.getByRole('button', { name: 'Start the questions' }).click()
    for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Blades at the very back' }).click()
    await expect(results.locator('.no')).toHaveCount(4)
    await page.getByRole('button', { name: 'Start the questions' }).click()
    for (let i = 0; i < 5; i++) {
      const job = await page.locator('.readout strong').last().innerText()
      await page.getByRole('button', { name: partList.find((p) => job.startsWith(p[3]))![1] }).click()
    }
    await expect(results).toContainText('Passed.')
    await page.goto('#/learn/masc-010')
    const fly = async (times: number, ...names: string[]) => {
      for (const n of names) await page.getByRole('button', { name: n, exact: true }).click()
      for (let i = 0; i < times; i++) await page.getByRole('button', { name: 'Go for 2 seconds' }).click()
    }
    await fly(5, 'Dive')
    await page.reload()
    await expect(page.locator('figcaption')).toContainText('10 seconds')
    await fly(1, 'Level')
    await fly(1, 'Starboard')
    await fly(7, 'Straight')
    await fly(6, 'Rise')
    await expect(page.locator('figcaption')).toContainText('2 of 2 gates')
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(results).toContainText('Press Save replay')
    const file = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Save replay' }).click()
    const saved = JSON.parse((await import('node:fs')).readFileSync(await (await file).path(), 'utf8'))
    expect(saved.vehicle).toBe('MASC-01')
    expect(saved.orders).toHaveLength(20)
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(results).toContainText('Passed.')
  })
  for (const l of authored.filter((l) => l.task.kind === 'shell'))
    test('practice terminal: ' + l.id, async ({ page }) => {
      test.setTimeout(240000)
      await stub(page)
      await page.goto('#/learn/' + l.id)
      const line = page.getByLabel(/^Command, in/)
      const enter = page.getByRole('button', { name: 'Enter' })
      await page.getByRole('button', { name: 'Submit' }).click()
      await expect(page.getByLabel('Results', { exact: true }).locator('.no').first()).toBeVisible({ timeout: 120000 })
      for (const step of (l.task as ShellTask).worked) {
        if (typeof step === 'string') await line.fill(step)
        else await line.fill('edit ' + step.file)
        await enter.click()
        await expect(enter).toBeEnabled({ timeout: 120000 })
        if (typeof step !== 'string') await write(page, step.text)
      }
      await page.getByRole('button', { name: 'Submit' }).click()
      await expect(page.getByLabel('Results', { exact: true })).toContainText('Passed.', { timeout: 90000 })
    })
  test('practice terminal stops an endless program and keeps its files', async ({ page }) => {
    test.setTimeout(150000)
    await stub(page)
    await page.goto('#/learn/l1')
    const line = page.getByLabel(/^Command, in/)
    await line.fill('echo "int main(){volatile int i=0;while(true)i=i+1;}" > loop.cpp && c++ loop.cpp -o loop && ./loop')
    await line.press('Enter')
    await expect(page.getByRole('log')).toContainText('Stopped after 5 seconds', { timeout: 120000 })
    await line.press('ArrowUp')
    await expect(line).toHaveValue(/loop.cpp/)
    await page.reload()
    await line.fill('ls')
    await line.press('Enter')
    await expect(page.getByRole('log')).toContainText('loop.cpp')
  })
  test('the final expedition runs on a controller written in an early lesson, then is defended', async ({ page }) => {
    test.setTimeout(300000)
    await stub(page)
    const results = page.getByLabel('Results', { exact: true })
    const pass = async (id: string, files: Record<string, string>) => {
      await page.goto('#/learn/' + id)
      for (const [name, text] of Object.entries(files)) {
        const tab = page.getByRole('button', { name, exact: true })
        if (await tab.count()) await tab.click()
        await write(page, text)
      }
      await page.getByRole('button', { name: 'Submit' }).click()
      await expect(results, id).toContainText('Passed.', { timeout: 120000 })
    }
    const task = (id: string) => authored.find((l) => l.id === id)!.task as CodeTask
    // The same controller with a note in it, so its revision cannot be the worked one.
    const mine = Object.fromEntries(Object.entries(solutions(task('f4'))).map(([name, text]) => [name, text + '// written by this student\n']))
    await pass('f4', mine)
    const stamp = (kept: Record<string, Record<string, string>>) => program(task('l26'), {}, kept)['revision.hpp'].match(/revision = "(\w+)"/)![1]
    expect(stamp({ f4: mine })).not.toBe(stamp({}))
    await pass('l26', solutions(task('l26')))
    for (const id of ['masc-187', 'masc-188', 'masc-189']) await pass(id, solutions(task(id)))
    await page.goto('#/learn/defence')
    await expect(page.getByText('You have not passed Scientific analysis yet')).toHaveCount(0)
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(results.locator('.no').first()).toBeVisible()
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('masc-core-2')!).checkpoints)
    const found = JSON.parse(kept['masc-189'].files['results.json'])
    expect(found.revision, 'the analysis is of runs flown with this controller').toBe(stamp({ f4: mine }))
    const s = surprise(1)
    const numbers = [found.baseline.error, found.adaptive.error, found.baseline.energy, found.adaptive.energy]
    await page.getByLabel('When did it first go wrong?').fill(String(s.at))
    await page.getByLabel('What failed?').selectOption(causes[s.kind])
    await page.getByLabel('What should Nautilus do?').selectOption(actions[s.kind])
    for (const [i, name] of ['Baseline mean error', 'Adaptive mean error', 'Baseline energy', 'Adaptive energy'].entries()) await page.getByLabel(name).fill(String(numbers[i]))
    await page.getByLabel('Which survey would you fly next?').selectOption(nexts[0])
    await page.getByLabel('Which of these can your results not show?').selectOption(limits[0])
    await page.getByLabel('Claim').fill('I would fly the adaptive survey next in this kind of water.')
    await page.getByLabel('Evidence').fill(`The adaptive survey had a mean error of ${numbers[1]} m and the baseline survey had ${numbers[0]} m in the same water.`)
    await page.getByLabel('Reasoning').fill('Both surveys used the same water, seed and controller, so the plan is the main thing that changed. This is a simple model with no current, so it does not show how either one would do at sea.')
    await page.getByLabel(/I checked that my decision/).check()
    const file = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Make the project file' }).click()
    const zip = unzipSync(new Uint8Array((await import('node:fs')).readFileSync(await (await file).path())))
    const all = Object.entries(zip).map(([name, data]) => [name, strFromU8(data)])
    expect(all.filter(([, text]) => text.includes('// written by this student')).length, 'the download holds the student’s controller').toBeGreaterThan(0)
    expect(all.find(([name]) => name.endsWith('REPORT.md'))![1]).toContain(stamp({ f4: mine }))
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(results).toContainText('Passed.')
    await page.goto('#/learn')
    await expect(page.getByText('6 of 190 complete. 60 XP.')).toBeVisible()
  })
  test('controller files: each build error names its own stage', async ({ page }) => {
    test.setTimeout(150000)
    await stub(page)
    await page.goto('#/learn/masc-036')
    const results = page.getByLabel('Results', { exact: true })
    await page.getByRole('button', { name: 'Run', exact: true }).click()
    await expect(results).toContainText('redefinition', { timeout: 120000 })
    await write(page, solutions(authored.find((l) => l.id === 'masc-036')!.task as any)['controller.h'])
    await page.getByRole('button', { name: 'Run', exact: true }).click()
    await expect(results).toContainText('undefined symbol', { timeout: 60000 })
    await page.getByRole('button', { name: 'controller.cpp', exact: true }).click()
    await expect(page.locator('.cm-content')).toContainText('double error')
    await page.reload()
    await expect(page.locator('.cm-content')).toContainText('#pragma once')
  })
  test('clip stops at its end even after a jump, then replays from the start', async ({ page }) => {
    await stub(page)
    await page.goto('#/review/masc-138')
    await page.getByRole('button', { name: 'Play clip' }).click()
    await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'playing')
    await page.waitForTimeout(600)
    await page.evaluate(() => ((window as any).fake.t = 5000))
    await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'ended')
    await expect(page.locator('tbody tr').last()).toContainText('Evidence incomplete')
    await page.evaluate(() => ((window as any).fakeRate = 0.5))
    await page.getByRole('button', { name: 'Replay' }).click()
    await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'ended', { timeout: 15000 })
    await expect(page.locator('tbody tr').last()).toContainText('Speed changed · Evidence incomplete')
    const signed=page.locator('[data-count="Verified here"]')
    await expect(signed).toHaveText('0')
    await page.getByRole('button', { name: 'It fits', exact: true }).click()
    await page.getByLabel('Reviewer',{exact:true}).fill('Test reviewer')
    await page.getByLabel('First teaching point').fill('Pulse sent')
    await page.getByLabel('Last teaching point').fill('Return time measured')
    await page.getByLabel('Watch question').fill('Which echo arrives first?')
    await page.getByRole('button', { name: 'Replay' }).click()
    // An accelerated replay cannot qualify the cut.
    await expect(page.locator('.clip')).toHaveAttribute('data-phase','ended',{timeout:15000})
    await expect(signed).toHaveText('0')
  })
  test('clip moves to its start when YouTube ignores the start time', async ({ page }) => {
    await stub(page, fake.replace('this.t=v.startSeconds', 'this.t=window.warm?v.startSeconds:0;window.warm=1'))
    await page.goto('#/review/masc-138')
    await page.getByRole('button', { name: 'Play clip' }).click()
    await expect(page.locator('.clip progress')).toBeVisible()
    await expect.poll(() => page.evaluate(() => (window as any).fake?.t ?? 0)).toBeGreaterThan(216)
    await expect.poll(() => page.locator('.clip progress').evaluate((e) => (e as HTMLProgressElement).value)).toBeGreaterThan(0)
    // Leave this fixture at 1×. A seek before the first confirmed sample is
    // recovery, while a deliberate jump during a play invalidates the trial.
    test.setTimeout(110000)
    await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'ended', { timeout: 45000 })
    await expect(page.locator('tbody tr').last()).toContainText('Complete')
    await expect(page.locator('[data-count="Complete plays here"]')).toHaveText('1')
    await page.getByRole('button', { name: 'Replay' }).click()
    await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'playing')
    await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'ended', { timeout: 45000 })
    await expect(page.locator('tbody tr').last()).toContainText('Replay · Complete')
    const verified = page.locator('[data-count="Verified here"]')
    await expect(verified).toHaveText('0')
    await page.getByRole('button', { name: 'It fits', exact: true }).click()
    await page.getByLabel('Reviewer', { exact: true }).fill('Test fixture')
    await page.getByLabel('First teaching point').fill('Pulse')
    await page.getByLabel('Last teaching point').fill('Arrival')
    await page.getByLabel('Watch question').fill('How long did sound travel?')
    await expect(verified).toHaveText('1')
  })
  for (const [name, body, words] of [
    ['creator block', fake.replace("setTimeout(()=>o.events.onReady({target:this}),20)", 'setTimeout(()=>o.events.onError({data:150}),20)'), 'does not allow'],
    ['error 153', fake.replace("setTimeout(()=>o.events.onReady({target:this}),20)", 'setTimeout(()=>o.events.onError({data:153}),20)'), 'could not identify'],
  ] as const)
    test('lesson carries on after ' + name, async ({ page }) => {
      await stub(page, body)
      await page.goto('#/learn/l12')
      await page.getByRole('button', { name: 'Play clip' }).click()
      await expect(page.getByText(words)).toBeVisible()
      await expect(page.locator('.clip iframe')).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
      await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible()
    })
  test('lesson carries on when YouTube cannot be reached', async ({ page }) => {
    await page.route('https://www.youtube.com/**', (r) => r.abort())
    await page.goto('#/learn/l12')
    await page.getByRole('button', { name: 'Play clip' }).click()
    await expect(page.getByText('could not be reached')).toBeVisible()
  })
  test('finished original lessons are credited and the old save is untouched', async ({ page }) => {
    await stub(page)
    await page.goto('#/')
    const before = await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('masc-progress-1') || 'null') ?? { version: 1, current: 'f1' }
      const text = JSON.stringify({ ...s, version: 1, current: 'f1', done: ['f1', 'l2'], notes: { f1: 'my note' } })
      localStorage.setItem('masc-progress-1', text)
      return text
    })
    await page.reload()
    await page.goto('#/learn')
    await expect(page.getByText('including 2 from the original course')).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('masc-progress-1-before-190'))).toContain('my note')
    expect(JSON.parse(before).notes.f1).toBe('my note')
    await page.goto('#/lesson/f1')
    await expect(page.getByRole('button', { name: 'Completed · undo' })).toBeVisible()
  })
  test('home page, search, module map and header all lead to the 190 lessons', async ({ page }) => {
    await stub(page)
    await page.goto('#/')
    await expect(page.locator('.hero')).toContainText('190 lessons')
    // A direct visit must load these styles before the first lesson chunk.
    await expect(page.locator('.coursePanel .today').first()).toHaveCSS('display','grid')
    await expect(page.locator('.coursePanel .systems')).toHaveCSS('display','grid')
    await expect(page.locator('.coursePanel .systems a').first()).toHaveCSS('display','flex')
    await expect(page.getByRole('link', { name: 'Continue Learning', exact:true })).toHaveAttribute('href', '#/learn/f1')
    await expect(page.getByRole('link', { name: 'Start learning' })).toHaveAttribute('href', '#/lesson/f1')
    await page.goto('#/lesson/f1')
    await page.getByRole('button', { name: 'Complete & continue' }).click()
    await page.goto('#/')
    await expect(page.locator('.hero')).toContainText('1 complete')
    await expect(page.locator('.topRight')).toContainText('1% complete')
    await page.getByRole('link', { name: 'Continue Learning', exact:true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inspect Nautilus')
    await page.goto('#/learn')
    await expect(page.locator('.strand')).toHaveCount(17)
    await expect(page.locator('.strand .lessonLink')).toHaveCount(190)
    await expect(page.locator('.strand[open] summary')).toContainText('1 of 10')
    await page.keyboard.press('Control+k')
    await page.locator('dialog input').fill('route following')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/learn\/masc-131/)
  })
  test('lesson, path and review pages pass accessibility checks at three sizes', async ({ page }) => {
    test.setTimeout(120000)
    await stub(page)
    for (const [w, h] of [[1672, 941], [820, 1100], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h })
      for (const at of ['#/', '#/learn', '#/learn/f4', '#/learn/l12', '#/learn/masc-030', '#/learn/masc-036', '#/learn/f1', '#/learn/masc-002', '#/learn/masc-003', '#/learn/masc-010', '#/learn/bench', '#/learn/masc-187', '#/learn/defence', '#/review/l2', '#/review/masc-086']) {
        await page.goto(at)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at + ' ' + w).toBeLessThanOrEqual(0)
        const r = await new AxeBuilder({ page }).include('main').analyze()
        expect(r.violations.map((v) => v.id + ' ' + v.nodes[0].target), at + ' ' + w).toEqual([])
      }
    }
  })
})
