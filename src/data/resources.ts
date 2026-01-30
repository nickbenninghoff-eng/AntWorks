import Decimal from 'break_infinity.js'
import { Resource, ResourceId } from '../types'

export const initialResources: Record<ResourceId, Resource> = {
  // === Original Resources ===
  crumbs: {
    id: 'crumbs',
    name: 'Crumbs',
    description: 'The primary food source. Click to gather or assign workers.',
    amount: new Decimal(0),
    capacity: new Decimal(100),
    baseCapacity: 100,
    perSecond: new Decimal(0),
    unlocked: true,
    icon: '🍞'
  },
  dirt: {
    id: 'dirt',
    name: 'Dirt',
    description: 'Basic building material for tunnels and chambers.',
    amount: new Decimal(0),
    capacity: new Decimal(50),
    baseCapacity: 50,
    perSecond: new Decimal(0),
    unlocked: true,
    icon: '🟫'
  },
  water: {
    id: 'water',
    name: 'Water Drops',
    description: 'Essential for ant survival. All ants consume water over time.',
    amount: new Decimal(10),  // Start with some water
    capacity: new Decimal(30),
    baseCapacity: 30,
    perSecond: new Decimal(0),
    unlocked: true,
    icon: '💧'
  },
  sand: {
    id: 'sand',
    name: 'Sand Grains',
    description: 'Structural material that strengthens buildings.',
    amount: new Decimal(0),
    capacity: new Decimal(30),
    baseCapacity: 30,
    perSecond: new Decimal(0),
    unlocked: true,
    icon: '🏖️'
  },

  // === New Era 1 Resources ===
  deadInsects: {
    id: 'deadInsects',
    name: 'Dead Insects',
    description: 'Protein-rich food and chitin material. Gathered by Soldiers.',
    amount: new Decimal(0),
    capacity: new Decimal(25),
    baseCapacity: 25,
    perSecond: new Decimal(0),
    unlocked: false,  // Unlocks when Soldiers are available
    icon: '🪲'
  },
  smallPebbles: {
    id: 'smallPebbles',
    name: 'Small Pebbles',
    description: 'Heavy construction material. Gathered by Soldiers.',
    amount: new Decimal(0),
    capacity: new Decimal(30),
    baseCapacity: 30,
    perSecond: new Decimal(0),
    unlocked: false,  // Unlocks when Soldiers are available
    icon: '🪨'
  },
  grassFibers: {
    id: 'grassFibers',
    name: 'Grass Fibers',
    description: 'Binding material for construction. Gathered by Workers.',
    amount: new Decimal(0),
    capacity: new Decimal(40),
    baseCapacity: 40,
    perSecond: new Decimal(0),
    unlocked: false,  // Unlocks when Ant Mound is built (needed for Nursery)
    icon: '🌿'
  },
  nectar: {
    id: 'nectar',
    name: 'Nectar',
    description: 'High-energy food source. Gathered by Foragers.',
    amount: new Decimal(0),
    capacity: new Decimal(20),
    baseCapacity: 20,
    perSecond: new Decimal(0),
    unlocked: false,  // Unlocks when Foragers are available
    icon: '🍯'
  },
  pollen: {
    id: 'pollen',
    name: 'Pollen',
    description: 'Nutrition supplement that boosts larvae growth. Gathered by Foragers.',
    amount: new Decimal(0),
    capacity: new Decimal(25),
    baseCapacity: 25,
    perSecond: new Decimal(0),
    unlocked: false,  // Unlocks when Foragers are available
    icon: '🌸'
  },
  fungalSpores: {
    id: 'fungalSpores',
    name: 'Fungal Spores',
    description: 'Seeds for fungus farms. Gathered by Foragers. Unlocks Era 2 farming.',
    amount: new Decimal(0),
    capacity: new Decimal(15),
    baseCapacity: 15,
    perSecond: new Decimal(0),
    unlocked: false,  // Unlocks when Foragers are available
    icon: '🍄'
  },
  resinDrops: {
    id: 'resinDrops',
    name: 'Resin Drops',
    description: 'Waterproofing and adhesive material. Gathered by Workers.',
    amount: new Decimal(0),
    capacity: new Decimal(20),
    baseCapacity: 20,
    perSecond: new Decimal(0),
    unlocked: false,  // Unlocks when Soldier Barracks is built (needed for Queen's Chamber)
    icon: '💎'
  },
  shedSkin: {
    id: 'shedSkin',
    name: 'Shed Skin',
    description: 'Flexible material from insects. Gathered by Workers.',
    amount: new Decimal(0),
    capacity: new Decimal(25),
    baseCapacity: 25,
    perSecond: new Decimal(0),
    unlocked: false,  // Unlocks when Queen's Chamber is built (needed for Trash Heap)
    icon: '🦎'
  }
}

// Helper to clone resources with fresh Decimal instances
export function cloneResources(): Record<ResourceId, Resource> {
  const cloned: Record<ResourceId, Resource> = {} as Record<ResourceId, Resource>
  for (const [key, resource] of Object.entries(initialResources)) {
    cloned[key as ResourceId] = {
      ...resource,
      amount: new Decimal(resource.amount),
      capacity: new Decimal(resource.capacity),
      perSecond: new Decimal(resource.perSecond)
    }
  }
  return cloned
}
