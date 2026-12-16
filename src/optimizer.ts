import { validInt, type Points } from './math.ts'

export const MAX_TRIPS = 16
export const goals = { utility: 'Personalized utility', count: 'High-quality trip count', days: 'Destination days', novelty: 'Novelty' } as const
export type Goal = keyof typeof goals
export type Currency = { name: string; balance: number; reserve: number }
export type Trip = {
  id: string
  title: string
  destination: string
  travelers: string[]
  start: string
  end: string
  days: number
  pto: number
  cash: number | null
  points: Points
  score: number
  partnerScore?: number | null
  comfort: number
  novelty: number
  seats: number | null
  availability: 'entered' | 'estimate' | 'unavailable'
  accessible: boolean
  origin: string
  layovers: number
  group: string
}
export type Budget = {
  currencies: Currency[]
  cash: number
  cashReserve: number
  pto: number
  goal: Goal
  minScore: number
  minDays: number
  minComfort: number
  comfortWeight: number
  maxRepeats: number
  maxLayovers: number
  accessibleOnly: boolean
  origin: string
  windowStart: string
  windowEnd: string
  scenario: boolean
}
export type Plan = {
  ids: string[]
  utility: number
  novelty: number
  days: number
  personDays: number
  cash: number
  pto: number
  points: number[]
}

export function actualDate(value: string) {
  const date = new Date(value + 'T00:00:00Z')
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(+date) && date.toISOString().slice(0, 10) === value
}

export function objective(plan: Plan, goal: Goal) {
  if (goal === 'count') return plan.ids.length
  return plan[goal]
}

const key = (value: string) => value.trim().toLowerCase()
const currencySet = (budget: Budget) => new Set(budget.currencies.map(c => c.name))
export const sharedRating = (trip: Trip) => Math.min(trip.score, trip.partnerScore ?? trip.score)
const scoreInput = (n: number) => validInt(n) && n <= 100
const halfDays = (n: number) => validInt(n * 2)

export function validateBudget(budget: Budget) {
  const { currencies, cash, cashReserve, pto, goal, minScore, minDays, minComfort, comfortWeight, maxRepeats, maxLayovers, windowStart, windowEnd } = budget
  if (currencies.some(c => !c.name.trim() || !validInt(c.balance) || !validInt(c.reserve) || c.reserve > c.balance)
    || new Set(currencies.map(c => key(c.name))).size !== currencies.length) return 'Use distinct currency names and valid balances. Each reserve must fit its balance.'
  if (!validInt(cash) || !validInt(cashReserve) || cashReserve > cash || !halfDays(pto)) return 'Enter valid cash and PTO budgets. The cash reserve must fit the budget.'
  if (!Object.hasOwn(goals, goal) || ![minScore, minComfort, comfortWeight].every(scoreInput)
    || ![minDays, maxRepeats, maxLayovers].every(n => validInt(n))) return 'Check the goal and preference limits.'
  if (Boolean(windowStart) !== Boolean(windowEnd)
    || (windowStart && (!actualDate(windowStart) || !actualDate(windowEnd) || windowStart > windowEnd))) return 'Enter a valid earliest and latest travel date, or leave both empty.'
  return null
}

