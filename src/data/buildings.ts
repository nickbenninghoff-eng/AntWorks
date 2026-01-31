import { Building, BuildingId } from '../types'

export const initialBuildings: Record<BuildingId, Building> = {
  // === Buildings in unlock order ===

  // 1. Basic Tunnel (always unlocked)
  basicTunnel: {
    id: 'basicTunnel',
    name: 'Basic Tunnel',
    description: 'A simple tunnel connecting chambers. Required for colony expansion.',
    count: 0,
    cost: {
      dirt: 2
    },
    costMultiplier: 1.15,
    effects: [
      { type: 'unlock', value: 1 }  // Unlocks ability to build more structures
    ],
    unlocked: true,
    maxCount: 100
  },

  // 2. Food Chamber
  foodChamber: {
    id: 'foodChamber',
    name: 'Food Chamber',
    description: 'A storage chamber for crumbs. Increases crumb capacity.',
    count: 0,
    cost: {
      dirt: 4,
      sand: 5
    },
    costMultiplier: 1.2,
    effects: [
      { type: 'storage', resource: 'crumbs', value: 100 }
    ],
    unlocked: false,
    maxCount: 20,
    unlockRequirement: {
      buildingId: 'basicTunnel',
      count: 1,
      description: 'Build 1 Basic Tunnel'
    }
  },

  // 3. Water Reservoir
  waterReservoir: {
    id: 'waterReservoir',
    name: 'Water Reservoir',
    description: 'Stores precious water drops. Essential for colony survival.',
    count: 0,
    cost: {
      dirt: 6,
      sand: 10,
      water: 15
    },
    costMultiplier: 1.25,
    effects: [
      { type: 'storage', resource: 'water', value: 50 }
    ],
    unlocked: false,
    maxCount: 15,
    unlockRequirement: {
      buildingId: 'foodChamber',
      count: 1,
      description: 'Build 1 Food Chamber'
    }
  },

  // 4. Worker Quarters
  workerQuarters: {
    id: 'workerQuarters',
    name: 'Worker Quarters',
    description: 'Living space for workers. Increases maximum worker population.',
    count: 0,
    cost: {
      dirt: 9,
      sand: 15,
      water: 20
    },
    costMultiplier: 1.3,
    effects: [
      { type: 'housing', antType: 'worker', value: 10 }
    ],
    unlocked: false,
    maxCount: 50,
    unlockRequirement: {
      buildingId: 'waterReservoir',
      count: 1,
      description: 'Build 1 Water Reservoir'
    }
  },

  // 5. Ant Mound
  antMound: {
    id: 'antMound',
    name: 'Ant Mound',
    description: 'The surface mound grows as you pile excavated dirt and sand. Increases sand storage capacity.',
    count: 0,
    cost: {
      dirt: 5,
      sand: 25
    },
    costMultiplier: 1.2,
    effects: [
      { type: 'storage', resource: 'sand', value: 20 }
    ],
    unlocked: false,
    maxCount: 25,
    unlockRequirement: {
      buildingId: 'workerQuarters',
      count: 1,
      description: 'Build 1 Worker Quarters'
    }
  },

  // 6. Foraging Station
  foragingStation: {
    id: 'foragingStation',
    name: 'Foraging Station',
    description: 'A staging area for foraging expeditions. Unlocks Foragers, increases food gathering, and expands grass fiber storage.',
    count: 0,
    cost: {
      dirt: 4,
      sand: 10,
      grassFibers: 5
    },
    costMultiplier: 1.25,
    effects: [
      { type: 'unlock', antType: 'forager', value: 1 },
      { type: 'gathering', resource: 'crumbs', value: 20, percentage: true },
      { type: 'housing', antType: 'forager', value: 8 },
      { type: 'storage', resource: 'grassFibers', value: 15 }
    ],
    unlocked: false,
    maxCount: 8,
    unlockRequirement: {
      buildingId: 'antMound',
      count: 1,
      description: 'Build 1 Ant Mound'
    }
  },

  // 7. Nursery
  nursery: {
    id: 'nursery',
    name: 'Nursery',
    description: 'A warm chamber for raising larvae. Unlocks Nurses, speeds up ant production, and reduces costs.',
    count: 0,
    cost: {
      dirt: 5,
      grassFibers: 10
    },
    costMultiplier: 1.3,
    effects: [
      { type: 'unlock', antType: 'nurse', value: 1 },
      { type: 'production', value: 10, percentage: true },  // +10% production speed
      { type: 'productionCost', value: -10, percentage: true },  // -10% ant production cost
      { type: 'housing', antType: 'nurse', value: 5 }
    ],
    unlocked: false,
    maxCount: 5,
    unlockRequirement: {
      buildingId: 'foragingStation',
      count: 1,
      description: 'Build 1 Foraging Station'
    }
  },

  // 8. Scout Outpost
  scoutOutpost: {
    id: 'scoutOutpost',
    name: 'Scout Outpost',
    description: 'A lookout post for scouts. Unlocks Scouts who can discover new resources.',
    count: 0,
    cost: {
      dirt: 3,
      sand: 5,
      grassFibers: 5
    },
    costMultiplier: 1.3,
    effects: [
      { type: 'unlock', antType: 'scout', value: 1 },
      { type: 'housing', antType: 'scout', value: 3 }
    ],
    unlocked: false,
    maxCount: 3,
    unlockRequirement: {
      buildingId: 'nursery',
      count: 1,
      description: 'Build 1 Nursery'
    }
  },

  // 9. Guard Post
  guardPost: {
    id: 'guardPost',
    name: 'Guard Post',
    description: 'A defensive outpost near the entrance. Unlocks Soldiers and provides colony defense.',
    count: 0,
    cost: {
      dirt: 3,
      sand: 10,
      grassFibers: 10
    },
    costMultiplier: 1.4,
    effects: [
      { type: 'unlock', antType: 'soldier', value: 1 },
      { type: 'defense', value: 10 },
      { type: 'housing', antType: 'soldier', value: 5 }
    ],
    unlocked: false,
    maxCount: 5,
    unlockRequirement: {
      buildingId: 'scoutOutpost',
      count: 1,
      description: 'Build 1 Scout Outpost'
    }
  },

  // 10. Soldier Barracks
  soldierBarracks: {
    id: 'soldierBarracks',
    name: 'Soldier Barracks',
    description: 'Training grounds for soldier ants. Uses dead insects for combat training. Increases maximum soldier population.',
    count: 0,
    cost: {
      dirt: 7,
      smallPebbles: 15,
      sand: 10,
      deadInsects: 5
    },
    costMultiplier: 1.35,
    effects: [
      { type: 'housing', antType: 'soldier', value: 25 }
    ],
    unlocked: false,
    maxCount: 10,
    unlockRequirement: {
      buildingId: 'guardPost',
      count: 1,
      description: 'Build 1 Guard Post'
    }
  },

  // 11. Queen's Chamber
  queensChamber: {
    id: 'queensChamber',
    name: "Queen's Chamber",
    description: 'A royal chamber for the queen. Increases drone capacity and unlocks Drones.',
    count: 0,
    cost: {
      dirt: 10,
      smallPebbles: 20,
      resinDrops: 10
    },
    costMultiplier: 1.5,
    effects: [
      { type: 'unlock', antType: 'drone', value: 1 },
      { type: 'housing', antType: 'drone', value: 3 }
    ],
    unlocked: false,
    maxCount: 1,
    unlockRequirement: {
      buildingId: 'soldierBarracks',
      count: 1,
      description: 'Build 1 Soldier Barracks'
    }
  },

  // 12. Trash Heap
  trashHeap: {
    id: 'trashHeap',
    name: 'Trash Heap',
    description: 'Waste management facility. Increases colony health and efficiency.',
    count: 0,
    cost: {
      dirt: 6,
      shedSkin: 10
    },
    costMultiplier: 1.2,
    effects: [
      { type: 'production', value: 5, percentage: true }  // Small efficiency boost
    ],
    unlocked: false,
    maxCount: 5,
    unlockRequirement: {
      buildingId: 'queensChamber',
      count: 1,
      description: "Build 1 Queen's Chamber"
    }
  },

  // 13. The First Mound (Monument)
  theFirstMound: {
    id: 'theFirstMound',
    name: 'The First Mound',
    description: 'A monument to your colony\'s growth. Building this completes Era 1 and unlocks Era 2.',
    count: 0,
    cost: {
      dirt: 100,
      sand: 200,
      smallPebbles: 100,
      grassFibers: 50,
      resinDrops: 25
    },
    costMultiplier: 1,  // Only one can be built
    effects: [
      { type: 'eraProgress', value: 2 }  // Advances to Era 2
    ],
    unlocked: false,
    maxCount: 1,
    isMonument: true,
    unlockRequirement: {
      special: 'allEra1Buildings',
      description: 'Build all Era 1 buildings'
    }
  }
}

// Helper to clone buildings
export function cloneBuildings(): Record<BuildingId, Building> {
  const cloned: Record<BuildingId, Building> = {} as Record<BuildingId, Building>
  for (const [key, building] of Object.entries(initialBuildings)) {
    cloned[key as BuildingId] = {
      ...building,
      cost: { ...building.cost },
      effects: building.effects.map(e => ({ ...e }))
    }
  }
  return cloned
}

// Calculate the actual cost of a building based on how many have been built
export function getBuildingCost(building: Building): Record<string, number> {
  const multiplier = Math.pow(building.costMultiplier, building.count)
  const costs: Record<string, number> = {}
  for (const [resource, baseCost] of Object.entries(building.cost)) {
    costs[resource] = Math.ceil(baseCost! * multiplier)
  }
  return costs
}
