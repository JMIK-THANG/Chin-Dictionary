import { build } from 'vite'
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('./preview/', import.meta.url))
const outDir = fileURLToPath(new URL('./preview-dist/', import.meta.url))
const source = new URL('../scripts/output/AZ_pdf_checked_v2.json', import.meta.url)
const data = JSON.parse(readFileSync(source, 'utf8'))
if (data.length !== 44072) throw Error('Expected 44,072 checked entries')
const fields = 'letter _id english page endPage phonetic noPhonetic definition text phrases references variants variant relatedForm pdfBlocks entryExamples'.split(' ')
await build({root, configFile:false, publicDir:false, build:{outDir,emptyOutDir:false}})
copyFileSync(join(root,'search.js'),join(outDir,'search.js'))
for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){
  const rows = data.filter(row=>row.letter===letter).map(row=>
    Object.fromEntries(fields.map(k=>[k,row[k]])))
  if (!rows.length) throw Error('Missing letter '+letter)
  for (const row of rows) for (const meaning of row.definition) delete meaning.sourceText
  writeFileSync(join(outDir,letter+'.bin'),gzipSync(JSON.stringify(rows)))
}
