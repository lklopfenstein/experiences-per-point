import { num } from './ui.ts'
import { partnerPage } from './partners.ts'
import { annualSection } from './annual.ts'
import { boston, bostonMath, cabinBoard } from './cabins.ts'
const brand = 'Experiences Per Point'
export const tools = [
  ['compare', 'Compare awards', 'How many more round trips could you take by flying economy?'],
  ['vacation-yield', 'Vacation yield', 'See how many group round-trip airfares your balance could cover.'],
  ['opportunity-cost', 'Opportunity cost', 'See what those points could buy elsewhere, including the cost of upgrading.'],
  ['destination-profile', 'Destination profile', 'Score the things that make a trip worth taking for you.'],
  ['trip-cost', 'Total trip cost', 'Count lodging, food, taxes and everything beyond the airfare.'],
  ['planner', 'Annual optimizer', 'Find the best combination of trips for your points, cash and time off.']
] as const

const arrow = '<span aria-hidden="true">↗</span>'
const button = (href: string, label: string, secondary = false) => `<a class="button${secondary ? ' secondary' : ''}" href="${href}">${label} ${arrow}</a>`
const tool = (route: string) => `<div id="tool" data-tool="${route}"><noscript><p class="note">Enable JavaScript to use this calculator. The examples and methodology are available below.</p></noscript></div>`

// Keep these dated one-way prices separate from the illustrative round-trip calculator.
const fares = [
  { route: 'Columbus → Boston', flight: 'AA4642', program: 'AAdvantage', economy: 7500, business: 15000 },
  { route: 'Seattle → San Francisco', flight: 'AS619', program: 'Atmos Rewards', economy: 6500, business: 20000 },
  { route: 'New York JFK → London Heathrow', flight: 'AA142', program: 'AAdvantage', economy: 30000, business: 77000 }
]
const fareExamples = `<details class="fare-examples">
  <summary>See three flights from Seats.aero</summary>
  <p>How many miles could you keep for your next trip? We compared cabins on the same nonstop flight using the same rewards program.</p>
  <p>One way per person on <time datetime="2027-01-12">January 12, 2027</time>. Both cabins added $5.60 in taxes per ticket.</p>
  <ul>${fares.map(({route, flight, program, economy, business}) => `<li>
    <strong>${route}</strong> <small>${flight} · ${program}</small>
    <dl>
      <div><dt>Economy</dt><dd>${num(economy)}</dd></div>
      <div><dt>Business</dt><dd>${num(business)}</dd></div>
      <div><dt>Miles saved</dt><dd>${num(business - economy)}</dd></div>
    </dl>
  </li>`).join('')}</ul>
  <p>On the Seattle flight, the 13,500 miles you’d keep could cover two more one-way tickets at 6,500 miles each, with 500 miles left. You’d still need seats at that price and cash for taxes.</p>
  <p class="fine">We checked <a href="https://seats.aero/">Seats.aero</a> on <time datetime="2026-12-17">December 17, 2026</time>. We use its business class label for the higher cabin. U.S. airlines may call it first class. Prices and availability change. Check your dates with the airline.</p>
</details>`

