import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

const directory = resolve('dist')
const types = { '.csv': 'text/csv; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8' }
const port = Number(process.env.PORT ?? 3000)

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const filename = resolve(directory, '.' + path + (path.endsWith('/') ? 'index.html' : extname(path) ? '' : '/index.html'))
    if (!filename.startsWith(directory + sep)) {
      res.writeHead(403).end()
      return
    }
    const content = await readFile(filename)
    res.writeHead(200, { 'Content-Type': types[extname(filename)] ?? 'application/octet-stream' }).end(content)
  } catch {
    const fallback = await readFile(resolve(directory, '404.html')).catch(() => 'Run npm run build first.')
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(fallback)
  }
}).listen(port, '0.0.0.0', () => console.log(`Preview listening on port ${port}.`))
