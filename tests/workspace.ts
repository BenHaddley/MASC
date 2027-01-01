import { type Page } from '@playwright/test'
export const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
export async function tools(p: Page) {
  if (!(await p.getByLabel('Workstation view').isVisible())) await button(p, 'Run and debug').click()
}
export async function panel(p: Page, name: string) {
  await tools(p)
  await p.locator('.drawer').getByRole('button', { name, exact: true }).click()
}
export async function close(p: Page) {
  if (await button(p, 'Close panel').isVisible()) await button(p, 'Close panel').click()
  if (await button(p, 'Close guide').isVisible()) await button(p, 'Close guide').click()
}
export async function preset(p: Page, name: string) {
  await panel(p, 'Graphics & overlays')
  await p.getByRole('combobox', { name: 'Quality', exact: true }).selectOption(name)
  await close(p)
}
export async function lesson(p: Page, name: string) {
  await tools(p)
  await p.getByLabel('Laboratory', { exact: true }).selectOption(name)
  await close(p)
}
export async function screen(p: Page, name: string) {
  await tools(p)
  await p.getByLabel('Workstation view').selectOption(name)
  await close(p)
}
export async function enter(p: Page, value: string) {
  await p.locator('.cm-content').first().click()
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.insertText(value)
}