const home = `
<section class="harbor">
  <div class="wrap harbor-inner">
    <div class="route-intro">
      <p class="route-name"><small>Sample fares</small> Columbus <b>CMH</b> <span role="img" aria-label="round trip">⇄</span> Boston <b>BOS</b></p>
      <h1>A better seat<br>or <em>two more trips?</em></h1>
      <p>Economy usually costs fewer miles than business or first class. In this example, <strong>30,000 miles</strong> can cover three round trips in economy or one in first class.</p>
    </div>
    <img src="/assets/boston.svg" alt="" width="850" height="520" fetchpriority="high">
  </div>
</section>
<section class="wrap flight-demo" id="proof" data-cabin-demo aria-label="Boston round-trip example">
  <div class="flight-paper">
    <div class="fare-board">${cabinBoard(boston,true)}</div>
  </div>
  <div class="flight-actions"><div>${fareExamples}${bostonMath}</div>${button('/compare/', 'Try my own miles')}</div>
</section>
${annualSection}
<section class="wrap simple-tools" id="tools">
  <h2>What are you planning?</h2>
  <div class="pathways">
    <a href="/compare/"><span>One flight</span><strong>Is the upgrade worth it? ${arrow}</strong></a>
    <a href="/planner/"><span>A year of travel</span><strong>How many trips can I take? ${arrow}</strong></a>
  </div>
  <details class="more-tools"><summary>More travel calculators</summary>
    ${tools.slice(1,5).map(([slug,label,desc])=>`<a href="/${slug}/"><b>${label}</b> ${desc}</a>`).join('')}
    <a href="/compare/#destinations"><b>Different destinations</b> Compare two trips with a travel partner.</a>
  </details>
</section>
<section class="pale" id="experiment"><div class="wrap">
  <details class="experiment-drawer">
    <summary>Why can cents per point be misleading?</summary>
    <div class="experiment">
      <div class="section-heading"><h2>Same seat.<br>Different score.</h2>
      <p>Try a separate example. Move the cash price of a 50,000-point ticket. The seat, trip and points stay the same. Watch what happens to cents per point.</p>
      <a class="text-link" href="/methodology/#proofs">Show me the math ${arrow}</a></div>
      ${tool('illusion')}
    </div>
  </details>
</div></section>`

