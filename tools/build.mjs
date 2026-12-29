// Tiny deterministic packer for the project's static, named ES modules.
// The output has no imports, analytics, runtime dependencies or remote assets.
import { readFileSync as read, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Script } from 'node:vm'
import { catalog } from '../src/catalog.js'
import { validate } from '../src/engine.js'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
for (const story of catalog) {
  const err = validate(story)
  if (err.length) throw Error(story.id + ' ' + err.join(', '))
}
const assets = Object.fromEntries(
  [...catalog.map((s) => s.id + '.webp'), 'ticket.svg'].map((name) => {
    const mime = name.endsWith('webp') ? 'image/webp' : 'image/svg+xml'
    return [name, 'data:' + mime + ';base64,' + read('assets/' + name).toString('base64')]
  }),
)
let html = read('index.html', 'utf8').replace('assets/ticket.svg', assets['ticket.svg'])
html = html.replace(
  /<link rel="stylesheet" href="([^"]+)">/g,
  (_, p) => '<style>' + read(p, 'utf8') + '</style>',
)
const modules = [
  'engine',
  'analysis',
  'stories',
  'catalog',
  'ui',
  'rival',
  'league',
  'editor',
  'poster',
  'review',
  'app',
]
const code = modules
  .map((name, i) => {
    const exports = []
    let s = read('src/' + name + '.js', 'utf8')
      .replace(/^import\s*\{([^}]+)\}\s*from\s*['"]\.\/(\w+)\.js['"];?/gm, (_, vars, dep) => {
        if (!modules.slice(0, i).includes(dep)) throw Error('Dependency order: ' + dep)
        return 'const {' + vars + '}=registry.' + dep + ';'
      })
      .replace(/^export ((?:async )?function|const) (\w+)/gm, (_, type, key) => {
        exports.push(key)
        return type + ' ' + key
      })
    if (name === 'app') {
      s = s
        .replace(/'assets\/'\s*\+\s*idArt\(id\)\s*\+\s*'\.webp'/, "images[idArt(id)+'.webp']")
        .replace('src="assets/ticket.svg"', 'src="${images[\'ticket.svg\']}"')
    }
    return 'registry.' + name + '=(()=>{\n' + s + '\nreturn {' + exports.join(',') + '};})();'
  })
  .join('\n')
const js = "(()=>{'use strict';const registry={},images=" + JSON.stringify(assets) + ';\n' + code + '\n})()'
new Script(js)
const license = read('LICENSE', 'utf8').replaceAll('-->', '--&gt;')
html = html.replace('</body>', () => '<!-- OopsBill | AGPL-3.0-only\n' + license + '\n-->\n</body>')
html = html.replace(
  '<script type="module" src="src/app.js"></script>',
  () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
)
if (html.includes('assets/')) throw Error('Unpacked asset reference')
mkdirSync('dist', { recursive: true })
writeFileSync('dist/OopsBill.html', html)
console.log('Built dist/OopsBill.html · ' + Buffer.byteLength(html) + ' bytes')
