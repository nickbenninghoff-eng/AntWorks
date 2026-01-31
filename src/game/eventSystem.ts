/**
 * Event System for Era 1: The Age of Uncertainty
 *
 * Handles random events, raids, discoveries, and boss encounters.
 * Everything is probability-based - the world is unknowable.
 */

import { ResourceId } from '../types'
import {
  EventSystemState,
  ResourceFindEvent,
  ResourceDiscoveryEvent,
  ThreatWarningEvent,
  RaidEvent,
  DangerEvent,
  SpecialDiscoveryEvent,
  BossDiscoveredEvent,
  ActiveRaid,
  RaidResult,
  RaidOutcome,
  BossId,
  Boss,
  BossFight,
  BossFightResult,
  BASE_EVENT_PROBABILITIES,
} from '../types/events'
import { getEnemyTypeForRaid, getEnemyCount } from '../types/enemies'
import {
  calculateEventProbabilities,
  getRandomMessage,
  getRandomInRange,
  getRandomUnlockedResource,
  RESOURCE_FIND_MESSAGES,
  RESOURCE_DISCOVERY_MESSAGES,
  THREAT_WARNING_MESSAGES,
  RAID_MESSAGES,
  DANGER_MESSAGES,
  SPECIAL_DISCOVERY_MESSAGES,
  BOSS_DISCOVERY_MESSAGES,
  RAID_OUTCOME_MESSAGES,
  RESOURCE_FIND_RANGES,
  RAID_STRENGTH_RANGES,
  WARNING_TIMES,
  COMBAT_CONSTANTS,
  BOSS_FIGHT_CONSTANTS,
  PROBABILITY_MODIFIERS,
} from '../data/events'
import { getDiscoverableBosses } from '../data/bosses'

// ==================== INITIAL STATE ====================

export function createInitialEventSystemState(): EventSystemState {
  return {
    recentEvents: [],
    maxRecentEvents: 20,
    lastEventCheck: Date.now(),
    eventCheckInterval: 45000, // 45 seconds (slowed from 30s)

    activeRaid: null,
    activeBossFight: null,

    lastRaidResult: null,
    lastResolvedRaidId: null,

    hasEverHadThreat: false, // Set to true after first threat occurs

    discoveredResources: ['crumbs', 'dirt', 'water', 'sand', 'grassFibers'], // Basic resources start unlocked
    discoveredBosses: [],
    defeatedBosses: [],

    raidChanceModifier: 0,
    raidChanceModifierEndTime: 0,

    scoutsExploring: 0,
    scoutsResting: 0,
    soldiersOnGuard: 0,
    soldiersResting: 0,

    injuredScouts: 0,
    injuredSoldiers: 0,
    lastScoutRecovery: 0,
    lastSoldierRecovery: 0,

    totalRaidsDefeated: 0,
    totalRaidsLost: 0,
    totalBossesDefeated: 0,
  }
}

// ==================== EVENT ID GENERATION ====================

let eventIdCounter = 0
function generateEventId(): string {
  return `event_${Date.now()}_${++eventIdCounter}`
}

// ==================== PROBABILITY ROLLING ====================

export function rollForEvent(
  scoutsExploring: number,
  soldiersOnGuard: number,
  guardPostCount: number,
  foodStored: number,
  raidModifier: number
): string {
  const probs = calculateEventProbabilities(
    BASE_EVENT_PROBABILITIES,
    scoutsExploring,
    soldiersOnGuard,
    guardPostCount,
    foodStored,
    raidModifier
  )

  const roll = Math.random()
  let cumulative = 0

  // Roll through probabilities
  cumulative += probs.nothing
  if (roll < cumulative) return 'nothing'

  cumulative += probs.resourceFind
  if (roll < cumulative) return 'resourceFind'

  cumulative += probs.resourceDiscovery
  if (roll < cumulative) return 'resourceDiscovery'

  cumulative += probs.threatWarning
  if (roll < cumulative) return 'threatWarning'

  cumulative += probs.raidIncoming
  if (roll < cumulative) return 'raidIncoming'

  cumulative += probs.dangerEncountered
  if (roll < cumulative) return 'dangerEncountered'

  cumulative += probs.specialDiscovery
  if (roll < cumulative) return 'specialDiscovery'

  return 'nothing' // Fallback
}

