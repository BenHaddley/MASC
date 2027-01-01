import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('the narrated dive can be inspected without a YouTube or speech service', async ({
  page,
  browserName,
}) => {
  test.setTimeout(95000)
  await page.route('https://www.youtube.com/**', (r) => r.abort())
  await page.goto('#/learn/masc-086')
  const replay = page.locator('.depthReplay')
  const control = (name: string) => replay.getByRole('button', { name, exact: true })
  const guard = replay.locator('.diveDecision')
  const track = replay.locator('audio')
  await expect(replay).toBeVisible()
  await track.evaluate((a: HTMLAudioElement) => {
    a.muted = true
  })
  await page.getByLabel('Dive playback speed').selectOption('2')
  await control('Play with narration').click()
  await expect
    .poll(async () => Number(await guard.getAttribute('data-time')), { timeout: 15000 })
    .toBeGreaterThan(0.65)
  const actual = await track.evaluate((a: HTMLAudioElement) => a.currentTime)
  console.log(browserName, 'recording position', actual)
  if (browserName !== 'webkit') expect(actual).toBeGreaterThan(0.4)
  if (actual === 0) await expect(replay.getByRole('status')).toContainText('timed captions')
  await control('Pause replay').click()
  await expect.poll(() => track.evaluate((a: HTMLAudioElement) => a.duration)).toBeCloseTo(36, 0)
  await control('Silence').click()
  await expect(guard).toContainText('0 · Stale')
  await expect(replay.locator('.diveData')).toContainText('7.20 m')
  await expect(replay.locator('.diveData')).toContainText('4.00 s')
  const slider = replay.getByRole('slider')
  await slider.press('Home')
  await slider.press('ArrowRight')
  await expect(guard).toContainText('0.25 s')
  await expect(guard).toContainText('Waiting')
  await control('Recovery').click()
  await expect(guard).toContainText('1 · Accepted')
  await control('Jump').click()
  await expect(guard).toContainText('0 · Rate outside limit')
  await expect(replay.locator('.diveData')).toContainText('100.50 m/s')
  await control('Return').click()
  await expect(replay.locator('.diveData')).toContainText('-101.10 m/s')
  await page.getByLabel('Launch pDepthRate').uncheck()
  await expect(guard).toContainText('1 · Jump missed')
  await control('Silence').click()
  await expect(guard).toContainText('0 · Stale')
  await page.getByLabel('Launch pDepthRate').check()
  await replay.locator('summary').click()
  await expect(replay.locator('details .speaking')).toContainText('Sixty metres')
  await replay.locator('summary').click()
  for (const width of [1672, 390]) {
    await page.setViewportSize({ width, height: 950 })
    await expect(replay).toBeVisible()
    expect(await replay.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    const audit = await new AxeBuilder({ page }).include('.depthReplay').analyze()
    expect(audit.violations.map((v) => v.id + ' ' + v.nodes[0].target)).toEqual([])
    if (process.env.MASC_DIVE && page.context().browser()?.browserType().name() === 'chromium') {
      await page.setViewportSize({ width, height: 1450 })
      await replay.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await replay.screenshot({ path: process.env.MASC_DIVE + '/depth-' + width + '.png' })
    }
  }
  await control('Rewind dive').click()
  await control('Play with narration').click()
  await expect(control('Replay dive')).toBeVisible({ timeout: 43000 })
  await expect(guard).toContainText('36.00 s')
  await expect(guard).toContainText('1 · Accepted')
  if (browserName !== 'webkit') await expect(replay.getByRole('status')).toHaveCount(0)
  console.log(
    browserName,
    'completed',
    (await replay.getByRole('status').count()) ? 'with captions' : 'with recording',
  )
})

test('the installed course serves the requested part of the recording offline', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Cache Storage and range protocol')
  test.setTimeout(90000)
  await page.goto('#/learn/masc-086')
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 65000 })
  await page.context().setOffline(true)
  const rows = await page.evaluate(async () => {
    const out = []
    for (const range of ['bytes=0-1', 'bytes=1024-', 'bytes=9999999-']) {
      const r = await fetch(new URL('narration/depth-guard.mp3', document.baseURI), {
        headers: { Range: range },
      })
      out.push([r.status, r.headers.get('Content-Range'), (await r.arrayBuffer()).byteLength])
    }
    return out
  })
  const count = Number(String(rows[0][1]).split('/')[1])
  expect(count).toBeGreaterThan(100000)
  expect(rows).toEqual([
    [206, 'bytes 0-1/' + count, 2],
    [206, 'bytes 1024-' + (count - 1) + '/' + count, count - 1024],
    [416, 'bytes */' + count, 0],
  ])
})
