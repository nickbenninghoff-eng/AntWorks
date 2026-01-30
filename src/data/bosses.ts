import { Boss, BossId } from '../types/events'

export const initialBosses: Record<BossId, Boss> = {
  lurkingSpider: {
    id: 'lurkingSpider',
    name: 'Spider',
    title: 'The Lurking Spider',
    description: 'A patient hunter that has claimed territory near your colony.',
    flavorText: `It came from beyond sight, from beyond knowing. Eight legs of death that your scouts barely escaped. It waits out there still, patient as stone, hungry as time. Perhaps it should be dealt with... before it deals with you.`,
    strength: 25,
    requiredScouts: 2,
    requiredSoldiers: 5,
    rewards: [
      {
        type: 'defenseBonus',
        value: 15,
        description: '+15% soldier effectiveness'
      },
      {
        type: 'resourceCache',
        value: 200,
        resourceId: 'crumbs',
        description: 'Salvaged prey: +200 crumbs'
      }
    ],
    defeated: false,
    discovered: false
  },

  ravenousBeetle: {
    id: 'ravenousBeetle',
    name: 'Beetle',
    title: 'The Ravenous Beetle',
    description: 'A massive beetle that devours everything in its path.',
    flavorText: `The ground trembles when it moves. Your scouts speak of a creature armored like stone, with jaws that crush bone and shell alike. It has been drawn by the scent of your growing stores. Feed it... or fight it.`,
    strength: 35,
    requiredScouts: 3,
    requiredSoldiers: 7,
    rewards: [
      {
        type: 'resourceUnlock',
        value: 1,
        resourceId: 'chitin',
        description: 'New resource: Chitin (from beetle shell)'
      },
      {
        type: 'storageBonus',
        value: 20,
        description: '+20% to all storage capacity'
      }
    ],
    defeated: false,
    discovered: false
  },

  centipede: {
    id: 'centipede',
    name: 'Centipede',
    title: 'The Centipede',
    description: 'A swift and venomous predator that strikes without warning.',
    flavorText: `A hundred legs, a thousand deaths. It moves like liquid shadow through the soil, striking from below where none can see. Your scouts lost three of their number learning of its existence. How many more will it take?`,
    strength: 50,
    requiredScouts: 4,
    requiredSoldiers: 10,
    rewards: [
      {
        type: 'gatheringBonus',
        value: 25,
        description: '+25% to all gathering rates'
      },
      {
        type: 'resourceCache',
        value: 500,
        resourceId: 'crumbs',
        description: 'Recovered supplies: +500 crumbs'
      },
      {
        type: 'resourceCache',
        value: 100,
        resourceId: 'water',
        description: 'Found water cache: +100 water'
      }
    ],
    defeated: false,
    discovered: false
  },

  rivalQueen: {
    id: 'rivalQueen',
    name: 'Rival Queen',
    title: 'The Rival Queen',
    description: 'The matriarch of a competing colony that threatens your existence.',
    flavorText: `Somewhere in the endless dark, another queen builds her empire. Your scouts found the signs—enemy foragers, hostile scent trails, the corpses of ants that wandered too far. She knows you exist. She is coming. The only question is whether you find her first.`,
    strength: 75,
    requiredScouts: 5,
    requiredSoldiers: 15,
    rewards: [
      {
        type: 'storageBonus',
        value: 50,
        description: '+50% to all storage capacity'
      },
      {
        type: 'gatheringBonus',
        value: 20,
        description: '+20% to all gathering rates'
      },
      {
        type: 'resourceCache',
        value: 1000,
        resourceId: 'crumbs',
        description: 'Conquered stores: +1000 crumbs'
      },
      {
        type: 'resourceCache',
        value: 300,
        resourceId: 'water',
        description: 'Captured reservoir: +300 water'
      }
    ],
    defeated: false,
    discovered: false
  }
}

export function cloneBosses(): Record<BossId, Boss> {
  const cloned: Record<BossId, Boss> = {} as Record<BossId, Boss>
  for (const [key, boss] of Object.entries(initialBosses)) {
    cloned[key as BossId] = {
      ...boss,
      rewards: boss.rewards.map(r => ({ ...r }))
    }
  }
  return cloned
}

// Get bosses that can potentially be discovered based on current scout/soldier counts
export function getDiscoverableBosses(
  bosses: Record<BossId, Boss>,
  scoutCount: number,
  soldierCount: number
): Boss[] {
  return Object.values(bosses).filter(boss =>
    !boss.discovered &&
    !boss.defeated &&
    scoutCount >= boss.requiredScouts &&
    soldierCount >= boss.requiredSoldiers
  )
}

// Get bosses that have been discovered but not yet defeated
export function getActiveBosses(bosses: Record<BossId, Boss>): Boss[] {
  return Object.values(bosses).filter(boss => boss.discovered && !boss.defeated)
}
