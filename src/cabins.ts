import { centsPerPoint, validInt, vacationYield } from './math.ts'
import { cash, cpp, esc, money, num, numberField, numeric } from './ui.ts'

// Cash figures are integer cents. Cash per weekend includes the award fee once.
export const boston = {
  miles: 30000, economy: 10000, first: 30000,
  economyFare: 11120, firstFare: 61120, fee: 1120,
  cost: 40000, budget: 120000, weekends: 3
}

export function cabinTrips(miles: number, cost: number, weekends: number, budget: number, cashPerTrip: number) {
  const flights = vacationYield(miles, 0, cost)
  if (!flights || ![weekends, budget, cashPerTrip].every(n => validInt(n))) return null
  const affordable = cashPerTrip ? Math.floor(budget / cashPerTrip) : Infinity
  const trips = Math.min(flights.whole, affordable, weekends)
  return { flights: flights.whole, trips, left: miles - trips * cost, spent: trips * cashPerTrip }
}

const plural = (n: number, unit: string) => `${num(n)} ${unit}${n === 1 ? '' : 's'}`
const plane = '<svg viewBox="0 0 32 30" aria-hidden="true"><path fill="currentColor" d="M30 14q4 2 0 4l-10 1-8 10H9l4-10-8-1-3 4H0l1-6-1-6h2l3 4 8-1-4-11h3l8 11z"/></svg>'

export function ticketStrip(n: number, limit = 3) {
  return `<span class="stubs" aria-hidden="true">${Array.from({length: Math.min(limit, n)}, () =>
    `<span class="stub">${plane}</span>`).join('')}${n > limit ? '+' : ''}</span>`
}

type Inputs = { [K in keyof typeof boston]: number | null }

export function cabinBoard(values: Inputs, demo: boolean) {
  const { miles, economy, first, economyFare, firstFare, fee, budget, cost, weekends } = values
  if (miles === null || !economy || !first || budget === null || cost === null || weekends === null) {
    return '<p class="board-error">Enter your balance, both round-trip mileage prices and your weekend limits. Each ticket needs at least one mile.</p>'
  }
  const coach = cabinTrips(miles, economy, weekends, budget, cost)!
  const premium = cabinTrips(miles, first, weekends, budget, cost)!
  const gap = coach.trips - premium.trips
  const showValue = fee !== null && firstFare !== null && economyFare !== null
  const row = (name: string, price: number, fare: number | null, result: typeof coach) =>
    `<tr><th scope="row">${name}</th><td>${num(price)}<span> miles</span></td>${showValue ? `<td>${cpp(centsPerPoint(fare, fee, price))}<span> per mile</span></td>` : ''}
      <td><div class="ticket-line">${result.trips <= 9 ? ticketStrip(result.trips) : ''}<strong>${plural(result.trips, 'trip')}</strong></div></td></tr>`
  const limit = Math.min(weekends, cost ? Math.floor(budget / cost) : Infinity)
  let verdict = 'Neither ticket fits yet.'
  let why = limit === 0 ? 'Check your available weekends and cash per trip.' : 'Both tickets cost more miles than you have.'
  if (gap) {
    const winner = gap > 0 ? 'Economy' : 'First class'
    verdict = `${winner} buys ${plural(Math.abs(gap), 'more trip')}.`
    why = `${num(miles)} miles cover ${plural(coach.flights, 'economy ticket')} or ${plural(premium.flights, 'first-class ticket')}.${limit < Math.max(coach.flights, premium.flights) ? ' Your cash and time allow '+plural(limit,'trip')+'.' : ''}`
  } else if (coach.trips) {
    verdict = `${plural(coach.trips, 'trip')} either way.`
    why = demo ? 'You have one free weekend. Take the better seat if you like, or keep 20,000 miles for later.'
      : `Economy leaves ${num(coach.left)} miles. First class leaves ${num(premium.left)}. Weigh the comfort against the miles you’d keep.`
  }
  if (demo && gap === 1) {
    why = 'Two economy trips use 20,000 miles. You keep 10,000 miles for another weekend.'
  }
  if (demo && gap === 2) {
    verdict = 'The upgrade costs 20,000 extra miles.'
    why = 'That’s enough to fly to Boston and back twice more.'
  }
  return `<table class="flight-table">
      <caption>${num(miles)} miles ${demo ? '· Columbus to Boston and back' : '· Same route, round trip'}</caption>
      <thead><tr><th scope="col">Cabin</th><th scope="col">Round trip</th>${showValue ? '<th scope="col">Value</th>' : ''}<th scope="col">Weekends away</th></tr></thead>
      <tbody>${row('First class', first, firstFare, premium)}${row('Economy', economy, economyFare, coach)}</tbody>
    </table>
    <div class="takeaway"><strong>${esc(verdict)}</strong> ${esc(why)}</div>`
}

