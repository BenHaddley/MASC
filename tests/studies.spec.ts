import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { studyKeys, studies } from '../src/core/fieldStudies.ts'
import { fields, defaults, experiment } from '../src/core/studyModels.ts'
import { KEY } from '../src/core/progress.ts'

for (const width of [1360, 390])
  test('Optional investigations with a ' + width + ' px viewport', async ({ page }, info) => {
    test.setTimeout(160000)
    await page.setViewportSize({ width, height: width === 390 ? 844 : 920 })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    for (const id of studyKeys) {
      const s = studies[id]
      await page.goto('#/learn/' + s.ids[0])
      const link = page.locator('.studyLinks>button').filter({ hasText: s.title })
      await link.click()
      const panel = page.locator('dialog.studyWindow')
      await expect(panel).toBeVisible()
      const config = defaults(id)
      if (id === 'loop') {
        await expect(panel.locator('input[type=range]')).toBeDisabled()
        for (const [i, key] of ['command', 'measurement', 'disturbance'].entries()) {
          const value = fields.loop[i].options![i + 1]
          config[key] = value
          await panel.locator('select').nth(i).selectOption({ label: value })
        }
        await expect(panel.locator('input[type=range]')).toBeEnabled()
      }
      const result = experiment(id, config)
      await expect(panel.locator('.trialResult')).toHaveText(result.title)
      if (width === 390) {
        await panel.getByRole('button', { name: /See results/ }).click()
        await expect(panel.getByRole('group', { name: 'Trial results' })).toBeFocused()
        await expect(panel.locator('.trialResult')).toBeInViewport()
        await panel.getByRole('button', { name: /Change settings/ }).click()
        await expect(panel.getByRole('group', { name: 'Trial settings' })).toBeFocused()
      }
      expect(await panel.evaluate((d) => d.scrollWidth - d.clientWidth), id).toBeLessThanOrEqual(1)
      if (['trim', 'bloom', 'nested', 'rays', 'turn'].includes(id)) {
        await page.screenshot({ path: info.outputPath(id + '-' + width + '.png') })
      }
      if (id === 'trim' && width === 1360) {
        const { violations } = await new AxeBuilder({ page }).include('dialog.studyWindow').analyze()
        expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
      }
      if (id === 'notebook') {
        const ev = page.waitForEvent('download')
        await panel.getByText('Export raw run').click()
        const file = await (await ev).path()
        await panel.getByRole('button', { name: 'Clear working memory' }).click()
        await expect(panel.locator('.studyPlot')).toHaveCount(0)
        const upload = panel.locator('input[type=file]')
        await upload.setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
        await expect(panel.getByText(/Cannot reproduce/)).toBeVisible()
        await upload.setInputFiles(file!)
        await expect(panel.getByText(/Reproduced all eight/)).toBeVisible()
        await expect(panel.locator('.trialResult')).toHaveText(result.title)
      }
      await panel.locator('fieldset').getByRole('button', { name: result.alternatives[0], exact: true }).click()
      await expect(panel.locator('.diagnosis')).toContainText('Try again.')
      await panel.locator('fieldset').getByRole('button', { name: result.answer, exact: true }).click()
      await expect(panel.locator('.diagnosis')).toContainText('Correct.')
      if (id === 'trim') {
        await panel.getByRole('button', { name: 'Record preflight' }).click()
        await expect(panel.getByText('Latest · Hold the virtual launch')).toBeVisible()
        const slider = panel.locator('input[type=range]')
        await slider.focus()
        for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft')
        await expect(panel.locator('.trialResult')).toHaveText('Virtual preflight passed')
      }
      await panel.getByRole('button', { name: /Record (trial|preflight)/ }).click()
      await expect(panel.getByText(/Trial recorded in/)).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(panel).toHaveCount(0)
      await expect(link).toBeFocused()
    }
    await page.goto('#/learn/' + studies.trim.ids.at(-1))
    await page.reload()
    await page.locator('.studyLinks>button').filter({ hasText: studies.trim.title }).click()
    await expect(page.locator('.trialResult')).toHaveText('Virtual preflight passed')
    await page.getByText('Previous · Hold the virtual launch').click()
    await page.getByRole('button', { name: 'Restore settings' }).click()
    await expect(page.locator('.trialResult')).toHaveText('Hold the virtual launch')
    const stored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), KEY)
    expect(stored.studies.trim.settings.arm).toBe('0')
    expect(stored.studies.trim.previous.settings.arm).toBe('6')
    expect(Object.keys(stored.studies)).toHaveLength(21)
    expect(stored.xp).toBe(0)
    expect(stored.passed).toEqual({})
    expect(errors).toEqual([])
  })

test('Preflight records travel in a whole-project backup between isolated students', async ({ page, browser }) => {
  const openTrial = async (p: typeof page, id: string) => {
    await p.goto('#/learn/' + id)
    await p.locator('.studyLinks>button').filter({ hasText: studies.trim.title }).click()
    return p.locator('dialog.studyWindow')
  }
  const trial = await openTrial(page, 'f1')
  const save = trial.getByRole('button', { name: 'Record preflight' })
  await save.click()
  const arm = trial.locator('input[type=range]')
  await arm.focus()
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft')
  await save.click()
  await expect(trial.getByText('Previous · Hold the virtual launch')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.goto('#/learn')
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export project' }).click()
  const file = await (await event).path()
  const fresh = await browser.newPage()
  try {
    await fresh.goto(page.url())
    await fresh
      .getByLabel('Import project or path')
      .setInputFiles({
        name: 'trial.json',
        mimeType: 'application/json',
        buffer: await (await import('node:fs/promises')).readFile(file!),
      })
    await fresh.getByRole('button', { name: 'Restore backup' }).click()
    await expect(fresh.locator('#backup')).toContainText('Project imported.')
    await fresh.reload()
    const restored = await openTrial(fresh, 'masc-186')
    await expect(restored.locator('.trialResult')).toHaveText('Virtual preflight passed')
    await restored.getByText('Previous · Hold the virtual launch').click()
    await restored.getByRole('button', { name: 'Restore settings' }).click()
    await expect(restored.locator('input[type=range]')).toHaveValue('6')
    expect(await fresh.evaluate((k) => JSON.parse(localStorage.getItem(k)!).xp, KEY)).toBe(0)
  } finally {
    await fresh.close()
  }
})
