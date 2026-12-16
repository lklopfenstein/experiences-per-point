import { centsPerPoint, density } from './math.ts'
import { bindRatings, ratingField, tripRating, type Perspective } from './ratings.ts'
import { bindLive, cash, cpp, esc, field, num, numberField, numeric, raw, textField } from './ui.ts'

const examples = [
  { name: 'Iceland', me: 99, partner: 22, fare: 750 },
  { name: 'Lisbon', me: 65, partner: 90, fare: 5000 }
]
const views = { me: 'Me', partner: 'My partner', both: 'Together' }

export function quickCompare(root: HTMLElement) {
  let view: Perspective = 'me'
  root.innerHTML = `<form aria-label="Quick comparison">
    <section class="verdict dark" id="quick-result" tabindex="-1">
      <div class="who"><h2>Who’s choosing?</h2><div class="segments" role="group" aria-label="Whose ratings to use">
      ${Object.entries(views).map(([v, title]) => `<button type="button" data-view="${v}">${title}</button>`).join('')}</div></div>
      <div data-verdict aria-live="polite" aria-atomic="true"></div>
    </section>
    <div class="toolbar"><p data-status>Illustrative fares and ratings. CPP means cents per point. Try switching travelers.</p>
    <button type="button" data-own>Use my own trips</button></div>
    <div class="compare-grid">${examples.map((t, i) => `<section class="panel" aria-label="Option ${i + 1}">
      <div class="fields">${textField('trip'+i, 'Trip '+(i+1), t.name)}${numberField('miles'+i, 'Total miles', 50000, {min: 1})}</div>
      <div data-vote="me">${ratingField('me'+i, 'Your rating', t.me)}</div>
      <div data-vote="partner">${ratingField('partner'+i, 'Partner’s rating', t.partner)}</div>
    </section>`).join('')}</div>
    <a class="text-link jump-result" href="#quick-result">See my result ↑</a>
    <details class="fare-options"><summary>Optional · Compare sticker prices</summary>
      <p class="fine">Cents per point (CPP) compares cash value per mile. Use the price for the same flights and cabin, less award fees. The example assumes zero fees.</p>
      <div class="fields">${examples.map((t, i) => numberField('fare'+i, 'Trip '+(i+1)+' fare minus fees ($)', t.fare, {min: -100000000, step: .01})).join('')}</div>
    </details>
    <details><summary>How precise do my ratings need to be?</summary>
      <p data-threshold></p>
      <p>Use the same scale each time. A rating of 80 doesn’t prove you’ll get twice the joy of a 40. Try moving a rating up or down and see whether your choice changes.</p>
    </details>
    <p class="fine">Use round-trip totals for the same travelers and mileage program. Assume both trips fit your budget and time. The score per 10,000 miles is your rating × 10,000 ÷ miles. For transfers, unequal costs or different dates, use the detailed tools.</p>
  </form>`

  const verdict = root.querySelector<HTMLElement>('[data-verdict]')!
  const own = root.querySelector<HTMLButtonElement>('[data-own]')!
  let personal = false
  own.addEventListener('click', () => {
    personal = !personal
    view = 'me'
    root.querySelector('form')!.reset()
    root.querySelectorAll<HTMLInputElement>('input').forEach(input => {
      if (personal) input.value = ''
      if (input.closest('[data-rating]')) input.dispatchEvent(new Event('input', {bubbles: true}))
    })
    own.textContent = personal ? 'Restore example' : 'Use my own trips'
    root.querySelector('[data-status]')!.textContent = personal
      ? 'Tap one feeling for each trip. Add miles to see value per point.'
      : 'Illustrative fares and ratings. CPP means cents per point. Try switching travelers.'
    render()
    if (personal) field(root, 'trip0').focus()
  })
  root.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(button => {
    button.addEventListener('click', () => {
      view = button.dataset.view as Perspective
      render()
    })
  })

  function render() {
    root.querySelectorAll<HTMLElement>('[data-view]').forEach(button =>
      button.setAttribute('aria-pressed', String(view === button.dataset.view)))
    root.querySelectorAll<HTMLElement>('[data-vote]').forEach(group =>
      group.hidden = view !== 'both' && view !== group.dataset.vote)
    const trips = examples.map((_, i) => {
      const me = numeric(root, 'me'+i)
      const partner = numeric(root, 'partner'+i)
      const rating = tripRating(me, partner, view)
      const miles = numeric(root, 'miles'+i) ?? 0
      const net = cash(root, 'fare'+i)
      const price = net === null ? null : centsPerPoint(Math.max(0, net), Math.max(0, -net), miles)
      return {miles, name: esc(raw(root, 'trip'+i) || 'Trip '+(i+1)), rating, price, me, partner,
        epp: density(rating, miles, 10000)}
    })
    const [a,b] = trips
    const threshold = b.rating !== null && a.miles && b.miles ? Math.floor(b.rating * a.miles / b.miles) + 1 : null
    root.querySelector('[data-threshold]')!.innerHTML = !threshold ? 'Add both mileage totals and a rating for the second trip to see the tipping point.'
      : threshold > 100 ? `Even 100/100 for ${a.name} can’t beat ${b.name} per mile at these costs.`
      : `At these costs, ${a.name} needs at least <strong>${threshold}/100</strong> to beat ${b.name} per mile.${view === 'both' ? ' Both travelers need at least that rating.' : ''}`
    const lead = view === 'me' ? 'Your pick' : view === 'partner' ? 'Your partner’s pick' : 'Shared pick'
    const complete = a.rating !== null && b.rating !== null
    const winner = (a.rating ?? 0) > (b.rating ?? 0) ? a : b
    const title = !complete ? 'Rate both trips to see your pick.'
      : !winner.rating ? 'Skip both trips.' : a.rating === b.rating ? 'Both trips rate equally.'
      : `${lead} · <em>${winner.name}</em>`
    const costs = a.price !== null && b.price !== null
    const byPrice = !costs ? '' : a.price === b.price ? 'CPP ties.' :
      `CPP favors ${a.price! > b.price! ? a.name : b.name}.`
    const byValue = a.epp === null || b.epp === null ? 'Add ratings and positive miles for both trips to compare value.'
      : a.epp === b.epp ? 'Same rating per mile.' :
        `${a.epp > b.epp ? a.name : b.name} gives more experience per mile.`
    verdict.innerHTML = `<h3>${title}</h3><p>${byPrice} ${byValue}</p>
      <div class="scores">${trips.map(t => `<div>
        <div class="score-head"><strong>${t.name}</strong><span>${num(t.rating)}/100</span></div>
        <progress aria-label="${t.name} rating" max="100" value="${t.rating ?? 0}"></progress>
        <div class="fine">${view === 'both' ? `You ${num(t.me)} · Partner ${num(t.partner)}<br>` : ''}${num(t.epp)} per 10k miles${t.price === null ? '' : ' · '+cpp(t.price)+' CPP'}</div></div>`).join('')}</div>
      ${view === 'both' ? '<p class="fine shared">Each trip gets the lower rating. A dream trip for one person can still be a tough sell for the other.</p>' : ''}`
  }
  bindRatings(root)
  bindLive(root, render)
}
