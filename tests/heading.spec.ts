import { test, expect, type Page } from '@playwright/test'
import { example } from '../src/laboratory/cruise'
import { button, tools, panel, close, lesson, enter } from './workspace'
import { readFileSync } from 'node:fs'

const graph = (p: Page) => p.locator('.scope>svg')
const speed = (p: Page, n: number) => p.getByLabel('Simulation speed').selectOption(n + '×')
const status = (p: Page) => p.locator('.live')
async function heading(p: Page) {
  await p.setViewportSize({ width: 1672, height: 941 })
  await p.goto('./#/lab/heading')
  await expect(p.locator('.filetab.active')).toContainText('heading_controller.cpp')
  await expect(status(p)).toHaveText('LIVE', { timeout: 95000 })
  await expect(p.locator('.terminal')).toContainText('Controller running at 20 Hz')
}
async function stopAfter(p: Page, n: number) {
  await tools(p)
  await p.getByLabel('Pause at mission second').fill(String(n))
  await close(p)
}
async function trial(p: Page, code: string) {
  await enter(p, code)
  await stopAfter(p, 30)
  await button(p, 'Build & Run').click()
  await expect(status(p)).toHaveText('LIVE', { timeout: 45000 })
  await expect(status(p)).toHaveText('Paused', { timeout: 22000 })
  await expect(graph(p)).toHaveAttribute('data-samples', '300')
  const raw = Number(await graph(p).getAttribute('data-value'))
  expect(parseFloat(await p.locator('[data-meter=Heading]').innerText())).toBeCloseTo(raw, 1)
  await button(p, 'Graph controls').click()
  const [file] = await Promise.all([p.waitForEvent('download'), button(p, 'CSV').click()])
  const csv = readFileSync(await file.path(), 'utf8')
    .trim()
    .split(/\r?\n/)
  const keys = csv.shift()!.split(',')
  const rows = csv.map((line) => Object.fromEntries(line.split(',').map((x, i) => [keys[i], Number(x)])))
  expect(rows.at(-1)!.t).toBe(30)
  await button(p, 'Close').click()
  const result = {
    target: rows[0].DESIRED_HEADING,
    at5: rows[49].NAV_HEADING,
    peak: Math.max(...rows.map((r) => r.NAV_HEADING)),
    outside: rows.filter((r) => Math.abs(r.error) > 1).at(-1)?.t,
    end: raw,
  }
  console.log('Measured trial', JSON.stringify(result))
  return result
}

