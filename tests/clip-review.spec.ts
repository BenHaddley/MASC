import { test, expect } from '@playwright/test'
import { reviewStore } from '../src/core/research.ts'

test('A lead is isolated from the lesson, old reviews, and different start or end points', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('masc-clip-review-1', JSON.stringify({ l2: { notes: 'different interval' } })),
  )
  await page.goto('#/review/masc-028')
  const form = page.locator('.leadCard')
  await expect(form).toContainText('01:42:15 to 01:44:45')
  await form.locator('summary').click()
  await expect(form.getByLabel('Start (s)')).toHaveValue('6135')
  await expect(form.getByLabel('End (s)')).toHaveValue('6285')
  await form.getByLabel('End (s)').fill('6315')
  await form.getByText('Load interval').click()
  await expect(form.getByRole('alert')).toContainText('180 seconds')
  await page.getByLabel('Lesson', { exact: true }).selectOption('masc-010')
  await expect(form).toContainText('Draft')
  await form.locator('summary').click()
  await expect(form.getByLabel('Start (s)')).toHaveValue('0')
  await expect(form.getByLabel('End (s)')).toHaveValue('145')
  await page.getByLabel('Lesson', { exact: true }).selectOption('masc-052')
  await expect(form).toContainText('Runtime')
  await form.locator('summary').click()
  await expect(form.getByLabel('Video ID')).toHaveValue(/^[\w-]{11}$/)
  await page.getByLabel('Lesson', { exact: true }).selectOption('l2')
  const notes = page.getByRole('textbox', { name: 'Notes', exact: true })
  await expect(notes).toHaveValue('')
  await notes.fill('check first cut')
  await form.locator('summary').click()
  await form.getByLabel('Start (s)').fill('62')
  await form.getByLabel('End (s)').fill('76')
  await form.getByText('Load interval').click()
  await expect(page.locator('.clip')).toHaveCount(1)
  await expect(page.locator('.clipFacts')).toContainText('01:02 to 01:16')
  await expect(notes).toHaveValue('')
  await notes.fill('check different cut')
  await page.getByText('Return to selected cut').click()
  await expect(notes).toHaveValue('check first cut')
  const data = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), reviewStore)
  expect(Object.keys(data)).toHaveLength(2)
  const saved = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export log' }).click()
  const file = await (await saved).path()
  const { readFile } = await import('node:fs/promises')
  const exportData = JSON.parse(await readFile(file!, 'utf8'))
  expect(exportData.cuts).toHaveLength(2)
  expect(exportData.cuts.find((v: { start: number }) => v.start === 62)).toMatchObject({
    lessonId: 'l2',
    fallbackId: 'l2',
    end: 76,
    firstTeachingPoint: null,
    reviewer: null,
    plays: [],
    notes: 'check different cut',
  })
  await expect(page.locator('iframe')).toHaveCount(0)
})

