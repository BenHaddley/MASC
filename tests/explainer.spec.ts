import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
const list = JSON.parse(readFileSync('src/core/explainers.json', 'utf8'))
test('all 16 explainers open on their original lessons and answer their question', async ({ page }) => {
  test.setTimeout(120000)
  expect(Object.keys(list)).toHaveLength(16)
  await page.route('https://www.youtube.com/**', (r) => r.abort())
  for (const [id, e] of Object.entries<any>(list)) {
    await page.goto('#/lesson/' + id)
    const box = page.locator('.explainer')
    await box.locator('summary').click()
    await expect(box.locator('li'), id).toHaveCount(3)
    await box.getByRole('button', { name: e.answers[1 - e.right], exact: true }).click()
    await expect(box.getByRole('status')).toContainText('Not that one.')
    await box.getByRole('button', { name: e.answers[e.right], exact: true }).click()
    await expect(box.getByRole('status')).toContainText('Yes. ')
  }
})
test('a path lesson without a clip opens its explainer, and it passes accessibility checks', async ({ page }) => {
  await page.route('https://www.youtube.com/**', (r) => r.abort())
  await page.goto('#/learn/l7')
  await expect(page.locator('.explainer li').first()).toBeVisible()
  await page.goto('#/learn/f2')
  await expect(page.locator('.explainer li').first()).toBeHidden()
  await page.locator('.explainer summary').click()
  await expect(page.locator('.explainer svg')).toHaveCount(3)
  for (const at of ['#/learn/f2', '#/lesson/f4']) {
    await page.goto('#/learn')
    await page.goto(at)
    await page.locator('.explainer summary').click()
    await expect(page.locator('.explainer li').first()).toBeVisible()
    const r = await new AxeBuilder({ page }).include('.explainer').analyze()
    expect(r.violations.map((v) => v.id + ' ' + v.nodes[0].target)).toEqual([])
    await page.locator('.explainer').screenshot({ path: 'test-results/explainer-' + at.slice(-2) + '.png' })
  }
  await page.goto('#/learn/l2')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('.explainer')).toHaveCount(0)
})
