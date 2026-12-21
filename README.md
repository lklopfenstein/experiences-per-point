# Experiences Per Point

[Visit Experiences Per Point](https://experiences-per-point.lklopfenstein.workers.dev/) · [Compare awards](https://experiences-per-point.lklopfenstein.workers.dev/compare/) · [Plan a year](https://experiences-per-point.lklopfenstein.workers.dev/planner/)

A free travel rewards site that asks what your points can buy you in experiences. Move the sticker price without changing a trip, compare full-party awards, or find the best combination of vacations across points, cash, PTO and dates.

The production build is ten static pages. Calculator inputs stay in the browser. No backend, accounts, paid infrastructure or API keys are required.

## Run locally

Use a current Node.js 22 release or newer. The project specifies the build version in `.node-version`.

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

## Cloudflare Workers Static Assets

The production Worker is `experiences-per-point`. Check **Workers & Pages → experiences-per-point → Settings → Builds → Production** in the [Cloudflare dashboard](https://dash.cloudflare.com/). If the project reports a disconnected Git account, use **Manage** beside **Git repository** to check the Cloudflare Workers and Pages app's access to this repository on GitHub.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | Repository root |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Environment variables | Leave empty for this Worker's default hostname |

With Workers Builds connected, each push to `main` triggers a new production deployment. Wrangler publishes only the static assets in `dist`, including a custom 404 page and the response headers in `_headers`.

Workers Builds supplies `WORKERS_CI` and `WORKERS_CI_BRANCH`. Production uses the Worker's public address for canonical links, social previews, `robots.txt` and the eight-page sitemap. Set the build variable `SITE_URL` to the new HTTPS origin if you use a custom domain or fork this project. Cloudflare preview branches and local builds without a public origin receive `noindex,follow` and omit both sitemap formats. Cloudflare Pages builds can still derive an origin from `CF_PAGES_URL`.

After deployment, check all ten routes and both [XML](https://experiences-per-point.lklopfenstein.workers.dev/sitemap.xml) and [plain-text](https://experiences-per-point.lklopfenstein.workers.dev/sitemap.txt) sitemaps. Both are generated from the same public routes and advertised in `robots.txt`. If Search Console reports a read error, inspect the affected URL with **Test live URL** and check **Page fetch**. The text version provides an alternative submission URL. An HTTP 200 alone does not confirm that Google processed the file or indexed the pages.

Production pages include the public Cloudflare Web Analytics beacon. View aggregate visits and loading performance in [Cloudflare Web Analytics](https://dash.cloudflare.com/?to=/:account/web-analytics). The browser tests intercept the script so automated checks do not inflate traffic. The site never passes calculator fields or saved plans to the beacon.

The root-level hexadecimal text file contains the public IndexNow ownership key. Keep that file available to participating search engines when submitting the URLs from the sitemap. Google Search Console uses its own site verification and sitemap submission process. Keep `public/googlee9ebbae56a03d212.html` and the corresponding 200 rewrite in `public/_redirects` in place for ongoing ownership checks. The rewrite serves Google's exact filename without the usual Cloudflare redirect to an extensionless URL.

## Earning and using points every year

The [long game](https://experiences-per-point.lklopfenstein.workers.dev/#long-game) compares a baseline year with a hypothetical bonus. Enter yearly points or estimate them from recurring yearly spend and an average earn rate on one or two cards. Only combine cards whose points can be pooled. The model excludes sign-up incentives, one-time promotions and carried balances. It assumes the earnings are available when booking. It does not forecast award inventory, recommend cards or look up live transfer deals.

The default is an illustrative 100,000 flexible points per year. The tool also estimates earnings from annual spending. At the sample fare, 100,000 points cover 10 tickets at the regular rate or 12 under the bonus scenario. The Bilt, Chase and Citi shortlist links to the editorial program rankings on the transfer partners page. Review src/programGuide.ts when fees, earning rules or transfer partners change. The rankings assume U.S. family economy travel and exclude welcome bonuses. Check current program partnerships and card-specific transfer access before booking. A 10,000-mile fare needs 10,000 points at 1:1 or 8,000 points with a hypothetical 25% bonus. The tool rounds each separate transfer up to a 1,000-point block, shows how many whole airfares fit and works backward from a target trip count. Residual airline miles do not reduce subsequent bookings. A separate five-year estimate carries unused flexible points forward at the regular rate, assuming unchanged earnings, fares and transfer rules with no expiration. Cash and time remain separate constraints in the annual planner.

The hotel example compares whole flight tickets before and after using flexible points for a stay. It assumes no airline bonus. Enter the cost in card points, with zero for separate hotel balances. World of Hyatt, Accor Live Limitless and the Bilt Travel Portal are places to compare prices. The example does not quote live prices or assume any transfer partnership.

## Personal ratings and quick comparisons

The homepage selects the largest higher-cabin to economy mileage ratio from the one-way Seats.aero observations in src/awardFares.ts. This maximizes whole economy tickets, then the fractional remainder. Each pair must share a flight, departure date and program. Record the check date, cabin names and taxes per passenger in USD cents. The headline and comparison list share this data. Ticket counts assume seats at those rates.

The separate round-trip calculator uses illustrative Columbus (CMH) to Boston (BOS) prices. For one traveler, the sample first-class quote is 30,000 miles or $611.20. Economy is 10,000 miles or $111.20. Each award has an $11.20 fee. That yields 2¢ versus 1¢ per mile, but the same 30,000 miles cover one versus three round trips. Repeat availability, destinations you want to revisit, enough time and $400 per trip including the fee are assumptions, not live inventory or fare estimates.

The same-route calculator takes three mileage inputs. Only full trips count. Cash and weekend limits are optional. Quoted fares affect cents per mile only. Both cabins assume identical out-of-pocket costs. Use the detailed comparison if fees differ, and the advanced planner for dated trips or mixed cabins.

The optional different-destination comparison uses Iceland and Lisbon. The same two awards have different appeal for two people. Travelers can tap one of five anchors (0, 25, 50, 75, 100) or enter an integer from 0 to 100. With two votes, Together uses the lower rating for each option. Both travelers should agree on the anchors. A score is a preference estimate and the ratios assume a consistent scale.

The larger score identifies the preferred trip. The larger score per 10,000 miles identifies the more efficient use of miles. The minimum whole rating needed for A to beat B per mile is floor(B rating × A miles ÷ B miles) + 1. The quick tool assumes one program, equal party sizes and that both options are feasible. Optional cash values are net of fees. The detailed worksheet uses independent inputs and retains its own saved comparison.

An optional second vote in the advanced planner applies the same lower-rating rule to the minimum score and utility. It does not alter the actual traveler list. Previous version 1 plans without this field keep their original score. Up to ten options update live. For eleven to sixteen, use **Calculate best plan** to rerun the exact search.

## Calculations

- **Airfare scope** defaults to the whole party, round trip. Enter both directions separately or choose an explicitly symmetric estimate. One-way results are labeled.
- **Transfers** use integer points and exact rational arithmetic. The smallest valid increment covers the shortfall after existing miles, subject to the entered minimum and source cap. Credited miles are floored. The transfer calculator reports partner miles consumed and leftover credited miles separately.
- **CPP, RPV and EPP** use explicit denominators. CPP uses award-program miles. Realized Points Value uses what the traveler would actually pay and the effective source cost. EPP is subjective experience score per 10,000 effective points. When two currencies are spent, a source-only ratio is partial. Zero denominators and unknown cash fares produce no ratio.
- **Cash costs** use integer USD cents. The total-trip tool shows actual cash and optionally layers in each entered currency's user-defined value. Points currencies remain separate. Optional per-point valuations can be fractional cents.
- **Advanced planner** uses exhaustive search with budget, overlap and repeat pruning. The four goals are total utility, qualifying trip count, destination days and novelty. The planner applies hard constraints in every mode. It finds both the unrestricted best and the best plan that requires the chosen trip, and surfaces up to six globally nondominated representative alternatives. The methodology page documents the deterministic tie-break in full.
- **Boston for two** starts at 100,000 miles, $4,000 and five days off. Each two-person weekend costs 20,000 miles in economy. First class for the first weekend costs 60,000 miles and leaves 40,000 miles for two more trips.
- **Family of four** starts at 360,000 miles, $8,000 and 25 PTO days. Five hypothetical trips yield 450 utility and 35 destination days. Requiring the premium trip yields 90 utility and seven days. Reducing cash to $3,200 or PTO to 10 days selects two trips.

## Points planner

The default year planner at `/planner/` uses one card balance. Each trip takes a destination, party size and either a per-person round-trip price or a whole-group price. Optional transfers use the same U.S. program rates as the partner guide. For ambiguous rates the traveler chooses a card. Unknown rates require a direct card-points quote. Each trip uses its own bonus and one transfer, estimated in full quoted blocks with a 2,000-point minimum for Bilt Blue. The blocks are planning assumptions. Actual increments, minimums and promotions depend on the account.

To cover as many whole trips as possible, the planner selects lowest costs first and keeps entry order for ties. Unpriced trips are flagged. Browser saves are opt-in and separate from the earlier planner at `/planner/?mode=advanced`.

## Advanced planning limits and data

The advanced planner takes up to 16 dated trip options and eight points currencies. A candidate includes fixed costs, an inclusive interval and traveler aliases. A date overlap only blocks the two trips when they share a traveler. Use a shared exclusive group for different cabins or cash/award versions of a trip. Choose a planning window for the period your budgets cover. Profiles and utility scores model personal preferences. Novelty is an entered score and optional repeat caps limit repeated destinations.

The advanced planner consumes already-calculated costs. Run transfers through Compare Awards first and record the required source points and any already-owned partner miles as separate resources. The planner does not schedule transfers, share rounding across trips, consume newly credited leftovers, or account for award releases or future points earnings. The yield tool uses a constant repeatable airfare cost in one currency, and shows only a first-airfare quote when existing partner miles also contribute. A full Pareto frontier is not enumerated for display.

Fares, offers, dates and inventory in demos are illustrative. In personal plans, mark checked inventory and rules as user-entered. Scenario mode permits estimates or unknown availability with complete resource costs. Known seat shortages, missing cash costs and unavailable trips are always excluded. The site does not search live award inventory, fetch loyalty balances, make bookings or initiate transfers. Awards and distribution rules change independently of the site.

Browser storage is opt-in through the Save controls and can be cleared from each relevant tool. Plan import and export use versioned JSON. No traveler or fare inputs are sent to a server. Cloudflare may retain standard network logs. The Boston Harbor illustration is a local SVG. The bundled Manrope and DM Sans webfonts carry their accompanying OFL notices.

## Code layout

| Path | Purpose |
| --- | --- |
| `src/annual.ts` | Recurring earnings, baseline and transfer bonus scenarios |
| `src/cabins.ts` | Same-route example, mileage comparison and whole-trip limits |
| `src/math.ts` | Deterministic travel math |
| `src/optimizer.ts` and `src/sample.ts` | Exact portfolio search and illustrative inputs |
| `src/quick.ts` and `src/ratings.ts` | Quick comparison and personal rating inputs |
| `src/calculators.ts` and `src/planner.ts` | Browser tools and JSON handling |
| `src/pages.ts` and `src/styles.css` | Pre-rendered pages and site layout |
| `scripts/build.ts` | Static build, bundled assets and SEO metadata |
| `tests/` | Mathematical fixtures, seeded exhaustive cross-check and browser coverage |


## Transfer partner directory

The /transfer-partners/ page is a U.S. snapshot, dated December 16, 2026. Update the date, sources, program entries and special rates in src/partners.ts together after checking issuer terms. Include direct transfers only, combine Flying Blue across Air France and KLM, and keep shopping portals and alliance bookings separate. A null rate displays “Check rate” for variable or uncertain offers. Base rates exclude temporary promotions. No lookup depends on a live API. The build generates /transfer-partners.csv from the same data. A single program selector filters static HTML. The complete list works with scripting disabled. The tier arrays in src/redemptions.ts define our recommended search order for both the page and CSV. Each issuer shows only its available partners, with numbering restarting in each tier. Keep the editorial search order and destination ideas in src/redemptions.ts independent from the dated transfer rates. Tier A favors repeatable economy trips and affordable stays, B favors specific routes or dates and C calls for checking fees or eligibility. These are ideas for U.S. travelers, with no live inventory or guaranteed prices.

The directory links to each source. Additional sources include [AwardWallet](https://awardwallet.com/mile-transfer-times), [Frequent Miler](https://frequentmiler.com/transfer-partner-master-list/), and Seats.aero. When sources disagree, prefer current issuer terms and dated program changes. The directory is not a guarantee of availability. Some legacy and corporate programs are account-specific. The annual calculator remains an independent 1-to-1 example.

## Destination finder

The [destination finder](https://experiences-per-point.lklopfenstein.workers.dev/destinations/) pairs dated Seats.aero observations. Keep src/escapeFares.ts free of account identifiers, promotional pricing and booking references. Check both directions in the same program, USD taxes in cents, departure dates, flight numbers, seat counts (null if unavailable) and cache age. Refresh the snapshot date only when replacing the entire set. After 30 days the interactive guide labels the examples historical. Use the selected partner's transfer rate from the year planner and never apply an offer to another partner. Add airport names and seasonal ideas in src/destinations.ts when coverage changes.
