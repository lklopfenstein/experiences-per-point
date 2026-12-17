import { transferCost, validInt } from './math.ts'
import { rates, type Partner, type Program } from './partners.ts'

export type Fare = {
  people: number
  points: number
  group: boolean
  partner: Partner | ''
  bonusBps: number
}

export function tripPrice(fare: Fare, program?: Program, card?: number) {
  const { people, points, group, partner, bonusBps } = fare
  if (!validInt(people, 1) || !validInt(points, 1) || !validInt(bonusBps)) return null
  const award = group ? points : points * people
  if (!validInt(award)) return null
  if (!partner) return bonusBps ? null : { award, cost: award, saved: 0, leftover: 0 }
  if (!program?.partners.includes(partner) || partner === 'shop') return null
  const options = rates(program, partner)
  const rate = options.length === 1 ? options[0] : options[card ?? -1]
  if (!rate) return null

  // Estimate one transfer per trip using full quoted blocks, not one transfer per traveler.
  const [sourceUnits, partnerUnits] = rate
  const rule = {
    sourceUnits, partnerUnits, increment: sourceUnits, minimum: program.id === 'bilt' ? 2000 : 0,
    cap: null, bonusBps
  }
  const withBonus = transferCost(award, 0, rule)
  const regular = transferCost(award, 0, { ...rule, bonusBps: 0 })
  if (!withBonus || !regular) return null
  return { award, cost: withBonus.source, saved: regular.source - withBonus.source, leftover: withBonus.leftover }
}

// With one balance and independent trip costs, the cheapest k trips cost no more
// than any other k trips. Equal prices keep the traveler's order.
export function fitTrips(balance: number, costs: number[]) {
  if (!validInt(balance) || !costs.every(n => validInt(n, 1))) return null
  const total = costs.reduce((sum, n) => sum + n, 0)
  if (!validInt(total)) return null
  const included = new Set<number>()
  let left = balance
  for (const [i, cost] of [...costs.entries()].sort((a, b) => a[1] - b[1])) {
    if (cost > left) break
    included.add(i)
    left -= cost
  }
  return { included, total, left, short: Math.max(0, total - balance) }
}
