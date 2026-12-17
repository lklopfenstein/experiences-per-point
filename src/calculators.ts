import { annualDefault } from './sample.ts'
import { boston, cabinCalculator } from './cabins.ts'
import { quickCompare } from './quick.ts'
import { bindRatings, ratingField } from './ratings.ts'
import { awardTotal, centsPerPoint, density, destinationScore, equivalents, generalizedCost, totalCash, transferCost, vacationYield } from './math.ts'
import { bindLive, cash, checkbox, checked, cpp, esc, field, metric, money, notice, num, numberField, numeric, raw, resultBox, safeLoad, selectField, setLocal, textField } from './ui.ts'
import { optimize, type Budget, type Trip } from './optimizer.ts'

const dollar = { step: .01 }
const score = { max: 100 }
const parties = { min: 1, max: 100 }
type Scope = Parameters<typeof awardTotal>[3]
const scopes = [['round', 'Round-trip price per person'], ['split', 'Separate outbound and return'], ['symmetric', 'Estimate return equal to outbound'], ['one', 'One-way only']] as const
const scopeName = (s: Scope) => s === 'one' ? 'One-way' : s === 'symmetric' ? 'Round trip · estimated return' : 'Round trip'

const outputs = (root: ParentNode) => root.querySelector<HTMLElement>('[data-output]')!
const details = (summary: string, body: string, open = false) => `<details${open ? ' open' : ''}><summary>${summary}</summary>${body}</details>`
const tileGroup = (tiles: string) => `<dl class="metrics">${tiles}</dl>`
const half = { step: .5 }

export function illusion(root: HTMLElement) {
  root.innerHTML = `<form class="illusion-card" aria-label="Sticker-price experiment">
    <div class="instrument-head"><span><span class="dot"></span> LIVE EXPERIMENT</span><span>01 / STICKER PRICE</span></div>
    <div class="instrument-body"><div class="price-row">
      <label for="fare">Retail sticker price ($)</label>
      <input id="fare" name="fare" type="number" inputmode="numeric" min="500" max="20000" step="1" value="5000">
    </div>
    <input aria-label="Retail sticker price slider" name="slider" type="range" min="500" max="20000" step="1" value="5000">
    <div class="range-ends"><span>$500</span><span>$20,000</span></div>
    <div data-output aria-live="polite" aria-atomic="true"></div>
    ${details('What stays fixed?', '<p>Four travelers, seven destination days, five PTO days, $1,600 whole-trip cash, 50,000 points and $0 award fees. The acceptable cash fare stays at $500. Upgraded cabin comfort is scored separately at 85/100.</p><p>For the annual check, a 100,000-point budget can fund this trip and a second fixed candidate with the same costs. Both stay selected at every sticker price.</p>')}
    </div></form>`
  const budget: Budget = {
    currencies: [{ name: 'Airline miles', balance: 100000, reserve: 0 }], cash: 320000, cashReserve: 0, pto: 10,
    goal: 'utility', minScore: 0, minDays: 1, minComfort: 0, comfortWeight: 0, maxRepeats: 1, maxLayovers: 3,
    accessibleOnly: false, origin: '', windowStart: '', windowEnd: '', scenario: true
  }
  const example: Trip = {
    id: 'fare-demo', title: 'Example trip', destination: 'First destination', start: '2027-04-08', end: '2027-04-16',
    days: 7, pto: 5, cash: 160000, points: { 'Airline miles': 50000 }, score: 90, comfort: 85, novelty: 90,
    travelers: ['A', 'B', 'C', 'D'], seats: 4, availability: 'estimate', accessible: false, origin: '', layovers: 0, group: ''
  }
  const plan = optimize([example, { ...example, id: 'fare-other', title: 'Second trip', destination: 'Second destination', start: '2027-06-08', end: '2027-06-16' }], budget).best
  const slider = field(root, 'slider')
  const fare = field(root, 'fare')
  root.addEventListener('input', e => {
    if (e.target === slider) fare.value = slider.value
    if (e.target === fare && numeric(root, 'fare') !== null) slider.value = fare.value
  })
  bindLive(root, () => {
    const sticker = cash(root, 'fare')
    outputs(root).innerHTML = `<dl class="illusion-metrics">
      ${metric('Traditional CPP', cpp(centsPerPoint(sticker, 0, 50000)), 'per partner mile')}
      ${metric('Realistic cash value', cpp(centsPerPoint(50000, 0, 50000)), 'per source point · 1:1')}
      ${metric('Experience per 10k', num(density(90, 50000, 10000)), 'score units · unchanged')}
    </dl><p class="fixed-line">Same <strong>90/100</strong> utility · <strong>${plan.ids.length}</strong> airfare equivalents · Same <strong>${plan.ids.length}-trip</strong> annual plan</p>
    ${sticker === null ? notice('Enter a sticker price from $500 to $20,000.') : ''}`
  })
}