const methodology = `
<div class="wrap article">
<nav class="article-nav" aria-label="On this page"><a href="#proofs">The proofs</a><a href="#metrics">The metrics</a><a href="#optimization">Exact planning</a><a href="#privacy">Data and privacy</a></nav>
<section id="proofs"><h2>When the price ratio picks the worse trip</h2>
<h3>A seat upgrade has a price in vacations</h3>
<p>On the <a href="/">Columbus to Boston example</a>, 30,000 miles buy one first-class round trip or three economy round trips. Both cabins have an $11.20 fee. The $611.20 first-class fare gives 2¢ per mile. The $111.20 economy fare gives 1¢. The upgrade alone costs 20,000 miles, enough for two additional economy round trips.</p>
<p>For each cabin, take the smallest of three counts. How many whole round trips can your miles buy? How many weekends are free? How many trips can you pay for after including fees, hotels, food and other costs? With $400 per trip and $1,200 available, three fit if you have the time. With just one weekend either cabin works.</p>
<p>These are illustrative prices for the same traveler on the same route with repeat availability. Counting trips assumes you want each trip. A better seat can be worth it to you, especially when comfort or accessibility makes travel possible.</p>
<h3 id="annual-earnings">Can you repeat the trip next year?</h3>
<p>The <a href="/#long-game">annual points estimate</a> starts each year at zero. Use recurring earnings from a normal year or multiply eligible spending for the year by the average points per dollar. Round down to whole points for each card. Pool two cards only if your program allows it. Exclude welcome bonuses, existing balances and one-time promotions. Spending estimates assume the same mix of purchases and an earn rate that accounts for caps. Stick to the purchases you would make anyway and consider annual fees and interest separately.</p>
<p>For a 10,000-mile round trip, 1:1 transfers need 10,000 card points. A hypothetical 25% bonus cuts that to 8,000. 100,000 points cover 10 round trips at the usual rate. With the bonus, 12 round trips use 96,000 points and leave 4,000 on the card. For each booking, round the required transfer up to a whole 1,000-point step. Multiply that cost by your trip goal to work backward. Divide annual earnings by that cost and round down to count whole fares. Leftover card points are shown separately. The annual comparison excludes prior balances and residual airline miles. The five-year view starts at zero and carries forward unused flexible points. It divides five years of earnings by the standard per-trip cost and counts whole trips. It assumes no expiration, no bonuses and stable rates. At 100,000 points a year, that’s 500,000 points for 50 round trips at 10,000 each.</p>
<p>For the <a href="/#hotels">hotel example</a>, spend 20,000 of the same 100,000 card points on a stay. The remaining 80,000 cover eight 10,000-point round trips at the regular rate. Use the actual cost in card points after any conversion. If you pay with a separate hotel balance, enter zero card points. Check the cash cost of each option separately.</p>
<p>This example assumes the same award price, transfer terms and available seats for every trip. An offer may end before your next booking. The airlines suggested are places to compare prices. Routes, eligible transfer partners and rates depend on your airport, program and dates. Use the <a href="/vacation-yield/">transfer calculator</a> for other ratios or limits.</p>
<h3>Sticker prices can move independently of utility</h3>
<p>For quoted cash fare <var>r</var> and award fees <var>f</var> in dollars, with <var>p</var> partner miles spent, <code>CPP = 100 × (r − f) / p</code>. Holding the trip, its fees, resource costs and acceptable alternative fixed gives <code>∂CPP/∂r = 100/p &gt; 0</code> while <code>∂U/∂r = 0</code>. In the experiment, a $500, $5,000 or $20,000 label on the same 50,000-mile award gives 1¢, 10¢ or 40¢. The experience and resources stay fixed. A change in the fare you would actually buy is a separate change to the inputs.</p>
<h3 id="proof">CPP can choose a Pareto-dominated option</h3>
<div class="panel table-panel">
    <table><caption>Two group round-trip awards</caption><thead><tr><th scope="col">Metric</th><th scope="col">Trip A</th><th scope="col">Trip B</th></tr></thead>
    <tbody><tr><th scope="row">Sticker price</th><td>$10,100</td><td>$475</td></tr>
    <tr><th scope="row">Award fee</th><td>$100</td><td>$100</td></tr>
    <tr><th scope="row">Points spent</th><td>100,000</td><td>25,000</td></tr>
    <tr><th scope="row">Traditional CPP</th><td>10¢</td><td>1.5¢</td></tr>
    <tr><th scope="row">Experience score</th><td>70</td><td>95</td></tr>
    <tr class="table-accent"><th scope="row">Experience per 10k points</th><td>7</td><td>38</td></tr></tbody></table></div>
<p>In this separate example, both trips have a $100 award fee and equal whole-trip cash costs, party size and time. A consumes 100,000 miles for 70 utility and earns 10¢ CPP. B gives 95 utility for 25,000 miles at 1.5¢ CPP. For these preferences and costs, choosing B improves utility and frees up points. Maximizing CPP picks A. A single such case disproves CPP as a universal objective.</p>
<h3>Maximizing CPP trip by trip can lose the year</h3>
<p>At 360,000 miles, $8,000 and 25 PTO days, five separate 72,000-mile trips at 90 utility each yield 450 utility. A single 360,000-mile trip at 10¢ CPP yields 90. At $3,200 or 10 PTO days, only two of the smaller trips fit. When you genuinely score a premium trip higher and only one trip fits, premium can win. <a href="/planner/">Try the Family of four example.</a></p>
<p>CPP still helps you compare paying cash with using miles for the same product. Check the fare you would actually consider, fees, comparable dates, bags and flexibility. Cabin comfort can matter in its own right.</p></section>
<section id="metrics"><h2>What each metric measures</h2>
<h3>Who gets to give Iceland a 99?</h3>
<p>You do. Imagine each itinerary costs the same and you have time for either. Which would you be excited to take? Think about the actual season, activities and company. Anchor 0 to a trip you would skip, 50 to a trip you would happily take and 100 to a dream trip. Use the same anchors across your shortlist.</p>
<p>Suppose you give Iceland 99 and Lisbon 65. Your travel partner gives them 22 and 90. At 50,000 miles each, Iceland earns 19.8 experience points per 10,000 miles for you and 4.4 for your partner. Both answers make sense. Someone else’s 99 need never mean the same thing as yours.</p>
<p>For a shared trip, one possible rule is to choose the trip with the higher of the two lower ratings. Iceland scores 22 and Lisbon scores 65 under that rule. It gives the less enthusiastic traveler a voice. Agree on the scale first and talk through any big gap.</p>
<p>These ratings are estimates of preference. A score of 80 does not prove twice the joy of 40. Dividing by points or adding across trips assumes the steps on your scale have consistent meaning. If your pick changes with a small adjustment, treat it as a close call.</p>
<dl class="definitions">
<dt>Effective points cost</dt><dd>Multiply per-person points by the full party and include both directions. For a transfer, cover the mileage shortfall using the smallest eligible source increment with enough credited miles after flooring, subject to the entered minimum and source cap. A 125% bonus means a 2.25× multiplier. At 1:1, 72,000 miles need 32,000 source points. An award of 124,000 miles needs 56,000 source points at 1,000-point increments. The illustrative bonus is hypothetical.</dd>
<dt>Destination Experience Score (DES)</dt><dd>Give the itinerary a direct rating from 0 to 100 or build a weighted score. For the weighted version, multiply each 0–10 rating by its importance share and sum, then multiply by 10. Importance shares sum to 100%. Missing ratings leave the score incomplete. Cabin comfort is scored separately.</dd>
<dt>Experiences Per Point (EPP)</dt><dd><code>10,000 × DES / points consumed</code>. This is a subjective score per 10,000 named points. If a trip consumes additional currencies, a source-only score describes part of the cost. If no source points are needed, source EPP is undefined. Compare only the same currency and party/scope.</dd>
<dt>Vacation yield and exploration days</dt><dd>Whole airfare equivalents are the floor of spendable balance divided by rounded airfare cost. Per 100,000 points, divide 100,000 by that cost. Exploration days use <code>100,000 × destination days / points</code>. Person-days sum the days at the destination for everyone in the party. Transit, PTO and hotel nights are separate.</dd>
<dt>Opportunity cost</dt><dd>Divide selected award points by comparable alternative award points. For a cabin upgrade, subtract the base cabin’s cost first. Against a 72,000-point alternative, a 480,000-point award consumes 6.67 airfare equivalents in total or 5.67 above a 72,000-point base cabin. Fractions express purchasing power. In the planner, loss under the active objective equals the best unrestricted score minus the best score requiring that trip. Utility difference is shown separately for every goal.</dd>
<dt>Realized Points Value (RPV)</dt><dd><code>100 × (acceptable cash fare − award fees) / source points used</code> with dollars as inputs. Unknown cash alternatives remain unknown. RPV can be negative. If partner miles or other currencies are also spent, the source ratio is partial. The traditional ratio instead uses partner miles redeemed and the like-for-like sticker price.</dd>
<dt>Trip cost and travel efficiency</dt><dd>Cash cost sums airfare or award fees, lodging, transport, meals, activities and other cash expenses. Generalized cost adds a user-selected valuation for each named points currency. Travel efficiency is <code>1,000 × DES / generalized dollars</code>. A hard cash budget still applies to actual cash independently of those valuations.</dd>
</dl></section>
<section id="optimization"><h2>What the annual optimizer can prove</h2>
<p>The solver enumerates feasible combinations of up to 16 dated candidate trips. Each can appear once. Every combination must fit each points balance after its reserve, cash after its reserve, PTO, date overlaps for shared travelers, exclusive groups and your hard preferences. The default objective sums experience scores, optionally blended with cabin comfort. If you add a partner’s rating, the lower rating is used for that trip’s minimum score check and experience contribution. Votes do not change the traveler list or seat requirements. Other objectives count destination days, qualifying trips, or novelty scores. Count mode uses the minimum experience score you set.</p>
<p>Ties prefer higher total utility, then less cash, less PTO, then lower points use in your listed currency order, then more destination days, more trips and finally stable candidate identifiers. Point balances are never added across currencies. A Pareto alternative has no feasible rival with at least its utility and no more cash, PTO or points from any currency, plus one strict improvement. The planner shows selected alternatives from that frontier.</p>
<p>Utility is subjective and additive. A repeat cap is available if revisits are less desirable. The model uses complete costs you enter, including separate already-owned partner and hotel point balances. Use the award comparison tool to calculate rounded transfer requirements first. Enter confirmed net source costs and existing miles used as separate costs. The solver does not schedule transfers, pool increments or credit leftover miles for later trips.</p>
<p>Scenario mode can include estimates and unknown inventory if the resource costs are complete. Known seat shortages and unavailable trips are excluded in either mode. The results model what feasibly fits under your inputs. Availability and transfer rules can change before you book.</p></section>
<section id="privacy"><h2>Data and privacy</h2>
<p>Cloudflare Web Analytics measures page views, referring sites and page performance without analytics cookies. Calculator inputs, scores, traveler aliases and saved plans stay in your browser. The site sends no form values to analytics.</p>
<p>Prices are illustrative or entered by you. Check current fares, availability and transfer rules with your provider before booking. You can save a profile, comparison or annual plan in this browser and clear the saves on their respective pages. Annual plan exports contain the data you enter, so use traveler aliases when sharing.</p>
</section></div>`

