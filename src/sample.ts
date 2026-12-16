import type { Budget, Trip } from './optimizer.ts'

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