function awardFields(prefix: string, value: number, options = '') {
  return `${numberField(prefix + 'out', 'Award points per person', value)}
  <details><summary data-fare="${prefix}">Fare options</summary><div class="fields">
    ${options}
    ${selectField(prefix + 'scope', 'Fare scope', 'round', scopes)}
    <div data-return="${prefix}" hidden>${numberField(prefix + 'back', 'Return points per person', null)}</div>
    ${textField(prefix + 'partner', 'Award currency', 'Airline miles')}
  </div></details>
  ${checkbox(prefix + 'useTransfer', 'Transfer from another currency', false)}
  <div data-transfer="${prefix}" hidden>
    ${numberField(prefix + 'bonus', 'Transfer bonus (%)', 0, { max: 1000, step: .01 })}
    <details><summary data-rules="${prefix}">Transfer rules</summary>
    <div class="fields">
    ${numberField(prefix + 'existing', 'Miles you already have', 0)}
    ${textField(prefix + 'source', 'Source currency', 'Flexible points')}
    ${numberField(prefix + 'sourceUnits', 'Points you send', 1, { min: 1 })}
    ${numberField(prefix + 'partnerUnits', 'Miles you receive before bonus', 1, { min: 1 })}
    ${numberField(prefix + 'increment', 'Transfer in steps of', 1000, { min: 1 })}
    ${numberField(prefix + 'minimum', 'Minimum points', 0)}
    ${numberField(prefix + 'cap', 'Maximum points', null, { placeholder: 'No limit' })}
    ${selectField(prefix + 'status', 'Transfer rule status', 'scenario', [['scenario', 'Hypothetical / unknown'], ['entered', 'User checked']])}
    </div><p class="fine">Use the ratio in your account. Limits apply to the points you send. We round credited miles down after the bonus.</p>
    <a href="/transfer-partners/">Find your transfer rate</a></details>
  </div>`
}

function readAward(root: ParentNode, prefix: string, party: number | null) {
  const scope = raw(root, prefix + 'scope') as Scope
  const transferring = checked(root, prefix + 'useTransfer')
  root.querySelector<HTMLElement>(`[data-return="${prefix}"]`)!.hidden = scope !== 'split'
  root.querySelector<HTMLElement>(`[data-transfer="${prefix}"]`)!.hidden = !transferring
  const fare = scope === 'split' ? 'Separate fares' : scopeName(scope)
  const reserve = prefix === 'y' ? numeric(root, 'reserve') : 0
  root.querySelector(`[data-fare="${prefix}"]`)!.textContent = prefix === 'y'
    ? `${fare} · ${party ?? '—'} traveler${party === 1 ? '' : 's'} · ${reserve ? num(reserve) + ' reserved' : 'Options'}`
    : `${fare} · Options`
  const rule = (name: string) => num(numeric(root, prefix + name))
  const rules = ['Transfer rules', `${rule('sourceUnits')}:${rule('partnerUnits')}`, `Steps of ${rule('increment')}`]
  if (numeric(root, prefix + 'minimum') !== 0) rules.push(`Min ${rule('minimum')}`)
  if (raw(root, prefix + 'cap')) rules.push(`Max ${rule('cap')}`)
  root.querySelector(`[data-rules="${prefix}"]`)!.textContent = rules.join(' · ')
  const outbound = numeric(root, prefix + 'out')
  const award = outbound === null || party === null ? null : awardTotal(outbound, numeric(root, prefix + 'back'), party, scope)
  const partner = raw(root, prefix + 'partner')
  const currency = transferring ? raw(root, prefix + 'source') : partner
  const cap = numeric(root, prefix + 'cap')
  const result = award === null || !partner || !currency ? null : transferring
    ? (currency.toLowerCase() === partner.toLowerCase() || (raw(root, prefix + 'cap') && cap === null)) ? null
      : transferCost(award, numeric(root, prefix + 'existing') ?? NaN, {
        sourceUnits: numeric(root, prefix + 'sourceUnits') ?? NaN,
        partnerUnits: numeric(root, prefix + 'partnerUnits') ?? NaN,
        increment: numeric(root, prefix + 'increment') ?? NaN,
        minimum: numeric(root, prefix + 'minimum') ?? NaN,
        cap, bonusBps: Math.round((numeric(root, prefix + 'bonus') ?? NaN) * 100)
      })
    : { source: award, partnerUsed: 0, leftover: 0 }
  const provenance = transferring ? (raw(root, prefix + 'status') === 'scenario' ? 'Hypothetical transfer rule' : 'User-checked transfer rule') : 'Direct award'
  const issue = !result ? (scope === 'split' && numeric(root, prefix + 'back') === null
    ? 'Getting there is only half the story. Enter the return price or select the symmetric estimate.'
    : 'Enter complete airfare and currency details, and check transfer limits.') : ''
  return { scope, result, currency, partner, award, provenance, issue }
}

