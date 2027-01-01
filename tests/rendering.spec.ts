import { tools, panel, close, preset as quality, screen, lesson as chooseLab } from './workspace'
import { test, expect } from '@playwright/test'
test('low and balanced display, sensor calibration, plots, sandbox and optional partner build', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(120000)
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' && /shader|NaN|WebGLProgram/i.test(m.text()))
      errors.push(m.text().slice(0, 200))
  })
  await p.goto('./#/lab/propulsion')
  const side = (name: string) => p.getByRole('button', { name, exact: true })
  const view = p.getByLabel('Workstation view')
  await expect(p.locator('.sea')).toHaveAttribute('data-ready', '15', { timeout: 25000 })
  await panel(p, 'Guide')
  await side('Show reference').click()
  await side('Checkpoint and load this file').click()
  await panel(p, 'Versions')
  await p.getByLabel('Name', { exact: true }).fill('B motor')
  await side('Save checkpoint').click()
  await close(p)
  await p.locator('.cm-content').first().click()
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.insertText('void propulsion(Vehicle& v) { v.setPropeller(0.2); }')
  await tools(p)
  await p.getByLabel('Learning mode').selectOption('Sandbox')
  await panel(p, 'Vessel')
  await p.getByLabel('Second vehicle').check()
  await p.getByLabel('Vehicle B software').selectOption({ index: 1 })
  await p.locator('summary').filter({ hasText: 'Sensor calibration' }).click()
  await p.getByLabel('bias', { exact: true }).fill('3')
  await side('Build & Run').click()
  await expect(p.getByRole('status')).toHaveText('LIVE', { timeout: 90000 })
  for (const [width, height, preset] of [
    [1440, 900, 'Medium'],
    [390, 844, 'Low'],
  ] as const) {
    await p.setViewportSize({ width, height })
    await quality(p, preset)
    await p.locator('.dview').scrollIntoViewIfNeeded()
    await expect(p.locator('.sea')).toHaveAttribute('data-ready', '15', { timeout: 25000 })
    const stats = await p.evaluate(async () => {
      const t = performance.now()
      let n = 0,
        gap = 0,
        last = t
      while (performance.now() - t < 1800) {
        await new Promise(requestAnimationFrame)
        n++
        gap = Math.max(gap, performance.now() - last)
        last = performance.now()
      }
      return [
        document.body.scrollWidth,
        n,
        Math.round(gap),
        document.querySelector('canvas')?.width,
        document.querySelector('canvas')?.height,
      ]
    })
    console.log(preset, 'width, callbacks, largest gap ms, canvas', stats)
    expect(stats[0]).toBeLessThanOrEqual(width)
    expect(stats[1]).toBeGreaterThan(1)
  }
  await p.setViewportSize({ width: 1440, height: 900 })
  await screen(p, 'Instruments')
  await expect(p.locator('.dscroll')).toContainText('Research partner')
  await expect(p.locator('.dscroll')).toContainText('380 rpm')
  await expect(p.locator('.dscroll')).toContainText('760 rpm')
  await screen(p, 'Graphs')
  await side('Freeze').click()
  await p.getByLabel('Graph group').selectOption('Speed')
  await p.getByLabel('Horizontal axis').selectOption('x')
  await side('＋').click()
  const [download] = await Promise.all([p.waitForEvent('download'), side('CSV').click()])
  expect(download.suggestedFilename()).toBe('telemetry.csv')
  expect(errors).toEqual([])
})
