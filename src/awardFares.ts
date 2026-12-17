import { ticketStrip } from './cabins.ts'
import { esc, money, num } from './ui.ts'

// One-way, per passenger, same flight and program. Taxes are in USD cents.
export type AwardFare = {
  route: string
  flight: string
  program: string
  checked: string
  departure: string
  cabin: 'Business' | 'First class'
  economy: number
  upgrade: number
  economyTax: number
  upgradeTax: number
}

const snapshot = {
  checked: '2026-12-17', departure: '2027-01-12', cabin: 'Business',
  economyTax: 560, upgradeTax: 560
} as const

export const fares: AwardFare[] = [
  { ...snapshot, route: 'Columbus → Boston', flight: 'AA4642', program: 'AAdvantage', economy: 7500, upgrade: 15000 },
  { ...snapshot, route: 'Seattle → San Francisco', flight: 'AS619', program: 'Atmos Rewards', economy: 6500, upgrade: 20000 },
  { ...snapshot, route: 'New York JFK → London Heathrow', flight: 'AA142', program: 'AAdvantage', economy: 30000, upgrade: 77000 }
]

// Maximize whole tickets first, then the fraction of another ticket left over.
export function featuredFare(examples: readonly AwardFare[]) {
  if (!examples.length) throw new Error('Supply at least one verified award comparison')
  for (const fare of examples) {
    if (![fare.economy, fare.upgrade, fare.economyTax, fare.upgradeTax].every(n => Number.isSafeInteger(n) && n >= 0)
      || !fare.economy || !fare.upgrade) throw new Error(`Invalid fare for ${fare.flight}`)
  }
  const fare = examples.reduce((best, f) => f.upgrade / f.economy > best.upgrade / best.economy ? f : best)
  const count = Math.floor(fare.upgrade / fare.economy)
  return { fare, count, left: fare.upgrade % fare.economy, saved: fare.upgrade - fare.economy }
}

const date = (iso: string) => `<time datetime="${esc(iso)}">${new Date(iso).toLocaleDateString('en-US',
  { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })}</time>`
const words = (n: number) => ['zero','one','two','three','four','five','six','seven','eight','nine'][n] ?? num(n)
const tickets = (n: number) => `${num(n)} ${n === 1 ? 'ticket' : 'tickets'}`

export function awardHero(examples: readonly AwardFare[], actions = '') {
  const { fare, count, left, saved } = featuredFare(examples)
  const { route, flight, program, departure, checked, cabin, upgrade, economy, upgradeTax, economyTax } = fare
  const extra = count - 1
  const headline = extra > 0
    ? `A better seat<br>or <em>${words(extra)} more ${extra === 1 ? 'flight' : 'flights'}?</em>`
    : 'Which seat<br><em>goes further?</em>'
  const cabinName = cabin === 'Business' ? 'business class' : 'first class'
  const budget = Math.max(upgrade, economy)
  const row = (name: string, miles: number, tax: number) => {
    const quantity = Math.floor(budget / miles)
    return `<tr><th scope="row">${name}</th><td>${num(miles)}<span> miles</span></td><td>${money(quantity * tax)}</td>
      <td><div class="ticket-line">${quantity <= 9 ? ticketStrip(quantity) : ''}<strong>${tickets(quantity)}</strong></div></td></tr>`
  }
  const takeaway = saved > 0
    ? `<strong>Economy saves ${num(saved)} miles per ticket.</strong> ${extra > 0
      ? `That covers ${words(extra)} more ${extra === 1 ? 'ticket' : 'tickets'} at this fare${left ? ` with ${num(left)} miles left` : ''}.`
      : 'Keep those miles for your next flight.'}`
    : 'Check both cabins. On this flight the higher cabin costs no more miles than economy.'
  return `<section class="harbor">
    <div class="wrap harbor-inner">
      <div class="route-intro">
        <p class="route-name"><small>Seats.aero example</small> ${esc(route)}</p>
        <h1>${headline}</h1>
        <p>${extra > 0
          ? `Economy usually costs fewer miles than business or first class. Here, <strong>${num(upgrade)} miles</strong> could buy ${words(count)} one-way tickets in economy or one in ${cabinName}.`
          : `Compare one-way awards on the same flight. How far could <strong>${num(budget)} miles</strong> take you?`}</p>
      </div>
      <img src="/assets/flight.svg" alt="" width="850" height="520" fetchpriority="high">
    </div>
  </section>
  <section class="wrap flight-demo" id="proof" data-cabin-demo aria-label="One-way award example">
    <div class="flight-paper"><div class="fare-board">
      <table class="flight-table">
        <caption>${esc(route)} · ${esc(flight)} · ${esc(program)} · ${date(departure)}</caption>
        <thead><tr><th scope="col">Cabin</th><th scope="col">One way</th><th scope="col">Total taxes</th><th scope="col">With ${num(budget)} miles</th></tr></thead>
        <tbody>${row(cabin, upgrade, upgradeTax)}${row('Economy', economy, economyTax)}</tbody>
      </table>
      <div class="takeaway">${takeaway}</div>
    </div></div>
    <p class="fare-source">${esc(flight)} · ${esc(program)} · Flight date ${date(departure)} · Checked ${date(checked)} on <a href="https://seats.aero/">Seats.aero</a>. Assumes seats at the quoted rates.</p>
    ${actions}
  </section>`
}

export const fareExamples = `<details class="fare-examples">
  <summary>Compare the Seats.aero fares</summary>
  <p>We lead with the flight where the same miles buy the most economy tickets. For a tie, we compare the exact fare ratios. Each pair is for one traveler on the same nonstop flight in the same rewards program.</p>
  <ul>${fares.map(f => `<li>
    <strong>${esc(f.route)}</strong> <small>${esc(f.flight)} · ${esc(f.program)}</small>
    <small>One way on ${date(f.departure)} · Checked ${date(f.checked)}</small>
    <dl>
      <div><dt>Economy</dt><dd>${num(f.economy)}</dd></div>
      <div><dt>${f.cabin}</dt><dd>${num(f.upgrade)}</dd></div>
      <div><dt>${f.upgrade >= f.economy ? 'Miles saved' : 'Extra miles'}</dt><dd>${num(Math.abs(f.upgrade - f.economy))}</dd></div>
    </dl>
    <small>Taxes per ticket · ${f.economyTax === f.upgradeTax ? money(f.economyTax) + ' in both cabins'
      : `${money(f.economyTax)} economy · ${money(f.upgradeTax)} ${f.cabin.toLowerCase()}`}</small>
  </li>`).join('')}</ul>
  <p class="fine">Seats.aero may list U.S. domestic first class as business. Prices and availability change. Confirm the cabin, price and seats with the airline before transferring points.</p>
</details>`
