import { test, expect, type Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import fs from 'node:fs'
const docs = fs
  .readdirSync('src/content')
  .filter((f) => f.endsWith('.md'))
  .flatMap((f) =>
    fs
      .readFileSync('src/content/' + f, 'utf8')
      .split(/^## /m)
      .slice(1),
  )
const ids = docs.map((t) => t.split(' ')[0])
async function visit(p: Page, path = '') {
  await p.goto('./#/' + path)
  await p.locator('main,.ide').first().waitFor()
}
const record = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem('masc-progress-1') || '{}'))
test('first study, quiz feedback, bookmark, notes, theme and transfer', async ({ page: p }) => {
  await visit(p)
  await expect(p.locator('.module')).toHaveCount(10)
  await p.getByRole('link', { name: 'Start learning' }).click()
  await expect(p.getByRole('heading', { level: 1 })).toContainText('Introduction to marine robotics')
  await p.getByRole('button', { name: 'Bookmark', exact: true }).click()
  await p.getByRole('textbox', { name: 'Lesson notes' }).fill('Remember the cable')
  await p.getByRole('button', { name: 'Dark mode' }).click()
  await p.locator('.check .stack button').filter({ hasText: 'low-rate' }).click()
  await expect(p.locator('.check .no')).toContainText('tether')
  await p.locator('.check .stack button').filter({ hasText: 'A tethered' }).click()
  await expect(p.locator('.check .yes')).toContainText('Correct')
  await p.locator('.check input').fill('usv')
  await p.locator('.check form button').click()
  await expect(p.locator('.check .yes')).toHaveCount(2)
  await p.waitForTimeout(450)
  await p.reload()
  await expect(p.getByRole('textbox', { name: 'Lesson notes' })).toHaveValue('Remember the cable')
  const u = await record(p)
  expect(u.bookmarks).toEqual(['f1'])
  expect(u.dark).toBe(true)
  expect(u.scores['f1/choice'].misses).toBe(1)
  expect(u.read.f1).toBeGreaterThan(0.25)
  await p.getByRole('button', { name: 'Complete & continue' }).click()
  await expect(p).toHaveURL(/lesson\/f2/)
  await p.getByRole('link', { name: 'My progress' }).click()
  const result = p.waitForEvent('download')
  await p.getByRole('button', { name: 'Export JSON' }).click()
  const file = await result
  const data = JSON.parse(fs.readFileSync(await file.path(), 'utf8'))
  expect(data.done).toContain('f1')
  await p
    .locator('input[type=file]')
    .setInputFiles({
      name: 'test.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ ...data, notes: { f1: 'Imported' } })),
    })
  await expect(p.getByText('Imported', { exact: true })).toBeVisible()
})
test('search via keyboard, glossary, settings and focus', async ({ page: p }) => {
  await visit(p)
  await p.keyboard.press('Control+k')
  await p.locator('dialog input').fill('pCommunicationAngle')
  await p.keyboard.press('Enter')
  await expect(p).toHaveURL(/lesson\/ray/)
  await p.locator('article .term').first().click()
  await expect(p.getByRole('dialog')).toBeVisible()
  await p.keyboard.press('Escape')
  await p.getByRole('button', { name: 'Focus mode' }).click()
  await expect(p.locator('.sidebar')).toHaveCount(0)
  await p.getByRole('button', { name: 'Reading preferences' }).click()
  await p.getByRole('slider', { name: 'Text size' }).press('End')
  await p.keyboard.press('Escape')
  await expect(p.locator('article')).toHaveCSS('font-size', '28px')
})
test('mobile navigation, chart controls and layout', async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 800 })
  await visit(p)
  await p.getByRole('button', { name: 'Show navigation' }).click()
  await p.getByRole('link', { name: 'Simulators', exact: true }).click()
  await p.getByRole('link', { name: 'Vehicle navigation' }).first().click()
  await p.locator('textarea').fill('GO 100 180\nGO 190 20')
  await p.getByText('Apply route').click()
  await p.getByText('Start mission').click()
  await p.waitForTimeout(400)
  await p.locator('.sim button', { hasText: 'Pause' }).click()
  await expect(p.locator('.sim strong').first()).toContainText('Paused')
  await p.getByText('Return home').click()
  await p.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(p.locator('.sim strong').first()).toContainText('0.0 s')
  expect(await p.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true)
})
test('MOOS fault and acoustic sensitivity', async ({ page: p }) => {
  await visit(p, 'sim/db')
  await p.getByRole('button', { name: 'Publish' }).click()
  await expect(p.locator('tbody tr')).toHaveCount(3)
  await p.getByLabel('pXRelay').uncheck()
  await p.getByRole('button', { name: 'Publish' }).click()
  await expect(p.locator('tbody tr')).toHaveCount(5)
  await visit(p, 'sim/acoustic')
  await expect(p.locator('.water')).toContainText('2.006 s')
  await p.getByRole('slider', { name: 'Extra packet loss' }).press('End')
  await p.getByText('Send 100 packets').click()
  await expect(p.getByText('0 of 100 received', { exact: true })).toBeVisible()
})
test('two-vehicle reporting, replanning and front failure', async ({ page: p }) => {
  await visit(p, 'sim/fleet')
  await p.getByLabel('Mission type').selectOption('Loiter')
  await p.getByText('Start mission').click()
  await p.getByLabel('Peer link').uncheck()
  await p.getByLabel('Peer link').check()
  await visit(p, 'sim/front')
  await p.getByLabel('Simulation speed').selectOption('50')
  await p.getByRole('slider', { name: '15 s dropout' }).press('ArrowRight')
  await p.getByLabel('Peer link').uncheck()
  await p.getByText('Start mission').click()
  await expect(p.locator('.tele').first()).toContainText('15 invalid')
  await p.getByLabel('Peer link').check()
  await expect(p.locator('.sim strong').first()).toContainText('Recovered', { timeout: 25000 })
  await p.getByLabel('Measurement plot').selectOption('salt')
  await p.getByLabel('Sample time').press('Home')
  await expect(p.locator('.samples')).toContainText('ppt')
  await p.locator('.samples').getByRole('button', { name: 'Follow' }).click()
  const result = p.waitForEvent('download')
  await p.getByRole('button', { name: 'Report' }).click()
  const f = await result
  const report = JSON.parse(fs.readFileSync(await f.path(), 'utf8'))
  expect(report.vehicles[0].crossings.length).toBeGreaterThan(0)
  expect(report.vehicles[1].received).toBeGreaterThan(0)
  if (process.env.MASC_ANALYSE) fs.writeFileSync(process.env.MASC_ANALYSE, JSON.stringify(report))
  await visit(p, 'lesson/defence')
  await p
    .getByLabel('Assess mission report')
    .setInputFiles({
      name: 'mission.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(report)),
    })
  await expect(p.getByText('Evidence found', { exact: false })).toHaveCount(5)
})
test('lab edits, error diagnostics and sensor view', async ({ page: p }) => {
  await visit(p, 'heading')
  const code = p.getByLabel('Controller code')
  const original = await code.inputValue()
  await code.fill('bad code')
  await p.getByText('Build & Run').click()
  await expect(p.locator('.con p')).toContainText('Error')
  await code.fill(original.replace('90.0', '110.0'))
  await p.getByLabel('Lab speed').selectOption('10')
  await p.getByText('Build & Run').click()
  await p.getByRole('button', { name: 'Sensors', exact: true }).click()
  await expect(p.locator('.con p')).toContainText('Run complete', { timeout: 18000 })
  await expect(p.locator('.gauges b').first()).toContainText('110.0')
})
test('continuous lesson advance and restoration with a deterministic speech engine', async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const w = window as any
    let pending: any
    w.historySpoken = []
    Object.defineProperty(w, 'SpeechSynthesisUtterance', {
      value: class {
        text: string
        constructor(text: string) {
          this.text = text
        }
      },
    })
    Object.defineProperty(w, 'speechSynthesis', {
      value: {
        getVoices: () => [],
        cancel: () => clearTimeout(pending),
        resume: () => {},
        speak: (u: any) => {
          w.historySpoken.push(u.text)
          pending = setTimeout(() => u.onend?.(), location.hash.endsWith('/f1') ? 55 : 800)
        },
      },
    })
  })
  await visit(p)
  await p.getByRole('button', { name: 'Listen', exact: true }).click()
  await expect(p.locator('.speaking')).toHaveCount(1)
  await p.getByRole('button', { name: 'Next paragraph' }).click()
  await p.getByRole('button', { name: 'Pause', exact: true }).click()
  const saved = await record(p)
  expect(saved.positions.f1).toBeGreaterThan(0)
  await p.reload()
  await expect(p.getByLabel('Listening position')).toHaveValue(String(saved.positions.f1))
  await p.getByRole('button', { name: 'Play lesson' }).click()
  await expect(p).toHaveURL(/lesson\/f2/, { timeout: 18000 })
  expect((await record(p)).listen.f1).toBe(1)
  await p.getByRole('button', { name: 'Stop', exact: true }).click()
  await p.getByRole('button', { name: 'Read from this paragraph' }).first().click()
  await expect(p.locator('.speaking')).toHaveCount(1)
  // A deterministic official-player fixture checks reader handoff, never real playback.
  await p.evaluate(()=>{
    ;(window as any).YT={Player: class {
      el:HTMLIFrameElement
      constructor(host:HTMLElement){
        this.el=document.createElement('iframe')
        host.replaceWith(this.el)
      }
      destroy(){this.el.remove()}
    }}
  })
  await p.getByRole('button', { name: 'Watch here' }).click()
  await expect(p.locator('.speaking')).toHaveCount(0)
  await expect(p.locator('iframe')).toHaveCount(1)
  await p.getByRole('button', { name: 'Resume', exact: true }).click()
  await expect(p.locator('iframe')).toHaveCount(0)
})
test('course routes, exams, downloads and mobile fit', async ({ page: p, browserName }) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(150000)
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.setViewportSize({ width: 360, height: 800 })
  await visit(p)
  for (const id of ids) {
    await p.evaluate((id) => {
      location.hash = '#/lesson/' + id
    }, id)
    const title = docs
      .find((d) => d.startsWith(id + ' '))!
      .split('\n')[0]
      .split(' | ')[1]
    await expect(p.locator('h1')).toHaveText(title)
    await expect(p.locator('article .check')).toHaveCount(2)
    await expect(p.locator('.katex-error')).toHaveCount(0)
    if (await p.evaluate(() => document.body.scrollWidth > innerWidth + 1)) errors.push(id + ' overflow')
  }
  for (let i = 0; i < 10; i++) {
    await visit(p, 'exam/' + i)
    await expect(p.locator('.check').first()).toBeVisible()
  }
  expect(errors).toEqual([])
})
test('accessibility scan', async ({ page: p, browserName }) => {
  test.skip(browserName !== 'chromium')
  for (const route of ['', 'lesson/f1', 'progress', 'lab']) {
    await visit(p, route)
    const results = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    if (results.violations.length)
      console.log(
        route,
        JSON.stringify(
          results.violations.map((v) => [
            v.id,
            v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary?.slice(0, 140)]),
          ]),
        ),
      )
    expect.soft(results.violations.map((v) => v.id)).toEqual([])
  }
})

