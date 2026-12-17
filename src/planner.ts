import { bindRatings, ratingField } from './ratings.ts'
import { sharedRating, goals, MAX_TRIPS, objective, optimize, validateBudget, type Budget, type Goal, type Plan, type Trip } from './optimizer.ts'
import { portfolioDemo, weekendDemo } from './sample.ts'
import { cash, checkbox, checked, esc, field, metric, money, notice, num, numberField, numeric, raw, safeLoad, selectField, setLocal, textField } from './ui.ts'

type Scenario = { budget: Budget; trips: Trip[]; force: string }
type Export = { version: 1; scenario: Scenario }
const key = 'epp-planner-v1'
const allowScore = { max: 100 }
const dollars = { step: .01 }
const asDollars = (cents: number | null) => cents === null ? null : cents / 100
const record = (o: unknown): o is Record<string, unknown> => Boolean(o && typeof o === 'object' && !Array.isArray(o))
const numbers = (o: Record<string, unknown>, keys: string[]) => keys.every(k => typeof o[k] === 'number' && Number.isFinite(o[k]))
const strings = (o: Record<string, unknown>, keys: string[]) => keys.every(k => typeof o[k] === 'string' && o[k].length <= 180)

export function validExport(value: unknown): value is Export {
  if (!record(value) || value.version !== 1 || !record(value.scenario)) return false
  const { force, budget, trips } = value.scenario
  if (typeof force !== 'string' || !record(budget) || !Array.isArray(trips) || trips.length > MAX_TRIPS) return false
  if (!Array.isArray(budget.currencies) || budget.currencies.length > 8 || !budget.currencies.every(c => record(c)
    && strings(c, ['name']) && numbers(c, ['balance', 'reserve']))) return false
  if (!numbers(budget, ['cash', 'cashReserve', 'pto', 'minScore', 'minDays', 'minComfort', 'comfortWeight', 'maxRepeats', 'maxLayovers'])
    || !strings(budget, ['goal', 'origin', 'windowStart', 'windowEnd']) || typeof budget.accessibleOnly !== 'boolean'
    || typeof budget.scenario !== 'boolean' || validateBudget(budget as unknown as Budget)) return false
  if (new Set(trips.map(t => t?.id)).size !== trips.length) return false
  const names = new Set(budget.currencies.map(c => c.name))
  return trips.every(t => record(t) && strings(t, ['id', 'title', 'destination', 'start', 'end', 'origin', 'group'])
    && typeof t.id === 'string' && /^[\w-]{1,60}$/.test(t.id) && numbers(t, ['days', 'pto', 'score', 'comfort', 'novelty', 'layovers'])
    && (t.partnerScore == null || (typeof t.partnerScore === 'number' && Number.isInteger(t.partnerScore) && t.partnerScore >= 0 && t.partnerScore <= 100))
    && (t.cash === null || numbers(t, ['cash'])) && (t.seats === null || numbers(t, ['seats']))
    && ['entered', 'estimate', 'unavailable'].includes(String(t.availability)) && typeof t.accessible === 'boolean'
    && Array.isArray(t.travelers) && t.travelers.length <= 100 && t.travelers.every(p => typeof p === 'string' && p.length <= 180)
    && record(t.points) && Object.entries(t.points).every(([name, n]) => names.has(name) && typeof n === 'number' && Number.isFinite(n)))
}

const find = (trips: Trip[], id: string) => trips.find(t => t.id === id)

function ledger(budget: Budget, plan: Plan) {
  const lines = [
    ...budget.currencies.map((currency, i) => [currency.name, num(plan.points[i], 0), num(currency.balance - plan.points[i], 0), num(currency.reserve, 0)]),
    ['Cash (USD)', money(plan.cash), money(budget.cash - plan.cash), money(budget.cashReserve)],
    ['PTO days', num(plan.pto), num(budget.pto - plan.pto), '—']
  ]
  return `<table class="ledger"><thead><tr><th scope="col">Resource</th><th scope="col">Used</th><th scope="col">Left</th><th scope="col">Reserved</th></tr></thead><tbody>
  ${lines.map(([label, used, left, reserve]) => `<tr><th scope="row">${esc(label)}</th><td>${used}</td><td>${left}</td><td>${reserve}</td></tr>`).join('')}
  </tbody></table>`
}

