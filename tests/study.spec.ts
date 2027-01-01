import { test, expect } from '@playwright/test'
import { playerErrors } from '../src/core/segment'
test.use({ serviceWorkers: 'block', launchOptions: { args: ['--disable-audio-output'] } })
test('Optional chapters keep the student in the lesson and point to the reviewed question', async ({ page }) => {
  for (const [id, time, source] of [
    ['l22', '01:11', 'bAXveeBTZ3A'],
    ['fuse', '00:52', 'Jn0j4ZriZIk'],
    ['masc-017', '01:40', 'nCorGsj0lDw'],
    ['masc-101', '01:04', 'PXxveGoNRUw'],
    ['masc-135', '00:53', 'v4BMwZOeVmY'],
    ['masc-137', '01:00', 'CqnmYmTZDxA'],
    ['masc-153', '00:52', 'gNLNhT8c9O4'],
  ]) {
    await page.goto('#/learn/' + id)
    const details = page.locator('details').filter({ hasText: 'Further learning' })
    await details.locator('summary').click()
    const link = details.getByRole('link', { name: 'Open on YouTube at ' + time })
    await expect(link).toBeVisible()
    const [minutes, seconds] = time.split(':').map(Number)
    await expect(link).toHaveAttribute('href', 'https://www.youtube.com/watch?v=' + source + '&t=' + (minutes * 60 + seconds) + 's')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(details).toContainText('?')
    await expect(page.locator('.intro iframe')).toHaveCount(0)
  }
})
// These are state-machine tests only. The external player results come from
// scripts/check-video.mjs in independent, unmodified browser contexts.
for (const reason of [2, 5, 100, 101, 150, 153, 'unreachable', 'slow'] as const) {
  test('A built-in explanation replaces a player failure ' + reason, async ({ page }) => {
    await page.route('https://www.youtube.com/**', async (r) => {
      if (reason === 'unreachable') return r.abort('internetdisconnected')
      if (reason === 'slow') return r.fulfill({ body: '/* no ready event */', contentType: 'text/javascript' })
      await r.fulfill({
        contentType: 'text/javascript',
        body: `window.YT={Player:class {constructor(node,opt){
       node.append(document.createElement("iframe"))
       setTimeout(()=>opt.events.onError({data:${reason}}),50)
     }}};window.onYouTubeIframeAPIReady()`,
      })
    })
    await page.goto('#/learn/l12')
    await page.getByRole('button', { name: 'Play clip' }).click()
    const msg =
      typeof reason === 'number'
        ? playerErrors[reason]
        : reason === 'slow'
          ? 'YouTube did not respond.'
          : 'YouTube could not be reached.'
    await expect(page.locator('.clip [role=status]')).toHaveText(msg, { timeout: 23000 })
    await expect(page.locator('.clip iframe')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Watch full video' })).toHaveAttribute('href', /Ed4KkVo/)
    await expect(page.locator('.walkthrough')).toBeVisible()
    await page.locator('.walkthrough').getByLabel('Next step', { exact: true }).click()
    await expect(page.locator('.walkthrough')).toHaveAttribute('data-step', '2')
    await page.getByRole('button', { name: 'Skip video' }).click()
    await expect(page.getByRole('heading', { name: 'How it works' })).toBeFocused()
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('masc-core-2')!).xp)).toBe(0)
  })
}

test('audio is exclusive and reading and video remember independent positions', async ({ page }) => {
  await page.route('https://www.youtube.com/**', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `window.YT={Player:class{
 constructor(n,o){this.el=n;this.events=o.events;this.state=-1;setTimeout(()=>this.events.onReady({target:this}),30)}
 getIframe(){return this.el} getPlayerState(){return this.state} getCurrentTime(){return this.time}
 getVideoData(){return {video_id:this.video}} getDuration(){return 3600}
 loadVideoById(v){this.video=v.videoId;this.time=v.startSeconds+4;this.playVideo()}
 playVideo(){this.state=1;this.events.onStateChange({data:1})}
 pauseVideo(){this.state=2;this.events.onStateChange({data:2})}
 destroy(){}
 }};window.onYouTubeIframeAPIReady()`,
    }),
  )
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      ;(window as any).activeVoice = this
      return play.call(this)
    }
  })
  await page.goto('#/learn/l2')
  const hear = page.locator('.listen')
  await hear.getByRole('button', { name: 'Listen', exact: true }).click()
  await expect.poll(() => page.evaluate(() => (window as any).activeVoice?.currentTime)).toBeGreaterThan(0.1)
  await page.getByRole('button', { name: 'Play clip' }).click()
  await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'playing')
  await expect.poll(() => page.evaluate(() => (window as any).activeVoice.paused)).toBe(true)
  await expect(page.locator('.speaking')).toHaveCount(0)
  await hear.getByLabel('Next paragraph').click()
  await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'paused')
  const part = await page.locator('.speaking').textContent()
  await hear.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.reload()
  await expect(page.locator('.clip')).toHaveAttribute('data-time', '6.00')
  await page.locator('.listen').getByRole('button', { name: 'Resume reading' }).click()
  await expect(page.locator('.speaking')).toHaveText(part!)
  await page.getByRole('button', { name: 'Use MASC demo' }).click()
  await page.getByRole('button', { name: 'Play demo' }).click()
  await expect(page.locator('.walkthrough progress')).not.toHaveAttribute('value', '0')
  await page.getByRole('button', { name: 'Pause demo' }).click()
  const t = await page.locator('.walkthrough progress').getAttribute('value')
  await page.waitForTimeout(400)
  await expect(page.locator('.walkthrough progress')).toHaveAttribute('value', t!)
})

test('a delayed media error cannot replace a completed clip or break replay', async ({ page }) => {
  await page.route('https://www.youtube.com/**', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `window.YT={Player:class{
 constructor(n,o){this.el=n;this.events=o.events;this.state=-1;window.instances=(window.instances||0)+1;setTimeout(()=>this.events.onReady({target:this}),20)}
 getIframe(){return this.el} getPlayerState(){return this.state} getCurrentTime(){return this.time}
 getVideoData(){return {video_id:this.video}} getDuration(){return 3600}
 loadVideoById(v){this.video=v.videoId;this.time=v.startSeconds+.5;this.state=1;this.events.onStateChange({data:1});
 if(window.instances===1){
 setTimeout(()=>{this.time=v.endSeconds;this.events.onStateChange({data:0})},80)
 setTimeout(()=>{this.events.onError({data:5});window.late=true},300)
 }}
 pauseVideo(){this.state=2} destroy(){this.el.remove()}
 }};window.onYouTubeIframeAPIReady()`,
    }),
  )
  await page.goto('#/learn/l2')
  await page.getByRole('button', { name: 'Play clip' }).click()
  await page.waitForFunction(() => (window as any).late)
  await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'ended')
  await page.getByRole('button', { name: 'Replay segment' }).click()
  await expect(page.locator('.clip')).toHaveAttribute('data-phase', 'playing')
  expect(await page.evaluate(() => (window as any).instances)).toBe(2)
})
