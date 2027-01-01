import { compile } from './program'
self.onmessage = async ({ data }) => {
  try {
    const { runClang } = await import(/* @vite-ignore */ data.url)
    const build = await compile(runClang, data.files, data.pilot, data.cruise)
    let peerMod
    if (data.partner) {
      try {
        peerMod = (await compile(runClang, data.partner, data.pilot, data.cruise)).mod
      } catch (e) {
        throw Error('Vehicle B · ' + String(e))
      }
    }
    self.postMessage({ ...build, peerMod })
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) })
  }
}