function exclusion(trip: Trip, budget: Budget, currencies: Set<string>) {
  if (!trip.title.trim() || !trip.destination.trim() || !trip.travelers.length || trip.travelers.some(t => !t.trim())) return 'Enter a name, destination and travelers.'
  if (!actualDate(trip.start) || !actualDate(trip.end) || trip.start > trip.end) return 'Enter a valid inclusive date range.'
  const tripLength = (+new Date(trip.end) - +new Date(trip.start)) / 86400000 + 1
  if (!validInt(trip.days, 1) || trip.days > tripLength || !halfDays(trip.pto) || trip.pto > tripLength) return 'Check destination days and PTO against trip dates.'
  if (trip.cash === null || !validInt(trip.cash)) return 'Whole-trip cash cost is missing or invalid.'
  if (Object.entries(trip.points).some(([currency, cost]) => !currencies.has(currency) || !validInt(cost))) return 'Check the points costs and currency names.'
  if (![trip.score, trip.partnerScore ?? trip.score, trip.comfort, trip.novelty].every(scoreInput) || !validInt(trip.layovers)) return 'Enter valid scores and layovers.'
  if (trip.availability === 'unavailable') return 'Award or lodging is unavailable.'
  if (trip.seats !== null && (!validInt(trip.seats) || trip.seats < new Set(trip.travelers.map(key)).size)) return 'Insufficient seats for the party.'
  if (!budget.scenario && (trip.availability !== 'entered' || trip.seats === null)) return 'Availability or rules are estimates or unknown. Use scenario mode to include.'
  if (sharedRating(trip) < budget.minScore) return 'Below your minimum experience score.'
  if (trip.comfort < budget.minComfort) return 'Below your minimum cabin comfort.'
  if (trip.days < budget.minDays) return 'Below your minimum destination stay.'
  if (trip.layovers > budget.maxLayovers) return 'Too many layovers.'
  if (budget.accessibleOnly && !trip.accessible) return 'Accessibility requirement is unconfirmed.'
  if (budget.origin && !budget.origin.split(',').map(key).includes(key(trip.origin))) return 'Departure airport is outside your list.'
  if (budget.windowStart && (trip.start < budget.windowStart || trip.end > budget.windowEnd)) return 'Outside your travel date window.'
  if (trip.cash > budget.cash - budget.cashReserve) return 'Exceeds spendable cash on its own.'
  if (trip.pto > budget.pto) return 'Exceeds available PTO on its own.'
  if (budget.currencies.some(c => (trip.points[c.name] ?? 0) > c.balance - c.reserve)) return 'Exceeds a spendable points balance on its own.'
  return null
}

export function dominates(a: Plan, b: Plan) {
  return a.utility >= b.utility && a.cash <= b.cash && a.pto <= b.pto && a.points.every((n, i) => n <= b.points[i])
    && (a.utility > b.utility || a.cash < b.cash || a.pto < b.pto || a.points.some((n, i) => n < b.points[i]))
}