export const bostonMath = `<details class="fare-math"><summary>Where do 2¢ and 1¢ come from?</summary>
  <p>Take the cash ticket price, subtract the $11.20 award fee and divide by the miles you spend.</p>
  <p><b>First class</b> · ($611.20 − $11.20) ÷ 30,000 = <b>2¢ per mile</b><br>
  <b>Economy</b> · ($111.20 − $11.20) ÷ 10,000 = <b>1¢ per mile</b></p>
  <p>You get twice the quoted value per mile in first class. But would you actually pay $611.20? If you’d buy economy, that sticker price overstates what you save.</p>
  <p>Assume repeat seats on separate weekends at these example prices and $400 per weekend including the fee. Three trips need $1,200 and three free weekends. One trip needs $400 and one weekend.</p>
</details>`

export function cabinDemo(root: HTMLElement) {
  const options = root.querySelectorAll<HTMLButtonElement>('[data-weekends]')
  root.querySelector<HTMLElement>('[data-time]')!.hidden = false
  options.forEach(button => button.addEventListener('click', () => {
    options.forEach(option => option.setAttribute('aria-pressed', String(button === option)))
    root.querySelector('[data-board]')!.innerHTML = cabinBoard({...boston, weekends: Number(button.dataset.weekends)}, true)
  }))
}

export function cabinCalculator(root: HTMLElement) {
  const dollars = {step: .01}
  root.innerHTML = `<form aria-label="Same route calculator" class="panel cabin-inputs">
    <div class="toolbar"><h2>Round-trip miles</h2><button type="button" data-cabin-reset>Reset example</button></div>
    <div class="basic-prices">
      ${numberField('miles', 'Miles you have', boston.miles)}
      ${numberField('first', 'First class', boston.first, {min: 1})}
      ${numberField('economy', 'Economy', boston.economy, {min: 1})}
    </div>
    <p class="fine">Example for one traveler, CMH ⇄ BOS. Use your whole group’s miles in one program.</p>
    <details><summary>Limit trips by time or cash</summary><div class="basic-prices">
      ${numberField('weekends','Weekends available',null,{max: 52,placeholder:'No limit'})}
      ${numberField('budget','Total cash available ($)',null,{...dollars,placeholder:'No limit'})}
      ${numberField('cost','Cash per trip including fees ($)',null,{...dollars,placeholder:'Same for both cabins'})}
    </div></details>
    <div data-board class="fare-board" aria-live="polite" aria-atomic="true"></div>
    <details><summary>Compare cents per mile</summary>
      <p class="fine">Optional. Use the cash price of each ticket on the same dates and the fee you pay with miles.</p>
      <div class="basic-prices">
      ${numberField('firstFare','First class cash price ($)',null,dollars)}
      ${numberField('economyFare','Economy cash price ($)',null,dollars)}
      ${numberField('fee','Award fee for either cabin ($)',11.2,dollars)}
      </div><p class="fine">Value per mile = (cash price − fee) ÷ miles. Enter both fares and the fee to see the values above.</p>
    </details>
    <p class="fine" data-limits></p>
  </form>`
  const form = root.querySelector('form')!
  const result = root.querySelector('[data-board]')!
  const limits = root.querySelector('[data-limits]')!
  function render() {
    const n = (name: string) => numeric(form, name)
    const weekend = n('weekends')
    const budget = cash(form,'budget')
    const cost = cash(form,'cost')
    limits.textContent = ''
    if (form.querySelector('input:invalid')) {
      result.innerHTML = '<p class="board-error">Check the highlighted fields. Use whole miles, positive ticket prices and up to 52 weekends.</p>'
      return
    }
    if ((cost === null) !== (budget === null)) {
      result.innerHTML = '<p class="board-error">Enter both cash amounts to limit trips by cost, or leave both blank.</p>'
      return
    }
    result.innerHTML = cabinBoard({
      miles: n('miles'), first: n('first'), economy: n('economy'),
      fee: cash(form,'fee'), firstFare: cash(form,'firstFare'), economyFare: cash(form,'economyFare'),
      weekends: weekend ?? Number.MAX_SAFE_INTEGER, budget: budget ?? 0, cost: cost ?? 0
    }, false)
    limits.textContent = `${weekend === null ? 'No time limit applied.' : plural(weekend, 'weekend') + ' available.'} ${budget === null ? 'No cash limit applied.' : money(budget)+' available at '+money(cost)+' per trip.'} Assumes repeat availability at the same price.`
  }
  form.addEventListener('input',render)
  form.querySelector('[data-cabin-reset]')!.addEventListener('click', () => {
    form.reset()
    form.querySelectorAll('details').forEach(detail => detail.open = false)
    render()
  })
  form.addEventListener('submit',e => e.preventDefault())
  render()
}
