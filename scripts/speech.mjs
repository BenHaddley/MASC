import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] })
try {
  const p = await browser.newPage()
  const url = process.env.MASC_URL || 'http://127.0.0.1:5173/MASC/'
  await p.addInitScript(() => {
    const real = window.speechSynthesis.speak.bind(window.speechSynthesis)
    window.speechAudit = { sent: 0, start: 0, end: 0, errors: [], last: '' }
    window.speechSynthesis.speak = (u) => {
      const a = window.speechAudit
      a.sent++
      a.last = u.text.substring(0, 60)
      u.addEventListener('start', () => a.start++)
      u.addEventListener('end', () => a.end++)
      u.addEventListener('error', (e) => a.errors.push(e.error))
      return real(u)
    }
  })
  await p.goto(url)
  console.log(browser.version())
  await p.getByRole('button', { name: 'Listening settings' }).click()
  await p.getByLabel('Reading speed', { exact: true }).press('End')
  await p.getByLabel('Volume', { exact: true }).press('Home')
  await p.getByLabel('Volume', { exact: true }).press('ArrowRight')
  await p.waitForTimeout(1000)
  console.log(
    await p.evaluate(() =>
      speechSynthesis
        .getVoices()
        .filter((v) => v.lang.startsWith('en'))
        .slice(0, 5)
        .map((v) => v.name),
    ),
  )
  await p.getByRole('button', { name: 'Close', exact: true }).click()
  await p
    .getByRole('button', { name: 'Start learning' })
    .or(p.getByRole('link', { name: 'Start learning' }))
    .first()
    .click()
  await p.getByRole('button', { name: 'Play lesson' }).click()
  const before = Date.now()
  for (let n = 0; n < 240; n++) {
    await p.waitForTimeout(5000)
    const progress = await p.evaluate(() => ({
      url: location.hash,
      segment: document.querySelector('[aria-label="Listening position"]')?.value,
      engine: speechSynthesis.speaking,
      stats: window.speechAudit,
      alert: document.querySelector('.alert')?.textContent,
    }))
    if (n % 4 === 0 || progress.alert || progress.url.endsWith('/l1'))
      console.log(Math.round((Date.now() - before) / 1000), JSON.stringify(progress))
    if (progress.alert) throw Error(progress.alert)
    if (progress.url.endsWith('/l1') && progress.stats.end > 140) {
      if (progress.stats.errors.length) throw Error(progress.stats.errors.join(', '))
      console.log('Full module passed')
      break
    }
    if (n === 239) throw Error('Narration incomplete')
  }
} finally {
  await browser.close()
}
