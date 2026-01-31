import { ResourceId } from '../types'
import { EventProbabilities, RaidOutcome } from '../types/events'

// ==================== EVENT MESSAGES ====================

export const NOTHING_MESSAGES = [
  "Your scouts return empty-handed. The darkness yielded nothing today.",
  "The unknown remains unknowable. Your scouts found nothing of note.",
  "Silence in the void. Your scouts report nothing unusual.",
  "The world beyond offers no gifts today.",
  "Your scouts searched far, but found only emptiness.",
]

export const RESOURCE_FIND_MESSAGES: Record<string, string[]> = {
  crumbs: [
    "Your scouts discovered a forgotten crumb pile!",
    "The darkness yields its treasures... scattered crumbs found!",
    "A feast abandoned by giants! Your scouts return with crumbs.",
    "Your scouts stumbled upon a bounty of crumbs!",
  ],
  water: [
    "Your scouts found droplets clinging to a leaf!",
    "A precious water cache discovered in the unknown!",
    "Moisture in the darkness! Your scouts return with water.",
    "Your scouts located a hidden water source!",
  ],
  dirt: [
    "Rich soil discovered! Your scouts mark the location.",
    "Your scouts found deposits of useful dirt.",
    "The earth provides. Dirt deposits located.",
  ],
  sand: [
    "Fine sand discovered in the unknown reaches!",
    "Your scouts found granules perfect for building.",
    "Sand deposits uncovered beyond the colony.",
  ],
  grassFibers: [
    "Your scouts found dried grass fibers!",
    "Useful plant matter discovered in the wild.",
    "Fibrous materials recovered from the unknown.",
  ],
  nectar: [
    "Sweet nectar droplets found by your scouts!",
    "The darkness holds sweetness! Nectar discovered.",
    "Your scouts return sticky with precious nectar.",
  ],
  pollen: [
    "Golden pollen dust found by your scouts!",
    "Your scouts discovered pollen deposits.",
    "Nutritious pollen recovered from the unknown.",
  ],
  fungalSpores: [
    "Strange spores found growing in darkness.",
    "Your scouts discovered fungal colonies.",
    "Mysterious spores retrieved from the void.",
  ],
  deadInsects: [
    "Your scouts found the remains of fallen insects.",
    "Protein-rich insect carcasses discovered!",
    "The dead provide for the living. Insect remains found.",
  ],
  smallPebbles: [
    "Useful pebbles discovered in the wild.",
    "Your scouts return with building stones.",
    "Small but sturdy pebbles located.",
  ],
  resinDrops: [
    "Precious resin drops found by your scouts!",
    "Sticky amber substance discovered.",
    "Your scouts return with golden resin.",
  ],
  shedSkin: [
    "Shed skin discovered in the unknown.",
    "Your scouts found discarded molt.",
    "Useful organic material recovered.",
  ],
}

export const RESOURCE_DISCOVERY_MESSAGES: Record<string, { title: string; description: string }> = {
  nectar: {
    title: "A Strange Sweet Substance",
    description: "Your scouts found something golden and sweet. They've learned to recognize and gather it. Nectar is now available!",
  },
  pollen: {
    title: "Dust of Flowers",
    description: "Fine golden powder clings to your scouts. They've discovered how to collect it. Pollen is now available!",
  },
  fungalSpores: {
    title: "Spores of the Deep",
    description: "Strange growths in the darkness release clouds of spores. Your scouts have learned their secrets. Fungal Spores are now available!",
  },
  resinDrops: {
    title: "Amber Tears",
    description: "Sticky golden drops that harden like stone. Your scouts recognize their value. Resin Drops are now available!",
  },
  deadInsects: {
    title: "The Fallen",
    description: "The remains of other creatures litter the unknown. Your soldiers can now gather these. Dead Insects are now available!",
  },
  smallPebbles: {
    title: "Stones of the Earth",
    description: "Tiny stones, perfect for building and reinforcement. Your soldiers can now gather these. Small Pebbles are now available!",
  },
}

export const THREAT_WARNING_MESSAGES = [
  "Your scouts sense something stirring in the darkness...",
  "Danger approaches. Your scouts felt it before seeing it.",
  "The unknown grows hostile. Something comes.",
  "Your scouts return in haste - they were followed.",
  "Shadows move with purpose toward your colony.",
]

export const RAID_MESSAGES = [
  "From the void they come! Defend the colony!",
  "Enemies emerge from the darkness!",
  "The unknown disgorges its horrors!",
  "Hostile creatures descend upon your colony!",
  "The darkness attacks! Stand ready!",
]

export const DANGER_MESSAGES = {
  scoutInjured: [
    "One of your scouts returns wounded from the unknown.",
    "The darkness bit back. A scout is injured.",
    "Your scout escaped... barely. They need time to recover.",
  ],
  scoutKilled: [
    "A scout ventured too far... and did not return.",
    "The unknown claims another. A scout is lost forever.",
    "Silence where there should be return. Your scout is gone.",
  ],
  immediateRaid: [
    "Your scouts led danger straight to the colony!",
    "Something followed your scouts home!",
    "The exploration awakened something terrible!",
  ],
  raidChanceIncrease: [
    "Your scouts' activity has drawn attention...",
    "The darkness noticed your colony. Danger increases.",
    "Something out there is now aware of you.",
  ],
}

