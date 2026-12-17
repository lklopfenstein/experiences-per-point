import { fitTrips, tripPrice } from './pointBudget.ts'
import { labels, programs, rates, type Partner } from './partners.ts'
import { tiers } from './redemptions.ts'
import { esc, field, num, numberField, numeric, raw, safeLoad, selectField, setLocal, textField } from './ui.ts'

const storageKey = 'epp-points-plan-v1'
const order = tiers.flatMap(t => t.partners).filter(key => key !== 'shop')
const cardTypes: Record<string, string[]> = {
  chase: ['Sapphire Reserve or Reserve for Business', 'Sapphire Preferred or Ink Business Preferred'],
  citi: ['Strata Premier, Strata Elite or Prestige', 'Double Cash, Custom Cash or basic Strata']
}
const points = (n: number) => num(n) + (n === 1 ? ' point' : ' points')
type Row = { destination: string; people: string; fare: string; group: boolean; partner: string; bonus: string }
type Saved = { balance: string; program: string; card: string; trips: Row[] }

function validSave(data: unknown): data is Saved {
  const s = data as Saved
  return !!s && typeof s.balance === 'string' && (s.program === '' || programs.some(p => p.id === s.program))
    && ['', '0', '1'].includes(s.card) && Array.isArray(s.trips) && s.trips.length > 0
    && s.trips.every(t => t && typeof t.group === 'boolean'
      && [t.destination, t.people, t.fare, t.partner, t.bonus].every(v => typeof v === 'string' && v.length <= 180)
      && (!t.partner || Object.hasOwn(labels, t.partner)))
}

