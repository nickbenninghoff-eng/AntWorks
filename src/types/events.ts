// Event System Types for Era 1: The Age of Uncertainty

import { EnemyType } from './enemies'

// ==================== EVENT TYPES ====================

export type EventType =
  | 'nothing'
  | 'resourceFind'
  | 'resourceDiscovery'
  | 'threatWarning'
  | 'raidIncoming'
  | 'dangerEncountered'
  | 'specialDiscovery'
  | 'bossDiscovered'

export type EventRarity = 'common' | 'uncommon' | 'rare' | 'legendary'

export interface GameEvent {
  id: string
  type: EventType
  title: string
  description: string
  rarity: EventRarity
  timestamp: number
}

export interface ResourceFindEvent extends GameEvent {
  type: 'resourceFind'
  resourceId: string
  amount: number
}

export interface ResourceDiscoveryEvent extends GameEvent {
  type: 'resourceDiscovery'
  resourceId: string
}

export interface ThreatWarningEvent extends GameEvent {
  type: 'threatWarning'
  raidStrength: number
  warningTime: number  // seconds until raid arrives
}

export interface RaidEvent extends GameEvent {
  type: 'raidIncoming'
  strength: number
  arrivalTime: number  // timestamp when raid arrives
}

export interface DangerEvent extends GameEvent {
  type: 'dangerEncountered'
  consequence: 'scoutInjured' | 'scoutKilled' | 'immediateRaid' | 'raidChanceIncrease'
}

export interface SpecialDiscoveryEvent extends GameEvent {
  type: 'specialDiscovery'
  bonusType: 'gatheringRate' | 'storageCapacity' | 'resourceCache' | 'defenseBonus'
  bonusValue: number
  bonusResource?: string
}

export interface BossDiscoveredEvent extends GameEvent {
  type: 'bossDiscovered'
  bossId: string
}

export type AnyGameEvent =
  | ResourceFindEvent
  | ResourceDiscoveryEvent
  | ThreatWarningEvent
  | RaidEvent
  | DangerEvent
  | SpecialDiscoveryEvent
  | BossDiscoveredEvent
  | GameEvent

// ==================== RAID TYPES ====================

export type RaidOutcome =
  | 'crushingVictory'
  | 'victory'
  | 'costlyVictory'
  | 'defeat'
  | 'devastatingDefeat'

export interface ActiveRaid {
  id: string
  strength: number
  arrivalTime: number  // timestamp
  warningTime: number  // how much warning was given
  description: string
  // Enemy visualization
  enemyType: EnemyType
  enemyCount: number
}

export interface RaidResult {
  outcome: RaidOutcome
  defenseStrength: number
  raidStrength: number
  resourcesLost: Record<string, number>
  resourcesGained: Record<string, number>
  soldiersInjured: number
  soldiersKilled: number
  workersKilled: number
  description: string
}

// ==================== BOSS TYPES ====================

export type BossId = 'lurkingSpider' | 'ravenousBeetle' | 'centipede' | 'rivalQueen'

export interface Boss {
  id: BossId
  name: string
  title: string  // e.g., "The Lurking Spider"
  description: string
  flavorText: string
  strength: number
  requiredScouts: number
  requiredSoldiers: number
  rewards: BossReward[]
  defeated: boolean
  discovered: boolean
}

export interface BossReward {
  type: 'gatheringBonus' | 'storageBonus' | 'defenseBonus' | 'resourceUnlock' | 'resourceCache'
  value: number
  resourceId?: string
  description: string
}

export interface BossFight {
  bossId: BossId
  soldiersCommitted: number
  startTime: number
  duration: number  // seconds
  inProgress: boolean
}

export interface BossFightResult {
  bossId: BossId
  victory: boolean
  soldiersCommitted: number
  soldiersLost: number
  rewards: BossReward[]
  description: string
}

// ==================== SCOUT/SOLDIER STATE ====================

export type ScoutAssignment = 'exploring' | 'resting'
export type SoldierAssignment = 'onGuard' | 'resting' | 'expedition'

export interface ScoutState {
  assignment: ScoutAssignment
  isInjured: boolean
  injuryEndTime?: number  // timestamp when injury heals
}

export interface SoldierState {
  assignment: SoldierAssignment
  isInjured: boolean
  injuryEndTime?: number
}

// ==================== EVENT SYSTEM STATE ====================

export interface EventSystemState {
  // Event history
  recentEvents: AnyGameEvent[]
  maxRecentEvents: number

  // Event timing
  lastEventCheck: number
  eventCheckInterval: number  // milliseconds

  // Active threats
  activeRaid: ActiveRaid | null
  activeBossFight: BossFight | null

  // Last raid result (for visualization)
  lastRaidResult: RaidResult | null
  lastResolvedRaidId: string | null

  // Threat awareness (for UI visibility)
  hasEverHadThreat: boolean

  // Discovery tracking
  discoveredResources: string[]  // Resources discovered through exploration

  // Boss state
  discoveredBosses: BossId[]
  defeatedBosses: BossId[]

  // Modifiers
  raidChanceModifier: number  // Temporary modifier (e.g., after victory/defeat)
  raidChanceModifierEndTime: number

  // Scout/Soldier assignments
  scoutsExploring: number
  scoutsResting: number
  soldiersOnGuard: number
  soldiersResting: number

  // Injury tracking
  injuredScouts: number
  injuredSoldiers: number
  lastScoutRecovery: number
  lastSoldierRecovery: number

  // Statistics
  totalRaidsDefeated: number
  totalRaidsLost: number
  totalBossesDefeated: number
}

// ==================== EVENT PROBABILITIES ====================

export interface EventProbabilities {
  nothing: number
  resourceFind: number
  resourceDiscovery: number
  threatWarning: number
  raidIncoming: number
  dangerEncountered: number
  specialDiscovery: number
}

// Default probabilities (modified by scouts, soldiers, colony state)
// Note: threatWarning and raidIncoming reduced to 50% of original values for better early game balance
export const BASE_EVENT_PROBABILITIES: EventProbabilities = {
  nothing: 0.525,        // Increased to compensate for reduced threat probabilities
  resourceFind: 0.25,
  resourceDiscovery: 0.05,
  threatWarning: 0.05,   // Reduced from 0.10 (50%)
  raidIncoming: 0.075,   // Reduced from 0.15 (50%)
  dangerEncountered: 0.04,
  specialDiscovery: 0.01
}