const guide: Record<string, string> = {
  compare: 'Compare economy with business or first class. Use round-trip prices from the same program for the same dates.',
  'vacation-yield': 'Enter your balance and the round-trip price for one person. Adjust for a group or a transfer bonus if needed.',
  'opportunity-cost': 'If you’re already flying economy, only the extra miles count toward the upgrade. Try this Columbus to Boston example.',
  'destination-profile': 'Iceland could be your 99 and someone else’s 22. Rate the trip you’d actually take, including the season, activities and company.',
  'trip-cost': 'Replace the example amounts with your trip totals. Include award fees with airfare and leave unknown costs blank until you have an estimate. Record points separately by currency.',
  planner: 'Ten tickets can mean five trips for two. See what happens if you fly first class on the first trip.'
}

const examples = {
  compare: {
    title: 'Award flight comparison and CPP calculator',
    question: 'What does the upgrade cost in trips?',
    answer: 'On an example Columbus to Boston round trip, first class costs 30,000 miles and economy costs 10,000. Spending 20,000 extra miles on the upgrade gives up two more economy tickets. The extra weekends still need time, cash and seats.'
  },
  'vacation-yield': {
    title: 'Airline miles and transfer bonus calculator',
    question: 'How many round trips can 100,000 points cover?',
    answer: 'If a ticket costs 10,000 miles, you can fly 10 times. With a 25% transfer bonus, the same ticket takes 8,000 card points. You can fly 12 times and keep 4,000 points. This assumes the usual rate is one mile per card point and you can use the offer for all the tickets.'
  },
  'opportunity-cost': {
    title: 'Points and cabin upgrade opportunity cost calculator',
    question: 'How many other flights does a cabin upgrade cost?',
    answer: 'A 30,000-mile first-class ticket costs 20,000 miles more than the 10,000-mile economy ticket. That difference buys two additional economy round trips at the same price.'
  },
  'destination-profile': {
    title: 'Personal travel preferences and destination score calculator',
    question: 'How do I put a number on a trip I want?',
    answer: 'Suppose scenery carries 60% of your decision and culture carries 40%. Rate scenery 9 out of 10 and culture 7, and the weighted score is 82 out of 100. Keep the weights fixed while you rate other destinations to make a fair comparison.'
  },
  'trip-cost': {
    title: 'Total vacation cost and points vs. cash calculator',
    question: 'How much cash does an award trip still need?',
    answer: 'A family paying $100 in award fees, $800 for lodging, $200 for transportation, $350 for meals and $150 for activities and extras needs $1,600 in cash. Valuing 72,000 miles at 1¢ each adds $720 to the comparison cost. Your actual cash budget still needs to cover $1,600.'
  },
  planner: {
    title: 'Annual vacation optimizer for points, cash and PTO',
    question: 'What changes when my travel budget shrinks?',
    answer: 'In the Boston example, two economy tickets cost 20,000 miles. With 100,000 miles, you can take five trips. Fly first class once for 60,000 miles and you have enough left for two economy trips. That’s three trips instead of five. Each weekend also needs $800 and one day off.'
  }
}

