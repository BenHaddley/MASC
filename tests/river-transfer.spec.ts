import { test, expect, type Page } from '@playwright/test'
import { decision, runPair, standard } from '../src/core/riverMission'
import { KEY } from '../src/core/progress'

test('A whole-project transfer preserves both survey comparisons and an unfinished Python repair', async ({
  page,
  browser,
}) => {
  test.setTimeout(80000)
  const stage = (student: Page, name: string) =>
    student
      .getByRole('navigation', { name: 'Survey stages' })
      .getByRole('button', { name: new RegExp(name) })
      .click()
  const compare = async (student: Page) => {
    await student.getByLabel('Fixed line', { exact: true }).check()
    await student.getByRole('button', { name: 'Run both surveys' }).click()
    await stage(student, 'Debrief')
  }
  const fault = (student: Page) => student.getByRole('combobox', { name: 'Injected fault' })
  const code = (student: Page) => student.getByLabel('Python code, check_river.py')
  await page.goto('#/survey')
  await stage(page, 'Survey')
  await fault(page).selectOption('Lose depth')
  await compare(page)
  await page.getByLabel('Repeat after repairing depth').check()
  await page.getByRole('button', { name: 'Save comparison' }).click()
  await page.getByRole('button', { name: 'Reset trial' }).click()
  await stage(page, 'Survey')
  await compare(page)
  await page.getByLabel(decision(runPair(standard)), { exact: true }).check()
  await page.getByRole('button', { name: 'Save comparison' }).click()
  await code(page).click()
  await page.keyboard.press('ControlOrMeta+a')
  const draft = 'def in_band(north, boundary):\n    # check both signs before the next run'
  await page.keyboard.insertText(draft)
  await page.goto('#/learn')
  const [backup] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export project' }).click(),
  ])
  const other = await browser.newPage()
  try {
    await other.goto(page.url())
    await other.getByLabel('Import project or path').setInputFiles({
      name: 'river-project.json',
      mimeType: 'application/json',
      buffer: await (await import('node:fs/promises')).readFile((await backup.path())!),
    })
    await other.getByRole('button', { name: 'Restore backup' }).click()
    await expect(other.locator('#backup')).toContainText('Project imported.')
    await other.goto('#/survey')
    await other.reload()
    await other.getByRole('button', { name: 'Restore previous' }).click()
    await expect(fault(other)).toHaveValue('Lose depth')
    await other.getByRole('button', { name: 'Restore latest' }).click()
    await expect(fault(other)).toHaveValue('Lose bottom lock')
    await compare(other)
    await expect(code(other)).toContainText('check both signs')
    await expect(other.getByLabel('Python output')).toHaveCount(0)
    const state = await other.evaluate((key) => JSON.parse(localStorage.getItem(key)!), KEY)
    expect(state.riverCode).toBe(draft)
    expect(state.xp).toBe(0)
    expect(state.passed).toEqual({})
  } finally {
    await other.close()
  }
})

test('On river 4 the preferred policy reverses when only the initial map age changes', async ({ page }) => {
  await page.goto('#/survey')
  const step = (number: number) =>
    page
      .getByRole('navigation', { name: 'Survey stages' })
      .getByRole('button', { name: new RegExp('^' + number) })
      .click()
  for (const [age, hits, choice] of [
    ['2', 12, 'Use adaptive steering'],
    ['8', 0, 'Keep the fixed line'],
    ['0', 10, 'No winner on sample count'],
  ] as const) {
    await step(4)
    await page.getByRole('combobox', { name: /River seed/ }).selectOption('4')
    await page.getByRole('combobox', { name: /Initial map age/ }).selectOption(age)
    await page.getByLabel('Adaptive route', { exact: true }).check()
    await page.getByRole('button', { name: 'Run both surveys' }).click()
    await step(5)
    await page.getByLabel(choice, { exact: true }).check()
    await expect(page.locator('p.rvAsk[role="status"]')).toContainText('Supported.')
    await expect(page.locator('p.rvAsk[role="status"]')).toContainText(
      'Fixed logged 10 in the band and adaptive logged ' + hits + '.',
    )
    await expect(page.getByRole('button', { name: 'Save comparison' })).toBeEnabled()
  }
})
