import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
// Python for the browser. The folder name is part of the offline cache key, so bump it with the package.
const src = 'node_modules/pyodide/'
const out = 'public/toolchain-python-314-0-8/'
if (JSON.parse(readFileSync(src + 'package.json')).version !== '314.0.8') throw Error('Rename the Python folder here and in src/core/runner.ts')
mkdirSync(out, { recursive: true })
for (const f of ['pyodide.mjs', 'pyodide.asm.mjs', 'python_stdlib.zip', 'pyodide-lock.json']) copyFileSync(src + f, out + f)
// Static hosts may not compress WebAssembly, so the worker unpacks this copy.
if (!existsSync(out + 'pyodide.asm.wasm.bin')) writeFileSync(out + 'pyodide.asm.wasm.bin', gzipSync(readFileSync(src + 'pyodide.asm.wasm'), { level: 9 }))