test('A blocked start and an embed refusal are distinct diagnostics', async ({ page }) => {
  // An isolated API fixture for the error UI, independent of service worker navigation.
  await page.addInitScript({
    content: `window.YT={Player:class{
    constructor(n,o){this.el=n;this.events=o.events;setTimeout(()=>this.events.onReady(),20)}
    getIframe(){return this.el} getPlayerState(){return -1} getCurrentTime(){return 0}
    loadVideoById(){this.events.onAutoplayBlocked();setTimeout(()=>this.events.onError({data:150}),280)}
    destroy(){}
  }}`,
  })
  await page.goto('#/review/l2')
  await page.getByRole('button', { name: 'Play clip' }).click()
  await expect(page.locator('.review table')).toContainText('Autoplay blocked')
  await expect(page.locator('.review table')).toContainText('does not allow')
  const log = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), reviewStore)
  const last = log[Object.keys(log)[0]].plays[0]
  expect(last).toMatchObject({
    autoplayBlocked: true,
    stop: 'error',
    errorCode: 150,
    observedId: null,
    duration: null,
    nearStart: 0,
    playing: false,
  })
})
test('A reported sign-in prompt stays local to the exact cut. The learner can switch to the demo.', async ({
  page,
}) => {
  // UI fixture only. These records never enter the real-player verification register.
  await page.addInitScript({
    content: `window.YT={Player:class{
    constructor(el,options){this.el=el;setTimeout(()=>options.events.onReady(),12)}
    getIframe(){return this.el} getPlayerState(){return -1} getCurrentTime(){return 0}
    loadVideoById(){} destroy(){this.el.remove()}
  }}`,
  })
  await page.goto('#/review/masc-007')
  const play = page.getByRole('button', { name: 'Play clip' })
  await play.click()
  await page.getByRole('button', { name: 'Record sign-in request' }).click()
  await expect(page.locator('[data-count="Sign-in reported"]')).toHaveText('1')
  await expect(page.locator('[data-count="Autoplay blocked"]')).toHaveText('0')
  await expect(page.locator('[data-count="Complete plays here"]')).toHaveText('0')
  await expect(page.locator('.review table')).toContainText('Playback is unverified')
  const a = await page.evaluate(
    (k) => Object.values<any>(JSON.parse(localStorage.getItem(k)!))[0].plays[0],
    reviewStore,
  )
  expect(a).toMatchObject({ stop: 'sign-in', signInReported: true, autoplayBlocked: false, playing: false })
  expect(a.errorCode).toBeUndefined()
  await page.goto('#/learn/masc-007')
  await play.click()
  await expect(page.getByText(/If YouTube asks you to sign in/)).toBeVisible()
  await page.getByRole('button', { name: 'Use MASC demo' }).click()
  await expect(page.locator('.clip')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Show YouTube' })).toBeVisible()
  await expect(page.locator('.intro')).toContainText('Look for')
  await page.getByRole('button', { name: 'Skip video' }).click()
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeFocused()
})

test('Review queue retains absolute time, checks known source limits and exports one lesson', async ({
  page,
}, info) => {
  await page.goto('#/review')
  const lead = page.locator('.leadCard')
  await expect(page.getByLabel('Lesson', { exact: true })).toHaveValue('masc-010')
  await expect(page.locator('select[aria-label="Lesson"] option')).toHaveCount(190)
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page).toHaveURL(/review\/masc-049$/)
  await page.getByRole('button', { name: 'Previous', exact: true }).click()
  await expect(page).toHaveURL(/review\/masc-010$/)
  await page.getByLabel('Lesson', { exact: true }).selectOption('masc-067')
  await expect(lead).toContainText('00:00:45 to 00:02:00')
  await page.screenshot({ path: info.outputPath('review.png'), fullPage: true })
  await lead.locator('summary').click()
  const start = lead.getByLabel('Start (s)'),
    end = lead.getByLabel('End (s)')
  await end.fill('00:03:15')
  await lead.getByText('Load interval').click()
  await expect(lead.getByRole('alert')).toContainText('ends after')
  await start.fill('00:01:00')
  await end.fill('00:02:00')
  await lead.getByText('Load interval').click()
  await expect(page.locator('.clipFacts')).toContainText('01:00 to 02:00')
  await page.getByLabel('Lesson', { exact: true }).selectOption('masc-028')
  await lead.locator('summary').click()
  await start.fill('01:42:15')
  await end.fill('01:45:14')
  await lead.getByText('Load interval').click()
  await expect(page.locator('.clipFacts')).toContainText('01:42:15 to 01:45:14')
  await end.fill('01:45:15')
  await lead.getByText('Load interval').click()
  await expect(lead.getByRole('alert')).toContainText('179 seconds')
  await start.fill('3363')
  await end.fill('3524')
  await lead.getByText('Load interval').click()
  await expect(lead.getByRole('alert')).toContainText('Overlaps lesson 24')
  await page.getByLabel('Lesson', { exact: true }).selectOption('masc-086')
  await expect(page.locator('.attention')).toContainText('connected processes')
  await page.getByLabel('Notes', { exact: true }).fill('Running database')
  const file = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export lesson log' }).click()
  const { readFile } = await import('node:fs/promises')
  const data = JSON.parse(await readFile((await (await file).path())!, 'utf8'))
  expect(data.assignments).toHaveLength(1)
  expect(data.assignments[0]).toMatchObject({
    lessonId: 'masc-086',
    startSeconds: 90,
    endSeconds: 244,
    seconds: 154,
    verified: false,
  })
  expect(data.cuts).toHaveLength(1)
  await page.setViewportSize({ width: 390, height: 844 })
  // Capture the actual phone viewport. A stitched full page repeats sticky navigation over the form.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.screenshot({ path: info.outputPath('review-phone.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  await page.getByText('Read', { exact: true }).click()
  await expect(page.locator('.reviewRead p').first()).toBeVisible()
  await page.getByRole('link', { name: /Skip to exercise/ }).click()
  await expect(page).toHaveURL(/learn\/masc-086$/)
})

test('a comparison leaves separate notes for the student clip and the proposed cut', async ({ page }) => {
  await page.goto('#/review/masc-028')
  const notes = page.getByRole('textbox', { name: 'Notes', exact: true })
  const player = page.locator('.review .clip')
  await notes.fill('Chapter')
  await expect(player.locator('.clipFacts')).toContainText('01:42:15 to 01:44:45')
  await page.getByText('Compare current lesson clip').click()
  await expect(player).toHaveAttribute('data-source', 'gP22X_ykkxI')
  await expect(player.locator('.clipFacts')).toContainText('00:11 to 00:49')
  await expect(notes).toHaveValue('')
  await notes.fill('Student introduction')
  await page.getByText('Return to selected cut').click()
  await expect(notes).toHaveValue('Chapter')
  await expect(player.locator('.clipFacts')).toContainText('01:42:15 to 01:44:45')
  await expect(page.locator('iframe')).toHaveCount(0)
})

test('A rounded runtime shortens the cut and a new failure preserves the measured duration', async ({ page }) => {
  await page.addInitScript({
    content: `window.YT={Player:class{
      constructor(n,o){this.el=n;this.events=o.events;setTimeout(()=>this.events.onReady(),20)}
      getIframe(){return this.el} getPlayerState(){return 1} getCurrentTime(){return 0.03}
      getDuration(){return 102.77} getVideoData(){return {video_id:this.videoId}}
      loadVideoById(c){this.videoId=c.videoId;this.events.onStateChange({data:1})}
      destroy(){}
    }}`,
  })
  await page.goto('#/review/masc-072')
  const lead = page.locator('.leadCard')
  await expect(lead).toContainText('00:00:00 to 00:01:43')
  await expect(lead).toContainText('103.800 s')
  await expect(page.locator('.clipFacts')).toContainText('00:00 to 01:43')
  await lead.locator('summary').click()
  await lead.getByLabel('End (s)').fill('104')
  await lead.getByText('Load interval').click()
  await expect(lead.getByRole('alert')).toContainText('ends after')
  await page.getByRole('button', { name: 'Play clip' }).click()
  await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'failed')
  const log = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), reviewStore)
  expect(log['masc-072@aTMMX8NXJqw@0@103'].plays[0]).toMatchObject({
    duration: 102.77,
    stop: 'error',
    observedId: 'aTMMX8NXJqw',
    watched: 0,
  })
  await expect(page.locator('[data-count="Verified here"]')).toHaveText('0')
  await expect(page.getByRole('link', { name: /Skip to exercise/ })).toBeVisible()
})
