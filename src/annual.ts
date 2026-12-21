import { transferCost, vacationYield, validInt } from './math.ts'
import { boston, ticketStrip } from './cabins.ts'
import { annualDefault } from './sample.ts'
import { bindLive, num, numberField, numeric } from './ui.ts'

// Yearly eligible dollars and an average earn rate in hundredths of a point per dollar.
export function recurringPoints(yearly: number, rateHundredths: number) {
  if (!validInt(yearly) || !validInt(rateHundredths) || !validInt(yearly * rateHundredths)) return null
  return Math.floor(yearly * rateHundredths / 100)
}

// Assume independent bookings, the same transfer partner and no existing airline balance.
export function annualFares(annual: number, miles: number, goal: number, bonusBps: number) {
  if (!validInt(annual) || !validInt(miles, 1) || !validInt(goal, 1)) return null
  const transfer = transferCost(miles, 0, {
    sourceUnits: 1, partnerUnits: 1, bonusBps, minimum: 1000, increment: 1000, cap: null
  })
  if (!transfer || !validInt(transfer.source * goal)) return null
  const year = vacationYield(annual, 0, transfer.source)
  if (!year) return null
  return { count: year.whole, left: year.left, perTrip: transfer.source, target: transfer.source * goal }
}

export function fiveYears(annual: number, perTrip: number) {
  if (!validInt(annual)) return null
  return vacationYield(annual * 5, 0, perTrip)
}

const sample = { points: annualDefault, miles: boston.economy, goal: 12, bonus: 25, stay: 20000 }
const trips = (n: number) => `${num(n)} round trip${n === 1 ? '' : 's'}`
const points = (n: number) => `${num(n)} point${n === 1 ? '' : 's'}`

function results(earned: number, miles: number, goal: number, bonus: number) {
  const regular = annualFares(earned, miles, goal, 0)!
  const promo = annualFares(earned, miles, goal, Math.round(bonus * 100))!
  const longTerm = fiveYears(earned, regular.perTrip)!
  const largest = Math.max(1, promo.count)
  const row = (label: string, fare: typeof regular) => {
    const chart = largest <= 12 ? ticketStrip(fare.count, 12)
      : `<progress aria-hidden="true" max="${largest}" value="${fare.count}"></progress>`
    return `<div class="fare-count">
      <div><span>${label}</span><strong>${trips(fare.count)}</strong></div>
      ${chart}
      <small>${points(fare.perTrip)} per trip · ${points(fare.left)} left</small></div>`
  }
  return `<p class="year-total">${points(earned)} a year</p>
    ${row('No bonus', regular)}
    ${bonus > 0 ? row('With a '+num(bonus)+'% bonus', promo) : ''}
    <p class="year-goal"><b>Want ${trips(goal)}?</b> You need ${points(regular.target)} at the usual rate${promo.target < regular.target
      ? ` or ${points(promo.target)} with the bonus.` : '.'}</p>
    <p class="year-goal">If earnings and fares stay the same, you could cover <b>${trips(longTerm.whole)} in five years</b> at the usual rate.</p>`
}

function hotelResults(earned: number, miles: number, stay: number) {
  if (stay > earned) return `You’d need ${points(stay - earned)} more for this stay.`
  const fare = annualFares(earned, miles, 1, 0)!
  const after = vacationYield(earned, stay, fare.perTrip)!
  const line = (label: string, count: number) =>
    `<div><span>${label}</span><strong>${trips(count)}</strong></div>`
  return line('Pay cash for the room', fare.count)
    + line('Use '+points(stay), after.whole)
    + `<p>${points(earned - stay)} left for flights at ${points(fare.perTrip)} each, without a bonus.</p>`
}

function cardFields(n: number) {
  return `<div data-card="${n}" ${n === 2 ? 'hidden' : ''}>
    <div data-annual>${numberField('annual'+n, `Card ${n} · Points per year`, n === 1 ? sample.points : 0)}</div>
    <div data-spend hidden class="fields">
      ${numberField('spend'+n, `Card ${n} · $ per year`, n === 1 ? 50000 : 0, {max: 1000000})}
      ${numberField('rate'+n, `Card ${n} · Points per $`, n === 1 ? 2 : 1, {step: .01, max: 100})}
    </div></div>`
}