export const pages = [
  { slug: '', title: 'First class or more vacations? Compare your miles', description: 'Compare economy with business or first class. See a Boston round-trip example, three one-way award fares and how many trips your miles could cover.', body: home },
  ...tools.map(([slug, label, description]) => ({
    slug, title: examples[slug].title,
    description: description + ' Free travel rewards tools from Experiences Per Point.',
    body: `<section class="page-heading"><div class="wrap"><p class="eyebrow"><span class="dot"></span> ${slug === 'planner' ? 'Annual vacation optimizer' : 'Travel calculators'}</p>
      <h1>${slug === 'planner' ? 'Optimize your year.' : slug === 'compare' ? 'Is the upgrade worth it?' : label}</h1><p>${guide[slug]}</p></div></section>
      <div class="wrap tool-body">${slug === 'vacation-yield' || slug === 'planner' || slug === 'compare' ? '<p class="earn-link"><a class="text-link" href="/#long-game">How many points can I earn every year? <span aria-hidden="true">↗</span></a></p>' : slug === 'trip-cost' ? '<p class="earn-link"><a class="text-link" href="/#hotels">What if I use my flight points for a hotel? <span aria-hidden="true">↗</span></a></p>' : ''}${tool(slug)}
      <section class="worked-example"><h2>${examples[slug].question}</h2><p>${examples[slug].answer}</p></section>
      <div class="end-links"><a class="text-link" href="/methodology/">How the math works ${arrow}</a><a class="text-link" href="/#tools">All travel calculators ${arrow}</a></div></div>`
  })),
  { slug: 'transfer-partners', title: 'Point transfer partners for U.S. credit cards and rewards', description: 'Explore redemption tiers, destination sweet spots and booking tips. Compare U.S. airline and hotel transfer rates by card or partner.', body: partnerPage },
  { slug: 'methodology', title: 'Cents per point vs. Experiences Per Point explained', description: 'Read the mathematical counterexamples to CPP optimization, the Experiences Per Point formulas and how the exact annual travel optimizer works.',
    body: `<section class="page-heading"><div class="wrap"><p class="eyebrow"><span class="dot"></span> Methodology</p><h1>Show me the math.</h1><p>What cents per point measures, where it breaks, and how we model a better year of travel.</p></div></section>${methodology}` }
]

