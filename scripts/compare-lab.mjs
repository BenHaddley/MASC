import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
const b = await chromium.launch({ channel: 'chromium' })
try {
  const p = await b.newPage({ viewport: { width: 2020, height: 760 } })
  const d = 'docs/VirtualLab/'
  await p.goto(pathToFileURL(d + 'compare.html').href)
  await p.waitForSelector('body[data-ready]')
  for (const [ref, mode, region, label] of [
    [0, 0, 0, 'dimensions'],
    [0, 1, 0, 'overlay'],
    [1, 0, 0, 'iterations'],
    [1, 2, 1, 'interface-difference'],
    [1, 0, 2, 'scene-comparison'],
  ]) {
    for (const [name, index] of Object.entries({ ref, mode, region }))
      await p.locator('#' + name).selectOption({ index })
    await p.locator('#stage').screenshot({ path: d + 'evidence/' + label + '.png' })
  }
} finally {
  await b.close()
}
