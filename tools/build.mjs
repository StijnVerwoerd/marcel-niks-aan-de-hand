import { build } from 'esbuild'
import { copyFile, readFile, writeFile } from 'node:fs/promises'

// Keep GitHub Pages self-contained, including the font subsets and their licenses.
const licenses = ['three/LICENSE', 'meshoptimizer/LICENSE.md']
for (const [family, weight] of [['bangers',400], ['barlow-condensed',800], ['barlow',700]]) {
  const dir = `@fontsource/${family}`
  await copyFile(`node_modules/${dir}/files/${family}-latin-${weight}-normal.woff2`, `docs/${family}.woff2`)
  licenses.push(dir + '/LICENSE')
}
await writeFile('docs/licenties.txt', (await Promise.all(licenses.map(async path =>
  `${path}\n\n${await readFile('node_modules/' + path, 'utf8')}\n`))).join('\n'))
await build({
  entryPoints: ['src/spel.js'], outfile: 'docs/spel.js', bundle: true,
  minify: true, target: 'es2020', format: 'esm', logLevel: 'info'
})
