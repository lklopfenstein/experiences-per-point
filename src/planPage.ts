import { planner } from './planner.ts'
import { pointsPlanner } from './pointsPlanner.ts'

const root = document.querySelector<HTMLElement>('[data-tool="planner"]')!
if (new URLSearchParams(location.search).get('mode') === 'advanced') {
  document.querySelector('h1')!.textContent = 'Advanced trip planner'
  document.querySelector('.page-heading p:last-child')!.innerHTML = '<a href="/planner/">Back to the points planner</a>'
  document.querySelector('.worked-example')?.remove()
  planner(root)
} else {
  pointsPlanner(root)
}
