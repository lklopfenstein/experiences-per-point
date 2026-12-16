export type Points = Record<string, number>
export type TransferRule = {
  partnerUnits: number
  sourceUnits: number
  bonusBps: number
  increment: number
  minimum: number
  cap: number | null
}

export const validInt = (n: number, min = 0) => Number.isSafeInteger(n) && n >= min
const ceil = (a: bigint, b: bigint) => (a + b - 1n) / b

export function transferCost(award: number, existing: number, rule: TransferRule) {
  const { partnerUnits, sourceUnits, bonusBps, increment, minimum, cap } = rule
  if (![award, existing, bonusBps, minimum].every(n => validInt(n))
    || ![partnerUnits, sourceUnits, increment].every(n => validInt(n, 1))
    || (cap !== null && !validInt(cap))) return null
  const partnerUsed = Math.min(award, existing)
  const needed = BigInt(award - partnerUsed)
  if (needed === 0n) return { source: 0, partnerUsed, leftover: 0 }
  const numerator = BigInt(partnerUnits) * (10000n + BigInt(bonusBps))
  const denominator = BigInt(sourceUnits) * 10000n
  const step = BigInt(increment)
  const threshold = ceil(needed * denominator, numerator)
  const steps = ceil(threshold > BigInt(minimum) ? threshold : BigInt(minimum), step)
  const source = Number(steps * step)
  const leftover = Number(steps * step * numerator / denominator - needed)
  if (!validInt(source) || !validInt(leftover) || (cap !== null && source > cap)) return null
  return { source, partnerUsed, leftover }
}

export function awardTotal(outbound: number, inbound: number | null, party: number, scope: 'round' | 'split' | 'symmetric' | 'one') {
  if (!validInt(outbound) || !validInt(party, 1)) return null
  if (scope === 'split' && (inbound === null || !validInt(inbound))) return null
  const total = (outbound + (scope === 'split' ? inbound! : scope === 'symmetric' ? outbound : 0)) * party
  return validInt(total) ? total : null
}

export function destinationScore(weights: number[], ratings: Array<number | null>) {
  if (!weights.length || weights.length !== ratings.length
    || weights.some(n => !Number.isFinite(n) || n < 0)
    || Math.abs(weights.reduce((sum, n) => sum + n, 0) - 100) > 1e-7
    || ratings.some(n => n === null || !Number.isFinite(n) || n < 0 || n > 10)) return null
  return Math.min(100, weights.reduce((sum, weight, i) => sum + weight * ratings[i]!, 0) / 10)
}

export function centsPerPoint(fareCents: number | null, feesCents: number | null, points: number) {
  return fareCents === null || feesCents === null || !validInt(fareCents) || !validInt(feesCents) || !validInt(points, 1)
    ? null : (fareCents - feesCents) / points
}

export function density(value: number | null, points: number, scale: number) {
  return value === null || !Number.isFinite(value) || value < 0 || !validInt(points, 1)
    ? null : scale * value / points
}

export function vacationYield(balance: number, reserve: number, cost: number) {
  if (![balance, reserve].every(n => validInt(n)) || reserve > balance || !validInt(cost, 1)) return null
  return { whole: Math.floor((balance - reserve) / cost), left: (balance - reserve) % cost + reserve, per100k: 100000 / cost }
}

export function equivalents(selected: number, alternative: number, baseline = 0) {
  if (![selected, baseline].every(n => validInt(n)) || !validInt(alternative, 1)) return null
  const difference = selected - baseline
  return { difference, ratio: difference / alternative, whole: Math.floor(Math.abs(difference) / alternative), left: Math.abs(difference) % alternative }
}

export function totalCash(components: Array<number | null>) {
  if (components.some(n => n === null || !validInt(n))) return null
  const total = components.reduce<number>((sum, n) => sum + n!, 0)
  return validInt(total) ? total : null
}

export function generalizedCost(cashCents: number, costs: Points, centsPerCurrency: Points) {
  if (!validInt(cashCents)) return null
  let total = cashCents
  for (const [currency, points] of Object.entries(costs)) {
    if (!validInt(points)) return null
    if (points === 0) continue
    const rate = centsPerCurrency[currency]
    if (!Number.isFinite(rate) || rate < 0) return null
    total += points * rate
  }
  return Number.isFinite(total) ? total : null
}
