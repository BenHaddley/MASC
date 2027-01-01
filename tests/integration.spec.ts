import { test, expect, type Page } from '@playwright/test'
import { button, tools, close } from './workspace'
import { example } from '../src/laboratory/cruise'

async function edit(p: Page, src: string) {
  await p.locator('.monaco-editor').click({ position: { x: 154, y: 125 } })
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.press('Backspace')
  if (await p.evaluate(() => navigator.userAgent.includes('Firefox/'))) {
    // Exercise Monaco's paste handler with a multiline clipboard payload in Firefox.
    await p.evaluate((text) => {
      const clipboardData = new DataTransfer()
      clipboardData.setData('text/plain', text)
      const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'clipboardData', { value: clipboardData })
      document.activeElement!.dispatchEvent(event)
    }, src)
  } else await p.keyboard.insertText(src)
  await p.keyboard.press('ControlOrMeta+Home')
}
const status = (p: Page) => p.locator('.live')
const state = (p: Page) => status(p).evaluate((el) => ({ ...(el as HTMLElement).dataset }))
async function configure(p: Page, n: number) {
  await tools(p)
  await p.getByLabel('Pause at mission second').fill(String(n))
  await close(p)
}
async function run(p: Page, src: string) {
  await edit(p, src)
  await button(p, 'Build & Run').click()
  await expect(status(p)).toHaveText(/Paused|Error|Interrupted/, { timeout: 42000 })
  if ((await status(p).innerText()) !== 'Paused')
    throw new Error(await p.locator('.terminal').innerText())
  return state(p)
}
const emit = (name: string, data: unknown) => console.log('MASC ' + name, JSON.stringify(data))
async function shot(p: Page, name: string) {
  if (process.env.MASC_EVIDENCE)
    await p.screenshot({ path: process.env.MASC_EVIDENCE + '/' + name + '.png' })
}
async function start(p: Page) {
  await p.setViewportSize({ width: 1672, height: 941 })
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (msg) => {
    if (msg.type() === 'error') console.log('browser', msg.text().slice(0, 170))
  })
  await p.goto('./#/')
  await p.locator('main').first().waitFor()
  expect(
    await p.evaluate(
      () =>
        performance
          .getEntriesByType('resource')
          .filter((r) => r.name.includes('/toolchain-') || r.name.includes('/Monaco-')).length,
    ),
  ).toBe(0)
  await p.goto('./#/lab/heading')
  await expect(status(p)).toHaveText('LIVE', { timeout: 105000 })
  await expect(p.locator('.terminal')).toContainText('Controller running')
  emit('first', await state(p))
  emit(
    'isolation',
    await p.evaluate(() => ({ isolated: crossOriginIsolated, agent: navigator.userAgent })),
  )
  await tools(p)
  await p.getByLabel('Dynamics', { exact: true }).selectOption('Engineering')
  await expect(p.locator('.monaco-editor')).toBeVisible({ timeout: 30000 })
  return errors
}

const logging = example.replace(
  '  auv.setRudder(rudder);',
  `  auv.setRudder(rudder);
  static int count = 0;
  if (++count == 10) {
    auto s = readWater(auv);
    auv.print("Depth, temperature, salinity");
    auv.print(s.depth_m);
    auv.print(s.temperature_C);
    auv.print(s.salinity);
  }`,
)

test('A J K · engineering editor, sensors, Python comparison and project restore', async ({
  page: p,
  browserName,
}) => {
  test.setTimeout(200000)
  const errors = await start(p)
  await p.locator('summary').filter({ hasText: 'Compare with Python' }).click()
  await button(p, 'Run numerical comparison').click()
  await expect(p.locator('[data-validation]')).toHaveAttribute('data-validation', '8', {
    timeout: 20000,
  })
  emit('reference', await p.locator('.engineeringPanel details details summary.good').allTextContents())
  if (browserName === 'chromium') {
    await p.locator('[data-validation]').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await shot(p, 'reference')
  }
  await p.getByLabel('Controller rate').selectOption('10')
  await configure(p, 4)
  const data = await run(p, logging)
  expect(Number(data.calls)).toBe(40)
  expect(Number(data.memory)).toBeGreaterThan(0)
  emit('changed', data)
  await expect(p.locator('.terminal')).toContainText('Depth, temperature, salinity')
  emit('console', await p.locator('.terminal').innerText())
  if (browserName === 'chromium') await shot(p, 'console')
  await expect(p.getByText('Saved', { exact: true }).first()).toBeVisible()
  await p.reload()
  await expect(p.locator('.monaco-editor')).toBeVisible({ timeout: 25000 })
  await expect(p.locator('.monaco-editor')).toContainText('static')
  await button(p, 'Build & Run').click()
  await expect(p.locator('.terminal')).toContainText('Depth, temperature, salinity', { timeout: 30000 })
  await tools(p)
  await expect(p.getByLabel('Controller rate')).toHaveValue('10')
  await expect(p.getByLabel('Dynamics', { exact: true })).toHaveValue('Engineering')
  expect(errors).toEqual([])
})

