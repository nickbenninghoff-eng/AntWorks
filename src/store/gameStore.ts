import { create } from 'zustand'
import Decimal from 'break_infinity.js'
import {
  GameStore,
  GameState,
  ResourceId,
  AntId,
  BuildingId,
  WorkerAssignments,
  SoldierAssignments,
  ForagerAssignments,
  ProductionQueueItem,
  BossId,
  RaidResult,
  BossFightResult,
  AnyGameEvent,
} from '../types'
import { cloneResources, initialResources } from '../data/resources'
import {
  cloneAnts,
  cloneWorkerAssignments,
  cloneSoldierAssignments,
  cloneForagerAssignments,
  initialAnts,
  getAntProductionCost
} from '../data/ants'
import { cloneBuildings, getBuildingCost, initialBuildings } from '../data/buildings'
import { cloneBosses, initialBosses } from '../data/bosses'
import {
  CRUMBS_PER_CLICK,
  MAX_PRODUCTION_QUEUE,
  SAVE_KEY,
  MAX_OFFLINE_TIME,
  OFFLINE_EFFICIENCY
} from '../game/constants'
import {
  createInitialEventSystemState,
  rollForEvent,
  generateResourceFindEvent,
  generateResourceDiscoveryEvent,
  generateThreatWarningEvent,
  generateRaidEvent,
  generateDangerEvent,
  generateSpecialDiscoveryEvent,
  generateBossDiscoveryEvent,
  createActiveRaid,
  resolveRaidCombat,
  startBossFight,
  resolveBossFightCombat,
  calculateColonyDefense,
  applyVictoryModifier,
  applyDefeatModifier,
  updateModifiers,
} from '../game/eventSystem'
import { getNextDiscoverableResource } from '../data/events'

// Create initial state
function createInitialState(): GameState {
  return {
    resources: cloneResources(),
    ants: cloneAnts(),
    workerAssignments: cloneWorkerAssignments(),
    soldierAssignments: cloneSoldierAssignments(),
    foragerAssignments: cloneForagerAssignments(),
    productionQueue: [],
    buildings: cloneBuildings(),
    bosses: cloneBosses(),
    eventSystem: createInitialEventSystemState(),
    totalClicks: 0,
    totalCrumbsEarned: new Decimal(0),
    era: 1,
    gameStarted: Date.now(),
    lastUpdate: Date.now(),
    lastSave: Date.now(),
    autoSaveEnabled: true,
    resetCounter: 0,
    pendingUnlockNotifications: [],
    pendingEventNotifications: []
  }
}

