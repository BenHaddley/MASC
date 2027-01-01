import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { zipSync } from 'fflate'
const root = 'public/kit/'
writeFileSync(
  'public/masc-labs.zip',
  zipSync(
    Object.fromEntries(
      readdirSync(root, { withFileTypes: true })
        .filter((e) => e.isFile() && !e.name.startsWith('.'))
        .map((e) => ['masc-labs/' + e.name, readFileSync(root + e.name)]),
    ),
  ),
)
