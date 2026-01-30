// Game balance constants

// Tick rate
export const TICK_RATE = 100  // milliseconds between game ticks
export const TICKS_PER_SECOND = 1000 / TICK_RATE

// Click values
export const CRUMBS_PER_CLICK = 1

// Auto-save
export const AUTO_SAVE_INTERVAL = 30000  // 30 seconds

// Offline progress
export const MAX_OFFLINE_TIME = 24 * 60 * 60  // 24 hours in seconds
export const OFFLINE_EFFICIENCY = 0.5  // 50% efficiency when offline

// Production
export const MAX_PRODUCTION_QUEUE = 5

// Display
export const DECIMAL_PLACES = 1  // For displaying resources

// Storage keys
export const SAVE_KEY = 'antworks_save'

// Event System
export const EVENT_CHECK_INTERVAL = 30000  // 30 seconds between event checks
export const RAID_TICK_INTERVAL = 100  // Check raids every 100ms
export const INJURY_RECOVERY_TIME = 60000  // 60 seconds to recover from injury

// Animation
export const ANT_SPEED = 50  // pixels per second
export const CLICK_PARTICLE_COUNT = 5
export const CLICK_PARTICLE_LIFETIME = 500  // milliseconds

// Colors (for PixiJS)
export const COLORS = {
  background: 0x8B4513,      // SaddleBrown - dirt
  tunnel: 0x654321,          // DarkBrown - tunnels
  chamber: 0x3E2723,         // Very dark brown - chambers
  ant: 0x1A1A1A,             // Near black - ants
  crumb: 0xF5DEB3,           // Wheat - crumbs
  water: 0x4FC3F7,           // Light blue - water
  highlight: 0xFFD700,       // Gold - highlights
  text: 0xFFFFFF,            // White - text
  warning: 0xFF5722,         // Deep orange - warnings
  success: 0x4CAF50,         // Green - success
}

// UI Layout
export const PANEL_WIDTH = 250
export const RESOURCE_BAR_HEIGHT = 60
