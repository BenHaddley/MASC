import { mkdirSync } from 'node:fs'
const shots = process.env.MASC_SHOTS || 'test-results/screenshots'
mkdirSync(shots, { recursive: true })
import { chromium } from 'playwright'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const p = await browser.newPage()
p.on('pageerror', (e) => console.error(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') console.error(m.text().slice(0, 300))
})
for (const [name, path, w, h] of [
  ['home', '', 1440, 970],
  ['mobile', '', 390, 844],
  ['read', 'lesson/f1', 1376, 950],
  ['lab', 'lab', 1380, 850],
  ['field', 'sim/front', 390, 844],
]) {
  await p.setViewportSize({ width: w, height: h })
  try {
    await p.goto((process.argv[2] || 'http://127.0.0.1:5173/MASC/') + '#/' + path, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    })
    await p.waitForTimeout(name === 'lab' ? 2200 : 700)
    await p.evaluate(() => document.fonts.ready)
    console.log(
      name,
      await p.evaluate(() => [
        document.body.innerText.slice(0, 55),
        document.body.scrollWidth,
        window.speechSynthesis?.getVoices().length,
      ]),
    )
    await p.screenshot({ path: shots + '/' + (process.argv[3] || '') + name + '.jpg', quality: 85 })
  } catch (e) {
    console.error(String(e).slice(0, 200))
  }
}
await browser.close()