export const escape = (value: unknown) => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]!)

export function pageHtml(page: typeof pages[number], site: string, assets: { js: string; css: string }, indexable: boolean) {
  const title = `${page.title} | ${brand}`
  const url = `${site}/${page.slug ? page.slug + '/' : ''}`
  const schema = {
    '@context': 'https://schema.org',
    '@type': page.slug ? 'WebPage' : 'WebSite',
    name: page.slug ? page.title : brand,
    description: page.description,
    url, inLanguage: 'en',
    ...(page.slug ? { isPartOf: { '@type': 'WebSite', name: brand, url: site + '/' } } : {})
  }
  const nav = (href: string, label: string) => `<a href="${href}"${href === `/${page.slug}/` ? ' aria-current="page"' : ''}>${label}</a>`
  const logo = '<a class="brand" href="/"><span aria-hidden="true">✦</span><strong>Experiences<span> Per Point</span></strong></a>'
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(page.description)}">
<meta name="theme-color" content="#18221e">${indexable ? `<link rel="canonical" href="${escape(url)}"><meta property="og:url" content="${escape(url)}">` : '<meta name="robots" content="noindex,follow">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="${brand}">
<meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(page.description)}">
<meta property="og:image" content="${escape(site)}/assets/social.jpg"><meta property="og:image:alt" content="First class or three economy trips from Columbus to Boston">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
${indexable ? `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>` : ''}
<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/compass.svg" type="image/svg+xml">
<link rel="stylesheet" href="${assets.css}">${page.slug !== 'methodology' && page.slug !== '404' ? `<script type="module" src="${assets.js}"></script>` : ''}</head>
<body><a class="skip" href="#main">Skip to content</a><header class="site-header"><div class="wrap header-inner">
${logo}<nav aria-label="Main navigation">${nav('/compare/', 'Compare seats')}${nav('/transfer-partners/', 'Transfer partners')}${nav('/#tools', 'All tools')}</nav>
${button('/planner/', 'Plan my year')}
</div></header><main id="main">${page.body}</main>
<footer class="site-footer"><div class="wrap footer-inner">
<div>${logo}<p>Stop maximizing cents. Start maximizing memories.</p></div>
<nav aria-label="Footer navigation">${nav('/compare/', 'Compare awards')}${nav('/planner/', 'Annual optimizer')}${nav('/transfer-partners/', 'Transfer partners')}${nav('/methodology/', 'Methodology')}</nav>
<p class="fine">Free to use · <a href="/methodology/#privacy">Data and privacy</a></p></div></footer>
${indexable ? `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"b6b2c6893e1d4037a85440044cab574c"}'></script>` : ''}
</body></html>`
}
