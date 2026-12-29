import http from 'node:http'
import { readFile } from 'node:fs/promises'
const types = {
  js: 'text/javascript',
  html: 'text/html',
  css: 'text/css',
  webp: 'image/webp',
  svg: 'image/svg+xml',
}
const port = Number(process.env.PORT || 4173)
export const server = http
  .createServer(async (req, res) => {
    let url
    try {
      url = new URL(req.url, 'http://localhost')
    } catch {
      res.writeHead(400)
      res.end()
      return
    }
    const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1)
    if (!/^(?:index\.html|src\/[a-z]+\.(?:js|css)|assets\/[a-z]+\.(?:svg|webp))$/.test(rel)) {
      res.writeHead(404)
      res.end()
      return
    }
    try {
      const data = await readFile(new URL('../' + rel, import.meta.url))
      res.writeHead(200, { 'Content-Type': types[rel.split('.').pop()], 'Cache-Control': 'no-store' })
      res.end(data)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  .listen(port, '127.0.0.1', () => console.log('OopsBill at http://127.0.0.1:' + server.address().port))
