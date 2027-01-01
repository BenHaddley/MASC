import { test, expect } from '@playwright/test'
import { reviewStore } from '../src/core/research.ts'

test('A lead is isolated from the lesson, old reviews, and different start or end points', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('masc-clip-review-1', JSON.stringify({ l2: { notes: 'different interval' } })),
  )
  await page.goto('#/review/masc-028')
  const form = page.locator('.leadCard')
  await expect(form).toContainText('Preview ceiling')
  await form.locator('summary').click()
  await expect(form.getByLabel('Start (s)')).toHaveValue('5035')
  await expect(form.getByLabel('End (s)')).toHaveValue('')
  await form.getByLabel('End (s)').fill('5310')
  await form.getByText('Load interval').click()
  await expect(form.getByRole('alert')).toContainText('180 seconds')
  await page.getByLabel('Lesson', { exact: true }).selectOption('masc-010')
  await expect(form).toContainText('Source only')
  await form.locator('summary').click()
  await expect(form.getByLabel('Start (s)')).toHaveValue('')
  await expect(form.getByLabel('End (s)')).toHaveValue('')
  await page.getByLabel('Lesson', { exact: true }).selectOption('masc-052')
  await expect(form).toContainText('Gap')
  await form.locator('summary').click()
  await expect(form.getByLabel('Video ID')).toHaveValue('')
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
