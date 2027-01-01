// A fresh student, no preloaded progress, no video interception. The separate
// real-player check records the YouTube screenshot after movement is observed.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { rows, strands } from '../src/core/catalogue.ts'
import { lesson } from '../src/core/lessons.ts'
import assert from 'node:assert/strict'
const { BASE = 'http://127.0.0.1:4198/MASC/', OUT = 'test-results/student', SKIP_LAB, DEV } = process.env
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-audio-output', '--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: 1580, height: 958 } })
const page = await context.newPage()
const button = (name) => page.getByRole('button', { name, exact: true })
const results = page.locator('.results')
const heading = (name) => page.getByRole('heading', { name, exact: true })
const capture = async (name) => {
  await page.waitForTimeout(460)
  await page.screenshot({ path: OUT + '/' + name + '.png' })
  console.log(name)
}
const errors = []
let steering
const visit = async (id) => {
  await page.goto(BASE + '#/learn/' + id, { waitUntil: 'domcontentloaded', timeout: 85000 })
  await heading(rows.find((r) => r.id === id).title).waitFor()
  await page.locator('.read').evaluate((el) => (el.scrollTop = 0))
}
const see = async (el, offset = 10) =>
  el.evaluate((node, d) => {
    let box = node.closest('.read,.work')
    box.scrollTop += node.getBoundingClientRect().top - box.getBoundingClientRect().top - d
  }, offset)
page.on('pageerror', (err) => errors.push(err.message.slice(0, 200)))
page.setDefaultTimeout(40000)
try {
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 90000 })
  await page.locator('.coursePanel').waitFor()
  await page.waitForFunction(() => {
    const goals = document.querySelector('.coursePanel .today')
    const capability = document.querySelector('.coursePanel .systems a')
    return goals && capability && getComputedStyle(goals).display === 'grid' && getComputedStyle(capability).display === 'flex'
  })
  await capture('01-dashboard')
  await page.getByRole('link', { name: 'Continue Learning', exact: true }).click()
  await page.locator('.read h1').waitFor()
  assert.equal(await page.locator('.read h1').innerText(), rows[0].title)
  if (!DEV) await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  const visited = []
  for (const m of strands) {
    const id = rows[m.first - 1].id
    await visit(id)
    assert.equal(await page.locator('.intro').count(), 1)
    visited.push(id)
  }
  console.log('Modules', visited.join())
  await visit('l2')
  await button('Skip video').click()
  await capture('03-explanation')
  await button('70 m').click()
  await see(heading('Predict'))
  await capture('04-check')
  await button('50 m').click()
  await see(heading('Build it'))
  await capture('05-assignment')
  await button('Run').click()
  await results
    .getByText(/Range 70 m/)
    .first()
    .waitFor({ timeout: 150000 })
  await button('Submit').click()
  await results.locator('.no').first().waitFor({ timeout: 100000 })
  await see(results, 90)
  await capture('07-assessment')
  const solution = lesson('l2').task.solution
  await page.locator('.cm-content').fill(solution)
  await button('Submit').click()
  await results.locator('.won').waitFor({ timeout: 120000 })
  await capture('08-complete')
  await button('Submit').click()
  await results.locator('.won').waitFor({ timeout: 120000 })
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('masc-core-2')).xp), 10)
  await results.locator('.won a').click()
  await heading(rows[24].title).waitFor()
  await capture('09-next')
  await visit('l2')
  await page.reload()
  assert((await page.locator('.cm-content').innerText()).includes('hypot'))
  await context.setOffline(true)
  if (!DEV) await page.reload()
  await button('Play demo').click()
  await page.waitForTimeout(1000)
  await button('Pause demo').click()
  await page.getByLabel('Next step', { exact: true }).first().click()
  await see(page.locator('.intro'))
  await capture('10-offline')
  await context.setOffline(false)
  await visit('f4')
  await button('30°').click()
  await page.locator('.cm-content').fill(lesson('f4').task.solution)
  await button('Submit').click()
  await results.locator('.won').waitFor({ timeout: 150000 })
  await page.locator('.read details').filter({ hasText: 'Engineering notebook' }).locator('summary').click()
  await page.getByLabel('Lesson notes').fill('Watch the sign across north.')
  await button('Video').click()
  await button('Focus').click()
  await button('Guided').click()
  await results.locator('.won').waitFor()
  assert((await page.locator('.cm-content').innerText()).includes('remainder'))
  if (!SKIP_LAB) {
    await button('Laboratory').click()
    await button('Open my controller in a copy').click({ timeout: 80000 })
    await button('Build & Run').click()
    await page.waitForFunction(
      () => Number(document.querySelector('[data-heading]')?.getAttribute('data-heading')) > 76,
      null,
      {
        timeout: 150000,
      },
    )
    // Observe a sustained response on the simulation clock, even if a software
    // WebGL renderer is slower than real time. Capture the running vehicle.
    await page.waitForFunction(() => Number(document.querySelector('[data-heading]')?.getAttribute('data-time')) >= 20, null, {
      timeout: 150000,
    })
    await capture('06-simulation')
    await button('Pause or resume').click()
    const compass = page.locator('[data-heading]').first()
    const held = await compass.getAttribute('data-heading')
    steering = await compass.evaluate((el) => ({
      heading: Number(el.dataset.heading),
      command: Number(el.dataset.command),
      seconds: Number(el.dataset.time),
    }))
    assert(Math.abs(steering.heading - 90) <= 2, JSON.stringify(steering))
    console.log('Heading check', steering)
    await page
      .locator('.learningLab')
      .getByRole('button', { name: /← Lesson/ })
      .click()
    assert.equal(await page.getByLabel('Lesson notes').inputValue(), 'Watch the sign across north.')
    await results.locator('.won').waitFor()
    await button('Laboratory').click()
    assert.equal(await compass.getAttribute('data-heading'), held)
    await page
      .locator('.learningLab')
      .getByRole('button', { name: /← Lesson/ })
      .click()
  }
  await results.locator('.won a').click()
  const revision = await page.evaluate(() => JSON.parse(localStorage.getItem('masc-core-2')).checkpoints.f4.revision)
  const dependency = page.locator('.revisionPanel').filter({ hasText: 'Your pass ' + revision })
  await dependency.locator('summary').click()
  assert((await dependency.locator('pre').first().innerText()).includes('std::remainder'))
  await dependency.locator('summary').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await visit('l12')
  await capture('11-mobile')
  await button('Workspace').click()
  await page.getByRole('slider', { name: 'Timeout', exact: true }).fill('4.5')
  await page.locator('figcaption').filter({ hasText: 'no needless retry' }).waitFor()
  await capture('12-link')
  assert.deepEqual(errors, [])
  writeFileSync(
    OUT + '/tour.json',
    JSON.stringify({ BASE, visited, errors, date: new Date().toISOString(), lab: !SKIP_LAB, steering }),
  )
} catch (err) {
  console.log('Failed at', page.url(), errors)
  await page.screenshot({ path: OUT + '/failure.png', timeout: 10000 }).catch(() => {})
  throw err
} finally {
  await browser.close()
}
