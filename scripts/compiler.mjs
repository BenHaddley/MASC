import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
// This directory name is part of the offline cache key. Bump it with the package.
const src = 'node_modules/@yowasp/clang/gen/',
  out = 'public/toolchain-22-13/'
mkdirSync(out, { recursive: true })
for (const file of readdirSync(src)) {
  const data = readFileSync(src + file)
  if (file === 'bundle.js') {
    // The VFS is unchanged. Only change transport for static hosts without compression.
    const hook = 'fetch2 = globalThis.fetch;'
    if (!data.toString().includes(hook)) throw Error('Check the toolchain transport')
    writeFileSync(
      out + file,
      data.toString().replace(
        hook,
        `fetch2 = async url => {
      const r = await fetch(url.href + '.bin')
      if (!r.ok) throw Error('Compiler download failed ('+r.status+')')
      return new Response(r.body.pipeThrough(new DecompressionStream('gzip')), {
        headers: {'content-type': url.pathname.endsWith('wasm')?'application/wasm':'application/octet-stream'}
      })
    };`,
      ),
    )
  } else if (!existsSync(out + file + '.bin'))
    writeFileSync(out + file + '.bin', gzipSync(data, { level: 6 }))
}
