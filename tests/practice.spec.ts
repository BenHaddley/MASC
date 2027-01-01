import { test, expect, type Page } from '@playwright/test'
import { authored, solutions } from '../src/core/lessons.ts'
import { plans, plan, dateNumber } from '../src/core/calendar.ts'
import { award, blank } from '../src/core/progress.ts'
import { example } from '../src/core/teaching.ts'
const key = 'masc-core-2'
const go = async (page: Page, n: number) => {
  await page.goto('#/learn/' + plans[n - 1].lessonId)
  await expect(page.locator('article.read h1')).toBeVisible()
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
test.use({ serviceWorkers: 'block' })
test.beforeEach(async ({ page }) => {
  await page.route('https://www.youtube.com/**', (route) => route.abort())
})
test('pilot instruments, diagnosis and three independent paths', async ({ page }) => {
  for (const [n, wrong, clue, answer] of [
    [24, '2500', 'square metres', '50 m'],
    [52, '-358', 'long arc', '+2°'],
    [97, '20', 'old measurement', '6'],
    [98, '-5', 'Raw', '5'],
    [99, '-5', 'Wrap', '5'],
    [115, '1', 'cross', '2'],
    [116, '10 m²', 'Check the unit', '10 m'],
    [124, '358', 'Distance', '0'],
    [147, '4.25', 'first reply bit', '4.75 s'],
    [152, '1', 'arrivals', '1.5'],
  ] as const) {
    await go(page, n)
    await button(page, 'Mission trial').click()
    const modal = page.getByRole('dialog')
    await modal.getByLabel('Result in').fill(wrong)
    await button(page, 'Check result').click()
    await expect(modal.locator('.observation')).toContainText(clue)
    await button(page, 'Retry this case').click()
    await modal.getByLabel('Result in').fill(answer)
    await button(page, 'Check result').click()
    await expect(modal.locator('.observation')).toContainText('Matched')
    if (n === 147) {
      await modal.getByLabel('Bitrate').press('End')
      await expect(modal).toContainText('last bit 2.875 s')
    }
    if (n === 152) {
      await modal.getByLabel('B starts').press('End')
      await expect(modal).toContainText('Guard clear')
    }
    if (n === 52) {
      await button(page, 'Swap headings').click()
      await expect(modal).toContainText('wrapped -2°')
    }
    await button(page, 'Save & close').click()
  }
})
test('direct, assisted and new learners can resume their own copy with video down', async ({ page }) => {
  await go(page, 24)
  await page.locator('.read .choice').first().click()
  await button(page, 'Show me how').click()
  await expect(page.locator('.namedSteps')).toContainText('Return metres')
  await page.locator('.read .choice').nth(1).click()
  await button(page, 'Try a change').click()
  const input = page.getByLabel('Result in')
  await input.fill('18')
  await button(page, 'Reveal clue 1').click()
  await page.reload()
  await page.getByRole('button', { name: 'Resume changed conditions' }).click()
  await expect(input).toHaveValue('18')
  await button(page, 'Reveal clue 2').click()
  await button(page, 'Reveal clue 3').click()
  await button(page, 'See solution').click()
  await input.fill('10')
  await button(page, 'Check result').click()
  await expect(page.getByRole('dialog').locator('.observation')).toContainText('with help')
  await button(page, 'Fresh conditions').click()
  await expect(input).toHaveValue('')
  await expect(page.locator('.trialPanel .hint')).toHaveCount(0)
  await input.fill('25')
  await button(page, 'Check result').click()
  await expect(page.getByRole('dialog').locator('.observation')).toContainText('independent')
  await button(page, 'Save & close').click()
  await go(page, 52)
  await button(page, 'Try a change').click()
  await input.fill('-10')
  await button(page, 'Save & close').click()
  await page.goto('#/learn')
  await page.getByRole('button', { name: /Resume practice/ }).click()
  await expect(input).toHaveValue('-10')
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)
  expect(saved.xp).toBe(0)
  expect(saved.practice.predictions.l2.map((r: { assisted: boolean }) => r.assisted)).toEqual([false, true])
})
test('reuse compiled range and steering checkpoints without touching drafts or XP', async ({ page }) => {
  test.setTimeout(150000)
  let core = blank()
  for (const id of ['l2', 'f4']) {
    const task = authored.find((l) => l.id === id)!.task
    if (task.kind !== 'code') throw Error('Expected code')
    core = award(
      core,
      id,
      { at: new Date().toISOString(), revision: 'test-' + id, evidence: ['simulation'] },
      solutions(task),
    )
    core.drafts[id] = { [task.file]: 'unfinished' }
  }
  await page.addInitScript(({ key, core }) => localStorage.setItem(key, JSON.stringify(core)), { key, core })
  for (const [n, answer, name, message] of [
    [116, '10', 'range function', 'Both agree'],
    [99, '5', 'controller', '12, 3.6'],
  ] as const) {
    await go(page, n)
    await button(page, 'Mission trial').click()
    await page.getByLabel('Result in').fill(answer)
    await button(page, 'Check result').click()
    await button(page, 'Test saved ' + name).click()
    await expect(page.getByRole('dialog')).toContainText(message, { timeout: 65000 })
    await button(page, 'Save & close').click()
  }
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)
  expect(saved.checkpoints).toEqual(core.checkpoints)
  expect(saved.drafts).toEqual(core.drafts)
  expect(saved.xp).toBe(20)
})
test('faulty training build, correction and return keep the primary C++ draft and checkpoint', async ({ page }) => {
  test.setTimeout(120000)
  await go(page, 24)
  await page.locator('.cm-content').fill('// not finished')
  await button(page, 'Inspect a fault').click()
  const dialog = page.getByRole('dialog')
  const fault = example(plan('l2'))
  await dialog.getByLabel(fault.wrong).check()
  await button(page, 'Rerun copy').click()
  await expect(dialog).toContainText('after 7 m. Expected 5 m')
  await button(page, 'Retry this case').click()
  await dialog.getByLabel(fault.repair).check()
  await button(page, 'Rerun copy').click()
  await expect(dialog).toContainText('after 5 m. Expected 5 m')
  await dialog.locator('.practiceCopy summary').click()
  const code = dialog.getByLabel('range.cpp · training copy')
  await code.fill('not a program')
  await button(page, 'Test training copy').click()
  await expect(dialog.locator('pre')).toContainText('Build error', { timeout: 60000 })
  const t = authored[23].task
  if (t.kind !== 'code') throw Error()
  await code.fill(solutions(t)[t.file])
  await button(page, 'Test training copy').click()
  await expect(dialog.locator('pre')).toContainText('Working copy passed', { timeout: 60000 })
  await button(page, 'Save & close').click()
  await page.reload()
  await expect(page.locator('.cm-content')).toContainText('not finished')
  await button(page, 'Inspect a fault').click()
  await page.locator('.practiceCopy summary').click()
  await expect(page.getByLabel('range.cpp · training copy')).toHaveValue(solutions(t)[t.file])
  const state = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)
  expect(state.checkpoints).toEqual({})
  expect(state.xp).toBe(0)
})
test('review dashboard offers three, postpones, exports, and deletes only practice', async ({ page }) => {
  let c = blank()
  for (const n of [24, 52, 97, 115, 147])
    c = award(
      c,
      plans[n - 1].lessonId,
      { at: new Date(Date.now() - 8 * 86400000).toISOString(), revision: 'old', evidence: ['safe'] },
      { 'pass.cpp': 'working' },
    )
  await page.goto('#/learn')
  await page.evaluate(({ key, c }) => localStorage.setItem(key, JSON.stringify(c)), { key, c })
  await page.reload()
  const desk = page.locator('.reviewDesk')
  await expect(desk.getByText('Tomorrow')).toHaveCount(3)
  await desk.getByText('Tomorrow').first().click()
  await expect(desk.getByText('Tomorrow')).toHaveCount(2)
  await desk
    .getByRole('button', { name: /Changed conditions/ })
    .first()
    .click()
  await page.getByLabel('Result in').fill('900')
  await button(page, 'Check result').click()
  await button(page, 'Save & close').click()
  await page.reload()
  await expect(desk.getByText('Tomorrow')).toHaveCount(1)
  await desk.locator('summary').click()
  await expect(desk).toContainText('No follow-up yet · 4/5')
  const pending = page.waitForEvent('download')
  await button(page, 'Export practice').click()
  const file = await pending
  expect(file.suggestedFilename()).toContain('practice')
  await button(page, 'Reset practice').click()
  await button(page, 'Delete practice history').click()
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)
  expect(saved.practice).toEqual({ disabled: true })
  expect(saved.passed).toEqual(c.passed)
  expect(saved.checkpoints).toEqual(c.checkpoints)
  expect(saved.xp).toBe(50)
})
test('narrow screen preserves selected header, command sample and table in quiet mode', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await go(page, 97)
  await button(page, 'Workspace').click()
  await button(page, 'Run').click()
  await page.getByLabel('Quiet on run').check({ timeout: 55000 })
  await page.getByLabel('Response time').fill('3')
  await button(page, 'Step trace').click()
  await page.locator('.traceRead summary').click()
  await expect(page.getByLabel('Selected sample')).toHaveValue('4')
  await button(page, 'Lesson').click()
  await button(page, 'Workspace').click()
  await expect(page.getByLabel('Response time')).toHaveValue('4')
  await button(page, 'Next sample').click()
  await expect(page.getByLabel('Response time')).toHaveValue('5')
  await expect(page.locator('.traceRead [aria-current]')).toHaveCount(1)
})
test('equipment configuration, incomplete identification and acoustic settings resume', async ({ page }) => {
  await go(page, 1)
  const platform = page.locator('.work .controls select').first()
  await platform.selectOption({ index: 1 })
  const value = await platform.inputValue()
  await page.reload()
  await expect(platform).toHaveValue(value)
  await go(page, 2)
  await button(page, 'Start the questions').click()
  await page.locator('.work .choice').first().click()
  await page.reload()
  await expect(page.locator('.work .readout')).toContainText('2 of')
  await go(page, 147)
  const answer = page.locator('.linkTest input').first()
  await answer.fill('4.75')
  await page.reload()
  await expect(answer).toHaveValue('4.75')
})