export function pointsPlanner(root: HTMLElement) {
  const saved = safeLoad(storageKey, validSave)
  root.innerHTML = `<form class="points-plan" aria-label="Year planner" novalidate>
    <div class="plan-entry">
      <section class="panel">
        <div class="plan-row-head"><h2>Your points</h2><a href="#year-summary">See results ↓</a></div>
        <div class="fields">
          ${numberField('balance', 'Points available this year', null, { placeholder: 'e.g. 100000' })}
          ${selectField('program', 'Flexible points program', saved?.program ?? '',
            [['', 'Choose a program'], ...programs.map(p => [p.id, p.name] as const)])}
        </div>
        <div data-card-type hidden></div>
      </section>
      <div data-stops></div>
      <div class="plan-buttons">
        <button class="button" type="button" data-add>+ Add another trip</button>
        <button type="button" data-save>Save on this device</button>
        <button type="button" data-forget ${saved ? '' : 'hidden'}>Delete save</button>
      </div>
      <p class="feedback" role="status"></p>
    </div>
    <section class="plan-answer" id="year-summary" tabindex="-1" aria-label="Your year in points">
      <p class="eyebrow"><span class="dot"></span>Your year in points</p>
      <div data-answer aria-live="polite" aria-atomic="true"></div>
    </section>
  </form>
  <p class="fine plan-help">Check availability and transfer terms before booking. Taxes and fees are separate.</p>
  <div class="plan-links"><a href="/transfer-partners/">Find transfer partners</a>
    <a href="/#long-game">Estimate yearly points</a>
    <a href="/planner/?mode=advanced">Advanced planner &amp; previous plans</a></div>`
  const form = root.querySelector('form')!
  const stops = root.querySelector<HTMLElement>('[data-stops]')!
  const card = root.querySelector<HTMLElement>('[data-card-type]')!
  const answer = root.querySelector<HTMLElement>('[data-answer]')!
  const feedback = root.querySelector<HTMLElement>('.feedback')!
  const forget = root.querySelector<HTMLButtonElement>('[data-forget]')!
  const rows = () => [...stops.querySelectorAll<HTMLElement>('[data-stop]')]
  const program = () => programs.find(p => p.id === raw(form, 'program'))

  function setProgram() {
    const p = program()
    const choices = p && cardTypes[p.id]
    card.innerHTML = choices ? selectField('card', 'Which card are you transferring from?', '',
      [['', 'Choose your card'], ...choices.map((name, i) => [String(i), name] as const)]) : ''
    card.hidden = true
  }

  function setPartners(row: HTMLElement, selected = '') {
    const p = program()
    const partners = order.filter(k => p?.partners.includes(k))
    const choices: [string, string][] = [['', 'No transfer · use card points']]
    if (selected && !partners.some(k => k === selected)) {
      choices.push([selected, 'Unavailable · ' + labels[selected as Partner]])
    }
    for (const k of partners) choices.push([k, labels[k]])
    row.querySelector('[data-choices]')!.innerHTML = selectField('partner', 'Transfer partner', selected, choices)
    field(row, 'partner').disabled = !p && !selected
  }

  function add(trip?: Row) {
    const row = document.createElement('section')
    row.className = 'panel'
    row.dataset.stop = ''
    row.innerHTML = `<div class="plan-row-head"><h2></h2><button type="button" data-remove>Remove</button></div>
      <div class="stop-fields">
        ${textField('destination', 'Destination', trip?.destination ?? '')}
        ${numberField('people', 'People', 1, { min: 1, max: 100 })}
        <div>${numberField('fare', 'Round-trip points per person', null, { min: 1, placeholder: 'e.g. 6000' })}
          <button type="button" data-group data-whole="${trip?.group ?? false}"></button>
        </div>
      </div>
      <details class="transfer-settings"><summary></summary>
        <div class="transfer-fields"><div data-choices></div>
          ${numberField('bonus', 'Transfer bonus (%)', null, { max: 1000, step: .01, placeholder: '0' })}
        </div>
        <p class="fine" data-rate></p>
      </details>
      <p class="stop-cost"></p>`
    field(row, 'destination').setAttribute('placeholder', 'e.g. Fort Lauderdale')
    if (trip) for (const key of ['people','fare','bonus'] as const) field(row, key).value = trip[key]
    setPartners(row, trip?.partner)
    stops.append(row)
    return row
  }

  function read(row: HTMLElement): Row {
    return {
      destination: raw(row, 'destination'), people: raw(row, 'people'), fare: raw(row, 'fare'),
      group: row.querySelector('[data-group]')!.getAttribute('data-whole') === 'true',
      partner: raw(row, 'partner'), bonus: raw(row, 'bonus')
    }
  }

  function update() {
    const p = program()
    const trips = rows()
    const choice = card.querySelector('select')?.value
    const cardIndex = choice ? Number(choice) : undefined
    let needsCard = false
    let firstIssue = ''
    const costs: number[] = []
    const names: string[] = []
    const missing: string[] = []
    trips.forEach((row, i) => {
      const t = read(row)
      const name = t.destination || 'Trip ' + (i + 1)
      row.querySelector('h2')!.textContent = 'Trip ' + (i + 1)
      row.setAttribute('aria-label', 'Trip ' + (i + 1))
      const remove = row.querySelector<HTMLButtonElement>('[data-remove]')!
      remove.hidden = trips.length === 1 && !t.destination && !t.fare && !t.partner
      remove.setAttribute('aria-label', 'Remove ' + name)
      const people = numeric(row, 'people')
      const fare = numeric(row, 'fare')
      const partner = t.partner as Partner | ''
      const available = partner && p && p.partners.includes(partner)
      const options = available && p ? rates(p, partner) : []
      const rate = options.length === 1 ? options[0] : options[cardIndex ?? -1]
      if (options.length > 1) needsCard = true
      const bonusInput = field(row, 'bonus')
      bonusInput.closest('label')!.hidden = !options.length
      const bonus = !bonusInput.validity.valid ? null : t.bonus ? numeric(row, 'bonus') : 0
      const priceLabel = partner ? 'partner points' : 'points'
      field(row, 'fare').closest('label')!.querySelector('span')!.textContent =
        'Round-trip ' + priceLabel + (t.group ? ' for everyone' : ' per person')
      const toggle = row.querySelector<HTMLButtonElement>('[data-group]')!
      toggle.textContent = t.group ? 'Use price per person' : 'Use group total'
      row.querySelector('summary')!.textContent = partner
        ? labels[partner] + (bonus ? ' · ' + num(bonus) + '% bonus' : '') + ' · Edit transfer'
        : 'Transfer partner or bonus'
      let issue = ''
      if (partner && !available) issue = 'Choose a partner available with your points program.'
      else if (partner && !options.length) issue = 'Rate unavailable. Check your account, choose “No transfer” and enter the quoted card points.'
      else if (partner && !rate) issue = 'Choose your card above to get the right transfer rate.'
      else if (bonus === null) issue = 'Enter a valid bonus percentage or leave it blank.'
      const hint = !p ? 'Choose your flexible points program above to see its partners.'
        : !partner ? 'Choose the program where you found the fare. Enter the price in that partner’s points.'
        : rate ? `${num(rate[0])} card points get ${num(rate[1])} partner points before any bonus. We round up to the next ${num(rate[0])} if needed. ${p.id === 'bilt' ? 'We assume a 2,000-point minimum for Blue members. ' : ''}Check your account for minimums and offers.` : ''
      row.querySelector('[data-rate]')!.textContent = hint
      const price = tripPrice({ people: people ?? 0, points: fare ?? 0, group: t.group, partner,
        bonusBps: Math.round((bonus ?? 0) * 100) }, p, cardIndex)
      if (!people) issue ||= 'Enter how many people are going.'
      if (!fare && (t.fare || !field(row, 'fare').validity.valid)) issue ||= 'Enter a whole number of points above zero.'
      const line = row.querySelector<HTMLElement>('.stop-cost')!
      if (issue || !price) {
        missing.push(name)
        firstIssue ||= issue
        line.textContent = issue || (t.destination || partner ? 'Enter the round-trip price.' : '')
        return
      }
      line.textContent = `${num(price.cost)} card points for ${people === 1 ? 'one traveler' : people + ' people'}`
        + (bonus ? ` · Bonus saves ${points(price.saved)}` : '')
        + (price.leftover ? ` · ${points(price.leftover)} left with the partner` : '')
      names.push(name)
      costs.push(price.cost)
    })
    card.hidden = !needsCard
    const balance = numeric(form, 'balance')
    if (balance === null || !costs.length) {
      const prompt = balance === null ? 'Enter your balance to see which trips fit.' : firstIssue || 'Add a round-trip price to see what’s left.'
      answer.innerHTML = `<h2>${balance === null ? 'How many points do you have?' : points(balance) + ' available'}</h2>
        <p>${esc(prompt)}</p>`
      return
    }
    const plan = fitTrips(balance, costs)!
    const count = plan.included.size
    const tripsLabel = (n: number) => n + (n === 1 ? ' trip' : ' trips')
    const title = missing.length ? `${tripsLabel(count)} ${count === 1 ? 'fits' : 'fit'} so far`
      : !count ? 'You need more points'
      : plan.short ? `${count} of ${tripsLabel(costs.length)} fit`
      : count === 1 ? 'This trip fits' : count === 2 ? 'Both trips fit' : `All ${tripsLabel(count)} fit`
    answer.innerHTML = `<h2>${title}</h2>
      <p><strong>${points(plan.left)} left</strong> out of ${num(balance)}</p>
      ${plan.short && count ? '<p>To fit the most trips, start with the lowest points costs.</p>' : ''}
      <ul>${costs.map((cost,i) => `<li><span>${esc(names[i])}${plan.included.has(i) ? '' : '<small>Outside this plan</small>'}</span><b>${num(cost)} pts</b></li>`).join('')}</ul>
      ${plan.short ? `<p>For ${costs.length === 1 ? 'this trip' : 'all these trips'}, you need <strong>${points(plan.short)} more</strong> (${num(plan.total)} total).</p>`
        : `<p>Trip total · ${points(plan.total)}</p>`}
      ${missing.length ? `<p>Still to price · ${esc(missing.join(', '))}</p>` : ''}`
  }

  setProgram()
  if (saved) {
    field(form, 'balance').value = saved.balance
    if (card.querySelector('select')) field(card,'card').value = saved.card
    saved.trips.forEach(add)
    feedback.textContent = 'Loaded your saved plan.'
  } else add()
  update()
  form.addEventListener('submit', event => event.preventDefault())
  form.addEventListener('input', event => {
    const target = event.target as HTMLInputElement | HTMLSelectElement
    if (target.name === 'program') {
      setProgram()
      for (const row of rows()) {
        const selected = raw(row,'partner')
        setPartners(row, selected)
        field(row,'bonus').value = ''
        if (selected) row.querySelector('details')!.open = true
      }
    }
    if (target.name === 'partner') field(target.closest('[data-stop]')!, 'bonus').value = ''
    feedback.textContent = ''
    update()
  })
  form.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest('button')
    if (!button) return
    const row = button.closest<HTMLElement>('[data-stop]')
    feedback.textContent = ''
    if (button.matches('[data-add]')) {
      field(add(), 'destination').focus()
    } else if (button.matches('[data-remove]') && row) {
      const next = row.nextElementSibling ?? row.previousElementSibling
      row.remove()
      field(next ?? add(), 'destination').focus()
    } else if (button.matches('[data-group]')) {
      button.setAttribute('data-whole', String(button.getAttribute('data-whole') !== 'true'))
    } else if (button.matches('[data-save]')) {
      const data: Saved = { balance: raw(form,'balance'), program: raw(form,'program'),
        card: card.querySelector('select')?.value ?? '', trips: rows().map(read) }
      if (!form.checkValidity()) feedback.textContent = 'Check the highlighted numbers before saving.'
      else if (setLocal(storageKey, data)) {
        feedback.textContent = 'Saved on this device.'
        forget.hidden = false
      } else feedback.textContent = 'Browser storage is unavailable.'
    } else if (button === forget) {
      if (setLocal(storageKey)) {
        forget.hidden = true
        feedback.textContent = 'Saved copy deleted. Your entries are still here until you reload.'
        root.querySelector<HTMLButtonElement>('[data-save]')!.focus()
      } else feedback.textContent = 'Browser storage is unavailable.'
    }
    update()
  })
}
