import { transferCost, vacationYield, validInt } from './math.ts'
import { boston } from './cabins.ts'
import { bindLive, num, numberField, numeric } from './ui.ts'

// Monthly eligible dollars and an average earn rate in hundredths of a point per dollar.
export function recurringPoints(monthly: number, rateHundredths: number) {
  if (!validInt(monthly) || !validInt(rateHundredths) || !validInt(monthly * 12 * rateHundredths)) return null
  return Math.floor(monthly * 12 * rateHundredths / 100)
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

const sample = { points: 24000, miles: boston.economy, goal: 3, bonus: 25 }
const trips = (n: number) => `${num(n)} round trip${n === 1 ? '' : 's'}`
const points = (n: number) => `${num(n)} point${n === 1 ? '' : 's'}`

function results(earned: number, miles: number, goal: number, bonus: number) {
  const regular = annualFares(earned, miles, goal, 0)!
  const promo = annualFares(earned, miles, goal, Math.round(bonus * 100))!
  const longTerm = fiveYears(earned, regular.perTrip)!
  const row = (label: string, fare: typeof regular) =>
    `<div class="earning-row"><div>${label}<small>${points(fare.perTrip)} per trip</small></div>
      <div><strong>${trips(fare.count)}</strong><small>${points(fare.left)} left</small></div></div>`
  return `<p class="year-total">${points(earned)} a year</p>
    ${row('Standard transfer', regular)}
    ${row('With a '+num(bonus)+'% bonus', promo)}
    <p class="year-goal"><b>Want ${trips(goal)}?</b> At ${num(miles)} miles each, you need ${points(regular.target)} at the standard rate${promo.target < regular.target
      ? ` or ${points(promo.target)} with the bonus.` : '. The bonus doesn’t change the transfer amount after rounding.'}</p>
    <p class="year-goal"><b>Over five years</b> · ${trips(longTerm.whole)} with no bonus if you carry unused card points forward and rates stay the same.</p>`
}

function cardFields(n: number) {
  return `<div data-card="${n}" ${n === 2 ? 'hidden' : ''}>
    <div data-annual>${numberField('annual'+n, `Card ${n} · Points earned per year`, n === 1 ? sample.points : 0)}</div>
    <div data-spend hidden class="fields">
      ${numberField('spend'+n, `Card ${n} · $ per month`, n === 1 ? 1000 : 0, {max: 1000000})}
      ${numberField('rate'+n, `Card ${n} · Points per $`, n === 1 ? 2 : 1, {step: .01, max: 100})}
    </div></div>`
}

export const annualSection = `<section id="long-game" aria-labelledby="year-title">
  <div class="wrap year-layout">
    <div class="year-copy">
      <p class="eyebrow"><span class="dot"></span>The long game</p>
      <h2 id="year-title">Could you do it again next year?</h2>
      <p>How many flexible points will one card earn <strong>every year?</strong> Count everyday purchases. Leave out welcome bonuses, one-time offers and your current balance.</p>
      <p class="year-example">$1,000/month × 2 points per dollar × 12 = <strong>24,000 points.</strong></p>
      <h3>Find a fare worth repeating.</h3>
      <p><a href="https://www.southwest.com/">Southwest</a>, <a href="https://www.jetblue.com/">JetBlue</a> and <a href="https://www.alaskaair.com/">Alaska Airlines</a> can offer good value. Check who flies your route, then compare the miles, fees and cash price for your dates.</p>
      <h3>Keep your points flexible.</h3>
      <p>If your dates allow, watch for a transfer bonus to a program that can book those seats. A 25% bonus turns 8,000 card points into 10,000 miles at a 1:1 base rate.</p>
      <p>Plan at the regular rate. Your card may not transfer to all three airlines. Confirm the partner, offer terms and seats before you transfer. Transfers are usually final, and a good fare can disappear while you wait.</p>
    </div>
    <div class="year-card">
      <h3>How far will those points go?</h3>
      <form hidden data-earn-form aria-label="Annual flexible points" novalidate>
        ${cardFields(1)}${cardFields(2)}
        <div class="year-options">
          <button type="button" data-mode>Estimate from spending</button>
          <button type="button" data-second aria-expanded="false">Add a second card</button>
        </div>
        <p class="fine" data-rate-help hidden>Use your usual eligible spending and average earn rate. Count each purchase once.</p>
        <p class="fine" data-pool-help hidden>Only combine points you can pool in the same transferable program. Otherwise, run each card separately.</p>
      </form>
      <div class="year-results" aria-live="polite" aria-atomic="true">${results(sample.points, sample.miles, sample.goal, sample.bonus)}</div>
      <div data-year-edit hidden>
        <details><summary>Change the trip goal, fare or bonus</summary>
          <div class="fields">
            ${numberField('goal', 'Round trips per year', sample.goal, {min:1,max:365})}
            ${numberField('bonus', 'Example bonus (%)', sample.bonus, {step:.01,max:1000})}
          </div>
          ${numberField('miles', 'Round-trip miles for everyone', sample.miles, {min:1})}
        </details>
      </div>
      <p class="fine">Airfare only. Assumes 1:1 transfers in 1,000-point steps. The bonus is hypothetical. <a href="/planner/">Check cash and time off</a>.</p>
    </div>
  </div>
</section>`

export function setupAnnual(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-earn-form]')!
  const edit = root.querySelector<HTMLElement>('[data-year-edit]')!
  const mode = form.querySelector<HTMLButtonElement>('[data-mode]')!
  const second = form.querySelector<HTMLButtonElement>('[data-second]')!
  const output = root.querySelector<HTMLElement>('.year-results')!
  let fromSpend = false
  let pair = false
  form.hidden = edit.hidden = false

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
    if (one === null || two === null || goal === null || miles === null || bonus === null) {
      output.textContent = 'Check the highlighted fields and fill in any blanks. Use at least one trip and one mile per fare.'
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
