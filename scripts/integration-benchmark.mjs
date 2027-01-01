// Run with a fresh Playwright profile. MASC_URL can point at the published build.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { writeFile, stat } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const p = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 1672, height: 941 } })
  const responses = []
  const button = (name) => p.getByRole('button', { name, exact: true })
  const samples = async () => p.locator('.live').evaluate((el) => ({ ...el.dataset }))
  p.on('response', (r) => {
    if (r.url().includes('/toolchain-22-13/')) responses.push(r)
  })
  await p.goto(process.env.MASC_URL || 'http://127.0.0.1:4173/MASC/')
  await p.locator('main').first().waitFor()
  assert.equal(responses.length, 0)
  const before = performance.now()
  await p.goto(new URL('#/lab/heading', p.url()).href)
  await p.locator('.terminal').getByText('Controller running at 20 Hz').waitFor({ timeout: 95000 })
  const wall = performance.now() - before
  const first = await samples()
  const files = await Promise.all(
    responses.map(async (response) => {
      const sizes = await response.request().sizes()
      return {
        file: response.url().split('/').pop(),
        assetBytes: (await stat('public/toolchain-22-13/' + response.url().split('/').pop())).size,
        wireBody: sizes.responseBodySize >= 0 ? sizes.responseBodySize : null,
        encoding: response.headers()['content-encoding'],
        worker: response.fromServiceWorker(),
      }
    }),
  )
  console.log(
    JSON.stringify({
      url: p.url(),
      browser: browser.version(),
      wall,
      first,
      files,
      bytes: files.reduce((sum, r) => sum + r.assetBytes, 0),
    }),
  )
  assert.ok(files.length >= 5)
  await button('Run and debug').click()
  await p.getByLabel('Dynamics', { exact: true }).selectOption('Engineering')
  await p.getByLabel('Pause at mission second').fill('60')
  await button('Close panel').click()
  await p.getByLabel('Simulation speed').selectOption('10×')
  await p.locator('.monaco-editor').click({ position: { x: 150, y: 134 } })
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.press('Backspace')
  await p.keyboard.insertText(`#include <cmath>
#include "vehicle.hpp"
constexpr double target=90;
void update(Vehicle& auv) {
  static unsigned count=0;
  const double error=std::remainder(target-auv.getHeading(),360.);
  auv.setRudder(.6*error);
  if(++count==1200) auv.print("1200 updates");
}`)
  await button('Build & Run').click()
  await p.getByText('1200 updates', { exact: true }).last().waitFor({ timeout: 55000 })
  await p.waitForFunction(() => document.querySelector('.live')?.textContent === 'Paused')
  const end = await samples()
  assert.equal(Number(end.calls), 1200)
  console.log(JSON.stringify({ end, meanUs: (1000 * Number(end.runtimeMs)) / Number(end.calls) }))
  await button('Run and debug').click()
  await p.locator('.drawer').getByRole('button', { name: 'Versions', exact: true }).click()
  const [attachment] = await Promise.all([
    p.waitForEvent('download'),
    button('Download project ZIP').click(),
  ])
  const buffer = await (await attachment.createReadStream()).toArray()
  const bytes = Buffer.concat(buffer)
  const zip = unzipSync(bytes)
  for (const path of [
    'src/heading_controller.cpp',
    'src/depth_controller.cpp',
    'src/main.cpp',
    'include/vehicle.hpp',
    'src/sensors.hpp',
    'src/actuators.hpp',
    'src/navigation.cpp',
    'missions/training.moos',
    'missions/waypoints.bhv',
    'src/host.cpp',
  ])
    assert.ok(zip[path], path)
  assert.ok(strFromU8(zip['src/heading_controller.cpp']).includes('1200 updates'))
  if (process.env.MASC_KIT) await writeFile(process.env.MASC_KIT, bytes)
  console.log('Native archive verified', Object.keys(zip).length)
} finally {
  await browser.close()
}
