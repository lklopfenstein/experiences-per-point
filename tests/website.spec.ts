import { expect, test } from '@playwright/test'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const routes = ['/', '/compare/', '/vacation-yield/', '/opportunity-cost/', '/destination-profile/', '/trip-cost/', '/planner/', '/methodology/']

test.beforeEach(async ({ context }) => {
  // Local checks should never count as public website visits.
  await context.route('https://static.cloudflareinsights.com/beacon.min.js', route =>
    route.fulfill({ contentType: 'text/javascript', body: '', headers: { 'Access-Control-Allow-Origin': '*' } }))
})

test('controlled sticker experiment leaves utility, experience density and annual plan fixed', async ({ page }) => {
  await page.goto('/')
  const slider = page.getByRole('slider', { name: 'Retail sticker price slider' })
  const data = page.locator('.illusion-metrics')
  await expect(data).toContainText('10¢')
  await slider.focus()
  await page.keyboard.press('Home')
  await expect(page.getByLabel('Retail sticker price ($)')).toHaveValue('500')
  await expect(data.locator('.metric').first()).toContainText('1¢')
  await page.keyboard.press('End')
  await expect(data).toContainText('40¢')
  await expect(data).toContainText('18')
  await expect(page.locator('.fixed-line')).toHaveText('Same 90/100 utility · 2 airfare equivalents · Same 2-trip annual plan')
  await page.getByLabel('Retail sticker price ($)').fill('5000')
  await expect(data).toContainText('10¢')
  await expect(slider).toHaveValue('5000')
})

test('award comparison uses currencies, separate returns, cash and opportunity equivalents', async ({ page }) => {
  await page.goto('/compare/')
  const results = page.locator('[data-output]')
  await expect(results).toContainText('100,000')
  await expect(results).toContainText('1.5¢')
  await expect(results).toContainText('4 ×')
  await page.getByLabel('Fare scope').first().selectOption('split')
  await expect(results).toContainText('Enter the return price')
  await page.getByLabel('Return points per person').first().fill('5000')
  await expect(results).toContainText('120,000')
  await page.getByLabel('Transfer from another currency').first().check()
  await page.getByLabel('Bonus above base (%)').first().fill('125')
  await expect(results).toContainText('54,000')
  await expect(results).toContainText('per Airline miles')
  await expect(results).toContainText('per Flexible points')
  await expect(results).toContainText('Points equivalents require')
  await page.getByRole('button', { name: 'Save comparison' }).click()
  await page.reload()
  await expect(page.getByLabel('Bonus above base (%)').first()).toHaveValue('125')
  await page.getByRole('button', { name: 'Clear save and reset' }).click()
  await expect(results).toContainText('100,000')
})

test('calculator pages cover yield, incremental equivalents, weights and cash sensitivity', async ({ page }) => {
  await page.goto('/vacation-yield/')
  await expect(page.locator('[data-output]')).toContainText('32,000')
  await expect(page.locator('[data-output]')).toContainText('8,000')
  await page.getByLabel('Fare scope').selectOption('symmetric')
  await page.getByLabel('Award points per person').fill('15500')
  await expect(page.locator('[data-output]')).toContainText('56,000')
  await page.goto('/opportunity-cost/')
  await expect(page.locator('[data-output]')).toContainText('6.6667')
  await expect(page.locator('[data-output]')).toContainText('5.6667')
  await page.getByLabel('Alternative airfare points').fill('0')
  await expect(page.locator('[data-output]')).toContainText('Enter valid comparable points')
  await page.goto('/destination-profile/')
  await page.getByLabel('Weight (%)').first().fill('20')
  await expect(page.locator('[data-output]')).toContainText('Weights must total 100%')
  await page.getByLabel('Weight (%)').nth(1).fill('30')
  await page.getByRole('button', { name: 'Save weights' }).click()
  await page.reload()
  await expect(page.getByLabel('Weight (%)').first()).toHaveValue('20')
  await page.goto('/trip-cost/')
  await expect(page.locator('[data-output]')).toContainText('$1,600')
  await expect(page.locator('[data-output]')).toContainText('$2,320')
  await page.getByLabel('Airfare value (¢ per point)', { exact: true }).fill('2')
  await expect(page.locator('[data-output]')).toContainText('$3,040')
  await page.getByLabel('Lodging and resort fees ($)').fill('')
  await expect(page.locator('[data-output]')).toContainText('Enter every actual cash component')
})

