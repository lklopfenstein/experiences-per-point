import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'
import { partnerCSV } from '../src/partners.ts'
import { escape, pageHtml, pages } from '../src/pages.ts'

// Cloudflare's build URL may include a deployment hash before the project name.
// Index the permanent project hostname, even on the project's first build.
function pagesOrigin(deployment: string | undefined) {
  if (!deployment) return undefined
  const host = new URL(deployment).hostname
  const project = host.match(/^(?:[a-z0-9-]+\.)?([a-z0-9-]+)\.pages\.dev$/)
  return project ? `https://${project[1]}.pages.dev` : undefined
}

const onPages = process.env.CF_PAGES === '1'
const onWorkers = process.env.WORKERS_CI === '1'
const isPreview = (onPages && process.env.CF_PAGES_BRANCH !== 'main')
  || (onWorkers && process.env.WORKERS_CI_BRANCH !== 'main')
// Workers Builds supplies the branch, but the deployment hostname belongs to the account.
const workerOrigin = 'https://experiences-per-point.lklopfenstein.workers.dev'
const deployUrl = process.env.SITE_URL
  || (onPages && pagesOrigin(process.env.CF_PAGES_URL))
  || (onWorkers && workerOrigin)
if (onPages && !isPreview && !deployUrl) {
  throw new Error('Set SITE_URL to the public HTTPS origin in the Cloudflare Pages production settings.')
}
const site = new URL(deployUrl || 'http://localhost:3000')
if (deployUrl && (site.protocol !== 'https:' || site.href !== site.origin + '/')) {
  throw new Error('SITE_URL must be a public HTTPS origin, without a path or credentials.')
}
const indexable = Boolean(deployUrl) && !isPreview

await rm('dist', { recursive: true, force: true })
await mkdir('dist/assets', { recursive: true })
await cp('public', 'dist', { recursive: true })
const out = await build({
  entryPoints: ['src/main.ts', 'src/findPage.ts', 'src/planPage.ts', 'src/styles.css'],
  bundle: true, minify: true, write: false, outdir: 'dist/assets', target: 'es2022',
  loader: { '.woff2': 'file' }, external: ['/assets/*'], legalComments: 'none'
})
const assets = { js: '', css: '', planner: '', finder: '' }
for (const file of out.outputFiles) {
  const hash = createHash('sha256').update(file.contents).digest('hex').slice(0, 12)
  const ext = file.path.endsWith('.css') ? 'css' : 'js'
  const key = file.path.endsWith('/findPage.js') ? 'finder' : file.path.endsWith('/planPage.js') ? 'planner' : ext
  assets[key] = `/assets/epp-${hash}.${ext}`
  await writeFile('dist' + assets[key], file.contents)
}

for (const font of ['manrope', 'dm-sans']) {
  const directory = `node_modules/@fontsource-variable/${font}`
  await cp(`${directory}/files/${font}-latin-wght-normal.woff2`, `dist/assets/${font}.woff2`)
  await cp(`${directory}/LICENSE`, `dist/assets/${font}-LICENSE.txt`)
}
for (const page of pages) {
  const directory = 'dist' + (page.slug ? '/' + page.slug : '')
  await mkdir(directory, { recursive: true })
  await writeFile(directory + '/index.html', pageHtml(page, site.origin, page.slug === 'destinations' ? { ...assets, js: assets.finder } : page.slug === 'planner' ? { ...assets, js: assets.planner } : assets, indexable))
}
await writeFile('dist/transfer-partners.csv', partnerCSV())
await writeFile('dist/404.html', pageHtml({
  slug: '404', title: 'Page not found', description: 'Return to the travel rewards calculators.',
  body: '<section class="page-heading"><div class="wrap"><h1>Page not found.</h1><p>Head back to the <a href="/#tools">travel calculators</a>.</p></div></section>'
}, site.origin, assets, false))
await writeFile('dist/robots.txt', indexable
  ? `User-agent: *\nAllow: /\nSitemap: ${site.origin}/sitemap.xml\nSitemap: ${site.origin}/sitemap.txt\n`
  : 'User-agent: *\nAllow: /\n')
if (indexable) {
  const urls = pages.map(({ slug }) => `${site.origin}/${slug ? slug + '/' : ''}`)
  await writeFile('dist/sitemap.txt', urls.join('\n') + '\n')
  const entries = urls.map(url => `<url><loc>${escape(url)}</loc></url>`)
  await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`)
}
console.log(`Built ${pages.length} static pages${indexable ? ' with public canonical URLs and a sitemap' : ' for preview'}.`)