function awardSummary(award: ReturnType<typeof readAward>) {
  const { result, currency, partner, issue, provenance, scope } = award
  if (!result) return notice(issue)
  return `<p class="fine">${esc(scopeName(scope))} · ${provenance}${result.partnerUsed
    ? ` · Uses ${num(result.partnerUsed, 0)} existing ${esc(partner)}` : ''}${result.leftover
    ? ` · ${num(result.leftover, 0)} credited ${esc(partner)} left from this transfer` : ''}.</p>
  ${result.source === 0 && result.partnerUsed > 0 ? notice('No new transfer needed. Existing miles still have an opportunity cost.') : ''}
  ${result.source > 0 && result.partnerUsed > 0 ? notice(`Ratios per ${currency} describe only the source portion of this cost.`) : ''}`
}

export function compare(root: HTMLElement) {
  root.innerHTML = `<div data-cabins></div>
    <details id="destinations" class="advanced"><summary>Compare different destinations</summary>
    <p>If both trips were free and you had the time, which would you want more? Tap a feeling or give each trip a score out of 100.</p>
    <div data-quick></div></details>
    <details class="advanced"><summary>Detailed comparison · Cash, PTO, transfers and saved awards</summary>
    <div data-detailed></div></details>`
  cabinCalculator(root.querySelector<HTMLElement>('[data-cabins]')!)
  const destinations = root.querySelector<HTMLDetailsElement>('#destinations')!
  function openDestinations() {
    if (location.hash === '#destinations') {
      destinations.open = true
      destinations.scrollIntoView()
    }
  }
  addEventListener('hashchange',openDestinations)
  openDestinations()
  quickCompare(root.querySelector<HTMLElement>('[data-quick]')!)
  detailedCompare(root.querySelector<HTMLElement>('[data-detailed]')!)
}

