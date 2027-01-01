import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] })
try {
  const root = process.env.MASC_URL || 'https://benhaddley.github.io/MASC/'
  const ctx = await browser.newContext()
  const todo = [
    'f1',
    'f2',
    'f4',
    'f5',
    'bench',
    'l2',
    'l6',
    'l7',
    'paths',
    'l10',
    'l15',
    'l12',
    'l13',
    'logs',
    'modem',
  ]
  await Promise.all(
    [1, 2].map(async () => {
      while (todo.length) {
        const id = todo.shift()
        const p = await ctx.newPage()
        p.on('response', (r) => {
          if (r.request().resourceType() === 'document')
            console.log(id, r.status(), r.url().split('?')[0])
        })
        await p.goto(root + '#/lesson/' + id)
        await p.getByRole('button', { name: 'Watch here' }).click()
        await p.waitForTimeout(id === 'l13' ? 36000 : 6500)
        const player = p.frames()[1]
        if (player)
          console.log(
            id,
            await player.evaluate(() => ({
              text: document.body.innerText.slice(0, 180),
              duration: document.querySelector('video')?.duration,
              time: document.querySelector('video')?.currentTime,
            })),
          )
        await p.close()
      }
    }),
  )
} finally {
  await browser.close()
}
