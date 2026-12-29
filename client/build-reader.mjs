import {build} from 'vite'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
await build({root,configFile:false,publicDir:false,build:{outDir:'reader-dist',emptyOutDir:false,rollupOptions:{input:fileURLToPath(new URL('letter-a.html',import.meta.url))}}})

import { copyFile } from 'node:fs/promises'
for (const file of ['favicon.svg', 'apple-touch-icon.png', 'privacy.html']) {
  await copyFile(root + 'public/' + file, root + 'reader-dist/' + file)
}
