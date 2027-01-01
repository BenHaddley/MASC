import { test, expect } from '@playwright/test'

test('a stalled lab voice retries the current passage and keeps the step available', async ({
  page: p,
}) => {
  await p.clock.install()
  await p.addInitScript(() => {
    const w = window as any
    w.utterances = []
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        paused: false,
        pause() {
          this.paused = true
        },
        resume() {
          this.paused = false
        },
        getVoices() {
          return [
            { voiceURI: 'a', localService: true, lang: 'en-NZ', name: 'Voice A', default: true },
            { voiceURI: 'b', localService: true, lang: 'en-GB', name: 'Voice B' },
          ]
        },
        cancel() {},
        speak(u: any) {
          w.utterances.push(u)
          u.onstart?.()
        },
      },
    })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: class {
        text: string
        constructor(text: string) {
          this.text = text
        }
      },
    })
  })
  await p.goto('./#/lab/scratch')
  const button = (name: string) => p.getByRole('button', { name, exact: true })
  const sequence = () =>
    p.evaluate(() => (window as any).utterances.map((u: any) => [u.text, u.voice?.voiceURI]))
  await button('Listen').first().click()
  await button('Read laboratory instructions').click()
  const original = await sequence()
  expect(original).toHaveLength(1)
  await button('Pause narration').click()
  await p.clock.fastForward(70000)
  expect(await sequence()).toEqual(original)
  await button('Resume narration').click()
  await p.clock.fastForward(70000)
  await p.clock.fastForward(400)
  await expect.poll(async () => (await sequence()).length).toBe(2)
  expect((await sequence())[1]).toEqual([original[0][0], 'b'])
  await p.clock.fastForward(70000)
  await expect(p.locator('.voiceStatus')).toContainText('Voice stalled')
  await button('Read from current step').click()
  expect((await sequence())[2][0]).toEqual(original[0][0])
  await p.evaluate(() => (window as any).utterances[2].onend())
  expect((await sequence())[3][0]).not.toBe(original[0][0])
  await button('Stop voice').click()
  await p.clock.fastForward(70000)
  expect(await sequence()).toHaveLength(4)
})
