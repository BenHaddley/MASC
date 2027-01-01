import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const shots = process.env.MASC_SHOTS || 'test-results/student'
fs.mkdirSync(shots, { recursive: true })
async function audit() {
  const docs = fs
    .readdirSync('src/content')
    .filter((f) => f.endsWith('.md'))
    .sort()
    .flatMap((f) =>
      fs
        .readFileSync('src/content/' + f, 'utf8')
        .split(/^## /m)
        .slice(1),
    )
  const browser = await chromium.launch()
  try {
    const p = await browser.newPage({ viewport: { width: 1350, height: 900 } })
    p.on('pageerror', (e) => console.log('APP ERROR', e.message))
    const root = process.env.MASC_URL || 'http://127.0.0.1:5173/MASC/'
    await p.goto(root)
    console.log('asset', await p.evaluate(() => document.querySelector('script[type=module]').src))
    await p.getByRole('link', { name: 'Start learning' }).click()
    for (const [ix, doc] of docs.entries()) {
      const id = doc.split(' ')[0]
      const title = doc.split('\n')[0].split(' | ')[1]
      await p.getByRole('heading', { level: 1, name: title, exact: true }).waitFor({ timeout: 8000 })
      const next = p.getByRole('button', { name: 'Next diagram step' })
      await next.click()
      if (['f3', 'bravo', 'l12', 'goby', 'l18', 'zig', 'adapt'].includes(id))
        await p.locator('.flow').screenshot({ path: shots + '/scene-' + id + '.png' })
      const time = { bravo: '175 s', l18: '6.5 s', zig: '30.0 s', goby: '3.25 s' }[id]
      if (time) assert((await p.locator('.flow svg.visual').textContent()).includes(time), id + ' stage two')
      await next.click()
      assert.equal(await p.locator('.flow figcaption div:visible').count(), 1)
      const ans = doc.match(/^\? .+$/m)[0].split(' | ')[1]
      const short = doc.match(/^! .+$/m)[0].split(' | ')[1]
      const choices = p.locator('.check .stack button')
      const options = await choices.locator('span').allTextContents()
      const correct = options.indexOf(ans)
      assert(correct >= 0)
      await choices.nth((correct + 1) % 3).click()
      await p.locator('.check .no').first().waitFor()
      await choices.nth(correct).click()
      await p.locator('.check input').fill(short)
      await p.locator('.check form button').click()
      assert.equal(await p.locator('.check .yes').count(), 2)
      for (const summary of await p
        .locator('article details')
        .filter({ hasText: /First hint|Second hint|Worked solution and expected result/ })
        .locator('summary')
        .all())
        await summary.click()
      await p
        .getByRole('button', { name: ix === 63 ? 'Finish course' : 'Complete & continue', exact: true })
        .click()
      if (ix % 5 === 0) console.log('OK', ix + 1, id)
    }
    await p.getByRole('heading', { name: 'My progress', level: 1 }).waitFor()
    const stats = await p.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('masc-progress-1'))
      return [
        s.done.length,
        Object.keys(s.scores).length,
        Object.values(s.scores).filter((x) => x.ok).length,
        document.querySelector('.metrics').innerText,
      ]
    })
    console.log(stats)
    assert.deepEqual(stats.slice(0, 3), [64, 128, 128])
    assert(stats[3].includes('26 / 26'))
  } finally {
    await browser.close()
  }
}
audit().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