export function optimize(trips: Trip[], budget: Budget, forcedId = '') {
  const error = validateBudget(budget)
  if (error) throw new Error(error)
  if (trips.length > MAX_TRIPS || new Set(trips.map(t => t.id)).size !== trips.length) {
    throw new Error(`Enter up to ${MAX_TRIPS} candidates with unique IDs.`)
  }

  const currencies = currencySet(budget)
  const excluded = new Map<string, string>()
  const eligible = [...trips].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0).filter(trip => {
    const reason = exclusion(trip, budget, currencies)
    if (reason) excluded.set(trip.id, reason)
    return !reason
  })
  const spendable = budget.currencies.map(c => c.balance - c.reserve)
  const uses = eligible.map(t => budget.currencies.map(c => t.points[c.name] ?? 0))
  const travelers = eligible.map(t => new Set(t.travelers.map(key)))
  const conflicts = eligible.map((trip, i) => eligible.reduce((mask, other, j) => {
    const sameOption = key(trip.group) && key(trip.group) === key(other.group)
    const overlap = trip.start <= other.end && other.start <= trip.end
      && [...travelers[i]].some(person => travelers[j].has(person))
    return j < i && (sameOption || overlap) ? mask | (1 << j) : mask
  }, 0))
  const weight = budget.comfortWeight
  const selected: string[] = []
  const points = spendable.map(() => 0)
  const visits = new Map<string, number>()
  const plans: Plan[] = []
  let best!: Plan
  let forced: Plan | null = null
  let cheapest!: Plan
  let leastPto!: Plan
  const goalLeaders = new Map<Goal, Plan>()
  const pointLeaders: Plan[] = []
  const candidateLeaders = new Map<string, Plan>()

  function better(a: Plan, b: Plan | undefined | null, goal = budget.goal) {
    if (!b) return true
    // Retain separate currency ordering instead of summing heterogeneous points.
    const deltas = [objective(b, goal) - objective(a, goal), b.utility - a.utility, a.cash - b.cash, a.pto - b.pto,
      ...a.points.map((n, i) => n - b.points[i]), b.days - a.days, b.ids.length - a.ids.length]
    const difference = deltas.find(delta => delta !== 0)
    if (difference !== undefined) return difference < 0
    return a.ids.join(',') < b.ids.join(',')
  }

  function visit(next: number, mask: number, utilityUnits: number, novelty: number, days: number, personDays: number, cash: number, pto: number) {
    const plan = { ids: [...selected], utility: utilityUnits / 100, novelty, days, personDays, cash, pto, points: [...points] }
    plans.push(plan)
    if (better(plan, best)) best = plan
    if (forcedId && selected.includes(forcedId) && better(plan, forced)) forced = plan
    if (selected.length) {
      if (!cheapest || cash < cheapest.cash || (cash === cheapest.cash && better(plan, cheapest))) cheapest = plan
      if (!leastPto || pto < leastPto.pto || (pto === leastPto.pto && better(plan, leastPto))) leastPto = plan
      for (const goal of Object.keys(goals) as Goal[]) {
        if (better(plan, goalLeaders.get(goal), goal)) goalLeaders.set(goal, plan)
      }
      for (const [i, cost] of points.entries()) {
        const leader = pointLeaders[i]
        if (!leader || cost < leader.points[i] || (cost === leader.points[i] && better(plan, leader))) pointLeaders[i] = plan
      }
      for (const id of selected) {
        if (better(plan, candidateLeaders.get(id))) candidateLeaders.set(id, plan)
      }
    }
    for (let i = next; i < eligible.length; i++) {
      const trip = eligible[i]
      const destination = key(trip.destination)
      const prior = visits.get(destination) ?? 0
      if (conflicts[i] & mask || (budget.maxRepeats && prior >= budget.maxRepeats)
        || cash + trip.cash! > budget.cash - budget.cashReserve || pto + trip.pto > budget.pto
        || uses[i].some((cost, j) => points[j] + cost > spendable[j])) continue
      selected.push(trip.id)
      visits.set(destination, prior + 1)
      uses[i].forEach((cost, j) => points[j] += cost)
      visit(i + 1, mask | (1 << i), utilityUnits + sharedRating(trip) * (100 - weight) + trip.comfort * weight,
        novelty + trip.novelty, days + trip.days, personDays + trip.days * travelers[i].size, cash + trip.cash!, pto + trip.pto)
      uses[i].forEach((cost, j) => points[j] -= cost)
      visits.set(destination, prior)
      selected.pop()
    }
  }

  visit(0, 0, 0, 0, 0, 0, 0, 0)
  const proposals = new Set([cheapest, leastPto, ...goalLeaders.values(), ...pointLeaders, ...candidateLeaders.values()])
  const alternatives = [...proposals].filter(plan => plan && plan !== best && !plans.some(other => dominates(other, plan)))
    .sort((a, b) => better(a, b) ? -1 : 1).slice(0, 6)
  const bestTrips = eligible.filter(trip => best.ids.includes(trip.id))
  const bestMask = eligible.reduce((mask, trip, i) => best.ids.includes(trip.id) ? mask | (1 << i) : mask, 0)
  for (const [i, trip] of eligible.entries()) {
    if (best.ids.includes(trip.id)) continue
    const competing = candidateLeaders.get(trip.id)
    if (!competing) {
      excluded.set(trip.id, 'No feasible plan includes this trip under the current constraints.')
      continue
    }
    const blockers: string[] = []
    if (best.cash + trip.cash! > budget.cash - budget.cashReserve) blockers.push('cash')
    if (best.pto + trip.pto > budget.pto) blockers.push('PTO')
    for (const [j, currency] of budget.currencies.entries()) {
      if (best.points[j] + uses[i][j] > spendable[j]) blockers.push(currency.name)
    }
    const conflictsWithBest = (conflicts[i] & bestMask) || bestTrips.some(included =>
      conflicts[eligible.indexOf(included)] & (1 << i))
    if (conflictsWithBest) blockers.push('overlapping dates or exclusive options')
    if (budget.maxRepeats && bestTrips.filter(included => key(included.destination) === key(trip.destination)).length >= budget.maxRepeats) {
      blockers.push('destination repeat limit')
    }
    const delta = objective(best, budget.goal) - objective(competing, budget.goal)
    const outcome = delta > 0 ? `The best plan requiring it scores ${Number(delta.toFixed(2))} less for this goal.`
      : 'A competing plan wins the tie-break.'
    excluded.set(trip.id, blockers.length ? `Adding it to the winning plan would exceed or conflict with: ${blockers.join(', ')}. ${outcome}` : outcome)
  }
  return { best, forced: forced as Plan | null, alternatives, excluded, feasibleCount: plans.length }
}