export const annualSection = `<section id="long-game" aria-labelledby="year-title">
  <div class="wrap year-layout">
    <div class="year-copy">
      <p class="eyebrow"><span class="dot"></span>The long game</p>
      <h2 id="year-title">What about next year?</h2>
      <p>Look at the last 12 months on one or two cards. Count only the points you earn from everyday spending. Leave out welcome bonuses and old balances.</p>
      <p class="year-example">Say you earn <strong>100,000 points a year.</strong> How many times could you fly to Boston and back?</p>
      <h3>Pick a card that gives you choices.</h3>
      <p>Flexible points are card points you can move to different travel programs. Here are our favorites.</p>
      <ol class="card-picks" aria-label="Our favorite flexible points programs">
        <li><a href="/transfer-partners/?issuer=bilt">Bilt</a></li>
        <li><a href="/transfer-partners/?issuer=chase">Chase</a></li>
        <li><a href="/transfer-partners/?issuer=citi">Citi</a></li>
      </ol>
      <a class="text-link" href="/transfer-partners/#program-rankings">See the rankings and card picks →</a>
      <details class="card-why"><summary>Why does the card matter?</summary>
        <p>Other cards can be worth much less for this plan if they can’t get you the low fare. Imagine one card gets you a round trip for 10,000 points and another needs 20,000. The same 100,000 points buy 10 trips on one card and just 5 on the other.</p>
        <p>Check which airlines you can use, how many points you earn on normal purchases and what the card costs each year. The best choice depends on your flights and spending.</p>
      </details>
      <h3>Find the flight first.</h3>
      <p><a href="https://www.southwest.com/">Southwest</a>, <a href="https://www.jetblue.com/">JetBlue</a> and <a href="https://www.alaskaair.com/">Alaska Airlines</a> can offer good value. Check your route, dates and fees. <a href="/transfer-partners/">See where your card points can go</a>.</p>
      <h3>Watch for a transfer bonus.</h3>
      <p>If your dates are flexible, watch for a deal that gives you extra miles when you move points to your airline. In our example, a 25% bonus turns <strong>8,000 points into 10,000 miles.</strong></p>
      <p>Check that the seats are still there before moving points. You usually can’t move them back. If you find a great fare now, it may be worth booking today.</p>
    </div>
    <div class="year-card">
      <h3>How far can you fly?</h3>
      <form hidden data-earn-form aria-label="Annual flexible points" novalidate>
        ${cardFields(1)}${cardFields(2)}
        <div class="year-options">
          <button type="button" data-mode>Estimate from spending</button>
          <button type="button" data-second aria-expanded="false">Add a second card</button>
        </div>
        <p class="fine" data-rate-help hidden>Use what you normally spend in a year and the points you earn per dollar. Count each purchase once.</p>
        <p class="fine" data-pool-help hidden>Only add cards if you can combine their points. Otherwise, check one card at a time.</p>
      </form>
      <div class="year-results" aria-live="polite" aria-atomic="true">${results(sample.points, sample.miles, sample.goal, sample.bonus)}</div>
      <div data-year-edit hidden>
        <details><summary>Change the fare, trip goal or bonus</summary>
          <div class="fields">
            ${numberField('goal', 'Round trips per year', sample.goal, {min:1,max:365})}
            ${numberField('bonus', 'Example bonus (%)', sample.bonus, {step:.01,max:1000})}
          </div>
          ${numberField('miles', 'Miles per round-trip ticket', sample.miles, {min:1})}
        </details>
      </div>
      <p class="fine">Sample fares for one traveler. Here, 1 card point buys 1 mile. Transfers go in groups of 1,000. The example bonus applies to every ticket. <a href="/planner/">Plan my trips with points</a>.</p>
    </div>
  </div>
  <section class="wrap year-layout hotel-row" id="hotels" aria-labelledby="hotel-title">
    <div class="hotel-copy">
      <h3 id="hotel-title">Where will you stay?</h3>
      <p>We check <strong>World of Hyatt</strong> and <strong>Accor Live Limitless</strong> for hotel deals. Depending on the city, you may find a lower cash price or a good deal using points in the <strong>Bilt Travel Portal</strong>.</p>
      <p><a href="/transfer-partners/?kind=hotels">Check hotel transfer partners</a>. Look up the same room for the same dates on the hotel’s website and in the portal. Compare the full price with taxes and fees, and check if you can cancel.</p>
      <a class="text-link" href="/trip-cost/">Add up the whole trip <span aria-hidden="true">↗</span></a>
    </div>
    <div class="hotel-math">
      <h4>Room or more flights?</h4>
      <div data-hotel-results aria-live="polite" aria-atomic="true">${hotelResults(sample.points, sample.miles, sample.stay)}</div>
      <details hidden data-stay-edit><summary>Change the room cost in points</summary>
        ${numberField('stay', 'Card points for the whole stay', sample.stay)}
      </details>
      <p class="fine">This example uses the same card points for flights and the room. Paying with separate hotel points? Enter zero here to keep all your flight points.</p>
    </div>
  </section>
</section>`

