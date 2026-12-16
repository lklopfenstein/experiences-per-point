# Experiences Per Point

A free travel rewards site that asks what your points can buy you in experiences. Move the sticker price without changing a trip, compare full-party awards, or find the best combination of vacations across points, cash, PTO and dates.

The production build is eight static pages. Calculator inputs stay in the browser. No backend, accounts, paid infrastructure or API keys are required.

## Run locally

Use Node.js 22.6 or newer. Cloudflare Pages uses the version in `.node-version`.

```sh
npm ci
npm test
npm run build
npm run preview
```

The local server listens on port 3000. Browser tests use a separate port and start their own server against the current build.

```sh
npx playwright install chromium
npm run test:e2e
```

Set `CHROMIUM_PATH` if you want to use a compatible Chromium already installed on your machine. GitHub Actions checks unit tests, the static build, browser interactions and automated accessibility on all public routes.

## Cloudflare Pages

In the [Cloudflare dashboard](https://dash.cloudflare.com/), open **Workers & Pages → Create application**. Use the **Pages** option, then **Import an existing Git repository**. Connect GitHub, select `experiences-per-point`, and use these settings for the free static site.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Repository root |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Environment variables | Leave empty for the default Pages address |

Click **Save and Deploy**. Cloudflare builds and hosts the site independently of your computer. Each push to `main` triggers a new production build.

The build derives the permanent Pages address from `CF_PAGES_URL` for canonical links, social previews, `robots.txt` and the eight-page sitemap. Set `SITE_URL` to a public HTTPS origin if you later use a custom domain. Cloudflare preview branches and local builds without a public origin receive `noindex,follow` and omit the sitemap. The build includes explicit index files, a custom 404 and Cloudflare Pages headers.

After deployment, check all eight routes and `/sitemap.xml` at the permanent Pages address. Share that address with travelers.

## Calculations

- **Airfare scope** defaults to the whole party, round trip. Enter both directions separately or choose an explicitly symmetric estimate. One-way results are labeled.
- **Transfers** use integer points and exact rational arithmetic. The smallest valid increment covers the shortfall after existing miles, subject to the entered minimum and source cap. Credited miles are floored. The transfer calculator reports partner miles consumed and leftover credited miles separately.
- **CPP, RPV and EPP** use explicit denominators. CPP uses award-program miles. Realized Points Value uses what the traveler would actually pay and the effective source cost. EPP is subjective experience score per 10,000 effective points. When two currencies are spent, a source-only ratio is partial. Zero denominators and unknown cash fares produce no ratio.
- **Cash costs** use integer USD cents. The total-trip tool shows actual cash and optionally layers in each entered currency's user-defined value. Points currencies remain separate. Optional per-point valuations can be fractional cents.
- **Annual optimizer** uses exhaustive search with budget, overlap and repeat pruning. The four goals are total utility, qualifying trip count, destination days and novelty. The planner applies hard constraints in every mode. It finds both the unrestricted best and the best plan that requires the chosen trip, and surfaces up to six globally nondominated representative alternatives. The methodology page documents the deterministic tie-break in full.
- **Running example** starts at 360,000 miles, $8,000 and 25 PTO days. Five hypothetical trips yield 450 utility and 35 destination days. Requiring the premium trip yields 90 utility and seven days. Reducing cash to $3,200 or PTO to 10 days selects two trips.

## Planning limits and data

The planner takes up to 16 dated trip options and eight points currencies. A candidate includes fixed costs, an inclusive interval and traveler aliases. A date overlap only blocks the two trips when they share a traveler. Use a shared exclusive group for different cabins or cash/award versions of a trip. Choose a planning window for the period your budgets cover. Profiles and utility scores model personal preferences. Novelty is an entered score and optional repeat caps limit repeated destinations.

The planner consumes already-calculated costs. Run transfers through Compare Awards first and record the required source points and any already-owned partner miles as separate resources. The planner does not schedule transfers, share rounding across trips, consume newly credited leftovers, or account for award releases or future points earnings. The yield tool uses a constant repeatable airfare cost in one currency, and shows only a first-airfare quote when existing partner miles also contribute. A full Pareto frontier is not enumerated for display.

Fares, offers, dates and inventory in demos are illustrative. In personal plans, mark checked inventory and rules as user-entered. Scenario mode permits estimates or unknown availability with complete resource costs. Known seat shortages, missing cash costs and unavailable trips are always excluded. The site does not search live award inventory, fetch loyalty balances, make bookings or initiate transfers. Awards and distribution rules change independently of the site.

Browser storage is opt-in through the Save controls and can be cleared from each relevant tool. Plan import and export use versioned JSON. No traveler or fare inputs are sent to a server. Public Pages hosting may retain standard network logs. The generative fjord artwork is an editorial illustration and the bundled Manrope and DM Sans webfonts carry their accompanying OFL notices.

## Code layout

| Path | Purpose |
| --- | --- |
| `src/math.ts` | Deterministic travel math |
| `src/optimizer.ts` and `src/sample.ts` | Exact portfolio search and illustrative inputs |
| `src/calculators.ts` and `src/planner.ts` | Browser tools and JSON handling |
| `src/pages.ts` and `src/styles.css` | Pre-rendered pages and site layout |
| `scripts/build.ts` | Static build, bundled assets and SEO metadata |
| `tests/` | Mathematical fixtures, seeded exhaustive cross-check and browser coverage |