// ==================== EVENT GENERATION ====================

export function generateResourceFindEvent(
  unlockedResources: ResourceId[],
  scoutCount: number,
  outpostLevel: number
): ResourceFindEvent {
  const resourceId = getRandomUnlockedResource(unlockedResources)
  const range = RESOURCE_FIND_RANGES[resourceId] || { min: 10, max: 50 }

  // Scale amount based on scouts and outpost
  const scoutBonus = 1 + (scoutCount * 0.1)
  const outpostBonus = 1 + (outpostLevel * 0.15)
  const baseAmount = getRandomInRange(range.min, range.max)
  const amount = Math.floor(baseAmount * scoutBonus * outpostBonus)

  const messages = RESOURCE_FIND_MESSAGES[resourceId] || ["Your scouts found resources!"]

  return {
    id: generateEventId(),
    type: 'resourceFind',
    title: 'Resources Found',
    description: getRandomMessage(messages),
    rarity: 'common',
    timestamp: Date.now(),
    resourceId,
    amount,
  }
}

export function generateResourceDiscoveryEvent(
  resourceId: string
): ResourceDiscoveryEvent | null {
  const discovery = RESOURCE_DISCOVERY_MESSAGES[resourceId]
  if (!discovery) return null

  return {
    id: generateEventId(),
    type: 'resourceDiscovery',
    title: discovery.title,
    description: discovery.description,
    rarity: 'uncommon',
    timestamp: Date.now(),
    resourceId,
  }
}

export function generateThreatWarningEvent(
  scoutsExploring: number
): ThreatWarningEvent {
  // Determine raid strength
  const strengthRoll = Math.random()
  let strength: number
  if (strengthRoll < RAID_STRENGTH_RANGES.minor.weight) {
    strength = getRandomInRange(RAID_STRENGTH_RANGES.minor.min, RAID_STRENGTH_RANGES.minor.max)
  } else if (strengthRoll < RAID_STRENGTH_RANGES.minor.weight + RAID_STRENGTH_RANGES.major.weight) {
    strength = getRandomInRange(RAID_STRENGTH_RANGES.major.min, RAID_STRENGTH_RANGES.major.max)
  } else {
    strength = getRandomInRange(RAID_STRENGTH_RANGES.predator.min, RAID_STRENGTH_RANGES.predator.max)
  }

  // Calculate warning time based on scouts
  const warningTime = Math.min(
    WARNING_TIMES.maxWarning,
    WARNING_TIMES.base + (scoutsExploring * WARNING_TIMES.perScout)
  )

  return {
    id: generateEventId(),
    type: 'threatWarning',
    title: 'Threat Detected',
    description: getRandomMessage(THREAT_WARNING_MESSAGES),
    rarity: 'uncommon',
    timestamp: Date.now(),
    raidStrength: strength,
    warningTime,
  }
}

export function generateRaidEvent(
  scoutsExploring: number
): RaidEvent {
  // Determine raid strength
  const strengthRoll = Math.random()
  let strength: number
  if (strengthRoll < RAID_STRENGTH_RANGES.minor.weight) {
    strength = getRandomInRange(RAID_STRENGTH_RANGES.minor.min, RAID_STRENGTH_RANGES.minor.max)
  } else if (strengthRoll < RAID_STRENGTH_RANGES.minor.weight + RAID_STRENGTH_RANGES.major.weight) {
    strength = getRandomInRange(RAID_STRENGTH_RANGES.major.min, RAID_STRENGTH_RANGES.major.max)
  } else {
    strength = getRandomInRange(RAID_STRENGTH_RANGES.predator.min, RAID_STRENGTH_RANGES.predator.max)
  }

  // Warning time with no scout patrol is shorter
  const warningTime = scoutsExploring > 0
    ? WARNING_TIMES.base + (scoutsExploring * WARNING_TIMES.perScout)
    : WARNING_TIMES.noScoutWarning

  const arrivalTime = Date.now() + (warningTime * 1000)

  return {
    id: generateEventId(),
    type: 'raidIncoming',
    title: 'Raid Incoming!',
    description: getRandomMessage(RAID_MESSAGES),
    rarity: 'common',
    timestamp: Date.now(),
    strength,
    arrivalTime,
  }
}