export function setupAnnual(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-earn-form]')!
  const edit = root.querySelector<HTMLElement>('[data-year-edit]')!
  const mode = form.querySelector<HTMLButtonElement>('[data-mode]')!
  const second = form.querySelector<HTMLButtonElement>('[data-second]')!
  const output = root.querySelector<HTMLElement>('.year-results')!
  const stayEdit = root.querySelector<HTMLElement>('[data-stay-edit]')!
  const hotel = root.querySelector<HTMLElement>('[data-hotel-results]')!
  let fromSpend = false
  let pair = false
  form.hidden = edit.hidden = stayEdit.hidden = false

  function earnings(n: number) {
    if (!fromSpend) return numeric(form, 'annual'+n)
    const spend = numeric(form, 'spend'+n)
    const rate = numeric(form, 'rate'+n)
    return spend === null || rate === null ? null : recurringPoints(spend, Math.round(rate * 100))
  }

  function render() {
    const one = earnings(1)
    const two = pair ? earnings(2) : 0
    const goal = numeric(edit,'goal')
    const miles = numeric(edit,'miles')
    const bonus = numeric(edit,'bonus')
    const stay = numeric(stayEdit, 'stay')
    if (one === null || two === null || miles === null) {
      hotel.textContent = 'Check your yearly earnings and ticket price above.'
    } else if (stay === null) {
      hotel.textContent = 'Enter the card points for your stay, or zero if you pay cash.'
    } else {
      hotel.innerHTML = hotelResults(one + two, miles, stay)
    }
    if (one === null || two === null || goal === null || miles === null || bonus === null) {
      output.textContent = 'Check your numbers. Fill in each box and use at least one trip and one mile per fare.'
      return
    }
    output.innerHTML = results(one + two, miles, goal, bonus)
  }

  mode.addEventListener('click', () => {
    fromSpend = !fromSpend
    mode.textContent = fromSpend ? 'Enter yearly points' : 'Estimate from spending'
    form.querySelectorAll<HTMLElement>('[data-annual]').forEach(el => el.hidden = fromSpend)
    form.querySelectorAll<HTMLElement>('[data-spend],[data-rate-help]').forEach(el => el.hidden = !fromSpend)
    render()
  })
  second.addEventListener('click', () => {
    pair = !pair
    second.setAttribute('aria-expanded', String(pair))
    second.textContent = pair ? 'Remove second card' : 'Add a second card'
    form.querySelectorAll<HTMLElement>('[data-card="2"],[data-pool-help]').forEach(el => el.hidden = !pair)
    render()
  })
  bindLive(root,render)
}
