import type { Budget, Trip } from './optimizer.ts'

export const annualDefault = 100000

export function portfolioDemo(): { budget: Budget; trips: Trip[]; force: string } {
  const make = (id: string, title: string, month: string, points: number, comfort: number): Trip => ({
    id, title, destination: title,
    start: `2027-${month}-08`, end: `2027-${month}-16`,
    days: 7, pto: 5, cash: 160000,
    points: { 'Airline miles': points },
    score: 90, comfort, novelty: 90,
    travelers: ['Traveler 1', 'Traveler 2', 'Traveler 3', 'Traveler 4'],
    seats: 4, availability: 'estimate', accessible: false, origin: '', layovers: 0, group: ''
  })
  return {
    budget: {
      currencies: [{ name: 'Airline miles', balance: 360000, reserve: 0 }],
      cash: 800000, cashReserve: 0, pto: 25, goal: 'utility', minScore: 60,
      minDays: 1, minComfort: 0, comfortWeight: 0, maxRepeats: 1, maxLayovers: 3,
      accessibleOnly: false, origin: '', windowStart: '', windowEnd: '', scenario: true
    },
    trips: [
      make('L', 'Premium family trip', '09', 360000, 100),
      make('E1', 'Iceland', '02', 72000, 45), make('E2', 'Costa Rica', '03', 72000, 45),
      make('E3', 'Portugal', '04', 72000, 45), make('E4', 'Guatemala', '05', 72000, 45),
      make('E5', 'Canadian Rockies', '07', 72000, 45)
    ],
    force: 'L'
  }
}

// Five separate long weekends for two people. The first weekend can be flown in either cabin.
export function weekendDemo(): ReturnType<typeof portfolioDemo> {
  const { budget, trips } = portfolioDemo()
  const dates = ['03-12', '05-07', '06-11', '09-10', '10-15']
  const names = ['Boston · spring break', 'Boston · ballgame', 'Boston · harbor walk', 'Boston · friends', 'Boston · fall colors']
  const weekends = dates.map((date, i): Trip => ({
    ...trips[i+1], title: names[i], destination: 'Boston', origin: 'CMH',
    start: '2027-' + date, end: '2027-' + date.slice(0,3) + String(Number(date.slice(3))+2).padStart(2,'0'),
    days: 2, pto: 1, cash: 80000, travelers: ['A','B'], seats: 2,
    points: { 'Airline miles': 20000 }, group: i === 0 ? 'Spring break' : ''
  }))
  const upgrade = { ...weekends[0], id: 'L', title: 'First class for two', comfort: 100,
    points: { 'Airline miles': 60000 } }
  return {
    budget: { ...budget, cash: 400000, pto: 5, maxRepeats: 0,
      currencies: [{ name: 'Airline miles', balance: annualDefault, reserve: 0 }] },
    trips: [upgrade, ...weekends], force: 'L'
  }
}