export function generateDangerEvent(): DangerEvent {
  // Determine consequence
  const roll = Math.random()
  let consequence: DangerEvent['consequence']

  if (roll < 0.4) {
    consequence = 'scoutInjured'
  } else if (roll < 0.55) {
    consequence = 'scoutKilled'
  } else if (roll < 0.75) {
    consequence = 'immediateRaid'
  } else {
    consequence = 'raidChanceIncrease'
  }

  const messages = DANGER_MESSAGES[consequence]

  return {
    id: generateEventId(),
    type: 'dangerEncountered',
    title: 'Danger!',
    description: getRandomMessage(messages),
    rarity: 'rare',
    timestamp: Date.now(),
    consequence,
  }
}

export function generateSpecialDiscoveryEvent(): SpecialDiscoveryEvent {
  // Random bonus type
  const types: SpecialDiscoveryEvent['bonusType'][] = [
    'gatheringRate', 'storageCapacity', 'resourceCache', 'defenseBonus'
  ]
  const bonusType = types[Math.floor(Math.random() * types.length)]

  let bonusValue: number
  let bonusResource: string | undefined

  switch (bonusType) {
    case 'gatheringRate':
      bonusValue = getRandomInRange(5, 15)
      break
    case 'storageCapacity':
      bonusValue = getRandomInRange(10, 25)
      break
    case 'resourceCache':
      bonusValue = getRandomInRange(300, 800)
      bonusResource = 'crumbs'
      break
    case 'defenseBonus':
      bonusValue = getRandomInRange(5, 15)
      break
    default:
      bonusValue = 10
  }

  const messages = SPECIAL_DISCOVERY_MESSAGES[bonusType]

  return {
    id: generateEventId(),
    type: 'specialDiscovery',
    title: 'Remarkable Discovery!',
    description: getRandomMessage(messages),
    rarity: 'legendary',
    timestamp: Date.now(),
    bonusType,
    bonusValue,
    bonusResource,
  }
}

export function generateBossDiscoveryEvent(
  bosses: Record<BossId, Boss>,
  scoutCount: number,
  soldierCount: number
): BossDiscoveredEvent | null {
  const discoverable = getDiscoverableBosses(bosses, scoutCount, soldierCount)

  if (discoverable.length === 0) return null

  // Pick a random boss to discover
  const boss = discoverable[Math.floor(Math.random() * discoverable.length)]

  return {
    id: generateEventId(),
    type: 'bossDiscovered',
    title: boss.title,
    description: BOSS_DISCOVERY_MESSAGES[boss.id] || `A great threat has been discovered!`,
    rarity: 'legendary',
    timestamp: Date.now(),
    bossId: boss.id,
  }
}

// ==================== RAID RESOLUTION ====================

export function createActiveRaid(event: RaidEvent | ThreatWarningEvent): ActiveRaid {
  const isRaidEvent = event.type === 'raidIncoming'
  const strength = isRaidEvent
    ? (event as RaidEvent).strength
    : (event as ThreatWarningEvent).raidStrength
  const arrivalTime = isRaidEvent
    ? (event as RaidEvent).arrivalTime
    : Date.now() + ((event as ThreatWarningEvent).warningTime * 1000)
  const warningTime = isRaidEvent
    ? ((event as RaidEvent).arrivalTime - Date.now()) / 1000
    : (event as ThreatWarningEvent).warningTime

  // Determine enemy type and count based on raid strength
  const enemyType = getEnemyTypeForRaid(strength)
  const enemyCount = getEnemyCount(enemyType, strength)

  return {
    id: event.id,
    strength,
    arrivalTime,
    warningTime,
    description: event.description,
    enemyType,
    enemyCount,
  }
}

