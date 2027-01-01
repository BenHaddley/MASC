import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { unzipSync, strFromU8 } from 'fflate'
import { lesson, type CodeTask } from '../src/core/lessons'
const core = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('masc-core-2')!))
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const pathBackup = async (p: Page) => {
  const download = p.waitForEvent('download')
  await button(p, 'Export project').click()
  const data = await download
  return JSON.parse(fs.readFileSync(await data.path(), 'utf8'))
}
async function upload(p: Page, record: unknown) {
  await p
    .getByLabel('Import project or path')
    .setInputFiles({ name: 'record.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(record)) })
  await button(p, 'Restore backup').click()
}
test.use({ serviceWorkers: 'block' })
test('course, reader and lab travel together, including undo, interruption and reimport', async ({ page: p, browser }) => {
  test.setTimeout(170000)
  await p.goto('#/learn/f4')
  const user = {
    version: 1,
    current: 'l2',
    done: ['l2'],
    notes: { l2: 'bearing' },
    bookmarks: ['l2'],
    listen: { 'path-l2': 5 },
    scores: { original: { ok: false, tries: 3, misses: 3 } },
  }
  await p.evaluate((old) => localStorage.setItem('masc-progress-1', JSON.stringify(old)), user)
  await p.reload()
  await button(p, 'Bookmark').press('Enter')
  await p.getByText('Engineering notebook', { exact: true }).click()
  await p.getByLabel('Lesson notes').fill('Watch the sign at north')
  const solution = (lesson('f4')!.task as CodeTask).solution
  const editor = p.locator('.cm-content').first()
  for (const comment of ['// original survey', '// repeat survey']) {
    await editor.fill(solution + comment)
    await button(p, 'Submit').click()
    await expect(p.locator('.results .won')).toBeVisible({ timeout: 90000 })
  }
  const student = await core(p)
  expect(student.xp).toBe(10)
  expect(student.scores.f4.attempts).toBe(2)
  expect(student.history.f4).toHaveLength(1)
  await p.reload()
  await p.getByText(/Passing work ·/).click()
  await p.getByRole('button', { name: 'Restore as draft', disabled: false }).click()
  await expect(editor).toContainText('original survey')
  expect((await core(p)).checkpoints.f4.files['steer.cpp']).toContain('repeat survey')
  await button(p, 'Undo file replacement').click()
  await expect(editor).toContainText('repeat survey')
  await editor.fill('broken')
  await button(p, 'Submit').click()
  await expect(p.locator('.results')).toContainText('is safe', { timeout: 35000 })
  expect((await core(p)).xp).toBe(10)
  await p.goto('#/learn')
  const data = await pathBackup(p)
  expect(data.desk.projects[0].versions.some((v: any) => v.title.includes(student.passed.f4.revision))).toBeTruthy()
  expect(data.reader.bookmarks).toEqual(['l2'])
  expect(data.reader.notes.l2).toBe('bearing')
  expect(data.reader.scores.original.tries).toBe(3)
  expect(data.reader.listen['path-l2']).toBe(5)
  const next = await browser.newPage({ serviceWorkers: 'block' })
  try {
    await next.goto(p.url())
    await expect(next.getByLabel('Import project or path')).toBeAttached()
    const dest = await core(next)
    expect(dest.project.id).not.toBe(data.core.project.id)
    const apply = async () => {
      await upload(next, data)
      await expect(next.locator('#backup')).toContainText('Project imported.')
      await next.reload()
      await expect(next.getByText(/1 from the original course/)).toBeVisible()
      const back = await pathBackup(next)
      expect(back.core).toEqual(data.core)
      expect(back.desk.projects[0].versions).toEqual(data.desk.projects[0].versions)
      expect(back.reader.listen).toEqual(data.reader.listen)
    }
    await apply()
    await button(next, 'Undo last restore').click()
    await expect(next.locator('#backup')).toContainText('Previous project restored.')
    expect(await core(next)).toEqual(dest)
    await upload(next, { ...data, core: { ...data.core, passed: { f4: null } } })
    await expect(next.locator('#backup')).toContainText('Could not restore')
    expect(await core(next)).toEqual(dest)
    // Simulate a quota error on the second localStorage mirror write.
    await next.evaluate(() => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, val) {
        if (key === 'masc-progress-1') {
          Storage.prototype.setItem = write
          throw new DOMException('Test interruption', 'QuotaExceededError')
        }
        write.call(this, key, val)
      }
    })
    await upload(next, data)
    await expect(next.locator('#backup button', { hasText: 'Restore backup' })).toBeEnabled()
    expect(await core(next)).toEqual(dest)
    await apply()
    // Tab exits after the IndexedDB commit but before its marker was cleared.
    await next.evaluate(() => {
      localStorage.setItem('masc-pending-restore', '1')
      localStorage.setItem('masc-core-2', '{damaged')
    })
    await next.reload()
    await expect(next.getByText(/1 from the original course/)).toBeVisible()
    expect(await core(next)).toEqual(data.core)
    await next.goto(p.url() + '/f4')
    await expect(next.locator('.cm-content').first()).toContainText('broken')
    await button(next, 'Last passing version').click()
    await expect(next.locator('.cm-content').first()).toContainText('repeat survey')
    await expect(button(next, 'Bookmarked')).toBeVisible()
  } finally {
    await next.close()
  }
})
test('one new fix changes the closed-loop trace, compiler output and keyboard controls', async ({ page }) => {
  await page.goto('#/learn/f4')
  const sim = page.locator('.freshReading')
  await sim.getByText(/Yes, the target/).press('Enter')
  await expect(sim).toContainText('Recompute')
  await sim.getByText(/No, the error/).press('Enter')
  await sim.getByText('Compare after 5 s').press('Enter')
  await expect(sim).toContainText(/Feedback 90\.\d°/)
  await page.locator('.cm-content').fill((lesson('f4')!.task as CodeTask).solution)
  await button(page, 'Run').click()
  await expect(sim).toContainText('12.0° at 70° and 3.6° at 84°', { timeout: 45000 })
  await page.locator('.listen summary').click()
  await page.getByLabel('Skip spoken equations').check()
  await page.reload()
  await expect(page.getByLabel('Skip spoken equations')).toBeChecked()
  expect((await core(page)).xp).toEqual(0)
})
test('a recovery plan persists across fleet lessons and yields no extra XP', async ({ page: p }) => {
  await p.goto('#/learn/paths')
  const open = () => p.getByText(/Field challenge ·/).click()
  await open()
  for (const name of ['A', 'B', 'C', 'East boat', 'D', 'E', 'F'])
    await p
      .locator('.freshReading button')
      .filter({ hasText: new RegExp('^' + name + ' ') })
      .first()
      .click()
  await button(p, 'Check recovery plan').click()
  await expect(p.locator('.freshReading')).toContainText('Both routes fit')
  await p.goto('#/learn/masc-165')
  await open()
  await p.getByLabel(/West loses power/).check()
  await button(p, 'Check recovery plan').click()
  await expect(p.locator('.freshReading')).toContainText('exceeds')
  await p.getByText(/East boat ·/).click()
  await p.getByText('C (84, 65)').click()
  expect((await core(p)).recovery.routes).toEqual([
    [0, 1],
    [3, 4, 5, 2],
  ])
  expect((await core(p)).xp).toEqual(0)
})

