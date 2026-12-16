import { setupDirectory } from './directory.ts'
import { setupAnnual } from './annual.ts'
import { cabinDemo } from './cabins.ts'
import { compare, illusion, opportunity, profile, tripCost, yieldTool } from './calculators.ts'
import { planner } from './planner.ts'

const tools = {
  illusion, compare, 'vacation-yield': yieldTool, 'opportunity-cost': opportunity,
  'destination-profile': profile, 'trip-cost': tripCost, planner
}

const root = document.querySelector<HTMLElement>('[data-tool]')
if (root) {
  const tool = root.dataset.tool as keyof typeof tools
  tools[tool]?.(root)
}

const demo = document.querySelector<HTMLElement>('[data-cabin-demo]')
if (demo) {
  cabinDemo(demo)
  function openExperiment() {
    if (location.hash === '#experiment') document.querySelector<HTMLDetailsElement>('.experiment-drawer')!.open = true
  }
  addEventListener('hashchange', openExperiment)
  openExperiment()
}

const annual = document.querySelector<HTMLElement>('#long-game')
if (annual) setupAnnual(annual)

const directory = document.querySelector<HTMLElement>('[data-directory]')
if (directory) setupDirectory(directory)
