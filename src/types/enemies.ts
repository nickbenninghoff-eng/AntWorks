// Enemy Insect Types for Raid Visualization
import { Container } from 'pixi.js'

// ==================== ENEMY TYPES ====================

export type EnemyType = 'rivalAnt' | 'beetle' | 'grasshopper' | 'spider'

export type EnemyState =
  | 'approaching'    // Moving toward mound during warning period
  | 'fighting'       // Combat animation during resolution
  | 'dying'          // Death animation (victory)
  | 'dead'           // Corpse on ground (harvestable)
  | 'retreating'     // Fleeing animation (defeat)
  | 'gone'           // Removed from scene

// ==================== ENEMY VISUALS ====================

export interface EnemyVisuals {
  scale: number
  primaryColor: number      // Main body color
  secondaryColor: number    // Accent color
  eyeColor: number
  legCount: number          // 6 for ants/beetles, 8 for spiders
  hasWings?: boolean
  hasMandibles?: boolean
  hasAntennae?: boolean
  bodySegments: number      // For drawing body parts
}

// Visual configs for each enemy type
export const ENEMY_VISUALS: Record<EnemyType, EnemyVisuals> = {
  rivalAnt: {
    scale: 0.9,
    primaryColor: 0x8B0000,     // Dark red - enemy ants
    secondaryColor: 0x5C0000,
    eyeColor: 0xFFFF00,         // Yellow eyes (hostile)
    legCount: 6,
    hasAntennae: true,
    hasMandibles: true,
    bodySegments: 3
  },
  beetle: {
    scale: 1.4,
    primaryColor: 0x2F1810,     // Dark brown
    secondaryColor: 0x1A0D08,   // Very dark brown
    eyeColor: 0x000000,         // Black eyes
    legCount: 6,
    hasAntennae: true,
    hasMandibles: true,
    bodySegments: 2             // Shell + head
  },
  grasshopper: {
    scale: 1.6,
    primaryColor: 0x556B2F,     // Olive green
    secondaryColor: 0x6B8E23,   // Yellow-green
    eyeColor: 0x000000,
    legCount: 6,                // 2 large hind legs + 4 regular
    hasWings: true,
    hasAntennae: true,
    bodySegments: 3
  },
  spider: {
    scale: 1.8,
    primaryColor: 0x2D2D2D,     // Dark gray
    secondaryColor: 0x1A1A1A,   // Black
    eyeColor: 0xFF0000,         // Red eyes
    legCount: 8,
    hasAntennae: false,
    hasMandibles: true,
    bodySegments: 2             // Cephalothorax + abdomen
  }
}

// ==================== ENEMY INSTANCE ====================

export interface EnemyInstance {
  id: string
  type: EnemyType
  x: number
  y: number
  container: Container      // PixiJS Container
  state: EnemyState
  direction: number         // -1 left, 1 right
  legPhase: number          // For animation

  // Movement
  targetX: number
  targetY: number
  speed: number

  // Combat
  attackPhase: number       // For attack animation timing

  // Death/Corpse
  deathProgress: number     // 0-1 for death animation
  corpseValue: number       // Resource value when harvested
}

// ==================== CORPSE ====================

export interface CorpseInstance {
  id: string
  enemyType: EnemyType
  x: number
  y: number
  container: Container
  totalValue: number        // Total dead insect resources
  remainingValue: number    // What's left to harvest
  scale: number             // Current visual scale
}

// ==================== HELPER FUNCTIONS ====================

// Map raid strength to enemy types (random selection with weights)
export function getEnemyTypeForRaid(strength: number): EnemyType {
  const roll = Math.random()

  if (strength <= 12) {
    // Minor raids: 70% rival ants, 30% beetle
    return roll < 0.7 ? 'rivalAnt' : 'beetle'
  } else if (strength <= 25) {
    // Medium raids: 40% beetle, 40% grasshopper, 20% spider
    if (roll < 0.4) return 'beetle'
    if (roll < 0.8) return 'grasshopper'
    return 'spider'
  } else {
    // Predator raids: 50% spider, 30% grasshopper, 20% beetle
    if (roll < 0.5) return 'spider'
    if (roll < 0.8) return 'grasshopper'
    return 'beetle'
  }
}

// Calculate enemy count based on type and strength
export function getEnemyCount(type: EnemyType, strength: number): number {
  switch (type) {
    case 'rivalAnt':
      // Multiple ants for ant raids (2-6 based on strength)
      return Math.max(2, Math.min(6, Math.ceil(strength / 4)))
    case 'beetle':
      // 1-2 beetles
      return Math.max(1, Math.ceil(strength / 20))
    case 'grasshopper':
      // Always single grasshopper
      return 1
    case 'spider':
      // Always single spider
      return 1
    default:
      return 1
  }
}

// Get enemy speed (pixels per second)
export function getEnemySpeed(type: EnemyType): number {
  switch (type) {
    case 'rivalAnt':
      return 40    // Fast
    case 'beetle':
      return 25    // Slow and steady
    case 'grasshopper':
      return 60    // Can hop quickly
    case 'spider':
      return 35    // Moderate
    default:
      return 30
  }
}

// Get corpse value (deadInsects resource)
export function getCorpseValue(type: EnemyType, strength: number): number {
  const baseValue = {
    rivalAnt: 15,
    beetle: 40,
    grasshopper: 50,
    spider: 65
  }

  // Scale with raid strength
  const strengthMultiplier = 1 + (strength / 50)
  return Math.floor(baseValue[type] * strengthMultiplier)
}