test('workstation geometry, live steering, controls, optics, pause, restart, marine sensors and route edits', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(145000)
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  // A delayed worker download must not trigger the student's infinite-loop guard.
  await p.route(
    /runtime\.worker.*\.(js|ts)(\?|$)/,
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3300))
      await route.continue()
    },
    { times: 1 },
  )
  await heading(p)
  const sea = p.locator('.sea')
  await expect(sea).toHaveAttribute('data-ready', '15', { timeout: 15000 })
  const rect = async (q: string) => p.locator(q).first().boundingBox()
  expect(await rect('.dview')).toMatchObject({ x: 602, y: 106, width: 1070, height: 480 })
  expect((await rect('.consoleBox'))!.y).toBe(668)
  expect((await rect('.graphBox'))!.y).toBe(635)
  expect(await p.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight])).toEqual([
    1672, 941,
  ])
  expect(await p.locator('.cm-content').evaluate((x) => x.scrollWidth <= x.clientWidth)).toBeTruthy()
  await expect(p.locator('.cm-activeLine')).toContainText('double rudder')
  await expect
    .poll(async () => Math.abs(Number(await sea.getAttribute('data-angle'))))
    .toBeGreaterThan(0.015)
  await expect
    .poll(async () => parseFloat(await p.locator('[data-meter=Heading]').innerText()))
    .toBeGreaterThan(75.5)
  await button(p, 'Pause or resume').click()
  await p.waitForTimeout(300)
  const snap = () =>
    p.evaluate(() => [
      document.querySelector('.sea')?.getAttribute('data-t'),
      document.querySelector('.sea')?.getAttribute('data-shaft'),
      document.querySelector('.scope [data-series="Measured"]')?.getAttribute('d'),
    ])
  const hold = await snap()
  const before = await sea.screenshot()
  await p.mouse.move(1290, 370)
  await p.mouse.down()
  await p.mouse.move(930, 260, { steps: 15 })
  await p.mouse.up()
  await p.waitForTimeout(750)
  expect(await snap()).toEqual(hold)
  expect((await sea.screenshot()).equals(before)).toBeFalsy()
  for (const mode of [
    'Top-down camera',
    'Side elevation',
    'Free camera',
    'Orbit camera',
    'Vehicle camera',
    'Surface camera',
    'Follow camera',
  ]) {
    await p.getByLabel('Camera', { exact: true }).selectOption(mode)
    await expect(sea).toHaveAttribute('data-ready', '15', { timeout: 15000 })
  }
  await button(p, 'Pause or resume').click()
  await expect.poll(snap).not.toEqual(hold)
  // Choose an earlier time on a run that has already passed it.
  await stopAfter(p, 0.5)
  await p.waitForTimeout(350)
  await expect(status(p)).toHaveText('LIVE')
  await button(p, 'Restart').click()
  await expect(status(p)).toHaveText('Paused')
  await expect(graph(p)).toHaveAttribute('data-samples', '5')
  await tools(p)
  await expect(p.getByLabel('Pause at mission second')).toHaveValue('0.5')
  await p.getByLabel('Pause at mission second').clear()
  await close(p)
  await button(p, 'Pause or resume').click()
  await expect.poll(async () => Number(await sea.getAttribute('data-t'))).toBeGreaterThan(0.5)
  await expect(p.locator('.cm-content')).toContainText('target = 90.0')
  await button(p, 'Sensors').click()
  await expect(p.locator('.instruments')).toContainText('NAV_HEADING')
  expect(
    await p
      .locator('.instruments .dgrid button')
      .evaluateAll((buttons) =>
        buttons.filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.textContent),
      ),
  ).toEqual([])
  await p.getByLabel('Selected instrument').selectOption('GPS')
  await expect(p.locator('.instruments')).toContainText('Surface within')
  await button(p, 'Chart').click()
  await expect(p.locator('.navChart')).toContainText('6.93–7.03 m')
  await p.getByLabel('Chart tool').selectOption('Waypoints')
  await p.locator('.navChart').click({ position: { x: 470, y: 170 } })
  await expect(p.locator('.navChart g text').filter({ hasText: /^2$/ })).toHaveCount(1)
  await button(p, '3D Simulation').click()
  await expect(sea).toHaveAttribute('data-ready', '15')
  await p.getByLabel('Vehicle', { exact: true }).selectOption('Graphics & overlays')
  await p.getByLabel('Planned route').check()
  await expect(p.locator('#plan')).toHaveAttribute('d', /M.+L/)
  const camera = p.getByLabel('Camera', { exact: true })
  await camera.selectOption('Engineering inspection')
  await button(p, 'Explode').click()
  await close(p)
  await expect(p.locator('.seaTrack')).toBeHidden()
  await expect(sea).toHaveAttribute('data-ready', '15')
  await camera.selectOption('Follow camera')
  await expect(p.locator('.seaTrack')).toBeVisible()
  expect(errors).toEqual([])
})

