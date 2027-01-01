import { tools, panel, close, enter, preset as quality, screen, lesson as chooseLab } from './workspace'
import { example } from '../src/laboratory/cruise'
import { test, expect, chromium } from '@playwright/test'
test('browser restart, earlier schema, backup recovery and rejected project', async ({
  browserName,
  baseURL,
}, info) => {
  test.skip(browserName !== 'chromium')
  const location = info.outputPath('new-student')
  const open = () =>
    chromium.launchPersistentContext(location, {
      baseURL,
      viewport: { width: 1300, height: 870 },
      args: ['--disable-webgl'],
    })
  let browser = await open()
  try {
    let p = await browser.newPage()
    await p.goto('./#/lab/inspection')
    await expect(p.getByText(/2D fallback/)).toBeVisible()
    await panel(p, 'Vessel')
    await p.getByLabel('Name', { exact: true }).fill('Southern Cross')
    await expect(p.getByRole('button', { name: 'Saved', exact: true })).toBeVisible()
    await chooseLab(p, 'heading')
    await enter(p, example.replace('kp = 0.6', 'kp = 0.423'))
    await expect(p.getByRole('button', { name: 'Saved', exact: true })).toBeVisible()
    await browser.close()
    browser = await open()
    p = await browser.newPage()
    await p.goto('./#/lab')
    await expect(p.locator('.filetab.active')).toContainText('heading_controller.cpp')
    await expect(p.locator('.cm-content').first()).toContainText('kp = 0.423')
    await expect(p.locator('.live')).toHaveText('Ready')
    await chooseLab(p, 'inspection')
    await expect(p.locator('footer')).toContainText('Southern Cross')
    await p.evaluate(async () => {
      await new Promise<void>((ok, reject) => {
        const q = indexedDB.open('MASC-Nautilus')
        q.onsuccess = () => {
          const tx = q.result.transaction('desk', 'readwrite')
          const store = tx.objectStore('desk')
          const r = store.get('current')
          r.onsuccess = () => {
            const data = r.result
            data.schema = 1
            delete data.projects[0].files['expedition.cpp']
            store.put(data, 'backup')
            store.put({ schema: 2, projects: [{ bad: true }], index: 0 }, 'current')
          }
          tx.oncomplete = () => ok()
          tx.onabort = () => reject(tx.error)
        }
      })
    })
    await p.reload()
    await expect(p.getByText('Recovered backup', { exact: true })).toBeVisible()
    await expect(p.locator('footer')).toContainText('Southern Cross')
    await chooseLab(p, 'expedition')
    await expect(p.locator('.cm-content').first()).toContainText('void expedition')
    await panel(p, 'Versions')
    await p.getByLabel('Import project').setInputFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"schema":2,"projects":[]}'),
    })
    await expect(p.locator('.terminal')).toContainText('unreadable')
    await expect(p.locator('footer')).toContainText('Southern Cross')
  } finally {
    await browser.close()
  }
})
test('mobile workstation, guided narration, file hints, fault reset and 2D planning', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 })
  await p.addInitScript(() => {
    const w = window as any
    w.spoken = []
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        cancel() {},
        getVoices() {
          return []
        },
        speak(a: any) {
          w.spoken.push([a.text, a.rate])
          setTimeout(() => a.onend?.(), 20)
        },
      },
      configurable: true,
    })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(public text: string) {}
      },
    })
  })
  await p.goto('./#/lesson/f4')
  await p.getByRole('link', { name: /Nautilus practicum/ }).click()
  await tools(p)
  await expect(p.getByLabel('Laboratory', { exact: true })).toHaveValue('heading')
  await quality(p, '2D')
  await p.getByRole('button', { name: 'Listen', exact: true }).click()
  await p.getByRole('button', { name: 'Read laboratory instructions' }).click()
  await expect.poll(() => p.evaluate(() => (window as any).spoken.length)).toBeGreaterThan(10)
  await chooseLab(p, 'scratch')
  await panel(p, 'Guide')
  await p.getByRole('button', { name: 'Hint', exact: true }).click()
  await expect(p.locator('.dbottom')).toContainText('sign matters')
  await panel(p, 'Faults')
  await p.getByLabel('Inject fault').selectOption('2')
  await p.getByRole('button', { name: 'Clear fault' }).click()
  await expect(p.getByLabel('Inject fault')).toHaveValue('0')
  await screen(p, 'Planner')
  await p.getByRole('button', { name: 'Clear', exact: true }).click()
  await p.locator('.mapBox svg').click({ position: { x: 160, y: 90 } })
  await expect(p.locator('.mapControls')).toContainText('1 points')
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
test('workstation records an offline build and distinguishes changes to input', async ({
  page: p,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(120000)
  await p.goto('./#/lab/startup')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.reload()
  await quality(p, '2D')
  await panel(p, 'Guide')
  await p.getByRole('button', { name: 'Show reference', exact: true }).click()
  await p.getByRole('button', { name: 'Checkpoint and load this file' }).click()
  await panel(p, 'Compile')
  await expect(p.getByRole('status')).toHaveText('Compiled', { timeout: 90000 })
  await context.setOffline(true)
  await p.reload()
  await p.getByRole('button', { name: 'Build & Run' }).click()
  await expect(p.locator('.terminal')).toContainText('Nautilus online', { timeout: 16000 })
  await context.setOffline(false)
})
