// Check public teaching links without playing or downloading media.
import { chromium } from 'playwright'
import fs from 'node:fs'
const root = process.env.MASC_URL || 'http://127.0.0.1:5173/MASC/'
const docs = fs
  .readdirSync('src/content')
  .filter((f) => f.endsWith('.md'))
  .flatMap((f) =>
    fs
      .readFileSync('src/content/' + f, 'utf8')
      .split(/^## /m)
      .slice(1),
  )
const browser = await chromium.launch()
try {
  const p = await browser.newPage()
  const links = new Set(),
    seen = new Set()
  await p.goto(root)
  for (const t of docs) {
    const [id, , , video] = t.split(' ')
    await p.evaluate((id) => (location.hash = '#/lesson/' + id), id)
    await p
      .getByRole('heading', { level: 1, name: t.split('\n')[0].split(' | ')[1], exact: true })
      .waitFor()
    for (const url of await p
      .locator('article a[href^="https"]')
      .evaluateAll((a) => a.map((x) => x.href)))
      links.add(url)
    // Reader routes never open the unbounded reference in an iframe.
    await p.locator('[data-reader-intro]').waitFor()
    if (await p.locator('iframe').count()) throw Error('Unexpected autoplay on '+id)
    seen.add(video)
  }
  await p.goto(root + '#/resources')
  await p.locator('.categories').waitFor()
  for (const url of await p.locator('main a[href^="https"]').evaluateAll((a) => a.map((x) => x.href)))
    links.add(url)
  const queue = [...links]
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      while (queue.length) {
        const url = queue.shift()
        try {
          const res = await p.request.get(url, { timeout: 25000 })
          let status = String(res.status())
          if (res.ok() && url.includes('youtube.com/watch')) {
            const raw = await res.text()
            status += ' ' + (raw.match(/<title>(.*?)<\/title>/)?.[1] || 'no title')
          }
          console.log(status, url)
          await res.dispose()
        } catch (e) {
          console.log(e.message.split('\n')[0], url)
        }
      }
    }),
  )
  console.log(docs.length, 'lessons', seen.size, 'videos', links.size, 'links')
} finally {
  await browser.close()
}