function planSummary(plan: Plan, scenario: Scenario, dates = true) {
  const { budget, trips } = scenario
  const selected = plan.ids.map(id => find(trips, id)!).sort((a, b) => a.start.localeCompare(b.start))
  return `<dl class="metrics planner-metrics">
  ${metric('Trips', num(plan.ids.length, 0))}${metric('Utility score', num(plan.utility))}
  ${metric('Destination days', num(plan.days, 0))}${metric('Person-days', num(plan.personDays, 0))}
  ${budget.goal === 'novelty' ? metric('Novelty score', num(plan.novelty)) : ''}
  </dl>${ledger(budget, plan)}
  ${selected.length ? `<ol class="timeline">${selected.map(t => `<li><strong>${esc(t.title)}</strong>${dates ? `<span>${esc(t.start)} → ${esc(t.end)} · ${t.days} days</span>` : ''}</li>`).join('')}</ol>`
    : '<p class="fine">This plan uses no resources.</p>'}`
}

export function planner(root: HTMLElement) {
  bindRatings(root)
  const stored = safeLoad(key, validExport)
  let state = stored?.scenario ?? weekendDemo()

  function say(message: string) {
    root.querySelector<HTMLElement>('.feedback')!.textContent = message
  }

  function read(): Scenario {
    const b = state.budget
    const n = (name: string) => numeric(root, name) ?? NaN
    const s = (name: string) => raw(root, name)
    const currencies = b.currencies.map((_, i) => ({
      name: s(`c${i}name`), balance: n(`c${i}balance`), reserve: n(`c${i}reserve`)
    }))
    const trips = state.trips.map((trip, i): Trip => {
      const p = `t${i}`
      const seats = s(p + 'seats') ? n(p + 'seats') : null
      return {
        id: trip.id, title: s(p + 'title'), destination: s(p + 'destination'),
        travelers: s(p + 'travelers').split(',').map(t => t.trim()).filter(Boolean),
        start: s(p + 'start'), end: s(p + 'end'), days: n(p + 'days'), pto: n(p + 'pto'),
        cash: cash(root, p + 'cash'),
        points: Object.fromEntries(currencies.map((c, index) => [c.name, n(p + 'cost' + index)])),
        score: n(p + 'score'),
        partnerScore: s(p + 'partnerScore') || !field(root, p + 'partnerScore').validity.valid ? n(p + 'partnerScore') : null,
        comfort: n(p + 'comfort'), novelty: n(p + 'novelty'), seats,
        availability: s(p + 'availability') as Trip['availability'],
        accessible: checked(root, p + 'accessible'), origin: s(p + 'origin'), layovers: n(p + 'layovers'), group: s(p + 'group')
      }
    })
    return { budget: {
      currencies, cash: cash(root, 'cash') ?? NaN, cashReserve: cash(root, 'reserve') ?? NaN, pto: n('pto'),
      goal: s('goal') as Goal, minScore: n('minScore'), minDays: n('minDays'), minComfort: n('minComfort'),
      comfortWeight: n('comfortWeight'), maxRepeats: n('maxRepeats'), maxLayovers: n('maxLayovers'),
      accessibleOnly: checked(root, 'accessibleOnly'), origin: s('origin'), windowStart: s('windowStart'),
      windowEnd: s('windowEnd'), scenario: checked(root, 'scenario')
    }, trips, force: s('force') }
  }

  function renderResult(scenario: Scenario) {
    const result = root.querySelector<HTMLElement>('#plan-results')!
    const summary = root.querySelector<HTMLElement>('[data-plan-now]')!
    const { trips, budget, force } = scenario
    try {
      const { best, forced, excluded, alternatives, feasibleCount } = optimize(trips, budget, force)
      const forcedTrip = find(trips, force)
      const planTitle = best.ids.length ? 'Best feasible plan' : 'No trips selected'
      const bestGoal = objective(best, budget.goal)
      summary.innerHTML = `<strong>${best.ids.length} ${best.ids.length === 1 ? 'trip' : 'trips'} · ${num(best.days)} destination days</strong>
        <span>${money(best.cash)} spent · ${num(best.pto)} PTO days · ${num(best.utility)} total experience</span>
        ${forced && forcedTrip ? `<span>Require ${esc(forcedTrip.title)} → ${forced.ids.length} ${forced.ids.length === 1 ? 'trip' : 'trips'} · ${num(forced.days)} destination days</span>` : ''}
        <a href="#plan-results">See the full plan ↓</a>`
      const exact = `Exact search · ${num(feasibleCount, 0)} feasible combinations · ${budget.scenario ? 'Scenario mode' : 'User-entered availability'}`
      const bestNote = !best.ids.length ? notice(feasibleCount > 1
        ? 'The empty plan wins under the chosen scores and tie-break. Eligible trips can still be included in a forced plan.'
        : 'No candidate fits the current constraints.') : ''
      const contrast = forced ? `<p class="fine">Difference from the unrestricted best plan</p>
        <dl class="metrics planner-metrics">
        ${metric('Objective loss', num(bestGoal - objective(forced, budget.goal)), goals[budget.goal])}
        ${metric('Utility change', num(forced.utility - best.utility))}
        ${metric('Trip change', num(forced.ids.length - best.ids.length))}
        ${metric('Destination day change', num(forced.days - best.days))}
        ${metric('Person-day change', num(forced.personDays - best.personDays))}</dl>` : ''
      result.innerHTML = `<div class="result-intro"><p class="eyebrow"><span class="dot"></span> ${exact}</p>
      <p class="fine">This plan fits the entered inputs. Check prices, rules, dates and availability before booking.</p></div>
      <div class="compare-grid planner-result">
      <section class="panel result-entry"><h2>${planTitle}</h2><p>Goal · ${goals[budget.goal]} · <strong>${num(bestGoal)}</strong></p>
      ${bestNote}${planSummary(best, scenario)}</section>
      <section class="panel result-entry" id="forced"><h2>${forcedTrip ? `If you require ${esc(forcedTrip.title || 'this trip')}` : 'Forced-trip comparison'}</h2>
      ${forcedTrip ? forced ? contrast + planSummary(forced, scenario, false)
        : notice('Infeasible under the current inputs. ' + (excluded.get(force) ?? 'Review this trip’s resources and constraints.'))
        : notice('Pick a candidate in the planning controls and calculate to see the best plan that includes it.')}</section></div>
      ${alternatives.length ? `<div class="panel alternatives"><h2>Pareto alternatives</h2><p>Each of these plans retains a cash, PTO, points or utility tradeoff. No feasible plan improves one of those criteria without giving up another.</p>
      ${alternatives.map((plan, i) => `<details><summary>Alternative ${i + 1} · ${plan.ids.length} ${plan.ids.length === 1 ? 'trip' : 'trips'} · ${num(plan.utility)} utility · ${money(plan.cash)}</summary>${planSummary(plan, scenario, false)}</details>`).join('')}</div>` : ''}
      ${excluded.size ? `<section class="panel alternatives"><h2>Why candidates were left out</h2><ul class="exclusions">${trips.filter(t => excluded.has(t.id)).map(t =>
        `<li><strong>${esc(t.title || 'Untitled trip')}</strong><span>${esc(excluded.get(t.id))}</span></li>`).join('')}</ul></section>` : ''}`
    } catch (error) {
      summary.textContent = 'Check your inputs to update the plan.'
      result.innerHTML = notice(error instanceof Error ? error.message : 'Check your planner inputs.')
    }
  }

  function openCandidate(index: number) {
    const card = root.querySelector<HTMLDetailsElement>(`[data-trip="${index}"]`)
    if (card) {
      card.open = true
      field(card, `t${index}title`).focus()
    }
  }

  function draw() {
    const { budget: b, trips, force } = state
    root.innerHTML = `<form aria-label="Annual vacation planner" novalidate>
    <div class="toolbar">
    <div><strong>Try changing your miles or days off.</strong>
    <p>Sample trips only. Enter miles and dollars for everyone traveling.</p></div>
    <div class="actions"><button type="button" data-action="weekends">Boston for two</button>
    <button type="button" data-action="demo">Family of four</button>
    <button type="button" data-action="blank">Start a blank plan</button></div>
    </div><p class="feedback" role="status"></p>
    <section class="panel budget-bar"><div>
    <h2>What fits this year?</h2>
    <div class="fields">${numberField('cash', 'Annual cash budget ($)', asDollars(b.cash), dollars)}
    ${b.currencies.map((c,i) => numberField('c'+i+'balance', (c.name || 'Currency '+(i+1)) + ' balance', c.balance)).join('')}
    ${numberField('pto', 'PTO days available', b.pto, { step: .5 })}</div></div>
    <div class="dark live-plan" data-plan-now aria-live="polite"></div></section>
    <div class="planner-inputs">
    <section class="panel"><h2>Fine-tune your plan</h2>
    <p class="fine" data-floor></p>
    <details data-reserves><summary>Currencies and reserves</summary>
    ${numberField('reserve', 'Cash to keep in reserve ($)', asDollars(b.cashReserve), dollars)}
    <h3>Points balances</h3>
    ${b.currencies.map((currency, i) => `<fieldset><legend>Currency ${i + 1}</legend><div class="fields">
      ${textField(`c${i}name`, 'Currency name', currency.name)}
      ${numberField(`c${i}reserve`, 'Reserve', currency.reserve)}</div>
      <button type="button" class="subtle" data-action="remove-currency" data-index="${i}" aria-label="Remove currency ${i + 1}">Remove currency</button></fieldset>`).join('')}
    <button type="button" data-action="add-currency"${b.currencies.length >= 8 ? ' disabled' : ''}>Add points currency</button></details>
    <details class="preferences"><summary>Travel preferences and limits</summary><div class="fields">
    ${numberField('minScore', 'Minimum destination score (0–100)', b.minScore, allowScore)}
    ${numberField('minDays', 'Minimum destination days', b.minDays)}
    ${numberField('minComfort', 'Minimum cabin comfort (0–100)', b.minComfort, allowScore)}
    ${numberField('comfortWeight', 'Cabin weight in utility (%)', b.comfortWeight, allowScore)}
    ${numberField('maxRepeats', 'Trips per destination (0 for no cap)', b.maxRepeats)}
    ${numberField('maxLayovers', 'Maximum layovers per direction', b.maxLayovers)}
    ${textField('origin', 'Allowed airports (comma separated)', b.origin)}
    ${textField('windowStart', 'Earliest travel date', b.windowStart, 'date')}
    ${textField('windowEnd', 'Latest travel date', b.windowEnd, 'date')}
    </div>${checkbox('accessibleOnly', 'Require confirmed accessibility', b.accessibleOnly)}</details>
    </section>
    <section class="panel"><div class="section-bar"><h2>Candidate trips</h2><span class="fine">${trips.length} / ${MAX_TRIPS}</span></div>
    <p class="fine">Open a trip to change its rating or cost. Add a second vote to use the lower rating for that trip.</p>
    <div class="trip-list">${trips.map((t, i) => {
      const p = `t${i}`
      return `<details data-trip="${i}"><summary><span data-trip-title="${i}">${esc(t.title || 'Untitled trip')}</span><span class="fine"><span data-trip-date="${i}">${esc(t.start || 'Dates needed')}</span> · <span data-effective="${i}">${num(sharedRating(t))}</span>/100</span></summary>
      <div class="fields">
      ${textField(p + 'title', 'Trip name', t.title)}${textField(p + 'destination', 'Destination', t.destination)}
      ${textField(p + 'start', 'Start date', t.start, 'date')}${textField(p + 'end', 'End date (inclusive)', t.end, 'date')}
      ${numberField(p + 'days', 'Destination days', t.days)}${numberField(p + 'pto', 'PTO days', t.pto, { step: .5 })}
      ${numberField(p + 'cash', 'Whole-trip cash ($)', asDollars(t.cash), { ...dollars, placeholder: 'Unknown if blank' })}
      ${b.currencies.map((c, j) => numberField(p + 'cost' + j, `${c.name || 'Currency ' + (j + 1)} spent`, Object.hasOwn(t.points, c.name) ? t.points[c.name] : 0)).join('')}
      </div>
      ${ratingField(p + 'score', 'Your rating (0–100)', t.score)}
      <details${!b.scenario ? ' open' : ''}><summary>Check availability</summary><div class="fields">
      ${numberField(p + 'seats', 'Seats available', t.seats, { max: 100, placeholder: 'Unknown if blank' })}
      ${selectField(p + 'availability', 'Availability and rules', t.availability, [['estimate', 'Hypothetical or unknown'], ['entered', 'Seats, lodging and rules checked by me'], ['unavailable', 'Unavailable']])}
      </div></details>
      <details class="extras"><summary>Second rating, travelers and preferences</summary>
      ${numberField(p + 'partnerScore', 'Partner’s rating (optional)', t.partnerScore ?? null, {max: 100, placeholder: 'Solo if blank'})}
      <p class="fine">Use matching aliases to check overlaps. Use the same exclusive group for cash and award versions of one trip.</p>
      <div class="fields">
      ${textField(p + 'travelers', 'Traveler aliases (comma separated)', t.travelers.join(', '))}
      ${numberField(p + 'comfort', 'Cabin comfort (0–100)', t.comfort, allowScore)}
      ${numberField(p + 'novelty', 'Novelty score (0–100)', t.novelty, allowScore)}
      ${textField(p + 'origin', 'Departure airport', t.origin)}
      ${numberField(p + 'layovers', 'Layovers per direction', t.layovers)}
      ${textField(p + 'group', 'Exclusive group (optional)', t.group)}
      </div>${checkbox(p + 'accessible', 'Meets accessibility needs', t.accessible)}</details>
      <button type="button" class="subtle" data-action="remove-trip" data-index="${i}" aria-label="Remove trip · ${esc(t.title || 'untitled trip')}">Remove trip</button></details>`
    }).join('')}</div>
    <button type="button" data-action="add-trip"${trips.length >= MAX_TRIPS ? ' disabled' : ''}>Add candidate trip</button>
    </section></div>
    <div class="panel solve-controls">
      <details><summary data-options>Plan options</summary>
      ${selectField('goal', 'Optimize for', b.goal, Object.entries(goals))}
      ${selectField('force', 'Require this trip in a second plan', force, [['', 'No forced trip'], ...trips.map(t => [t.id, t.title || 'Untitled trip'] as const)])}
      ${checkbox('scenario', 'Scenario mode · include estimates and unknown availability', b.scenario)}</details>
      <button type="submit" class="button">Calculate best plan <span aria-hidden="true">↗</span></button>
      <p class="fine is-dirty" hidden>Inputs changed. Calculate again to update your plan.</p>
    </div></form>
    <div id="plan-results" tabindex="-1" aria-label="Plan results"></div>
    <section class="panel local-plan"><h2>Keep or share your inputs</h2><p>Save to this browser or export a JSON file. Use traveler aliases if you intend to share an export.</p>
    <div class="actions">
    <button type="button" data-action="save">Save plan</button><button type="button" data-action="forget">Clear saved plan</button>
    <button type="button" data-action="export">Export JSON</button>
    <label class="button file-button secondary">Import JSON<input type="file" accept="application/json,.json" aria-label="Import JSON plan"></label>
    </div><p class="save-feedback" role="status"></p></section>`
    updateLabels(state)
    renderResult(state)
  }

  function updateLabels(scenario: Scenario) {
    const {budget, trips} = scenario
    root.querySelector('[data-options]')!.textContent = `Plan options · ${goals[budget.goal]} · ${budget.scenario ? 'Includes estimates' : 'Checked trips only'}`
    root.querySelector('[data-floor]')!.textContent = `Minimum rating ${num(budget.minScore)}/100 · ${money(budget.cashReserve)} cash reserved` +
      budget.currencies.filter(c => c.reserve).map(c => ` · ${num(c.reserve)} ${c.name} reserved`).join('')
    trips.forEach((trip, i) => {
      root.querySelector(`[data-trip-date="${i}"]`)!.textContent = trip.start || 'Dates needed'
      root.querySelector(`[data-effective="${i}"]`)!.textContent = num(sharedRating(trip))
    })
  }

  root.addEventListener('input', event => {
    const input = event.target
    if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement) || !input.closest('form')) return
    const next = read()
    updateLabels(next)
    const instant = next.trips.length <= 10
    root.querySelector<HTMLElement>('.is-dirty')!.hidden = instant
    if (instant) renderResult(next)
    else {
      root.querySelector('[data-plan-now]')!.textContent = 'Calculate again to update this large plan.'
      root.querySelector('#plan-results')!.replaceChildren()
    }
    const currency = /^c(\d+)name$/.exec(input.name)
    if (currency) {
      const index = Number(currency[1])
      const label = input.value.trim() || 'Currency '+(index + 1)
      const setLabel = (name: string, text: string) => {
        field(root, name).closest('label')!.querySelector('span')!.textContent = text
      }
      setLabel('c'+index+'balance', label+' balance')
      next.trips.forEach((_,i) => setLabel('t'+i+'cost'+index, label+' spent'))
    }
    const title = /^t(\d+)title$/.exec(input.name)
    if (title) {
      const i = Number(title[1])
      const label = input.value.trim() || 'Untitled trip'
      root.querySelector<HTMLElement>(`[data-trip-title="${i}"]`)!.textContent = label
      const option = (field(root, 'force') as HTMLSelectElement).options[i + 1]
      option.textContent = label
      root.querySelector(`[data-action="remove-trip"][data-index="${i}"]`)!.setAttribute('aria-label', 'Remove trip · ' + label)
    }
  })
  root.addEventListener('submit', event => {
    event.preventDefault()
    state = read()
    renderResult(state)
    root.querySelector<HTMLElement>('.is-dirty')!.hidden = true
    root.querySelector<HTMLElement>('#plan-results')!.focus()
  })
  root.addEventListener('click', event => {
    const action = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]')
    if (!action) return
    const index = Number(action.dataset.index)
    state = read()
    switch (action.dataset.action) {
      case 'weekends':
        state = weekendDemo()
        draw()
        say('Boston for two. Each weekend uses one day off and $800 for both travelers.')
        break
      case 'demo':
        state = portfolioDemo()
        draw()
        say('Family of four. Try cutting your days off from 25 to 10.')
        break
      case 'blank':
        state = portfolioDemo()
        state.trips = []
        state.force = ''
        state.budget = { ...state.budget, currencies: [{ name: 'Airline miles', balance: 0, reserve: 0 }], cash: 0, pto: 0, scenario: false }
        draw()
        say('Blank plan ready. Add your budgets and trips.')
        field(root, 'cash').focus()
        break
      case 'add-currency':
        if (state.budget.currencies.length >= 8) return
        state.budget.currencies.push({ name: 'Points ' + (state.budget.currencies.length + 1), balance: 0, reserve: 0 })
        draw()
        root.querySelector<HTMLDetailsElement>('[data-reserves]')!.open = true
        field(root, `c${state.budget.currencies.length - 1}name`).focus()
        break
      case 'remove-currency': {
        const name = state.budget.currencies[index].name
        if (state.trips.some(t => Object.hasOwn(t.points, name) && t.points[name] !== 0)) {
          say('Set this currency’s candidate costs to zero before removing it.')
          return
        }
        state.budget.currencies.splice(index, 1)
        state.trips.forEach(t => delete t.points[name])
        draw()
        say('Currency removed.')
        break
      }
      case 'add-trip':
        if (state.trips.length >= MAX_TRIPS) return
        state.trips.push({
          id: 'trip-' + crypto.randomUUID(), title: '', destination: '', travelers: ['A'], start: '', end: '',
          cash: null, days: 1, pto: 0, points: {}, score: 80, comfort: 50, novelty: 50, seats: null,
          availability: 'estimate', accessible: false, origin: '', layovers: 0, group: ''
        })
        draw()
        openCandidate(state.trips.length - 1)
        break
      case 'remove-trip':
        if (state.trips[index].id === state.force) state.force = ''
        state.trips.splice(index, 1)
        draw()
        say('Candidate trip removed.')
        break
      case 'forget':
        root.querySelector<HTMLElement>('.save-feedback')!.textContent = setLocal(key) ? 'Saved plan removed from this browser.' : 'Browser storage is unavailable.'
        break
      case 'save':
      case 'export': {
        const envelope = { version: 1, scenario: state }
        const status = root.querySelector<HTMLElement>('.save-feedback')!
        if (!validExport(envelope)) {
          status.textContent = 'Fill in valid budgets and numeric fields before saving or exporting. Cash and seats can be left unknown.'
          return
        }
        if (action.dataset.action === 'save') {
          status.textContent = setLocal(key, envelope) ? 'Plan saved in this browser.' : 'Browser storage is unavailable.'
          return
        }
        const url = URL.createObjectURL(new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' }))
        const link = document.createElement('a')
        link.href = url
        link.download = 'experiences-per-point-plan.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
        status.textContent = 'Plan exported.'
        break
      }
    }
  })
  root.addEventListener('change', async event => {
    const input = event.target
    if (!(input instanceof HTMLInputElement) || input.type !== 'file' || !input.files?.[0]) return
    try {
      const file = input.files[0]
      if (file.size > 200000) throw new Error('Oversized file')
      const data: unknown = JSON.parse(await file.text())
      if (!validExport(data)) throw new Error('Invalid plan')
      state = data.scenario
      draw()
      say('Plan imported. Review the results and save it here if you want to keep it.')
      root.querySelector<HTMLElement>('#plan-results')!.focus()
    } catch {
      root.querySelector<HTMLElement>('.save-feedback')!.textContent = 'Could not import this file. Choose a valid Experiences Per Point plan export.'
      input.value = ''
    }
  })
  draw()
}