export const useGameStore = create<GameStore>((set, get) => ({
  // Initial state
  ...createInitialState(),

  // Click action - gather crumbs
  click: () => {
    set((state) => {
      const crumbs = state.resources.crumbs
      const newAmount = Decimal.min(
        crumbs.amount.add(CRUMBS_PER_CLICK),
        crumbs.capacity
      )
      return {
        resources: {
          ...state.resources,
          crumbs: {
            ...crumbs,
            amount: newAmount
          }
        },
        totalClicks: state.totalClicks + 1,
        totalCrumbsEarned: state.totalCrumbsEarned.add(CRUMBS_PER_CLICK)
      }
    })
  },

  // Main game tick
  tick: (deltaSeconds: number) => {
    set((state) => {
      const newResources = { ...state.resources }
      const newAnts = { ...state.ants }
      const newQueue = [...state.productionQueue]
      let newWorkerAssignments = { ...state.workerAssignments }
      let newSoldierAssignments = { ...state.soldierAssignments }
      let newForagerAssignments = { ...state.foragerAssignments }

      // Reset per-second trackers
      for (const resourceId of Object.keys(newResources) as ResourceId[]) {
        newResources[resourceId].perSecond = new Decimal(0)
      }

      // ========== WORKER GATHERING ==========
      const worker = state.ants.worker
      for (const [resourceId, assignedCount] of Object.entries(state.workerAssignments)) {
        if (resourceId === 'idle' || assignedCount === 0) continue
        const resource = newResources[resourceId as ResourceId]
        if (!resource) continue
        const gatherRate = worker.gatherRates[resourceId as ResourceId] || 0
        const gathered = new Decimal(gatherRate * assignedCount * deltaSeconds)
        resource.amount = Decimal.min(resource.amount.add(gathered), resource.capacity)
        resource.perSecond = resource.perSecond.add(gatherRate * assignedCount)
      }

      // ========== SOLDIER GATHERING ==========
      const soldier = state.ants.soldier
      if (soldier.unlocked && soldier.count > 0) {
        for (const [resourceId, assignedCount] of Object.entries(state.soldierAssignments)) {
          if (resourceId === 'idle' || assignedCount === 0) continue
          const resource = newResources[resourceId as ResourceId]
          if (!resource) continue
          const gatherRate = soldier.gatherRates[resourceId as ResourceId] || 0
          const gathered = new Decimal(gatherRate * assignedCount * deltaSeconds)
          resource.amount = Decimal.min(resource.amount.add(gathered), resource.capacity)
          resource.perSecond = resource.perSecond.add(gatherRate * assignedCount)
        }
      }

      // ========== FORAGER GATHERING ==========
      const forager = state.ants.forager
      if (forager.unlocked && forager.count > 0) {
        for (const [resourceId, assignedCount] of Object.entries(state.foragerAssignments)) {
          if (resourceId === 'idle' || assignedCount === 0) continue
          const resource = newResources[resourceId as ResourceId]
          if (!resource) continue
          const gatherRate = forager.gatherRates[resourceId as ResourceId] || 0
          const gathered = new Decimal(gatherRate * assignedCount * deltaSeconds)
          resource.amount = Decimal.min(resource.amount.add(gathered), resource.capacity)
          resource.perSecond = resource.perSecond.add(gatherRate * assignedCount)
        }
      }

      // ========== CONSUMPTION FOR ALL CASTES ==========
      let totalFoodConsumed = 0
      let totalWaterConsumed = 0

      // Queen only consumes resources after Queen's Chamber is built
      const queenConsumes = state.buildings.queensChamber.count > 0

      for (const [antId, ant] of Object.entries(state.ants)) {
        if (ant.count > 0) {
          // Skip queen consumption until Queen's Chamber is built
          if (antId === 'queen' && !queenConsumes) continue

          totalFoodConsumed += ant.foodConsumption * ant.count
          totalWaterConsumed += ant.waterConsumption * ant.count
        }
      }

      // Subtract consumption
      newResources.crumbs.amount = Decimal.max(
        newResources.crumbs.amount.sub(totalFoodConsumed * deltaSeconds),
        0
      )
      newResources.water.amount = Decimal.max(
        newResources.water.amount.sub(totalWaterConsumed * deltaSeconds),
        0
      )

      // Update per-second for crumbs and water (subtract consumption)
      newResources.crumbs.perSecond = newResources.crumbs.perSecond.sub(totalFoodConsumed)
      newResources.water.perSecond = newResources.water.perSecond.sub(totalWaterConsumed)

      // ========== PROCESS PRODUCTION QUEUE ==========
      if (newQueue.length > 0) {
        const item = newQueue[0]

        // Calculate production speed bonus from nurses
        let productionBonus = 1.0
        const nurse = state.ants.nurse
        if (nurse.count > 0) {
          productionBonus += nurse.count * 0.1  // Each nurse adds 10% speed
        }
        // Add bonus from buildings (Nursery, Trash Heap)
        for (const building of Object.values(state.buildings)) {
          if (building.count > 0) {
            for (const effect of building.effects) {
              if (effect.type === 'production' && effect.percentage) {
                productionBonus += (effect.value / 100) * building.count
              }
            }
          }
        }

        item.progress += (deltaSeconds / item.totalTime) * productionBonus

        if (item.progress >= 1) {
          // Production complete
          newQueue.shift()
          const antId = item.antId as AntId
          newAnts[antId] = {
            ...newAnts[antId],
            count: newAnts[antId].count + 1
          }

          // New ant starts as idle in their respective assignment pool
          if (antId === 'worker') {
            newWorkerAssignments = {
              ...newWorkerAssignments,
              idle: newWorkerAssignments.idle + 1
            }
          } else if (antId === 'soldier') {
            newSoldierAssignments = {
              ...newSoldierAssignments,
              idle: newSoldierAssignments.idle + 1
            }
          } else if (antId === 'forager') {
            newForagerAssignments = {
              ...newForagerAssignments,
              idle: newForagerAssignments.idle + 1
            }
          }
          // Non-gatherers (nurse, scout, drone) don't need assignment tracking
        }
      }

      return {
        resources: newResources,
        ants: newAnts,
        workerAssignments: newWorkerAssignments,
        soldierAssignments: newSoldierAssignments,
        foragerAssignments: newForagerAssignments,
        productionQueue: newQueue,
        lastUpdate: Date.now()
      }
    })
  },

  // Assign workers to a task
  assignWorker: (task: keyof WorkerAssignments, delta: number) => {
    set((state) => {
      const newAssignments = { ...state.workerAssignments }
      const totalWorkers = state.ants.worker.count

      const currentValue = newAssignments[task]
      const newValue = Math.max(0, currentValue + delta)

      const otherAssigned = Object.entries(newAssignments)
        .filter(([key]) => key !== task && key !== 'idle')
        .reduce((sum, [, val]) => sum + val, 0)

      const maxAssignable = totalWorkers - otherAssigned
      const finalValue = Math.min(newValue, maxAssignable)
      newAssignments[task] = finalValue

      const totalAssigned = Object.entries(newAssignments)
        .filter(([key]) => key !== 'idle')
        .reduce((sum, [, val]) => sum + val, 0)
      newAssignments.idle = totalWorkers - totalAssigned

      return { workerAssignments: newAssignments }
    })
  },

  // Assign soldiers to a task
  assignSoldier: (task: keyof SoldierAssignments, delta: number) => {
    set((state) => {
      const newAssignments = { ...state.soldierAssignments }
      const totalSoldiers = state.ants.soldier.count

      const currentValue = newAssignments[task]
      const newValue = Math.max(0, currentValue + delta)

      const otherAssigned = Object.entries(newAssignments)
        .filter(([key]) => key !== task && key !== 'idle')
        .reduce((sum, [, val]) => sum + val, 0)

      const maxAssignable = totalSoldiers - otherAssigned
      const finalValue = Math.min(newValue, maxAssignable)
      newAssignments[task] = finalValue

      const totalAssigned = Object.entries(newAssignments)
        .filter(([key]) => key !== 'idle')
        .reduce((sum, [, val]) => sum + val, 0)
      newAssignments.idle = totalSoldiers - totalAssigned

      return { soldierAssignments: newAssignments }
    })
  },

  // Assign foragers to a task
  assignForager: (task: keyof ForagerAssignments, delta: number) => {
    set((state) => {
      const newAssignments = { ...state.foragerAssignments }
      const totalForagers = state.ants.forager.count

      const currentValue = newAssignments[task]
      const newValue = Math.max(0, currentValue + delta)

      const otherAssigned = Object.entries(newAssignments)
        .filter(([key]) => key !== task && key !== 'idle')
        .reduce((sum, [, val]) => sum + val, 0)

      const maxAssignable = totalForagers - otherAssigned
      const finalValue = Math.min(newValue, maxAssignable)
      newAssignments[task] = finalValue

      const totalAssigned = Object.entries(newAssignments)
        .filter(([key]) => key !== 'idle')
        .reduce((sum, [, val]) => sum + val, 0)
      newAssignments.idle = totalForagers - totalAssigned

      return { foragerAssignments: newAssignments }
    })
  },

  // Queue ant production
  queueAntProduction: (antId: AntId) => {
    const state = get()
    const ant = state.ants[antId]

    // Queen cannot be produced
    if (antId === 'queen') return

    // Check if unlocked
    if (!ant.unlocked) return

    // Check queue limit
    if (state.productionQueue.length >= MAX_PRODUCTION_QUEUE) return

    // Check ant cap
    const currentCount = ant.count + state.productionQueue.filter(
      p => p.antId === antId
    ).length
    if (currentCount >= get().getAntCapacity(antId)) return

    // Calculate scaled cost based on current ant count
    const scaledCost = getAntProductionCost(ant)

    // Apply production cost modifier from buildings (e.g., Nursery -10%)
    let costModifier = 1.0
    for (const building of Object.values(state.buildings)) {
      if (building.count > 0) {
        for (const effect of building.effects) {
          if (effect.type === 'productionCost' && effect.percentage) {
            costModifier += (effect.value / 100) * building.count
          }
        }
      }
    }
    // Apply the modifier (minimum 10% of original cost)
    const finalCost: Record<string, number> = {}
    for (const [resourceId, cost] of Object.entries(scaledCost)) {
      finalCost[resourceId] = Math.max(1, Math.ceil(cost * Math.max(0.1, costModifier)))
    }

    // Check if can afford
    if (!get().canAfford(finalCost as Record<ResourceId, number>)) return

    // Deduct cost
    set((state) => {
      const newResources = { ...state.resources }
      for (const [resourceId, cost] of Object.entries(finalCost)) {
        const resource = newResources[resourceId as ResourceId]
        resource.amount = resource.amount.sub(cost)
      }

      const newQueue: ProductionQueueItem[] = [
        ...state.productionQueue,
        {
          antId,
          progress: 0,
          totalTime: ant.productionTime
        }
      ]

      return {
        resources: newResources,
        productionQueue: newQueue
      }
    })
  },

  // Cancel production
  cancelProduction: (index: number) => {
    set((state) => {
      const newQueue = [...state.productionQueue]
      if (index >= 0 && index < newQueue.length) {
        newQueue.splice(index, 1)
      }
      return { productionQueue: newQueue }
    })
  },

  // Build a building
  build: (buildingId: BuildingId) => {
    const state = get()
    const building = state.buildings[buildingId]

    // Check if unlocked
    if (!building.unlocked) return

    // Check max count
    if (building.maxCount !== undefined && building.count >= building.maxCount) return

    // Get actual cost
    const cost = getBuildingCost(building)

    // Check if can afford
    if (!get().canAfford(cost as Record<ResourceId, number>)) return

    set((state) => {
      const newResources = { ...state.resources }
      const newBuildings = { ...state.buildings }
      const newAnts = { ...state.ants }

      // Deduct cost
      for (const [resourceId, amount] of Object.entries(cost)) {
        const resource = newResources[resourceId as ResourceId]
        resource.amount = resource.amount.sub(amount)
      }

      // Increment building count
      newBuildings[buildingId] = {
        ...building,
        count: building.count + 1
      }

      // Apply effects
      for (const effect of building.effects) {
        if (effect.type === 'storage' && effect.resource) {
          const resource = newResources[effect.resource]
          resource.capacity = resource.capacity.add(effect.value)
        }
        if (effect.type === 'unlock' && effect.antType) {
          // Unlock the ant type
          const antType = effect.antType as AntId
          newAnts[antType] = {
            ...newAnts[antType],
            unlocked: true
          }
          // Also unlock related resources for Soldiers (needed for Soldier Barracks)
          if (antType === 'soldier') {
            newResources.deadInsects.unlocked = true
            newResources.smallPebbles.unlocked = true
          }
          // Also unlock Nectar for Foragers (needed for Nurses)
          if (antType === 'forager') {
            newResources.nectar.unlocked = true
          }
        }
        if (effect.type === 'eraProgress') {
          // Advance era when monument is built
          // This will be handled separately
        }
      }

      return {
        resources: newResources,
        buildings: newBuildings,
        ants: newAnts
      }
    })

    // Check for building unlocks after building
    get().checkUnlocks()
  },

  // Check if can afford a cost
  canAfford: (costs: Partial<Record<ResourceId, number>>) => {
    const state = get()
    for (const [resourceId, cost] of Object.entries(costs)) {
      const resource = state.resources[resourceId as ResourceId]
      if (!resource || resource.amount.lt(cost!)) return false
    }
    return true
  },

  // Get worker capacity (legacy - kept for backwards compatibility)
  getWorkerCapacity: () => {
    return get().getAntCapacity('worker')
  },

  // Get ant capacity for any caste (base + from buildings)
  getAntCapacity: (antId: AntId) => {
    const state = get()
    let capacity = state.ants[antId].maxCount

    // Add capacity from buildings
    for (const building of Object.values(state.buildings)) {
      if (building.count > 0) {
        for (const effect of building.effects) {
          if (effect.type === 'housing' && effect.antType === antId) {
            capacity += effect.value * building.count
          }
        }
      }
    }

    return capacity
  },

  // Get resource capacity
  getResourceCapacity: (resourceId: ResourceId) => {
    const state = get()
    return state.resources[resourceId].capacity
  },

  // Check and apply building/ant unlocks based on progression
  checkUnlocks: () => {
    set((state) => {
      const newBuildings = { ...state.buildings }
      const newResources = { ...state.resources }
      const newUnlocks: string[] = []

      // ========== RESOURCE UNLOCKS ==========
      // Basic construction resources unlock via buildings
      // Exploration resources (nectar, pollen, fungal spores, resin drops) unlock via scouts

      // Grass Fibers: Unlocks when Ant Mound is built (needed for Nursery)
      if (!newResources.grassFibers.unlocked && newBuildings.antMound.count >= 1) {
        newResources.grassFibers = { ...newResources.grassFibers, unlocked: true }
      }

      // Shed Skin: Unlocks when Queen's Chamber is built (needed for Trash Heap)
      if (!newResources.shedSkin.unlocked && newBuildings.queensChamber.count >= 1) {
        newResources.shedSkin = { ...newResources.shedSkin, unlocked: true }
      }

      // Dead Insects & Small Pebbles: Unlock via soldier ant type unlock (Guard Post effect)
      // These are already handled in the build() function

      // NOTE: The following resources now unlock through SCOUT EXPLORATION, not buildings:
      // - Nectar (discovered by scouts)
      // - Pollen (discovered by scouts)
      // - Fungal Spores (discovered by scouts)
      // - Resin Drops (discovered by scouts)

      // ========== BUILDING UNLOCKS ==========
      // Check each building's unlockRequirement
      for (const [buildingId, building] of Object.entries(newBuildings)) {
        if (building.unlocked || !building.unlockRequirement) continue

        const req = building.unlockRequirement

        // Special case: allEra1Buildings
        if (req.special === 'allEra1Buildings') {
          const era1Buildings = ['nursery', 'queensChamber', 'soldierBarracks', 'guardPost',
                                'foragingStation', 'scoutOutpost', 'trashHeap', 'antMound',
                                'foodChamber', 'waterReservoir', 'workerQuarters'] as BuildingId[]
          const allBuilt = era1Buildings.every(id => newBuildings[id].count >= 1)
          if (allBuilt) {
            newBuildings[buildingId as BuildingId] = { ...building, unlocked: true }
            newUnlocks.push(building.name)
          }
        }
        // Standard building requirement
        else if (req.buildingId && req.count) {
          const requiredBuilding = newBuildings[req.buildingId]
          if (requiredBuilding && requiredBuilding.count >= req.count) {
            newBuildings[buildingId as BuildingId] = { ...building, unlocked: true }
            newUnlocks.push(building.name)
          }
        }
      }

      // Return updates
      if (newUnlocks.length > 0) {
        return {
          buildings: newBuildings,
          resources: newResources,
          pendingUnlockNotifications: [...state.pendingUnlockNotifications, ...newUnlocks]
        }
      }

      // Check if resources changed
      const resourcesChanged = Object.keys(newResources).some(
        key => newResources[key as ResourceId].unlocked !== state.resources[key as ResourceId].unlocked
      )
      if (resourcesChanged) {
        return { resources: newResources }
      }

      return {}
    })
  },

  // Clear pending unlock notifications (called by UI after showing toasts)
  clearUnlockNotifications: () => {
    set({ pendingUnlockNotifications: [] })
  },

  // Calculate offline progress
  calculateOfflineProgress: (lastUpdate: number) => {
    const now = Date.now()
    let offlineSeconds = (now - lastUpdate) / 1000

    offlineSeconds = Math.min(offlineSeconds, MAX_OFFLINE_TIME)

    if (offlineSeconds > 1) {
      const effectiveSeconds = offlineSeconds * OFFLINE_EFFICIENCY
      get().tick(effectiveSeconds)
    }
  },

  // Save game
  save: () => {
    const state = get()
    const saveData = {
      version: 3,  // Save version for migration (3 = event system added)
      resources: Object.fromEntries(
        Object.entries(state.resources).map(([id, r]) => [
          id,
          {
            ...r,
            amount: r.amount.toString(),
            capacity: r.capacity.toString(),
            perSecond: r.perSecond.toString()
          }
        ])
      ),
      ants: state.ants,
      workerAssignments: state.workerAssignments,
      soldierAssignments: state.soldierAssignments,
      foragerAssignments: state.foragerAssignments,
      productionQueue: state.productionQueue,
      buildings: state.buildings,
      bosses: state.bosses,
      eventSystem: state.eventSystem,
      totalClicks: state.totalClicks,
      totalCrumbsEarned: state.totalCrumbsEarned.toString(),
      era: state.era,
      gameStarted: state.gameStarted,
      lastUpdate: Date.now(),
      lastSave: Date.now()
    }

    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData))
    set({ lastSave: Date.now() })
  },

  // Load game
  load: () => {
    const saved = localStorage.getItem(SAVE_KEY)
    if (!saved) return false

    try {
      const data = JSON.parse(saved)

      // Migration: Add missing resources for old saves
      const migratedResources: Record<string, any> = {}
      for (const [id, defaultResource] of Object.entries(initialResources)) {
        if (data.resources[id]) {
          migratedResources[id] = data.resources[id]
        } else {
          // New resource - use default values
          migratedResources[id] = {
            ...defaultResource,
            amount: defaultResource.amount.toString(),
            capacity: defaultResource.capacity.toString(),
            perSecond: defaultResource.perSecond.toString()
          }
        }
      }

      // Migration: Add missing ants for old saves
      const migratedAnts: Record<string, any> = {}
      for (const [id, defaultAnt] of Object.entries(initialAnts)) {
        if (data.ants[id]) {
          migratedAnts[id] = {
            ...defaultAnt,
            ...data.ants[id],
            canGather: defaultAnt.canGather,  // Ensure new field exists
            // Merge gatherRates to include new resources that old saves don't have
            gatherRates: {
              ...defaultAnt.gatherRates,
              ...data.ants[id].gatherRates
            }
          }
        } else {
          migratedAnts[id] = { ...defaultAnt }
        }
      }

      // Migration: Add missing buildings for old saves
      const migratedBuildings: Record<string, any> = {}
      for (const [id, defaultBuilding] of Object.entries(initialBuildings)) {
        if (data.buildings[id]) {
          migratedBuildings[id] = {
            ...defaultBuilding,
            ...data.buildings[id]
          }
        } else {
          migratedBuildings[id] = { ...defaultBuilding }
        }
      }

      // Migration: Add missing bosses for old saves
      const migratedBosses: Record<string, any> = {}
      for (const [id, defaultBoss] of Object.entries(initialBosses)) {
        if (data.bosses && data.bosses[id]) {
          migratedBosses[id] = {
            ...defaultBoss,
            ...data.bosses[id]
          }
        } else {
          migratedBosses[id] = { ...defaultBoss }
        }
      }

      // Migration: Add event system for old saves
      const defaultEventSystem = createInitialEventSystemState()
      const migratedEventSystem = data.eventSystem
        ? { ...defaultEventSystem, ...data.eventSystem }
        : defaultEventSystem

      // Reconstruct Decimal values
      const resources = Object.fromEntries(
        Object.entries(migratedResources).map(([id, r]: [string, any]) => [
          id,
          {
            ...initialResources[id as ResourceId],  // Get defaults
            ...r,  // Override with saved
            amount: new Decimal(r.amount),
            capacity: new Decimal(r.capacity),
            perSecond: new Decimal(r.perSecond)
          }
        ])
      ) as GameState['resources']

      // Migration: Add missing worker assignments
      // Migrate workers off resinDrops/shedSkin (now forager tasks) to idle
      const oldResinWorkers = data.workerAssignments?.resinDrops ?? 0
      const oldSkinWorkers = data.workerAssignments?.shedSkin ?? 0
      const migratedWorkerAssignments: WorkerAssignments = {
        crumbs: data.workerAssignments?.crumbs ?? 0,
        dirt: data.workerAssignments?.dirt ?? 0,
        water: data.workerAssignments?.water ?? 0,
        sand: data.workerAssignments?.sand ?? 0,
        grassFibers: data.workerAssignments?.grassFibers ?? 0,
        idle: (data.workerAssignments?.idle ?? 1) + oldResinWorkers + oldSkinWorkers
      }

      // Migration: Add soldier/forager assignments if missing
      const migratedSoldierAssignments: SoldierAssignments = data.soldierAssignments || {
        deadInsects: 0,
        smallPebbles: 0,
        idle: 0
      }

      const migratedForagerAssignments: ForagerAssignments = {
        crumbs: data.foragerAssignments?.crumbs || 0,
        water: data.foragerAssignments?.water || 0,
        nectar: data.foragerAssignments?.nectar || 0,
        pollen: data.foragerAssignments?.pollen || 0,
        fungalSpores: data.foragerAssignments?.fungalSpores || 0,
        resinDrops: data.foragerAssignments?.resinDrops || 0,
        shedSkin: data.foragerAssignments?.shedSkin || 0,
        idle: data.foragerAssignments?.idle || 0
      }

      set({
        resources,
        ants: migratedAnts as GameState['ants'],
        workerAssignments: migratedWorkerAssignments,
        soldierAssignments: migratedSoldierAssignments,
        foragerAssignments: migratedForagerAssignments,
        productionQueue: data.productionQueue || [],
        buildings: migratedBuildings as GameState['buildings'],
        bosses: migratedBosses as GameState['bosses'],
        eventSystem: migratedEventSystem as GameState['eventSystem'],
        totalClicks: data.totalClicks,
        totalCrumbsEarned: new Decimal(data.totalCrumbsEarned),
        era: data.era,
        gameStarted: data.gameStarted,
        lastUpdate: data.lastUpdate,
        lastSave: data.lastSave,
        pendingEventNotifications: []
      })

      // Calculate offline progress
      get().calculateOfflineProgress(data.lastUpdate)

      // Check for any unlocks that should have triggered
      get().checkUnlocks()

      return true
    } catch (e) {
      console.error('Failed to load save:', e)
      return false
    }
  },

  // Export save as base64
  exportSave: () => {
    get().save()
    const saved = localStorage.getItem(SAVE_KEY)
    if (!saved) return ''
    return btoa(saved)
  },

  // Import save from base64
  importSave: (data: string) => {
    try {
      const decoded = atob(data)
      localStorage.setItem(SAVE_KEY, decoded)
      return get().load()
    } catch (e) {
      console.error('Failed to import save:', e)
      return false
    }
  },

  // Reset game
  reset: () => {
    const currentResetCounter = get().resetCounter
    localStorage.removeItem(SAVE_KEY)
    set({
      ...createInitialState(),
      resetCounter: currentResetCounter + 1
    })
  },

  // Increase resource capacity
  increaseResourceCapacity: (resourceId: ResourceId, amount: number) => {
    set((state) => {
      const resource = state.resources[resourceId]
      return {
        resources: {
          ...state.resources,
          [resourceId]: {
            ...resource,
            capacity: resource.capacity.add(amount)
          }
        }
      }
    })
  },

  // ==================== EVENT SYSTEM ACTIONS ====================

  // Set number of scouts exploring
  setScoutsExploring: (count: number) => {
    set((state) => {
      const totalScouts = state.ants.scout.count
      const exploring = Math.min(Math.max(0, count), totalScouts)
      const resting = totalScouts - exploring
      return {
        eventSystem: {
          ...state.eventSystem,
          scoutsExploring: exploring,
          scoutsResting: resting
        }
      }
    })
  },

  // Set number of soldiers on guard
  setSoldiersOnGuard: (count: number) => {
    set((state) => {
      const totalSoldiers = state.ants.soldier.count
      const onGuard = Math.min(Math.max(0, count), totalSoldiers)
      const resting = totalSoldiers - onGuard
      return {
        eventSystem: {
          ...state.eventSystem,
          soldiersOnGuard: onGuard,
          soldiersResting: resting
        }
      }
    })
  },

  // Calculate colony defense
  getColonyDefense: () => {
    const state = get()
    const guardPostCount = state.buildings.guardPost.count
    const barracksCount = state.buildings.soldierBarracks.count

    // Calculate any defense bonuses from defeated bosses or special discoveries
    let defenseBonus = 0
    // Could track this in eventSystem state

    return calculateColonyDefense(
      state.eventSystem.soldiersOnGuard,
      state.eventSystem.injuredSoldiers,
      guardPostCount,
      barracksCount,
      defenseBonus
    )
  },

  // Process event check - called periodically from game loop
  processEventCheck: () => {
    const state = get()
    const now = Date.now()

    // Check if it's time for an event check
    if (now - state.eventSystem.lastEventCheck < state.eventSystem.eventCheckInterval) {
      return
    }

    // Update modifiers (clear expired ones)
    let newEventSystem = updateModifiers(state.eventSystem)

    // If there's an active raid about to arrive, don't roll new events
    if (newEventSystem.activeRaid && now >= newEventSystem.activeRaid.arrivalTime) {
      // Raid has arrived - resolve it
      get().resolveRaid()
      return
    }

    // If there's an active boss fight, check if it's complete
    if (newEventSystem.activeBossFight && newEventSystem.activeBossFight.inProgress) {
      const fightEndTime = newEventSystem.activeBossFight.startTime + newEventSystem.activeBossFight.duration
      if (now >= fightEndTime) {
        get().resolveBossFight()
        return
      }
    }

    // No scouts exploring = no events (except raids can still happen)
    const scoutsExploring = newEventSystem.scoutsExploring

    // Roll for event
    const foodStored = state.resources.crumbs.amount.toNumber()
    const guardPostCount = state.buildings.guardPost.count

    const eventType = rollForEvent(
      scoutsExploring,
      newEventSystem.soldiersOnGuard,
      guardPostCount,
      foodStored,
      newEventSystem.raidChanceModifier
    )

    // If no scouts, only raids can happen
    if (scoutsExploring === 0 && eventType !== 'raidIncoming') {
      set({
        eventSystem: {
          ...newEventSystem,
          lastEventCheck: now
        }
      })
      return
    }

    const pendingEvents: AnyGameEvent[] = []
    const newResources = { ...state.resources }
    const newBosses = { ...state.bosses }

    switch (eventType) {
      case 'nothing':
        // Nothing happens
        break

      case 'resourceFind': {
        const unlockedResources = Object.entries(state.resources)
          .filter(([, r]) => r.unlocked)
          .map(([id]) => id as ResourceId)
        const outpostLevel = state.buildings.scoutOutpost.count
        const event = generateResourceFindEvent(unlockedResources, scoutsExploring, outpostLevel)

        // Add resources
        const resource = newResources[event.resourceId as ResourceId]
        if (resource) {
          resource.amount = Decimal.min(
            resource.amount.add(event.amount),
            resource.capacity
          )
        }
        pendingEvents.push(event)
        break
      }

      case 'resourceDiscovery': {
        const nextResource = getNextDiscoverableResource(
          newEventSystem.discoveredResources,
          scoutsExploring
        )
        if (nextResource) {
          const event = generateResourceDiscoveryEvent(nextResource)
          if (event) {
            // Unlock the resource
            const resource = newResources[nextResource as ResourceId]
            if (resource) {
              resource.unlocked = true
            }
            newEventSystem = {
              ...newEventSystem,
              discoveredResources: [...newEventSystem.discoveredResources, nextResource]
            }
            pendingEvents.push(event)
          }
        }
        break
      }

      case 'threatWarning': {
        // Gate threats behind Worker Quarters milestone
        if (state.buildings.workerQuarters.count < 1) {
          break // No threats until player has Worker Quarters
        }
        // Generate warning and schedule raid
        const event = generateThreatWarningEvent(scoutsExploring)
        const raid = createActiveRaid(event)
        newEventSystem = {
          ...newEventSystem,
          activeRaid: raid,
          hasEverHadThreat: true // Mark that threats are now known
        }
        pendingEvents.push(event)
        break
      }

      case 'raidIncoming': {
        // Gate threats behind Worker Quarters milestone
        if (state.buildings.workerQuarters.count < 1) {
          break // No threats until player has Worker Quarters
        }
        // Direct raid with less warning
        const event = generateRaidEvent(scoutsExploring)
        const raid = createActiveRaid(event)
        newEventSystem = {
          ...newEventSystem,
          activeRaid: raid,
          hasEverHadThreat: true // Mark that threats are now known
        }
        pendingEvents.push(event)
        break
      }

      case 'dangerEncountered': {
        const event = generateDangerEvent()
        pendingEvents.push(event)

        // Apply consequences
        switch (event.consequence) {
          case 'scoutInjured':
            newEventSystem = {
              ...newEventSystem,
              injuredScouts: Math.min(
                newEventSystem.injuredScouts + 1,
                scoutsExploring
              )
            }
            break
          case 'scoutKilled':
            // Actually kill a scout
            set((s) => ({
              ants: {
                ...s.ants,
                scout: {
                  ...s.ants.scout,
                  count: Math.max(0, s.ants.scout.count - 1)
                }
              }
            }))
            break
          case 'immediateRaid':
            // Trigger immediate raid with minimal warning
            const raidEvent = generateRaidEvent(0) // No scout warning bonus
            const immediateRaid = {
              ...createActiveRaid(raidEvent),
              arrivalTime: now + 5000 // 5 seconds
            }
            newEventSystem = {
              ...newEventSystem,
              activeRaid: immediateRaid
            }
            break
          case 'raidChanceIncrease':
            newEventSystem = applyDefeatModifier(newEventSystem)
            break
        }
        break
      }

      case 'specialDiscovery': {
        // Check if we should discover a boss instead
        const discoverableBosses = Object.values(state.bosses).filter(
          b => !b.discovered && !b.defeated &&
            scoutsExploring >= b.requiredScouts &&
            state.ants.soldier.count >= b.requiredSoldiers
        )

        if (discoverableBosses.length > 0 && Math.random() < 0.4) {
          // 40% chance to discover boss instead of special
          const bossEvent = generateBossDiscoveryEvent(state.bosses, scoutsExploring, state.ants.soldier.count)
          if (bossEvent) {
            const bossId = bossEvent.bossId as BossId
            newBosses[bossId] = {
              ...newBosses[bossId],
              discovered: true
            }
            pendingEvents.push(bossEvent)
          }
        } else {
          const event = generateSpecialDiscoveryEvent()
          pendingEvents.push(event)

          // Apply bonus
          switch (event.bonusType) {
            case 'resourceCache':
              if (event.bonusResource) {
                const resource = newResources[event.bonusResource as ResourceId]
                if (resource) {
                  resource.amount = Decimal.min(
                    resource.amount.add(event.bonusValue),
                    resource.capacity
                  )
                }
              }
              break
            // Other bonuses could be tracked in eventSystem or applied permanently
          }
        }
        break
      }
    }

    // Add events to recent list (keep max)
    const recentEvents = [...pendingEvents, ...newEventSystem.recentEvents]
      .slice(0, newEventSystem.maxRecentEvents)

    set({
      resources: newResources,
      bosses: newBosses,
      eventSystem: {
        ...newEventSystem,
        recentEvents,
        lastEventCheck: now
      },
      pendingEventNotifications: [...state.pendingEventNotifications, ...pendingEvents]
    })
  },

  // Resolve an active raid
  resolveRaid: (): RaidResult | null => {
    const state = get()
    const raid = state.eventSystem.activeRaid
    if (!raid) return null

    const colonyDefense = get().getColonyDefense()
    const resources = Object.fromEntries(
      Object.entries(state.resources).map(([id, r]) => [id, { amount: r.amount.toNumber() }])
    )
    const soldierCount = state.ants.soldier.count
    const workerCount = state.ants.worker.count

    const result = resolveRaidCombat(raid, colonyDefense, resources, soldierCount, workerCount)

    // Apply results
    const newResources = { ...state.resources }
    const newAnts = { ...state.ants }
    let newEventSystem: GameState['eventSystem'] = {
      ...state.eventSystem,
      activeRaid: null,
      lastRaidResult: result,
      lastResolvedRaidId: raid.id
    }

    // Apply resource losses
    for (const [resourceId, amount] of Object.entries(result.resourcesLost)) {
      const resource = newResources[resourceId as ResourceId]
      if (resource) {
        resource.amount = Decimal.max(resource.amount.sub(amount), 0)
      }
    }

    // Apply resource gains
    for (const [resourceId, amount] of Object.entries(result.resourcesGained)) {
      const resource = newResources[resourceId as ResourceId]
      if (resource) {
        resource.amount = Decimal.min(resource.amount.add(amount), resource.capacity)
      }
    }

    // Apply soldier injuries
    newEventSystem.injuredSoldiers = Math.min(
      newEventSystem.injuredSoldiers + result.soldiersInjured,
      soldierCount
    )

    // Apply soldier deaths
    let newSoldierAssignments = { ...state.soldierAssignments }
    if (result.soldiersKilled > 0) {
      const oldCount = newAnts.soldier.count
      const newCount = Math.max(0, oldCount - result.soldiersKilled)
      newAnts.soldier = {
        ...newAnts.soldier,
        count: newCount
      }

      // Adjust soldier assignments to match new count
      const totalAssigned = Object.entries(newSoldierAssignments)
        .filter(([key]) => key !== 'idle')
        .reduce((sum, [, val]) => sum + val, 0)

      if (totalAssigned > newCount) {
        const excess = totalAssigned - newCount
        let remaining = excess

        const tasks = Object.keys(newSoldierAssignments).filter(k => k !== 'idle') as (keyof typeof newSoldierAssignments)[]
        for (const task of tasks) {
          if (remaining <= 0) break
          const current = newSoldierAssignments[task]
          if (current > 0) {
            const reduction = Math.min(current, Math.ceil(remaining * (current / totalAssigned)))
            newSoldierAssignments[task] = current - reduction
            remaining -= reduction
          }
        }

        const newTotalAssigned = Object.entries(newSoldierAssignments)
          .filter(([key]) => key !== 'idle')
          .reduce((sum, [, val]) => sum + val, 0)
        newSoldierAssignments.idle = Math.max(0, newCount - newTotalAssigned)
      } else {
        newSoldierAssignments.idle = Math.max(0, newCount - totalAssigned)
      }
    }

    // Apply worker deaths
    let newWorkerAssignments = { ...state.workerAssignments }
    if (result.workersKilled > 0) {
      const oldCount = newAnts.worker.count
      const newCount = Math.max(0, oldCount - result.workersKilled)
      newAnts.worker = {
        ...newAnts.worker,
        count: newCount
      }

      // Adjust worker assignments to match new count
      // First reduce from idle, then proportionally from other tasks
      const totalAssigned = Object.entries(newWorkerAssignments)
        .filter(([key]) => key !== 'idle')
        .reduce((sum, [, val]) => sum + val, 0)

      if (totalAssigned > newCount) {
        // More workers assigned than we have - need to reduce assignments
        const excess = totalAssigned - newCount
        let remaining = excess

        // Reduce proportionally from each non-idle task
        const tasks = Object.keys(newWorkerAssignments).filter(k => k !== 'idle') as (keyof typeof newWorkerAssignments)[]
        for (const task of tasks) {
          if (remaining <= 0) break
          const current = newWorkerAssignments[task]
          if (current > 0) {
            const reduction = Math.min(current, Math.ceil(remaining * (current / totalAssigned)))
            newWorkerAssignments[task] = current - reduction
            remaining -= reduction
          }
        }

        // Recalculate idle
        const newTotalAssigned = Object.entries(newWorkerAssignments)
          .filter(([key]) => key !== 'idle')
          .reduce((sum, [, val]) => sum + val, 0)
        newWorkerAssignments.idle = Math.max(0, newCount - newTotalAssigned)
      } else {
        // Just reduce idle count
        newWorkerAssignments.idle = Math.max(0, newCount - totalAssigned)
      }
    }

    // Apply victory/defeat modifiers
    if (result.outcome === 'crushingVictory' || result.outcome === 'victory') {
      newEventSystem = applyVictoryModifier(newEventSystem)
      newEventSystem.totalRaidsDefeated++
    } else {
      newEventSystem = applyDefeatModifier(newEventSystem)
      newEventSystem.totalRaidsLost++
    }

    // Create result event for notifications
    const resultEvent: AnyGameEvent = {
      id: `raid_result_${Date.now()}`,
      type: 'raidIncoming',
      title: result.outcome === 'crushingVictory' || result.outcome === 'victory'
        ? 'Victory!'
        : 'Defeat',
      description: result.description,
      rarity: 'common',
      timestamp: Date.now()
    }

    set({
      resources: newResources,
      ants: newAnts,
      workerAssignments: newWorkerAssignments,
      soldierAssignments: newSoldierAssignments,
      eventSystem: newEventSystem,
      pendingEventNotifications: [...state.pendingEventNotifications, resultEvent]
    })

    return result
  },

  // Start a boss fight
  confrontBoss: (bossId: BossId, soldiers: number) => {
    const state = get()
    const boss = state.bosses[bossId]

    if (!boss || !boss.discovered || boss.defeated) return
    if (state.eventSystem.activeBossFight) return // Already fighting

    const availableSoldiers = state.ants.soldier.count - state.eventSystem.injuredSoldiers
    const commitSoldiers = Math.min(soldiers, availableSoldiers)

    if (commitSoldiers < 1) return

    const fight = startBossFight(bossId, commitSoldiers)

    // Reduce available soldiers on guard
    set((s) => ({
      eventSystem: {
        ...s.eventSystem,
        activeBossFight: fight,
        soldiersOnGuard: Math.max(0, s.eventSystem.soldiersOnGuard - commitSoldiers)
      }
    }))
  },

  // Resolve active boss fight
  resolveBossFight: (): BossFightResult | null => {
    const state = get()
    const fight = state.eventSystem.activeBossFight
    if (!fight || !fight.inProgress) return null

    const boss = state.bosses[fight.bossId]
    if (!boss) return null

    const result = resolveBossFightCombat(fight, boss)

    const newBosses = { ...state.bosses }
    const newAnts = { ...state.ants }
    const newResources = { ...state.resources }
    let newEventSystem = {
      ...state.eventSystem,
      activeBossFight: null
    }

    if (result.victory) {
      // Mark boss as defeated
      newBosses[fight.bossId] = {
        ...newBosses[fight.bossId],
        defeated: true
      }
      newEventSystem.totalBossesDefeated++
      newEventSystem.defeatedBosses = [...newEventSystem.defeatedBosses, fight.bossId]

      // Apply rewards
      for (const reward of result.rewards) {
        switch (reward.type) {
          case 'resourceCache':
            if (reward.resourceId) {
              const resource = newResources[reward.resourceId as ResourceId]
              if (resource) {
                resource.amount = Decimal.min(
                  resource.amount.add(reward.value),
                  resource.capacity
                )
              }
            }
            break
          case 'resourceUnlock':
            if (reward.resourceId) {
              const resource = newResources[reward.resourceId as ResourceId]
              if (resource) {
                resource.unlocked = true
              }
            }
            break
          // Other rewards could be tracked/applied here
        }
      }

      // Return surviving soldiers to guard duty
      const survivingSoldiers = fight.soldiersCommitted - result.soldiersLost
      newEventSystem.soldiersOnGuard = Math.min(
        newEventSystem.soldiersOnGuard + survivingSoldiers,
        newAnts.soldier.count
      )
    }

    // Apply soldier losses
    let newSoldierAssignments = { ...state.soldierAssignments }
    if (result.soldiersLost > 0) {
      const oldCount = newAnts.soldier.count
      const newCount = Math.max(0, oldCount - result.soldiersLost)
      newAnts.soldier = {
        ...newAnts.soldier,
        count: newCount
      }

      // Adjust soldier assignments to match new count
      const totalAssigned = Object.entries(newSoldierAssignments)
        .filter(([key]) => key !== 'idle')
        .reduce((sum, [, val]) => sum + val, 0)

      if (totalAssigned > newCount) {
        const excess = totalAssigned - newCount
        let remaining = excess

        const tasks = Object.keys(newSoldierAssignments).filter(k => k !== 'idle') as (keyof typeof newSoldierAssignments)[]
        for (const task of tasks) {
          if (remaining <= 0) break
          const current = newSoldierAssignments[task]
          if (current > 0) {
            const reduction = Math.min(current, Math.ceil(remaining * (current / totalAssigned)))
            newSoldierAssignments[task] = current - reduction
            remaining -= reduction
          }
        }

        const newTotalAssigned = Object.entries(newSoldierAssignments)
          .filter(([key]) => key !== 'idle')
          .reduce((sum, [, val]) => sum + val, 0)
        newSoldierAssignments.idle = Math.max(0, newCount - newTotalAssigned)
      } else {
        newSoldierAssignments.idle = Math.max(0, newCount - totalAssigned)
      }
    }

    // Create result event
    const resultEvent: AnyGameEvent = {
      id: `boss_result_${Date.now()}`,
      type: 'bossDiscovered',
      title: result.victory ? `${boss.name} Defeated!` : `${boss.name} Victorious`,
      description: result.description,
      rarity: 'legendary',
      timestamp: Date.now()
    }

    set({
      bosses: newBosses,
      ants: newAnts,
      soldierAssignments: newSoldierAssignments,
      resources: newResources,
      eventSystem: newEventSystem,
      pendingEventNotifications: [...state.pendingEventNotifications, resultEvent]
    })

    return result
  },

  // Process injury recovery - called periodically from game loop
  processInjuryRecovery: () => {
    const state = get()
    const now = Date.now()
    const RECOVERY_TIME = 60000 // 60 seconds per recovery

    const newEventSystem = { ...state.eventSystem }
    let changed = false

    // Recover injured scouts
    if (newEventSystem.injuredScouts > 0) {
      if (newEventSystem.lastScoutRecovery === 0) {
        // Start the recovery timer
        newEventSystem.lastScoutRecovery = now
        changed = true
      } else if (now - newEventSystem.lastScoutRecovery >= RECOVERY_TIME) {
        // Heal one scout
        newEventSystem.injuredScouts = Math.max(0, newEventSystem.injuredScouts - 1)
        newEventSystem.lastScoutRecovery = now
        changed = true
      }
    } else {
      // No injured scouts, reset timer
      if (newEventSystem.lastScoutRecovery !== 0) {
        newEventSystem.lastScoutRecovery = 0
        changed = true
      }
    }

    // Recover injured soldiers
    if (newEventSystem.injuredSoldiers > 0) {
      if (newEventSystem.lastSoldierRecovery === 0) {
        // Start the recovery timer
        newEventSystem.lastSoldierRecovery = now
        changed = true
      } else if (now - newEventSystem.lastSoldierRecovery >= RECOVERY_TIME) {
        // Heal one soldier
        newEventSystem.injuredSoldiers = Math.max(0, newEventSystem.injuredSoldiers - 1)
        newEventSystem.lastSoldierRecovery = now
        changed = true
      }
    } else {
      // No injured soldiers, reset timer
      if (newEventSystem.lastSoldierRecovery !== 0) {
        newEventSystem.lastSoldierRecovery = 0
        changed = true
      }
    }

    if (changed) {
      set({ eventSystem: newEventSystem })
    }
  },

  // Clear event notifications (called by UI after displaying)
  clearEventNotifications: () => {
    set({ pendingEventNotifications: [] })
  }
}))