export function resolveRaidCombat(
  raid: ActiveRaid,
  colonyDefense: number,
  resources: Record<string, { amount: number }>,
  soldierCount: number,
  workerCount: number
): RaidResult {
  const ratio = colonyDefense / raid.strength

  let outcome: RaidOutcome
  let soldiersInjured = 0
  let soldiersKilled = 0
  let workersKilled = 0
  const resourcesLost: Record<string, number> = {}
  const resourcesGained: Record<string, number> = {}

  if (ratio >= COMBAT_CONSTANTS.crushingVictoryThreshold) {
    outcome = 'crushingVictory'
    // Bonus resources from defeated enemies
    resourcesGained['crumbs'] = getRandomInRange(50, 150)
  } else if (ratio >= COMBAT_CONSTANTS.victoryThreshold) {
    outcome = 'victory'
  } else if (ratio >= COMBAT_CONSTANTS.costlyVictoryThreshold) {
    outcome = 'costlyVictory'
    soldiersInjured = getRandomInRange(
      COMBAT_CONSTANTS.costlyVictoryInjuries.min,
      Math.min(COMBAT_CONSTANTS.costlyVictoryInjuries.max, soldierCount)
    )
  } else if (ratio >= COMBAT_CONSTANTS.defeatThreshold) {
    outcome = 'defeat'
    // Resource loss
    const lossPercent = getRandomInRange(
      COMBAT_CONSTANTS.defeatResourceLoss.min * 100,
      COMBAT_CONSTANTS.defeatResourceLoss.max * 100
    ) / 100
    resourcesLost['crumbs'] = Math.floor((resources['crumbs']?.amount || 0) * lossPercent)

    soldiersInjured = getRandomInRange(
      COMBAT_CONSTANTS.defeatInjuries.min,
      Math.min(COMBAT_CONSTANTS.defeatInjuries.max, soldierCount)
    )
  } else {
    outcome = 'devastatingDefeat'
    // Heavy resource loss
    const lossPercent = getRandomInRange(
      COMBAT_CONSTANTS.devastatingResourceLoss.min * 100,
      COMBAT_CONSTANTS.devastatingResourceLoss.max * 100
    ) / 100
    resourcesLost['crumbs'] = Math.floor((resources['crumbs']?.amount || 0) * lossPercent)
    resourcesLost['water'] = Math.floor((resources['water']?.amount || 0) * lossPercent * 0.5)

    soldiersKilled = getRandomInRange(
      COMBAT_CONSTANTS.devastatingSoldierDeaths.min,
      Math.min(COMBAT_CONSTANTS.devastatingSoldierDeaths.max, soldierCount)
    )
    workersKilled = getRandomInRange(
      COMBAT_CONSTANTS.devastatingWorkerDeaths.min,
      Math.min(COMBAT_CONSTANTS.devastatingWorkerDeaths.max, workerCount)
    )
  }

  const messages = RAID_OUTCOME_MESSAGES[outcome]

  return {
    outcome,
    defenseStrength: colonyDefense,
    raidStrength: raid.strength,
    resourcesLost,
    resourcesGained,
    soldiersInjured,
    soldiersKilled,
    workersKilled,
    description: getRandomMessage(messages),
  }
}

// ==================== BOSS FIGHT RESOLUTION ====================

export function startBossFight(bossId: BossId, soldiersCommitted: number): BossFight {
  return {
    bossId,
    soldiersCommitted,
    startTime: Date.now(),
    duration: BOSS_FIGHT_CONSTANTS.fightDuration,
    inProgress: true,
  }
}