test('B C D E H I · propulsion, targets, gain, motor isolation and articulated 3D outputs', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(285000)
  const errors = await start(p)
  const sea = p.locator('.sea')
  await close(p)
  await p.getByLabel('Simulation speed').selectOption('10×')
  await expect(sea).toHaveAttribute('data-ready', '15', { timeout: 30000 })
  await configure(p, 4)
  const control = (lines: string) => example.replace('auv.setRudder(rudder);', lines)
  const driven = await run(
    p,
    control(
      'auv.setPropeller(0.9);\n  auv.setRudder(18);\n  auv.setDivePlanes(0.2);\n  auv.setScienceLights(0.2);\n  auv.setScanAngle(50);',
    ),
  )
  emit('propulsion', driven)
  expect(+driven.speed!).toBeGreaterThan(1.75)
  await expect(sea).toHaveAttribute('data-t', '4', { timeout: 18000 })
  const outputs = await sea.evaluate((el) => ({ ...(el as HTMLElement).dataset }))
  emit('actuators', outputs)
  expect(Number(outputs.angle)).toBeCloseTo((Number(driven.rudder) * Math.PI) / 180, 6)
  expect(Number(outputs.shaft)).toBeGreaterThan(0)
  expect(Number(outputs.plane)).toBeCloseTo((5 * Math.PI) / 180, 4)
  expect(Number(outputs.scan)).toBeCloseTo((50 * Math.PI) / 180, 5)
  expect(Number(outputs.light)).toBeCloseTo(0.62, 3)
  expect(+outputs.triangles!).toBeGreaterThan(4000)
  await shot(p, 'actuators')
  const front = await sea.screenshot()
  await p.mouse.move(1290, 370)
  await p.mouse.down()
  await p.mouse.move(940, 268, { steps: 8 })
  await p.mouse.up()
  await p.waitForTimeout(850)
  expect((await sea.screenshot()).equals(front)).toBeFalsy()
  expect(Number(await sea.getAttribute('data-clearance'))).toBeGreaterThan(0.59)
  await shot(p, 'clearance')
  await p.getByLabel('Camera', { exact: true }).selectOption('Orbit camera')
  await expect(sea).toHaveAttribute('data-ready', '15', { timeout: 30000 })
  await p.mouse.move(1200, 359)
  await p.mouse.down()
  await p.mouse.move(1080, 369, { steps: 8 })
  await p.mouse.up()
  await p.mouse.wheel(0, -575)
  await p.waitForTimeout(1100)
  expect(Number(await sea.getAttribute('data-clearance'))).toBeGreaterThan(0.59)
  await shot(p, 'orbit')
  await p.getByLabel('Camera', { exact: true }).selectOption('Side elevation')
  await p.getByLabel('Camera', { exact: true }).selectOption('Follow camera')
  await expect(sea).toHaveAttribute('data-ready', '15', { timeout: 30000 })
  const coast = await run(p, control('auv.setPropeller(0);\n  auv.setRudder(0);'))
  emit('coast', coast)
  expect(+coast.speed!).toBeLessThan(1)
  expect(+coast.command!).toBe(0)
  expect(+coast.rudder!).toBe(0)
  expect(+coast.heading!).toBeCloseTo(75, 1)
  await configure(p, 30)
  const baseline = await run(p, example)
  emit('baseline', baseline)
  const plot = p.locator('.scope [data-series="Measured"]')
  const trace = await plot.getAttribute('d')
  expect(trace!.length).toBeGreaterThan(80)
  expect(Number(baseline.heading)).toBeGreaterThan(88)
  await shot(p, 'engineering')
  const slow = await run(p, example.replace('kp = 0.6', 'kp = 0.1'))
  emit('low gain', slow)
  expect(+slow.heading!).toBeLessThan(+baseline.heading! - 4)
  expect(await plot.getAttribute('d')).not.toEqual(trace)
  await shot(p, 'low-gain')
  await configure(p, 60)
  const turn = await run(p, example.replace('90.0', '180.0').replace('of 90', 'of 180'))
  emit('target180', turn)
  expect(+turn.heading!).toBeGreaterThan(178)
  expect(+turn.heading!).toBeLessThan(182)
  await shot(p, 'turn')
  expect(errors).toEqual([])
})

test('F G · genuine diagnostics, infinite controller watchdog and recovery', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(180000)
  const errors = await start(p)
  await close(p)
  await edit(p, example.replace('kp * error', 'notDefined * error'))
  await button(p, 'Build & Run').click()
  await expect(status(p)).toHaveText('Error', { timeout: 32000 })
  await expect(p.locator('.terminal')).toContainText('heading_controller.cpp:14:')
  await expect(p.locator('.engineeringEditor')).toHaveAttribute('data-diagnostics', '1')
  await expect(p.locator('.terminal')).toContainText('undeclared identifier')
  await shot(p, 'diagnostic')
  await edit(
    p,
    example.replace(
      'double heading =',
      'volatile int spin = 1;\n  while (spin) {}\n  double heading =',
    ),
  )
  await button(p, 'Build & Run').click()
  await expect(status(p)).toHaveText('Interrupted', { timeout: 40000 })
  await expect(p.locator('.terminal')).toContainText('Execution time limit')
  await shot(p, 'watchdog')
  await configure(p, 1)
  const ok = await run(p, example)
  expect(Number(ok.calls)).toBe(20)
  emit('recovery', ok)
  expect(errors).toEqual([])
})
