import { tools, panel, close, preset as quality, screen, lesson as chooseLab } from './workspace'
import { test, expect, type Page } from '@playwright/test'
import { tasks, starter } from '../src/laboratory/curriculum'
import fs from 'node:fs'
import { strFromU8, unzipSync } from 'fflate'
async function typeFile(p: Page, text: string) {
  await p.locator('.cm-content').first().click()
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.insertText(text)
}
test('a fresh student builds the complete Nautilus project, reruns the expedition and exports', async ({
  page: p,
  browserName,
}, info) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(300000)
  const errors: string[] = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  await p.goto('./#/lab/inspection')
  const button = (name: string) => p.getByRole('button', { name, exact: true })
  const lesson = p.getByLabel('Laboratory', { exact: true }),
    status = p.getByRole('status')
  const tab = p.getByLabel('Workstation view')
  await panel(p, 'Inspect')
  await expect(p.locator('.sea')).toHaveAttribute('data-ready', '15', { timeout: 20000 })
  await button('Explode').click()
  await p.getByLabel('Component', { exact: true }).selectOption('Battery')
  await button('Isolate').click()
  await expect(p.locator('.dbottom')).toContainText('Cell packs')
  await button('Show all').click()
  await quality(p, '2D')
  await panel(p, 'Manual')
  await button('Start manual test').click()
  await p.getByLabel(/MOTOR/).fill('0.4')
  await expect
    .poll(async () => parseFloat(await p.locator('[data-meter=Speed]').innerText()))
    .toBeGreaterThan(0.2)
  await panel(p, 'Reset')
  await panel(p, 'Guide')
  for (const el of await p.locator('.dbottom input[type=checkbox]').all()) await el.check()
  await panel(p, 'Vessel')
  await p.getByLabel('Name', { exact: true }).fill('MASC-01 Aurora')
  await tools(p)
  await p.getByLabel('Learning mode').selectOption('Independent')
  const heading = starter(
    tasks.find((t) => t.id === 'heading')!,
    true,
  ).replace('double error', 'const double error')
  async function assess(expected = 'Passed') {
    await panel(p, 'Assess')
    await expect(status).toHaveText(/Passed|Retry|Error|Interrupted/, { timeout: 95000 })
    if ((await status.innerText()) !== expected) console.log(await p.locator('.terminal').innerText())
    await expect(status).toHaveText(expected)
  }
  for (const t of tasks.slice(1)) {
    await chooseLab(p, t.id === 'heading' ? 'scratch' : t.id)
    await panel(p, 'Files')
    await expect(p.getByLabel('Source file')).toHaveValue(t.id + '.cpp')
    await panel(p, 'Guide')
    await expect(button('Show reference')).toHaveCount(0)
    await close(p)
    await typeFile(p, t.id === 'heading' ? heading : starter(t, true))
    await assess()
    console.log(t.id, await status.innerText())
    if (t.id === 'reporter') {
      await button('Build & Run').click()
      await expect(p.locator('.dscroll')).toContainText('REPORT_X')
      await panel(p, 'Stop')
    }
    if (t.id === 'heading') {
      await panel(p, 'Versions')
      await p.getByLabel('Name', { exact: true }).fill('Working heading')
      await button('Save checkpoint').click()
      await expect(button('Saved')).toBeVisible()
      await p.reload()
      await expect(p.locator('.cm-content').first()).toContainText('const double error')
      await quality(p, '2D')
    }
  }
  await panel(p, 'Files')
  await p.getByLabel('Source file').selectOption('heading.cpp')
  await expect(p.locator('.cm-content').first()).toContainText('const double error')
  await typeFile(p, 'void heading(Vehicle& v) { v.setRudder(0); }')
  await assess('Retry')
  await typeFile(p, heading)
  await assess()
  await p.getByLabel('Simulation speed').selectOption('10×')
  await button('Build & Run').click()
  await expect(status).toHaveText('Finished', { timeout: 38000 })
  await expect(p.locator('.terminal')).toContainText('Recorded')
  await screen(p, 'Science')
  await expect(p.locator('.dscroll')).toContainText('observations')
  await screen(p, 'Replay')
  await button('Play replay').click()
  await p.waitForTimeout(650)
  await button('Pause replay').click()
  const index = await p.getByLabel('Replay time').inputValue()
  expect(Number(index)).toBeGreaterThan(0)
  await panel(p, 'Notebook')
  await p.getByLabel('Markdown notes').fill('## Findings\nResumed sampling after dropout.')
  await button('Preview portfolio').click()
  await expect(p.locator('.paper')).toContainText('Resumed sampling')
  await expect(p.locator('.paper')).toContainText('First front report')
  await p.emulateMedia({ media: 'print' })
  await expect(p.locator('.paper')).toBeVisible()
  const pdf = await p.pdf({
    path: info.outputPath('portfolio.pdf'),
    format: 'A4',
    printBackground: true,
    margin: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' },
  })
  expect(pdf.length).toBeGreaterThan(10000)
  await p.emulateMedia({ media: 'screen' })
  await panel(p, 'Versions')
  const [zip] = await Promise.all([p.waitForEvent('download'), button('Download project ZIP').click()])
  const path = info.outputPath('Nautilus.zip')
  await zip.saveAs(path)
  const files = unzipSync(fs.readFileSync(path))
  expect(strFromU8(files['src/heading.cpp'])).toEqual(heading)
  const exported = JSON.parse(strFromU8(files['project.json'])).projects[0]
  expect(exported.name).toEqual('MASC-01 Aurora')
  expect(exported.passed.length).toBe(tasks.length)
  expect(exported.runs[0].samples.length).toBe(82)
  expect(exported.runs[0].history.at(-1).RETURN).toBe(1)
  expect(exported.runs[0].history.at(-1).HOME).toBeLessThan(4)
  expect(strFromU8(files['PORTFOLIO.md'])).toContain('Resumed sampling')
  console.log('Export', path, exported.runs[0].samples.length, 'observations')
  await p.getByLabel('Import project').setInputFiles(path)
  await expect(p.locator('footer')).toContainText('Imported')
  await button('Restore as branch').click()
  await expect(p.locator('footer')).toContainText('Restored')
  await p.getByLabel('Active branch').selectOption('0')
  await expect(p.getByLabel('Active branch')).toHaveValue('0')
  expect(errors).toEqual([])
})