test('annual planner compares forced plans, checks cash and PTO, and persists JSON', async ({ page }) => {
  await page.goto('/planner/')
  const best = page.locator('.planner-result').locator('section').first()
  const forced = page.locator('#forced')
  await expect(best).toContainText('450')
  await expect(best).toContainText('140')
  await expect(forced).toContainText('360')
  await expect(forced).toContainText('-28')
  await page.getByLabel('Annual cash budget ($)').fill('3200')
  await page.getByRole('button', { name: 'Calculate best plan' }).click()
  await expect(best).toContainText('180')
  await page.getByLabel('PTO days available').fill('5')
  await page.getByRole('button', { name: 'Calculate best plan' }).click()
  await expect(best).toContainText('90')
  await expect(best.getByText('Iceland')).toBeVisible()
  await page.getByRole('button', { name: 'Save plan', exact: true }).click()
  await page.reload()
  await expect(page.getByLabel('PTO days available')).toHaveValue('5')
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  const download = await downloaded
  await page.getByRole('button', { name: 'Start a blank plan' }).click()
  await expect(best).toContainText('No trips selected')
  await page.getByLabel('Import JSON plan').setInputFiles((await download.path())!)
  await expect(page.getByLabel('PTO days available')).toHaveValue('5')
  await expect(best.getByText('Iceland')).toBeVisible()
  await page.getByLabel('Annual cash budget ($)').fill('0')
  await page.getByRole('button', { name: 'Calculate best plan' }).click()
  await expect(forced).toContainText('Infeasible')
})

test('a traveler can enter a new cash-paid candidate in a blank plan', async ({ page }) => {
  await page.goto('/planner/')
  await page.getByRole('button', { name: 'Start a blank plan' }).click()
  await page.getByLabel('Annual cash budget ($)').fill('1200')
  await page.getByLabel('PTO days available').fill('4')
  await page.getByRole('button', { name: 'Add candidate trip' }).click()
  await page.getByLabel('Trip name').fill('Weekend in Chicago')
  await page.getByLabel('Destination', { exact: true }).fill('Chicago')
  await page.getByLabel('Start date').fill('2027-04-10')
  await page.getByLabel('End date (inclusive)').fill('2027-04-12')
  await page.getByLabel('Whole-trip cash ($)').fill('750')
  await page.getByLabel('Seats available').fill('1')
  await page.getByLabel('Availability and rules').selectOption('entered')
  await page.getByRole('button', { name: 'Calculate best plan' }).click()
  await expect(page.locator('.timeline')).toContainText('Weekend in Chicago')
  await expect(page.locator('.ledger')).toContainText('$450')
})

for (const route of routes) {
  test(`static route, mobile viewport and axe scan ${route}`, async ({ page, request }, info) => {
    const staticPage = await request.get(route)
    expect(staticPage.ok()).toBe(true)
    const markup = await staticPage.text()
    expect(markup).toContain('<h1>')
    expect(markup).toContain('name="description"')
    const liveUrl = process.env.EXPECTED_SITE_URL
    if (liveUrl) {
      expect(markup).toContain(`rel="canonical" href="${liveUrl}${route}"`)
      expect(markup).toContain(`property="og:image" content="${liveUrl}/assets/social.jpg"`)
      expect(markup).not.toContain('noindex')
      expect(markup).not.toContain('localhost')
      expect(markup.match(/data-cf-beacon=/g)).toHaveLength(1)
      const data = markup.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1]
      expect(JSON.parse(data!)).toMatchObject({ url: liveUrl + route, '@type': route === '/' ? 'WebSite' : 'WebPage' })
    }
    const failures: string[] = []
    page.on('pageerror', e => failures.push(e.message))
    page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    const violations = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: typeof import('axe-core') }).axe
      const result = await axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })
      return result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))
    })
    expect(violations).toEqual([])
    expect(failures).toEqual([])
    if (route === '/') await page.screenshot({ path: info.outputPath('mobile-home.png') })
  })
}

test('public SEO files and static pages work without JavaScript', async ({ browser, request }) => {
  const home = await (await request.get('/')).text()
  const robots = await (await request.get('/robots.txt')).text()
  const canonical = home.match(/<link rel="canonical" href="([^"]+)">/)?.[1]
  if (canonical) {
    const origin = new URL(canonical).origin
    expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`)
    const sitemap = await request.get('/sitemap.xml')
    expect(sitemap.ok()).toBe(true)
    for (const route of routes) expect(await sitemap.text()).toContain(`<loc>${origin}${route}</loc>`)
  } else {
    expect(home).toContain('noindex,follow')
    expect(home).not.toContain('data-cf-beacon')
  }
  const missing = await request.get('/missing/')
  expect(missing.status()).toBe(404)
  expect(await missing.text()).not.toContain('data-cf-beacon')
  const context = await browser.newContext({ javaScriptEnabled: false })
  try {
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Same seat. Different score.' })).toBeVisible()
    await expect(page.getByRole('table')).toContainText('38')
    await page.getByRole('link', { name: 'Show me the math' }).click()
    await expect(page.getByText('CPP can choose a Pareto-dominated option')).toBeVisible()
  } finally {
    await context.close()
  }
})