export const SPECIAL_DISCOVERY_MESSAGES = {
  gatheringRate: [
    "Your scouts discovered efficient gathering routes!",
    "The unknown reveals its patterns. Gathering improved!",
    "Ancient insect trails found. Resource collection enhanced!",
  ],
  storageCapacity: [
    "Your scouts found an expandable cache site!",
    "New storage possibilities discovered!",
    "The colony can grow larger thanks to this discovery!",
  ],
  resourceCache: [
    "A massive cache of resources discovered!",
    "The darkness yields a great bounty!",
    "Fortune smiles! Vast resources found!",
  ],
  defenseBonus: [
    "Your scouts found defensible positions!",
    "Strategic advantages discovered!",
    "The terrain can be used to your advantage!",
  ],
}

export const BOSS_DISCOVERY_MESSAGES: Record<string, string> = {
  lurkingSpider: "Your scouts fled in terror... They speak of a GREAT SPIDER lurking beyond.",
  ravenousBeetle: "The ground trembles. Your scouts witnessed a MASSIVE BEETLE in the unknown.",
  centipede: "A hundred legs, a hundred deaths. Your scouts barely escaped THE CENTIPEDE.",
  rivalQueen: "Enemy scouts spotted. Somewhere out there... A RIVAL QUEEN builds her army.",
}

// ==================== RAID OUTCOMES ====================

export const RAID_OUTCOME_MESSAGES: Record<RaidOutcome, string[]> = {
  crushingVictory: [
    "A crushing victory! The enemy flees in terror!",
    "Your soldiers routed them completely! Resources captured!",
    "Total dominance! The attackers were annihilated!",
  ],
  victory: [
    "Victory! Your soldiers held the line!",
    "The enemy retreats! Your colony is safe!",
    "Your defenders prevailed! The threat is gone!",
  ],
  costlyVictory: [
    "Victory... but at a cost. Some soldiers are wounded.",
    "The enemy fell, but not without a fight. Soldiers injured.",
    "We won, but barely. Our defenders need time to recover.",
  ],
  defeat: [
    "Defeat. The enemy took what they wanted and left.",
    "Your defenders were overwhelmed. Resources stolen.",
    "The colony bleeds. We could not stop them.",
  ],
  devastatingDefeat: [
    "Devastation. The enemy ravaged the colony without mercy.",
    "A massacre. Soldiers fallen. Workers slain. Resources plundered.",
    "The darkness consumed us. So much lost...",
  ],
}

// ==================== PROBABILITY MODIFIERS ====================

export const PROBABILITY_MODIFIERS = {
  // Scout modifiers (reduced by 50%)
  perScoutResourceFind: 0.015,     // +1.5% per scout exploring
  perScoutResourceDiscovery: 0.0075, // +0.75% per scout
  perScoutThreatWarning: 0.01,     // +1% per scout (better detection)
  perScoutDanger: 0.0025,          // +0.25% per scout (exploration risk)
  perScoutSpecial: 0.0015,         // +0.15% per scout

  // Soldier modifiers
  perSoldierRaidReduction: 0.005,  // -0.5% per soldier on guard
  perGuardPostRaidReduction: 0.01, // -1% per guard post

  // Colony state modifiers
  perFoodStoredRaidIncrease: 0.002, // +0.2% per 100 food over 200
  foodThreshold: 200,               // Start increasing raid chance above this

  // Temporary modifiers
  victoryRaidReduction: 0.05,       // -5% after victory
  defeatRaidIncrease: 0.05,         // +5% after defeat
  modifierDuration: 300000,         // 5 minutes in milliseconds
}

// ==================== RESOURCE FIND AMOUNTS ====================

export const RESOURCE_FIND_RANGES: Record<string, { min: number; max: number }> = {
  crumbs: { min: 50, max: 200 },
  water: { min: 20, max: 80 },
  dirt: { min: 30, max: 100 },
  sand: { min: 20, max: 60 },
  grassFibers: { min: 10, max: 40 },
  nectar: { min: 10, max: 30 },
  pollen: { min: 5, max: 20 },
  fungalSpores: { min: 5, max: 15 },
  deadInsects: { min: 5, max: 20 },
  smallPebbles: { min: 10, max: 30 },
  resinDrops: { min: 3, max: 12 },
  shedSkin: { min: 3, max: 10 },
}

// ==================== RAID STRENGTH RANGES ====================

export const RAID_STRENGTH_RANGES = {
  minor: { min: 5, max: 12, weight: 0.6 },
  major: { min: 15, max: 25, weight: 0.3 },
  predator: { min: 30, max: 50, weight: 0.1 },
}

// ==================== WARNING TIMES ====================