test('the range download contains the exact editor revision and compiles alone', async ({ page: p, browserName }, info) => {
  test.skip(browserName !== 'chromium', 'One native build on this host')
  await p.goto('#/learn/l2')
  const source = (lesson('l2')!.task as CodeTask).solution + '\n// signed offsets test'
  await p.locator('.cm-content').fill(source)
  const pending = p.waitForEvent('download')
  await button(p, 'Download source, tests and local build guide (.zip)').click()
  const zip = unzipSync(fs.readFileSync(await (await pending).path()))
  expect(strFromU8(zip['range.cpp']).trim()).toBe(source.trim())
  expect(strFromU8(zip['README.md'])).toContain('echo submit')
  const cwd = info.outputPath('range')
  fs.mkdirSync(cwd, { recursive: true })
  for (const [k, data] of Object.entries(zip)) {
    expect(k).toMatch(/^[a-z0-9_.-]+$/i)
    fs.writeFileSync(cwd + '/' + k, data)
  }
  execFileSync('c++', ['-std=c++17', '-Wall', 'main.cpp', '-o', 'trial'], { cwd })
  const result = execFileSync('./trial', { cwd, input: 'submit\n', encoding: 'utf8' })
  expect(result).toContain('@check|')
  expect(result).not.toMatch(/@check\|[^|]+\|0\|/)
})
