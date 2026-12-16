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
