import { AntCaste, AntId, WorkerAssignments, SoldierAssignments, ForagerAssignments } from '../types'

export const initialAnts: Record<AntId, AntCaste> = {
  // === Original Caste ===
  worker: {
    id: 'worker',
    name: 'Worker',
    description: 'The backbone of the colony. Gathers resources and builds structures.',
    count: 1,  // Start with 1 worker
    maxCount: 10,  // Initial cap, increased by Worker Quarters
    foodConsumption: 0.1,   // crumbs per second
    waterConsumption: 0.05, // water per second
    productionCost: {
      crumbs: 10,
      water: 5
    },
    productionCostMultiplier: 1.1,  // 10% increase per worker
    productionTime: 5,  // seconds
    gatherRates: {
      crumbs: 0.5,  // per second when assigned
      dirt: 0.3,
      water: 0.2,
      sand: 0.2,
      grassFibers: 0.25
    },
    unlocked: true,
    canGather: true
  },

  // === New Era 1 Castes ===
  soldier: {
    id: 'soldier',
    name: 'Soldier',
    description: 'Strong defenders who gather tough resources like dead insects and pebbles.',
    count: 0,
    maxCount: 0,  // No base capacity - requires Guard Post
    foodConsumption: 0.5,
    waterConsumption: 0.25,
    productionCost: {
      crumbs: 30,
      water: 15,
      grassFibers: 10
    },
    productionCostMultiplier: 1.4,
    productionTime: 15,
    gatherRates: {
      deadInsects: 0.3,
      smallPebbles: 0.2
    },
    unlocked: false,  // Unlocks with Guard Post
    canGather: true
  },

  nurse: {
    id: 'nurse',
    name: 'Nurse',
    description: 'Caretakers who speed up ant production and tend to larvae.',
    count: 0,
    maxCount: 0,  // No base capacity - requires Nursery
    foodConsumption: 0.15,
    waterConsumption: 0.15,
    productionCost: {
      crumbs: 25,
      water: 10,
      nectar: 5
    },
    productionCostMultiplier: 1.3,
    productionTime: 12,
    gatherRates: {},  // Nurses don't gather
    unlocked: false,  // Unlocks with Nursery
    canGather: false
  },

  scout: {
    id: 'scout',
    name: 'Scout',
    description: 'Fast explorers who discover new areas and resources.',
    count: 0,
    maxCount: 0,  // No base capacity - requires Scout Outpost
    foodConsumption: 0.2,
    waterConsumption: 0.15,
    productionCost: {
      crumbs: 20,
      water: 8
    },
    productionCostMultiplier: 1.5,
    productionTime: 10,
    gatherRates: {},  // Scouts don't gather resources
    unlocked: false,  // Unlocks with Scout Outpost
    canGather: false
  },

  forager: {
    id: 'forager',
    name: 'Forager',
    description: 'Specialists who gather organic resources like nectar, pollen, resin, and shed skin.',
    count: 0,
    maxCount: 0,  // No base capacity - requires Foraging Station
    foodConsumption: 0.15,
    waterConsumption: 0.1,
    productionCost: {
      crumbs: 20,
      water: 10,
      grassFibers: 5
    },
    productionCostMultiplier: 1.35,
    productionTime: 10,
    gatherRates: {
      crumbs: 1.0,    // Better at food gathering than workers
      water: 0.5,
      nectar: 0.4,
      pollen: 0.3,
      fungalSpores: 0.15,
      resinDrops: 0.2,
      shedSkin: 0.15
    },
    unlocked: false,  // Unlocks with Foraging Station
    canGather: true
  },

  queen: {
    id: 'queen',
    name: 'Queen',
    description: 'The heart of the colony. Produces eggs that become new ants.',
    count: 1,  // Colony starts with a queen
    maxCount: 1,  // Only one queen in Era 1
    foodConsumption: 1.0,
    waterConsumption: 1.0,
    productionCost: {},  // Queens cannot be produced normally
    productionCostMultiplier: 1,
    productionTime: 0,
    gatherRates: {},  // Queens don't gather
    unlocked: true,   // Queen exists from start
    canGather: false
  },

  drone: {
    id: 'drone',
    name: 'Drone',
    description: 'Male ants for reproduction. Important for Era 2 expansion.',
    count: 0,
    maxCount: 0,  // No base capacity - requires Queen's Chamber
    foodConsumption: 0.15,
    waterConsumption: 0.1,
    productionCost: {
      crumbs: 40,
      water: 20,
      nectar: 10
    },
    productionCostMultiplier: 1.5,
    productionTime: 20,
    gatherRates: {},  // Drones don't gather
    unlocked: false,  // Unlocks with Queen's Chamber
    canGather: false
  }
}

export const initialWorkerAssignments: WorkerAssignments = {
  crumbs: 0,
  dirt: 0,
  water: 0,
  sand: 0,
  grassFibers: 0,
  idle: 1  // Start with 1 idle worker
}

export const initialSoldierAssignments: SoldierAssignments = {
  deadInsects: 0,
  smallPebbles: 0,
  idle: 0
}

export const initialForagerAssignments: ForagerAssignments = {
  crumbs: 0,
  water: 0,
  nectar: 0,
  pollen: 0,
  fungalSpores: 0,
  resinDrops: 0,
  shedSkin: 0,
  idle: 0
}

// Helper to clone ants with fresh values
export function cloneAnts(): Record<AntId, AntCaste> {
  const cloned: Record<AntId, AntCaste> = {} as Record<AntId, AntCaste>
  for (const [key, ant] of Object.entries(initialAnts)) {
    cloned[key as AntId] = {
      ...ant,
      productionCost: { ...ant.productionCost },
      gatherRates: { ...ant.gatherRates }
    }
  }
  return cloned
}

export function cloneWorkerAssignments(): WorkerAssignments {
  return { ...initialWorkerAssignments }
}

export function cloneSoldierAssignments(): SoldierAssignments {
  return { ...initialSoldierAssignments }
}

export function cloneForagerAssignments(): ForagerAssignments {
  return { ...initialForagerAssignments }
}

// Calculate the actual production cost of an ant based on how many have been produced
export function getAntProductionCost(ant: AntCaste): Record<string, number> {
  // Cost scales starting from the second ant produced (first produced = base cost)
  // Workers start at count=1, so first produced worker (going from 1→2) uses multiplier^0 = base
  const multiplier = Math.pow(ant.productionCostMultiplier, Math.max(0, ant.count - 1))
  const costs: Record<string, number> = {}
  for (const [resource, baseCost] of Object.entries(ant.productionCost)) {
    costs[resource] = Math.ceil(baseCost * multiplier)
  }
  return costs
}
