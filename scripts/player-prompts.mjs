// Test harness only. Observe a previously opened official player.
// Never click a play gate, login, consent or external link.
export async function observePrompt(frame, a) {
  if (a.signInReported) return
  // Observe visible error text only. Do not interact with any access restriction.
  const msg = await frame
    .locator('.ytp-error-content-wrap:visible, .ytp-error-content:visible')
    .allInnerTexts()
    .catch(() => [])
  if (
    msg.some((t) => /sign in|confirm you.re not a bot|login required/i.test(t)) ||
    (await frame
      .getByText(/sign in to confirm|sign in to watch|confirm you.re not a bot|login required/i)
      .first()
      .isVisible()
      .catch(() => false))
  ) {
    a.signInReported = true
    return
  }
  // Use only YouTube's visible, enabled Skip button when the player
  // offers one. Leave unskippable messages and all account controls alone.
  if (process.env.NATIVE_SKIP && !a.skipClicked && !a.playing) {
    const skip = frame
      .locator('.ad-showing button.ytp-skip-ad-button:visible, .ad-showing button.ytp-ad-skip-button-modern:visible')
      .first()
    if ((await skip.isVisible().catch(() => false)) && (await skip.isEnabled().catch(() => false))) {
      const text = await skip.innerText({ timeout: 400 }).catch(() => '')
      if (/^skip( ad(s)?)?$/i.test(text.trim())) {
        a.skipClicked = await skip.click({ timeout: 600 }).then(
          () => true,
          () => false,
        )
      }
    }
  }
}