export const WARNING_TIMES = {
  base: 15,              // Base warning time in seconds
  perScout: 5,           // Additional seconds per scout on patrol
  maxWarning: 60,        // Maximum warning time
  noScoutWarning: 10,    // Warning time with no scouts
}

// ==================== COMBAT CONSTANTS ====================

export const COMBAT_CONSTANTS = {
  soldierBasePower: 5,
  guardPostDefense: 10,
  barracksDefense: 2,
  injuryDuration: 60000, // 60 seconds in milliseconds

  // Outcome thresholds (defense / threat ratio)
  crushingVictoryThreshold: 1.5,
  victoryThreshold: 1.0,
  costlyVictoryThreshold: 0.75,
  defeatThreshold: 0.5,
  // Below defeat threshold = devastating defeat

  // Loss amounts
  costlyVictoryInjuries: { min: 1, max: 2 },
  defeatResourceLoss: { min: 0.1, max: 0.2 },
  defeatInjuries: { min: 2, max: 4 },
  devastatingResourceLoss: { min: 0.3, max: 0.5 },
  devastatingSoldierDeaths: { min: 1, max: 3 },
  devastatingWorkerDeaths: { min: 1, max: 3 },
}

// ==================== BOSS FIGHT CONSTANTS ====================

export const BOSS_FIGHT_CONSTANTS = {
  fightDuration: 45000,  // 45 seconds
  victoryThreshold: 1.0, // Need at least equal strength to win
  partialVictoryThreshold: 0.8, // Can win with some losses
  // Below partial = defeat, boss remains, soldiers die
}

// ==================== HELPER FUNCTIONS ====================

export function getRandomMessage(messages: string[]): string {
  return messages[Math.floor(Math.random() * messages.length)]
}

export function getRandomInRange(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function calculateEventProbabilities(
  baseProbs: EventProbabilities,
  scoutsExploring: number,
  soldiersOnGuard: number,
  guardPostCount: number,
  foodStored: number,
  raidModifier: number
): EventProbabilities {
  const mods = PROBABILITY_MODIFIERS

  // Calculate modified probabilities
  let nothing = baseProbs.nothing
  let resourceFind = baseProbs.resourceFind + (scoutsExploring * mods.perScoutResourceFind)
  let resourceDiscovery = baseProbs.resourceDiscovery + (scoutsExploring * mods.perScoutResourceDiscovery)
  let threatWarning = baseProbs.threatWarning + (scoutsExploring * mods.perScoutThreatWarning)
  let dangerEncountered = baseProbs.dangerEncountered + (scoutsExploring * mods.perScoutDanger)
  let specialDiscovery = baseProbs.specialDiscovery + (scoutsExploring * mods.perScoutSpecial)

  // Raid probability - increases with wealth, decreases with defense
  let raidIncoming = baseProbs.raidIncoming
  raidIncoming -= soldiersOnGuard * mods.perSoldierRaidReduction
  raidIncoming -= guardPostCount * mods.perGuardPostRaidReduction

  // Increase based on food stored
  const excessFood = Math.max(0, foodStored - mods.foodThreshold)
  raidIncoming += (excessFood / 100) * mods.perFoodStoredRaidIncrease

  // Apply temporary modifier
  raidIncoming += raidModifier

  // Clamp raid probability
  raidIncoming = Math.max(0.02, Math.min(0.4, raidIncoming))

  // Adjust "nothing" to make probabilities sum to 1
  const totalNonNothing = resourceFind + resourceDiscovery + threatWarning +
    raidIncoming + dangerEncountered + specialDiscovery
  nothing = Math.max(0.1, 1 - totalNonNothing)

  return {
    nothing,
    resourceFind,
    resourceDiscovery,
    threatWarning,
    raidIncoming,
    dangerEncountered,
    specialDiscovery
  }
}

// Get a random resource that the colony has unlocked
export function getRandomUnlockedResource(unlockedResources: ResourceId[]): ResourceId {
  // Weight toward common resources
  const commonResources: ResourceId[] = ['crumbs', 'water', 'dirt', 'sand']
  const available = unlockedResources.filter(r => commonResources.includes(r))

  if (available.length > 0 && Math.random() < 0.7) {
    return available[Math.floor(Math.random() * available.length)]
  }

  return unlockedResources[Math.floor(Math.random() * unlockedResources.length)]
}

// Get next resource that can be discovered through exploration
export function getNextDiscoverableResource(
  discoveredResources: string[],
  scoutCount: number
): string | null {
  const discoveryOrder: { resource: string; requiredScouts: number }[] = [
    { resource: 'nectar', requiredScouts: 1 },
    { resource: 'pollen', requiredScouts: 2 },
    { resource: 'fungalSpores', requiredScouts: 3 },
    { resource: 'resinDrops', requiredScouts: 3 },
  ]

  for (const entry of discoveryOrder) {
    if (!discoveredResources.includes(entry.resource) && scoutCount >= entry.requiredScouts) {
      return entry.resource
    }
  }

  return null
}