test('lesson diagrams, silent reading, section restore and speed', async ({ page: p }) => {
  await visit(p, 'lesson/zig')
  await p.getByRole('button', { name: 'Next diagram step' }).click()
  await expect(p.locator('.flow figcaption')).toContainText('clockwise preference')
  await p.getByRole('button', { name: 'Listening settings' }).click()
  await p.getByLabel('Silent read-along for practising aloud').check()
  await p.getByLabel('Reading speed', { exact: true }).press('End')
  await p.keyboard.press('Escape')
  await p.getByRole('button', { name: 'Narrate steps' }).click()
  await expect(p.locator('.flow')).toHaveClass(/speaking/)
  await p.getByRole('button', { name: 'Pause', exact: true }).click()
  await p.getByRole('button', { name: 'Resume', exact: true }).click()
  await p.getByRole('button', { name: 'Stop', exact: true }).click()
  await p.getByRole('button', { name: 'Animate', exact: true }).click()
  const scrub = p.getByLabel('Diagram progress')
  await scrub.press('End')
  await expect(scrub).toHaveValue('1')
  await p.locator('.rail').getByRole('button', { name: 'Practical exercise' }).click()
  await p.waitForTimeout(600)
  expect((await record(p)).anchors.zig).toBe('task')
  await p.reload()
  await expect(p.locator('#task')).toBeInViewport()
  await expect(p.getByLabel('Playback speed')).toHaveValue('2.5')
  await p.evaluate(() => {
    const el = document.querySelector('article .prose p')!
    const r = document.createRange()
    r.selectNodeContents(el)
    const selection = window.getSelection()!
    selection.removeAllRanges()
    selection.addRange(r)
  })
  await p.getByRole('button', { name: 'Read selection' }).click()
  await expect(p.locator('.speaking')).toHaveCount(1)
  await p.getByRole('button', { name: 'Stop', exact: true }).click()
})
test('exam retry, flashcard interval, all reference sections', async ({ page: p }) => {
  await visit(p, 'exam/0')
  const first = p.locator('.check').first()
  await first.getByRole('button').filter({ hasText: 'low-rate' }).click()
  await expect(first.getByRole('status')).toContainText('Review')
  await first.getByRole('button').filter({ hasText: 'A tethered' }).click()
  await expect(first.getByRole('status')).toContainText('Correct')
  await expect(p.getByText('1 / 11 correct', { exact: false })).toBeVisible()
  await p.getByText('Restart exam').click()
  await expect(p.getByText('0 / 11 correct', { exact: false })).toBeVisible()
  const applied = p.locator('.check').last()
  await applied.locator('input').fill('60')
  await applied.getByRole('button', { name: 'Check' }).click()
  await expect(applied.getByRole('status')).toContainText('Correct')
  await visit(p, 'cards')
  await p.getByRole('button', { name: 'Show answer' }).click()
  await p.getByRole('button', { name: 'Remembered' }).click()
  expect((await record(p)).cards.f1.days).toBe(1)
  await p.getByRole('button', { name: 'Show answer' }).click()
  await p.getByRole('button', { name: 'Again', exact: false }).click()
  expect((await record(p)).cards.f2.days).toBe(0)
  await visit(p, 'resources')
  const categories = p.locator('.categories button')
  await expect(categories).toHaveCount(10)
  for (const button of await categories.all()) {
    await button.click()
    await expect(p.locator('.sheet h2').first()).toHaveText((await button.textContent())!)
    await expect(p.locator('.sheet details').first()).toBeVisible()
  }
})
test('offline lessons, download and simulated chart', async ({ page: p, browserName, context }) => {
  test.skip(browserName !== 'chromium')
  await visit(p)
  await p.evaluate(() => navigator.serviceWorker.ready)
  await p.reload()
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  try {
    await p.goto('./#/lesson/anneal')
    await p.reload()
    await expect(p.locator('h1')).toHaveText('Test an annealing schedule')
    expect(
      await p.evaluate(async () => {
        const r = await fetch('./masc-labs.zip')
        return (await r.arrayBuffer()).byteLength
      }),
    ).toBeGreaterThan(7000)
    await p.getByRole('button', { name: 'Start mission' }).click()
    await expect(p.locator('.sim strong').first()).toContainText('Running')
  } finally {
    await context.setOffline(false)
  }
})