function detailedCompare(root: HTMLElement) {
  const storageKey = 'epp-compare-v1'
  const notes = [
    { prefix: 'a', title: 'Trip A', cabin: 'Premium', points: 25000, retail: 10100, fees: 100, des: 70, comfort: 95 },
    { prefix: 'b', title: 'Trip B', cabin: 'Economy', points: 6250, retail: 475, fees: 100, des: 95, comfort: 45 }
  ]
  root.innerHTML = `<form aria-label="Compare two awards">
    <div class="toolbar"><p>Separate worksheet · Starts with your saved comparison or sample values · USD</p>
    <div class="actions"><button type="button" data-save>Save comparison</button><button type="button" data-reset>Clear save and reset</button></div></div>
    <p class="feedback" role="status"></p>
    <div class="panel compact fields">
      ${numberField('party', 'Travelers in each award', 4, parties)}
      ${checkbox('differentParty', 'Use a different party size for Trip B', false)}
      <div data-other-party hidden>${numberField('partyB', 'Travelers in Trip B', 4, parties)}</div>
    </div>
    <div class="compare-grid">${notes.map(({ prefix: p, title, cabin, points, retail, fees, des, comfort }) => `
      <section class="panel"><h2>${title}</h2>
      ${awardFields(p, points)}
      <div class="fields">
      ${numberField(p + 'fees', 'Award taxes and fees ($)', fees, dollar)}
      ${numberField(p + 'des', 'Destination score (0–100)', des, score)}</div>
      <details><summary>Cash fares, seats and time off</summary>
      <div class="fields">${textField(p + 'name', 'Redemption name', title)}${textField(p + 'cabin', 'Award cabin', cabin)}</div>
      <div class="fields">
      ${numberField(p + 'retail', 'Quoted fare in award cabin ($)', retail, dollar)}
      ${numberField(p + 'real', 'Acceptable cash fare ($)', Math.min(500, retail), { ...dollar, placeholder: 'Unknown if blank' })}
      ${textField(p + 'cashCabin', 'Acceptable cash cabin', 'Economy')}
      ${numberField(p + 'other', 'Other whole-trip cash ($)', 1500, dollar)}
      ${numberField(p + 'days', 'Days at destination', 7)}
      ${numberField(p + 'pto', 'PTO days', 5, half)}
      ${numberField(p + 'comfort', 'Cabin comfort (0–100)', comfort, score)}
      ${numberField(p + 'seats', 'Seats available', 4, { max: 100, placeholder: 'Unknown if blank' })}
      </div></details><a class="text-link fine" href="/destination-profile/">Calculate a destination score ↗</a>
      </section>`).join('')}</div>
    ${resultBox('The tradeoff')}
    <div class="panel inline-tool"><h2>What would an upgrade displace?</h2><p>If A and B are cabins on the same itinerary and B is the intended booking, use B as the baseline. Enter another whole-party airfare in the same effective currency.</p>
    ${numberField('alt', 'Alternative airfare points', 25000, { min: 1 })}
    <div data-incremental aria-live="polite"></div></div>
    </form>`
  const feedback = root.querySelector<HTMLElement>('.feedback')!
  const inputs = [...root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')]
  const validSave = (value: unknown): value is Record<string, string | boolean> => Boolean(value && typeof value === 'object'
    && Object.values(value).every(v => typeof v === 'string' || typeof v === 'boolean'))
  const saved = safeLoad(storageKey, validSave)
  if (saved) inputs.forEach(input => {
    const value = Object.hasOwn(saved, input.name) ? saved[input.name] : undefined
    if (typeof value === 'boolean' && input instanceof HTMLInputElement && input.type === 'checkbox') input.checked = value
    else if (typeof value === 'string') input.value = value
  })
  root.querySelector('[data-save]')!.addEventListener('click', () => {
    const values = Object.fromEntries(inputs.map(i => [i.name, i instanceof HTMLInputElement && i.type === 'checkbox' ? i.checked : i.value]))
    feedback.textContent = setLocal(storageKey, values) ? 'Comparison saved in this browser.' : 'Browser storage is unavailable.'
  })
  root.querySelector('[data-reset]')!.addEventListener('click', () => {
    root.querySelector('form')!.reset()
    feedback.textContent = setLocal(storageKey) ? 'Saved comparison cleared. Illustrative inputs restored.' : 'Illustrative inputs restored. Browser storage is unavailable.'
    render()
  })

  function render() {
    const differentParty = checked(root, 'differentParty')
    root.querySelector<HTMLElement>('[data-other-party]')!.hidden = !differentParty
    const partyA = numeric(root, 'party')
    const partyB = differentParty ? numeric(root, 'partyB') : partyA
    const entries = notes.map(({ prefix: p }, i) => {
      const party = i === 0 ? partyA : partyB
      const award = readAward(root, p, party)
      const fees = cash(root, p + 'fees')
      const cashCost = totalCash([fees, cash(root, p + 'other')])
      const days = numeric(root, p + 'days')
      const pto = numeric(root, p + 'pto')
      const des = numeric(root, p + 'des')
      const comfort = numeric(root, p + 'comfort')
      const source = award.result?.source ?? 0
      const seats = numeric(root, p + 'seats')
      const realFare = cash(root, p + 'real')
      const realistic = centsPerPoint(realFare, fees, source)
      const epp = density(des, source, 10000)
      const retail = centsPerPoint(cash(root, p + 'retail'), fees, award.award ?? 0)
      const cabin = raw(root, p + 'cabin')
      const cashCabin = raw(root, p + 'cashCabin')
      const availability = party === null || seats === null ? 'availability unknown' : seats < party ? 'insufficient seats' : `${seats} seats (user entry)`
      const personDays = days === null || party === null ? null : days * party
      const label = raw(root, p + 'name') || (i === 0 ? 'Trip A' : 'Trip B')
      const wholeTrip = award.scope !== 'one'
      const total = wholeTrip ? cashCost : null
      const cashAlternative = totalCash([realFare, cash(root, p + 'other')])
      return { ...award, source, label, fees, total, pto, des, days, party, seats, personDays,
        html: `<section class="result-entry"><h3>${esc(label)}</h3><p class="fine">${num(party, 0)} travelers · ${esc(cabin || 'Cabin unspecified')} · ${availability}</p>
        ${tileGroup(metric('Effective award cost', award.result ? num(source, 0) : '—', award.currency)
          + metric(wholeTrip ? 'Whole-trip cash' : 'Entered award fees', money(wholeTrip ? total : fees))
          + metric('Experiences per point', wholeTrip ? num(epp) : '—', `score per 10,000 ${award.currency}`)
          + metric('Traditional CPP', cpp(retail), `per ${award.partner}`)
          + metric('Realistic cash value', cpp(realistic), `per ${award.currency}${cashCabin ? ' · ' + cashCabin + ' comparator' : ''}`)
          + metric('Cash booking total', wholeTrip ? money(cashAlternative) : '—', 'same other trip costs')
          + metric('Destination score', num(des), '/ 100')
          + metric('Cabin comfort', num(comfort), '/ 100')
          + metric('Destination / person-days', wholeTrip ? `${num(days)} / ${num(personDays)}` : '—')
          + metric('Days per 100k points', wholeTrip ? num(density(days, source, 100000)) : '—', `per 100,000 ${award.currency}`)
          + metric('Person-days per 100k', wholeTrip ? num(density(personDays, source, 100000)) : '—', `per 100,000 ${award.currency}`)
          + metric('PTO days', num(pto)))}
        ${awardSummary(award)}
        ${realFare === null ? notice('Acceptable cash fare is unknown.') : ''}
        ${wholeTrip && total === null ? notice('Enter award fees and other cash costs for a whole-trip total.') : ''}
        ${cabin && cashCabin && cabin.toLowerCase() !== cashCabin.toLowerCase() ? '<p class="fine">The cash comparator is in a different cabin. Consider comfort independently.</p>' : ''}
        </section>` }
    })
    const [a, b] = entries
    const scopeMatch = (a.scope === 'one') === (b.scope === 'one')
    const comparable = a.result && b.result && a.party !== null && a.party === b.party && scopeMatch
      && a.currency.toLowerCase() === b.currency.toLowerCase() && !a.result.partnerUsed && !b.result.partnerUsed
    const combo = comparable ? equivalents(a.source, b.source) : null
    const compareLine = combo ? notice(`${a.label} costs ${num(combo.ratio)} × ${b.label} in ${a.currency}. ${combo.whole} whole ${a.scope === 'one' ? 'one-way' : 'round-trip'} airfare equivalents, with ${num(combo.left, 0)} points left.`)
      : notice('Points equivalents require the same effective currency, party size and trip scope, with no additional points currency consumed.')
    const resourceMatch = comparable && a.scope !== 'one' && a.total !== null && b.total !== null
      && a.pto !== null && b.pto !== null && a.des !== null && b.des !== null
      && a.seats !== null && b.seats !== null && a.seats >= a.party! && b.seats >= b.party!
    function canDominate(first: typeof a, second: typeof b) {
      return resourceMatch && first.source <= second.source && first.total! <= second.total! && first.pto! <= second.pto! && first.des! >= second.des!
        && (first.source < second.source || first.total! < second.total! || first.pto! < second.pto! || first.des! > second.des!)
    }
    const dominance = canDominate(a, b) ? [a, b] : canDominate(b, a) ? [b, a] : null
    const delta = a.total !== null && b.total !== null && a.pto !== null && b.pto !== null
      ? notice(`A minus B costs ${money(a.total - b.total)} in cash and ${num(a.pto - b.pto)} PTO days.`) : ''
    outputs(root).innerHTML = `<div class="compare-grid">${entries.map(e => e.html).join('')}</div>
      ${compareLine}${delta}${dominance ? notice(`${dominance[0].label} dominates ${dominance[1].label} on destination score, points, cash and PTO under the entered assumptions. Compare comfort and destination days separately.`) : ''}`
    const alt = numeric(root, 'alt')
    const increment = comparable && scopeMatch && alt !== null ? equivalents(a.source, alt, b.source) : null
    root.querySelector('[data-incremental]')!.innerHTML = increment
      ? notice(`A uses ${num(Math.abs(increment.difference), 0)} ${increment.difference < 0 ? 'fewer' : 'additional'} ${a.currency}. That ${increment.difference < 0 ? 'saves' : 'costs'} ${num(Math.abs(increment.ratio))} alternative airfare equivalents (${increment.whole} whole plus ${num(increment.left, 0)} points).`)
      : notice('Enter comparable cabins and a positive alternative airfare cost.')
  }
  bindLive(root, render)
}

export function yieldTool(root: HTMLElement) {
  root.innerHTML = `<div class="calculator-layout">
  <form class="panel" aria-label="Vacation yield inputs"><h2>Airfare and balance</h2>
  ${numberField('balance', 'Available points balance', annualDefault)}
  ${awardFields('y', boston.economy, numberField('party', 'Travelers', 1, parties)
    + numberField('reserve', 'Points to keep in reserve', 0))}
  <button type="button" data-bonus>Try a 25% bonus</button>
  <a class="text-link" href="/transfer-partners/">Explore partner sweet spots ↗</a>
  </form>${resultBox('How far could it go?')}</div>`
  const bonusInput = field(root, 'ybonus')
  const tryBonus = root.querySelector<HTMLButtonElement>('[data-bonus]')!
  tryBonus.addEventListener('click', () => {
    (field(root, 'yuseTransfer') as HTMLInputElement).checked = true
    bonusInput.value = '25'
    field(root, 'ystatus').value = 'scenario'
    bonusInput.dispatchEvent(new Event('input', { bubbles: true }))
    bonusInput.focus()
  })
  bindLive(root, () => {
    const award = readAward(root, 'y', numeric(root, 'party'))
    tryBonus.hidden = checked(root, 'yuseTransfer')
    const balance = numeric(root, 'balance')
    const reserve = numeric(root, 'reserve')
    if (!award.result || balance === null || reserve === null || reserve > balance) {
      outputs(root).innerHTML = notice(award.issue || 'Enter a valid balance and reserve.')
      return
    }
    if (award.scope === 'one' || award.result.partnerUsed || award.result.source === 0) {
      outputs(root).innerHTML = tileGroup(metric('First airfare points', num(award.result.source, 0), award.currency))
        + awardSummary(award)
        + notice('A repeatable whole-trip airfare estimate requires round-trip costs in one currency and a positive cost. For an existing-mile top-up, compare that award separately and run yield with a repeatable airfare cost.')
      return
    }
    const result = vacationYield(balance, reserve, award.result.source)!
    outputs(root).innerHTML = notice(`You can cover ${num(result.whole, 0)} round-trip ${result.whole === 1 ? 'airfare' : 'airfares'} for your whole group.`)
      + tileGroup(metric('Full round trips', num(result.whole, 0))
      + metric('Points for one round trip', num(award.result.source, 0), award.currency)
      + metric('Points left', num(result.left, 0), `includes ${num(reserve, 0)} in reserve`)
      + metric('Round trips per 100,000 points', num(result.per100k)))
      + awardSummary(award) + notice('This assumes you can find the same fare again. Check seat availability, hotel costs, fees and days off before booking.')
  })
}

export function opportunity(root: HTMLElement) {
  root.innerHTML = `<div class="calculator-layout">
  <form class="panel" aria-label="Opportunity cost inputs"><h2>Compare ticket prices</h2><div class="fields">
  ${numberField('premium', 'First class miles', boston.first)}
  ${numberField('baseline', 'Economy miles', boston.economy)}
  </div><details><summary>Another trip price, travelers and currency</summary><div class="fields">
  ${numberField('alternative', 'Miles for another trip', null, { min: 1, placeholder: 'Use economy price' })}
  ${textField('currency', 'Points currency for all entries', 'Airline miles')}${numberField('party', 'Travelers in every award', 1, parties)}
  ${selectField('scope', 'Scope for every entry', 'round', [['round', 'Round-trip airfare'], ['one', 'One-way airfare']])}
  </div></details><p class="fine">Enter total points for everyone. We use the economy price for each extra trip unless you enter another price.</p>
  </form>${resultBox('What else could you buy?')}</div>`
  bindLive(root, () => {
    const premium = numeric(root, 'premium')
    const base = numeric(root, 'baseline')
    const other = field(root, 'alternative')
    const alternative = !other.value && other.validity.valid ? base : numeric(root, 'alternative')
    const currency = raw(root, 'currency')
    const party = numeric(root, 'party')
    if (premium === null || base === null || !alternative || !party || !currency) {
      outputs(root).innerHTML = notice('Enter valid comparable points costs, currency and party size.')
      return
    }
    const total = equivalents(premium, alternative)!
    const extra = equivalents(premium, alternative, base)!
    const scope = raw(root, 'scope') === 'one' ? 'one-way' : 'round-trip'
    const more = extra.difference >= 0
    const amount = num(Math.abs(extra.difference), 0)
    outputs(root).innerHTML = tileGroup(metric(more ? 'Extra miles for first class' : 'Miles saved in first class', amount, currency)
      + metric('Other tickets that covers', num(extra.whole, 0), `${num(extra.left,0)} miles left over`))
      + notice(`${num(premium)} − ${num(base)} = ${num(extra.difference)} miles. ${amount} miles can cover ${num(extra.whole)} other ${scope} ${extra.whole === 1 ? 'booking' : 'bookings'} for ${party} at ${num(alternative)} miles each. Each trip still needs cash, time and available seats.`)
      + details('See fractional ticket values', tileGroup(metric('Full first class cost', num(total.ratio, 4), 'other tickets')
      + metric('Difference from economy', num(extra.ratio, 4), 'other tickets')))
  })
}

const dimensions = ['Scenery', 'Adventure', 'Personal excitement', 'Group enjoyment', 'Culture and food', 'Novelty']
const profileDefaults = [25, 25, 20, 15, 10, 5]
const profileStorage = 'epp-profile-v1'
const validProfile = (value: unknown): value is number[] => Array.isArray(value) && value.length === dimensions.length
  && destinationScore(value, dimensions.map(() => 10)) === 100

export function profile(root: HTMLElement) {
  root.innerHTML = `<div class="calculator-layout">
    <form class="panel" aria-label="Quick rating">
      <h2>Would you go?</h2><p>Imagine the trip is paid for and you have the time. Tap a feeling or type a number from 0 to 100.</p>
      ${ratingField('quickScore', 'Your trip rating', null)}
    </form>
    <section class="panel result-box"><h2>Your personal score</h2><div data-personal aria-live="polite"></div>
    <a class="text-link" href="/compare/#destinations">Try two travelers’ ratings ↗</a></section>
  </div>
  <details class="advanced"><summary>Build a score from six travel preferences</summary>
    <p>Rate each aspect from 0 to 10. Adjust the weights if some matter more to you.</p>
    <div data-weighted></div></details>`
  const form = root.querySelector('form')!
  bindRatings(form)
  bindLive(form, () => {
    const value = numeric(form, 'quickScore')
    root.querySelector('[data-personal]')!.innerHTML = value === null
      ? notice('Pick a feeling to start. Use the same scale for every trip you compare.')
      : tileGroup(metric('Experience score', num(value), 'out of 100')) +
        notice('Use this rating in your comparison or annual plan. A different traveler can give the same trip a different score.')
  })
  weightedProfile(root.querySelector<HTMLElement>('[data-weighted]')!)
}

function weightedProfile(root: HTMLElement) {
  const weights = safeLoad(profileStorage, validProfile) ?? profileDefaults
  root.innerHTML = `<div class="calculator-layout">
  <form class="panel" aria-label="Destination score inputs"><h2>What matters to you?</h2>
  <div class="fields">${dimensions.map((d, i) => numberField('r' + i, d + ' (0–10)', [10, 9, 10, 9, 8, 9][i], { max: 10, step: .1 })).join('')}</div>
  <details><summary>Adjust weights</summary>
    <p class="fine">Weights must total 100%.</p>
    <div class="fields">${dimensions.map((d, i) => numberField('w' + i, d + ' weight (%)', weights[i], { max: 100, step: .1 })).join('')}</div>
    <div class="actions"><button data-save type="button">Save weights</button><button data-reset type="button">Clear save and reset</button></div>
    <p class="feedback" role="status"></p></details>
  </form>${resultBox('Destination Experience Score')}</div>`
  const currentWeights = () => dimensions.map((_, i) => numeric(root, 'w' + i) ?? NaN)
  const feedback = root.querySelector<HTMLElement>('.feedback')!
  root.querySelector('[data-save]')!.addEventListener('click', () => {
    const values = currentWeights()
    feedback.textContent = !validProfile(values) ? 'Enter valid weights totaling 100% before saving.'
      : setLocal(profileStorage, values) ? 'Weights saved in this browser.' : 'Browser storage is unavailable.'
  })
  root.querySelector('[data-reset]')!.addEventListener('click', () => {
    profileDefaults.forEach((w, i) => field(root, 'w' + i).value = String(w))
    feedback.textContent = setLocal(profileStorage) ? 'Saved weights cleared. Default weights restored.' : 'Default weights restored. Browser storage is unavailable.'
    render()
  })
  function render() {
    const weights = currentWeights()
    const ratings = dimensions.map((_, i) => numeric(root, 'r' + i))
    const value = destinationScore(weights, ratings)
    outputs(root).innerHTML = tileGroup(metric('Experience score', num(value, 1), '/ 100')
      + metric('Total weight', num(weights.reduce((sum, n) => sum + n, 0), 1) + '%'))
      + (value === null ? notice('Weights must total 100%. Enter every rating from 0 to 10.')
        : notice('Use this personal score in your award comparison or annual plan. Rate cabin comfort separately.'))
  }
  bindLive(root, render)
}

export function tripCost(root: HTMLElement) {
  const categories = [['air', 'Award airfare taxes and fees ($)', 100], ['lodging', 'Lodging and resort fees ($)', 800],
    ['misc', 'Other trip costs ($)', 700], ['ground', 'Ground transport and parking ($)', 0],
    ['meals', 'Dining ($)', 0], ['activities', 'Activities ($)', 0]] as const
  root.innerHTML = `<div class="calculator-layout">
  <form class="panel" aria-label="Trip cost inputs"><h2>Whole-party cash</h2><div class="fields">
  ${categories.slice(0,3).map(([name, title, value]) => numberField(name, title, value, dollar)).join('')}
  </div><details><summary data-extras>Add separate expenses</summary>
  <p class="fine">Only add costs you left out of the total above.</p><div class="fields">
  ${categories.slice(3).map(([name, title, value]) => numberField(name, title, value, dollar)).join('')}</div></details>
  <details data-costs><summary>Compare paying cash and using points</summary><div class="fields">
  ${numberField('cashFare', 'Cash booking airfare ($)', 500, dollar)}
  ${numberField('cashHotel', 'Cash booking lodging ($)', 800, dollar)}</div>
  <div class="fields">${numberField('airPoints', 'Points used for airfare', 72000)}
  ${numberField('hotelPoints', 'Points used for lodging', 0)}</div>
  <details><summary data-values>Point values and currencies</summary><div class="fields">
  ${textField('airName', 'Airfare points currency', 'Airline miles')}
  ${numberField('airValue', 'Airfare value (¢ per point)', 1, { max: 100, step: .01 })}
  ${textField('hotelName', 'Lodging points currency', 'Hotel points')}
  ${numberField('hotelValue', 'Hotel value (¢ per point)', .6, { max: 100, step: .01 })}
  ${numberField('des', 'Experience score (0–100)', 90, score)}</div></details></details></form>
  ${resultBox('The full bill')}</div>`
  const extra = root.querySelector<HTMLDetailsElement>('[data-costs]')!
  extra.addEventListener('toggle', render)
  bindLive(root, render)
  function render() {
    const components = categories.map(([name]) => cash(root, name))
    const additional = totalCash(components.slice(3))
    root.querySelector('[data-extras]')!.textContent = additional === 0 ? 'Add separate expenses'
      : additional === null ? 'Check separate expenses' : `Separate expenses · +${money(additional)}`
    const actual = totalCash(components)
    if (!extra.open) {
      outputs(root).innerHTML = tileGroup(metric('Actual cash', money(actual))) +
        notice(actual === null ? 'Enter every actual cash component. Use zero only for an expense that does not apply.'
          : 'This is the cash you need for everyone. Open the points comparison to include the value of your miles.')
      return
    }
    const hypothetical = totalCash([cash(root, 'cashFare'), cash(root, 'cashHotel'), ...components.slice(2)])
    const air = numeric(root, 'airPoints')
    const hotel = numeric(root, 'hotelPoints')
    const names = [raw(root, 'airName'), raw(root, 'hotelName')]
    const rates = [numeric(root, 'airValue'), numeric(root, 'hotelValue')]
    root.querySelector('[data-values]')!.textContent = `Point values · Air ${cpp(rates[0])} · Hotel ${cpp(rates[1])}`
    const same = names[0].toLowerCase() === names[1].toLowerCase()
    const usesBoth = air !== null && air > 0 && hotel !== null && hotel > 0
    const validCosts = air !== null && hotel !== null && (!air || names[0]) && (!hotel || names[1])
      && (!same || !usesBoth || rates[0] === rates[1])
    const costPoints = same ? { [names[0]]: (air ?? 0) + (hotel ?? 0) } : { [names[0]]: air ?? 0, [names[1]]: hotel ?? 0 }
    const values = same ? { [names[0]]: (air ? rates[0] : rates[1]) ?? NaN } : { [names[0]]: rates[0] ?? NaN, [names[1]]: rates[1] ?? NaN }
    const combined = validCosts && actual !== null ? generalizedCost(actual, costPoints, values) : null
    const des = numeric(root, 'des')
    const efficiency = combined && des !== null ? 100000 * des / combined : null
    outputs(root).innerHTML = tileGroup(metric('Actual cash', money(actual)) + metric('Cash booking alternative', money(hypothetical))
      + metric('Cash + personal points value', money(combined === null ? null : Math.round(combined)))
      + metric('Travel efficiency', num(efficiency, 1), 'experience per $1,000 combined'))
      + (validCosts ? `<p>${Object.entries(costPoints).filter(([, n]) => n).map(([name, n]) => `${num(n, 0)} ${esc(name)}`).join(' · ') || 'Zero points used.'}</p>`
        : notice('Enter both points amounts and a name for each currency used. The same currency needs the same valuation.'))
      + (actual === null ? notice('Enter every actual cash component. Use zero only for an expense that does not apply.') : '')
      + notice('The cash alternative uses the comparator airfare and lodging with all other costs held fixed. Point valuations are your own assumptions.')
  }
}
