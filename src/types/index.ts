import Decimal from 'break_infinity.js'
import { EventSystemState, AnyGameEvent, BossId, Boss, RaidResult, BossFightResult } from './events'

// Re-export event types for convenience
export * from './events'

// Resource types
export interface Resource {
  id: string
  name: string
  description: string
  amount: Decimal
  capacity: Decimal
  baseCapacity: number
  perSecond: Decimal
  unlocked: boolean
  icon: string
}

export type ResourceId =
  // Original resources
  | 'crumbs' | 'dirt' | 'water' | 'sand'
  // New Era 1 resources
  | 'deadInsects' | 'smallPebbles' | 'grassFibers' | 'nectar'
  | 'pollen' | 'fungalSpores' | 'resinDrops' | 'shedSkin'

// Ant types
export interface AntCaste {
  id: string
  name: string
  description: string
  count: number
  maxCount: number
  foodConsumption: number  // per second
  waterConsumption: number // per second
  productionCost: Record<string, number>
  productionCostMultiplier: number  // Cost increases by this factor per ant produced
  productionTime: number   // seconds
  gatherRates: Partial<Record<ResourceId, number>>  // resources per second when assigned
  unlocked: boolean
  canGather: boolean  // Whether this caste can be assigned to gather resources
}

export type AntId = 'worker' | 'soldier' | 'nurse' | 'scout' | 'forager' | 'queen' | 'drone'

// Assignment interfaces for gathering castes
export interface WorkerAssignments {
  crumbs: number
  dirt: number
  water: number
  sand: number
  grassFibers: number
  idle: number
}

export interface SoldierAssignments {
  deadInsects: number
  smallPebbles: number
  idle: number
}

export interface ForagerAssignments {
  crumbs: number  // Foragers can also gather crumbs per roadmap
  water: number
  nectar: number
  pollen: number
  fungalSpores: number
  resinDrops: number
  shedSkin: number
  idle: number
}

// Building types
export interface BuildingEffect {
  type: 'storage' | 'housing' | 'production' | 'gathering' | 'unlock' | 'defense' | 'eraProgress' | 'productionCost'
  resource?: ResourceId
  antType?: AntId
  value: number
  percentage?: boolean  // For percentage-based bonuses
}

export interface UnlockRequirement {
  buildingId?: BuildingId  // Which building is required
  count?: number           // How many of that building
  special?: 'allEra1Buildings'  // Special unlock conditions
  description: string      // Human-readable text
}

export interface Building {
  id: string
  name: string
  description: string
  count: number
  cost: Partial<Record<ResourceId, number>>
  costMultiplier: number  // cost increase per building
  effects: BuildingEffect[]
  unlocked: boolean
  maxCount?: number
  isMonument?: boolean  // For era milestone buildings
  unlockRequirement?: UnlockRequirement  // What's needed to unlock this building
}

export type BuildingId =
  // Original buildings
  | 'basicTunnel' | 'foodChamber' | 'waterReservoir' | 'workerQuarters' | 'antMound'
  // New Era 1 buildings
  | 'nursery' | 'queensChamber' | 'soldierBarracks' | 'guardPost'
  | 'foragingStation' | 'scoutOutpost' | 'trashHeap' | 'theFirstMound'

// Production queue item (for producing ants)
export interface ProductionQueueItem {
  antId: AntId
  progress: number      // 0 to 1
  totalTime: number     // seconds
}

// Game state
export interface GameState {
  // Resources
  resources: Record<ResourceId, Resource>

  // Ants
  ants: Record<AntId, AntCaste>
  workerAssignments: WorkerAssignments
  soldierAssignments: SoldierAssignments
  foragerAssignments: ForagerAssignments
  productionQueue: ProductionQueueItem[]

  // Buildings
  buildings: Record<BuildingId, Building>

  // Bosses
  bosses: Record<BossId, Boss>

  // Event System
  eventSystem: EventSystemState

  // Stats
  totalClicks: number
  totalCrumbsEarned: Decimal
  era: number
  gameStarted: number    // timestamp
  lastUpdate: number     // timestamp for offline progress
  lastSave: number       // timestamp

  // Settings
  autoSaveEnabled: boolean

  // Reset tracking (increments on each reset)
  resetCounter: number

  // Pending unlock notifications (building names that just unlocked)
  pendingUnlockNotifications: string[]

  // Pending event notifications (for toast display)
  pendingEventNotifications: AnyGameEvent[]
}

// Actions for the store
export interface GameActions {
  // Core actions
  click: () => void
  tick: (deltaSeconds: number) => void

  // Ant management - generic for all gathering castes
  assignWorker: (task: keyof WorkerAssignments, delta: number) => void
  assignSoldier: (task: keyof SoldierAssignments, delta: number) => void
  assignForager: (task: keyof ForagerAssignments, delta: number) => void
  queueAntProduction: (antId: AntId) => void
  cancelProduction: (index: number) => void

  // Scout/Soldier assignments for exploration/defense
  setScoutsExploring: (count: number) => void
  setSoldiersOnGuard: (count: number) => void

  // Building
  build: (buildingId: BuildingId) => void
  canAfford: (costs: Partial<Record<ResourceId, number>>) => boolean

  // Event System
  processEventCheck: () => void  // Check for random events
  processInjuryRecovery: () => void  // Heal injured scouts/soldiers over time
  resolveRaid: () => RaidResult | null  // Resolve an active raid
  confrontBoss: (bossId: BossId, soldiers: number) => void  // Start a boss fight
  resolveBossFight: () => BossFightResult | null  // Resolve active boss fight
  getColonyDefense: () => number  // Calculate total defense
  clearEventNotifications: () => void  // Clear pending event notifications

  // Save/Load
  save: () => void
  load: () => boolean
  exportSave: () => string
  importSave: (data: string) => boolean
  reset: () => void

  // Utility
  calculateOfflineProgress: (lastUpdate: number) => void
  getResourceCapacity: (resourceId: ResourceId) => Decimal
  getWorkerCapacity: () => number
  getAntCapacity: (antId: AntId) => number  // Generic capacity for any ant type
  increaseResourceCapacity: (resourceId: ResourceId, amount: number) => void
  checkUnlocks: () => void  // Check and apply building/ant unlocks
  clearUnlockNotifications: () => void  // Clear pending unlock notifications
}

export type GameStore = GameState & GameActions