export function resolveBossFightCombat(
  fight: BossFight,
  boss: Boss
): BossFightResult {
  const soldierPower = fight.soldiersCommitted * COMBAT_CONSTANTS.soldierBasePower
  const ratio = soldierPower / boss.strength

  let victory = false
  let soldiersLost = 0
  let rewards = boss.rewards

  if (ratio >= BOSS_FIGHT_CONSTANTS.victoryThreshold) {
    victory = true
    soldiersLost = 0
  } else if (ratio >= BOSS_FIGHT_CONSTANTS.partialVictoryThreshold) {
    victory = true
    // Lost some soldiers but still won
    soldiersLost = Math.ceil(fight.soldiersCommitted * (1 - ratio) * 0.5)
  } else {
    victory = false
    // All committed soldiers die
    soldiersLost = fight.soldiersCommitted
    rewards = [] // No rewards on defeat
  }

  const description = victory
    ? `The ${boss.name} has been defeated! Your soldiers return victorious.`
    : `Your soldiers were overwhelmed by ${boss.title}. None returned.`

  return {
    bossId: fight.bossId,
    victory,
    soldiersCommitted: fight.soldiersCommitted,
    soldiersLost,
    rewards: victory ? rewards : [],
    description,
  }
}

// ==================== DEFENSE CALCULATION ====================

export function calculateColonyDefense(
  soldiersOnGuard: number,
  injuredSoldiers: number,
  guardPostCount: number,
  barracksCount: number,
  defenseBonus: number = 0
): number {
  const activeSoldiers = Math.max(0, soldiersOnGuard - injuredSoldiers)
  const soldierDefense = activeSoldiers * COMBAT_CONSTANTS.soldierBasePower
  const guardPostDefense = guardPostCount * COMBAT_CONSTANTS.guardPostDefense
  const barracksDefense = barracksCount * COMBAT_CONSTANTS.barracksDefense

  const baseDefense = soldierDefense + guardPostDefense + barracksDefense
  const bonusMultiplier = 1 + (defenseBonus / 100)

  return Math.floor(baseDefense * bonusMultiplier)
}

// ==================== OUTCOME PREDICTION ====================

export function predictRaidOutcome(
  colonyDefense: number,
  raidStrength: number
): string {
  const ratio = colonyDefense / raidStrength

  if (ratio >= COMBAT_CONSTANTS.crushingVictoryThreshold) {
    return "Overwhelming victory assured."
  } else if (ratio >= COMBAT_CONSTANTS.victoryThreshold) {
    return "You should prevail."
  } else if (ratio >= COMBAT_CONSTANTS.costlyVictoryThreshold) {
    return "Victory possible, but costly."
  } else if (ratio >= COMBAT_CONSTANTS.defeatThreshold) {
    return "The odds are against you..."
  } else {
    return "Defeat is likely. Prepare for losses."
  }
}

// ==================== MODIFIER MANAGEMENT ====================

export function applyVictoryModifier(state: EventSystemState): EventSystemState {
  return {
    ...state,
    raidChanceModifier: -PROBABILITY_MODIFIERS.victoryRaidReduction,
    raidChanceModifierEndTime: Date.now() + PROBABILITY_MODIFIERS.modifierDuration,
  }
}

export function applyDefeatModifier(state: EventSystemState): EventSystemState {
  return {
    ...state,
    raidChanceModifier: PROBABILITY_MODIFIERS.defeatRaidIncrease,
    raidChanceModifierEndTime: Date.now() + PROBABILITY_MODIFIERS.modifierDuration,
  }
}

export function updateModifiers(state: EventSystemState): EventSystemState {
  if (state.raidChanceModifier !== 0 && Date.now() > state.raidChanceModifierEndTime) {
    return {
      ...state,
      raidChanceModifier: 0,
      raidChanceModifierEndTime: 0,
    }
  }
  return state
}