test('authentic heading changes, gain comparison, zero output, syntax recovery and waypoint reuse', async ({
  page: p,
  browserName,
}) => {
  test.setTimeout(200000)
  await heading(p)
  await speed(p, 10)
  const a = await trial(p, example)
  expect(a.target).toBe(90)
  expect(a.end).toBeCloseTo(90, 0)
  const b = await trial(p, example.replace('90.0', '180.0'))
  expect(b.target).toBe(180)
  expect(b.end).toBeCloseTo(180, 0)
  await expect(graph(p)).toHaveAttribute('data-target', '180')
  const c = await trial(p, example.replace('kp = 0.6', 'kp = 0.25'))
  expect(c.at5).toBeLessThan(a.at5 - 3)
  expect(c.peak).toBeLessThan(a.peak)
  expect(c.outside).not.toBe(a.outside)
  const zero = await trial(p, example.replace('setRudder(rudder)', 'setRudder(0)'))
  expect(zero.peak).toBeLessThan(75.3)
  await enter(p, example.replace('kp * error;', 'kp * error'))
  await button(p, 'Build & Run').click()
  await expect(status(p)).toHaveText('Error', { timeout: 30000 })
  await p.locator('.errorLink').filter({ hasText: 'heading_controller.cpp:14:' }).first().click()
  await expect(p.locator('.cm-activeLine')).toContainText('kp * error')
  await expect(p.locator('.cm-lintRange-error').first()).toBeVisible()
  const adapted = example
    .replace('target - heading', 'auv.getTargetHeading() - heading')
    .replace('0.6', '0.65')
  await enter(p, adapted)
  await panel(p, 'Assess')
  await expect(status(p)).toHaveText('Passed', { timeout: 25000 })
  await expect(button(p, 'Saved')).toBeVisible()
  await p.reload()
  await expect(p.locator('.cm-content')).toContainText('kp = 0.65')
  await lesson(p, 'navigation')
  await enter(p, 'void navigation(Vehicle& v) {v.setSpeed(1.5);v.setHeading(120);}')
  await panel(p, 'Files')
  await p.getByLabel('Source file').selectOption('speed.cpp')
  await enter(p, 'void speed(Vehicle& v) {v.setPropeller(.36);}')
  await speed(p, 5)
  await button(p, 'Build & Run').click()
  await expect(status(p)).toHaveText('LIVE', { timeout: 60000 })
  await expect(graph(p)).toHaveAttribute('data-target', '120')
  await expect
    .poll(async () => parseFloat(await p.locator('[data-meter=Heading]').innerText()), {
      timeout: 10000,
    })
    .toBeGreaterThan(110)
  await panel(p, 'Files')
  await p.getByLabel('Source file').selectOption('heading_controller.cpp')
  await expect(p.locator('.cm-content')).toContainText('kp = 0.65')
})

test('workspace remembers split positions and custom files, saves plots and exposes checkpoint recovery', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(130000)
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await heading(p)
  await p.waitForTimeout(900)
  await button(p, 'Graph controls').click()
  await button(p, 'Freeze').click()
  const count = await graph(p).getAttribute('data-samples')
  await p.waitForTimeout(550)
  await expect(graph(p)).toHaveAttribute('data-samples', count!)
  await button(p, 'Zoom in').click()
  await button(p, 'Reset zoom').click()
  const [png] = await Promise.all([
    p.waitForEvent('download', { timeout: 10000 }),
    button(p, 'PNG').click(),
  ])
  const bytes = readFileSync(await png.path())
  expect(bytes.toString('ascii', 1, 4)).toBe('PNG')
  expect(bytes.length).toBeGreaterThan(6000)
  await button(p, 'Unfreeze').click()
  await button(p, 'Close').click()
  await button(p, 'Measured').click()
  await expect(p.locator('[data-series=Measured]')).toHaveCount(0)
  await button(p, 'Measured').click()
  await expect(p.locator('[data-series=Measured]')).toHaveCount(1)
  const split = p.getByRole('separator', { name: 'Resize programming workspace' })
  const x = async () => Math.round((await p.locator('.dview').boundingBox())!.x)
  await p.mouse.move(601, 425)
  await p.mouse.down()
  await p.mouse.move(711, 425, { steps: 10 })
  await p.mouse.up()
  expect(await x()).toBeGreaterThan(690)
  await button(p, 'File explorer').click()
  p.once('dialog', (d) => d.accept('local.hpp'))
  await button(p, 'New file').click()
  await enter(p, 'inline double trimAngle(double x) { return x * .5; }')
  await button(p, 'File explorer').click()
  p.once('dialog', (d) => d.accept('trim.hpp'))
  await button(p, 'Rename').click()
  await expect(button(p, 'Saved')).toBeVisible()
  await p.reload()
  await expect(p.locator('.filetab.active')).toContainText('trim.hpp')
  expect(await x()).toBeGreaterThan(690)
  await split.dblclick()
  expect(await x()).toBe(602)
  await expect(p.locator('.cm-content').first()).toContainText('trimAngle')
  await p.getByTitle('heading_controller.cpp', { exact: true }).click()
  await enter(p, '#include "trim.hpp"\n' + example.replace('kp * error', 'trimAngle(kp * error)'))
  await button(p, 'Build & Run').click()
  await expect(status(p)).toHaveText('LIVE', { timeout: 65000 })
  await expect(p.locator('.terminal')).toContainText('Build successful')
  await panel(p, 'Versions')
  await expect(button(p, 'Restore as branch')).toBeVisible()
  await close(p)
  await button(p, 'Collapse console').click()
  await expect(p.locator('.terminal')).toBeHidden()
  await button(p, 'Show console').click()
  await expect(p.locator('.terminal')).toBeVisible()
  expect(errors).toEqual([])
})
