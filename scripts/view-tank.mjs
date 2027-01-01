import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  p.on('pageerror', (e) => console.error(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') console.warn(m.text().slice(0, 160))
  })
  await p.goto((process.argv[2] || 'http://localhost:5173/MASC/') + '#/lab')
  await p.waitForSelector('.dock header')
  const shot = async (k) => {
    await p.waitForTimeout(950)
    console.log(
      k,
      await p.evaluate(() => [document.body.scrollWidth, document.querySelector('.sea')?.dataset.ready]),
    )
    await p.screenshot({
      path: (process.env.MASC_SHOTS || 'test-results') + '/' + k + '.jpg',
      quality: 87,
    })
  }
  await shot('station')
  await p.getByLabel('Camera', { exact: true }).selectOption('Engineering inspection')
  await p.getByText('Explode', { exact: true }).click()
  await shot('exploded')
  await p.getByLabel('Camera', { exact: true }).selectOption('Follow camera')
  await shot('nav-control')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('mobile-station')
} finally {
  await browser.close()
}
