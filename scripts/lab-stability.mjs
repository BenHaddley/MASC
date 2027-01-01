import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const url = process.env.MASC_URL || 'http://localhost:5173/MASC/'
const cycles = Number(process.env.MASC_CYCLES || 16)
assert.ok(Number.isSafeInteger(cycles) && cycles >= 1)
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const p = await browser.newPage({ viewport: { width: 1672, height: 941 } })
  const client = await p.context().newCDPSession(p)
  const errors = [],
    samples = []
  p.on('pageerror', (e) => errors.push(e.message))
  const btn = (name) => p.getByRole('button', { name, exact: true })
  const start = performance.now()
  await p.goto(url + '#/lab/heading')
  await p.locator('.live.connected').waitFor({ timeout: 95000 })
  const firstLiveMs = Math.round(performance.now() - start)
  await p.getByLabel('Simulation speed').selectOption('10×')
  await btn('Run and debug').click()
  await p.getByLabel('Pause at mission second').fill('12')
  await btn('Close panel').click()
  for (let i = 1; i <= cycles; i++) {
    await btn('Restart').click()
    await p.locator('.live.connected').waitFor()
    await p.locator('.live').filter({ hasText: 'Paused' }).waitFor({ timeout: 16000 })
    assert.equal(await p.locator('.scope>svg').getAttribute('data-samples'), '120')
    await btn('Chart').click()
    await p.locator('.navChart').waitFor()
    await btn('3D Simulation').click()
    await p.locator('.sea[data-ready="15"]').waitFor()
    await p.waitForTimeout(320)
    await client.send('HeapProfiler.collectGarbage')
    const heap = await client.send('Runtime.getHeapUsage')
    const { nodes, jsEventListeners } = await client.send('Memory.getDOMCounters')
    const sample = {
      restart: i,
      workers: p.workers().length,
      canvases: await p.locator('.sea canvas').count(),
      attached: await p.evaluate(() => {
        const tree = document.createTreeWalker(document)
        let count = 0
        while (tree.nextNode()) count++
        return count
      }),
      pageHeapMiB: +(heap.usedSize / 1048576).toFixed(2),
      nodes,
      jsEventListeners,
    }
    console.log(sample)
    samples.push(sample)
  }
  if (process.env.MASC_DIAG) {
    const { detachedNodes } = await client.send('DOM.getDetachedDomNodes')
    const counts = {}
    for (const { treeNode } of detachedNodes)
      counts[treeNode.nodeName] = (counts[treeNode.nodeName] || 0) + 1
    console.log('Detached subtree roots', counts)
  }
  await btn('Run and debug').click()
  await btn('Stop').click()
  await p.waitForTimeout(750)
  const afterStop = p.workers().length
  const report = { url, browser: browser.version(), firstLiveMs, afterStop, samples, errors }
  if (process.env.MASC_AUDIT)
    writeFileSync(process.env.MASC_AUDIT, JSON.stringify(report, null, 2) + '\n')
  assert.deepEqual(errors, [])
  assert.ok(samples.every((s) => s.workers === 1 && s.canvases === 1))
  assert.equal(afterStop, 0)
} finally {
  await browser.close()
}
