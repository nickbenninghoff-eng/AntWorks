import { useGameStore } from '../store/gameStore'
import { BuildingId, ResourceId, Building } from '../types'
import { getBuildingCost } from '../data/buildings'
import './BuildingPanel.css'

// Find the next locked building that's closest to being unlocked
function getNextLockedBuilding(buildings: Record<BuildingId, Building>): BuildingId | null {
  const locked = (Object.entries(buildings) as [BuildingId, Building][])
    .filter(([, b]) => !b.unlocked && b.unlockRequirement)

  if (locked.length === 0) return null

  // Sort by progress toward unlock (highest progress first)
  locked.sort(([, a], [, b]) => {
    const aReq = a.unlockRequirement!
    const bReq = b.unlockRequirement!

    // Special requirements go last
    if (aReq.special && !bReq.special) return 1
    if (!aReq.special && bReq.special) return -1
    if (aReq.special && bReq.special) return 0

    // Calculate progress for standard requirements
    const aProgress = aReq.buildingId
      ? buildings[aReq.buildingId].count / (aReq.count || 1)
      : 0
    const bProgress = bReq.buildingId
      ? buildings[bReq.buildingId].count / (bReq.count || 1)
      : 0

    return bProgress - aProgress
  })

  return locked[0][0]
}

const BUILDING_ICONS: Record<BuildingId, string> = {
  // Original buildings
  basicTunnel: '🕳️',
  foodChamber: '🍞',
  waterReservoir: '💧',
  workerQuarters: '🏠',
  antMound: '⛰️',
  // New Era 1 buildings
  nursery: '🍼',
  queensChamber: '👑',
  soldierBarracks: '🛡️',
  guardPost: '🗼',
  foragingStation: '🌾',
  scoutOutpost: '🔭',
  trashHeap: '🗑️',
  theFirstMound: '🏔️'
}

// Style numbers 1-6 for comparison (style-6 is the combined pill+bar)
const STYLE_CLASSES = ['style-1', 'style-2', 'style-3', 'style-4', 'style-5', 'style-6']

function BuildingCard({ buildingId, styleIndex }: { buildingId: BuildingId; styleIndex?: number }) {
  const building = useGameStore((state) => state.buildings[buildingId])
  const resources = useGameStore((state) => state.resources)
  const build = useGameStore((state) => state.build)
  const canAfford = useGameStore((state) => state.canAfford)

  const cost = getBuildingCost(building)
  const affordable = canAfford(cost as Record<ResourceId, number>)
  const atMax = building.maxCount !== undefined && building.count >= building.maxCount

  const effects = building.effects.map(effect => {
    switch (effect.type) {
      case 'storage':
        return `+${effect.value} ${effect.resource} storage`
      case 'housing':
        return `+${effect.value} ${effect.antType} capacity`
      case 'unlock':
        if (effect.antType) {
          return `Unlocks ${effect.antType}s`
        }
        return 'Unlocks new buildings'
      case 'production':
        return `+${effect.value}% production speed`
      case 'productionCost':
        return `${effect.value}% colony production cost`
      case 'gathering':
        return `+${effect.value}% ${effect.resource || 'gathering'} rate`
      case 'defense':
        return `+${effect.value} defense`
      case 'eraProgress':
        return 'Advances to next Era!'
      default:
        return ''
    }
  }).filter(Boolean)

  // Special styling for monuments
  const isMonument = building.isMonument

  // Apply style class if provided
  const styleClass = styleIndex !== undefined ? STYLE_CLASSES[styleIndex % STYLE_CLASSES.length] : 'style-2'

  // Style 6 needs icon separate, then top/bottom sections
  if (styleClass === 'style-6') {
    const handleCardClick = (e: React.MouseEvent) => {
      // Don't trigger if clicking the button directly
      if ((e.target as HTMLElement).closest('.build-btn')) return
      if (affordable && !atMax) {
        build(buildingId)
      }
    }

    return (
      <div
        className={`building-card ${styleClass} ${affordable && !atMax ? '' : 'unaffordable'} ${isMonument ? 'monument' : ''}`}
        onClick={handleCardClick}
      >
        <div className="building-tooltip">
          <div className="tooltip-description">{building.description}</div>
          {effects.length > 0 && (
            <div className="tooltip-effects">
              {effects.map((effect, i) => (
                <span key={i} className="tooltip-effect">{effect}</span>
              ))}
            </div>
          )}
        </div>
        <span className="building-icon">{BUILDING_ICONS[buildingId] || '🏗️'}</span>
        <div className="card-top">
          <div className="building-header">
            <span className="building-name">{building.name}</span>
            <span className="building-count">
              {building.count}{building.maxCount !== undefined ? `/${building.maxCount}` : ''}
            </span>
          </div>
        </div>
        <div className="card-bottom">
          <div className="building-cost">
            {Object.entries(cost).map(([resourceId, amount]) => {
              const resource = resources[resourceId as ResourceId]
              const hasEnough = resource && resource.amount.gte(amount)
              return (
                <span key={resourceId} className={`cost-item ${hasEnough ? '' : 'insufficient'}`}>
                  {resource?.icon || '?'}{amount}
                </span>
              )
            })}
          </div>
          <button
            className={`build-btn ${affordable && !atMax ? '' : 'disabled'} ${isMonument ? 'monument-btn' : ''}`}
            onClick={() => build(buildingId)}
            disabled={!affordable || atMax}
          >
            {atMax ? 'Max' : '+'}
          </button>
        </div>
      </div>
    )
  }

  // Style 5 has icon inside top section
  if (styleClass === 'style-5') {
    return (
      <div className={`building-card ${styleClass} ${affordable && !atMax ? '' : 'unaffordable'} ${isMonument ? 'monument' : ''}`}>
        <div className="card-top">
          <span className="building-icon">{BUILDING_ICONS[buildingId] || '🏗️'}</span>
          <div className="building-header">
            <span className="building-name">{building.name}</span>
            <span className="building-count">
              {building.count}{building.maxCount !== undefined ? `/${building.maxCount}` : ''}
            </span>
          </div>
        </div>
        <div className="card-bottom">
          <div className="building-cost">
            {Object.entries(cost).map(([resourceId, amount]) => {
              const resource = resources[resourceId as ResourceId]
              const hasEnough = resource && resource.amount.gte(amount)
              return (
                <span key={resourceId} className={`cost-item ${hasEnough ? '' : 'insufficient'}`}>
                  {resource?.icon || '?'}{amount}
                </span>
              )
            })}
          </div>
          <button
            className={`build-btn ${affordable && !atMax ? '' : 'disabled'} ${isMonument ? 'monument-btn' : ''}`}
            onClick={() => build(buildingId)}
            disabled={!affordable || atMax}
          >
            {atMax ? 'Max' : '+'}
          </button>
        </div>
        <p className="building-description">{building.description}</p>
      </div>
    )
  }

  return (
    <div className={`building-card ${styleClass} ${affordable && !atMax ? '' : 'unaffordable'} ${isMonument ? 'monument' : ''}`}>
      {/* Icon - grid column 1, spans rows */}
      <span className="building-icon">{BUILDING_ICONS[buildingId] || '🏗️'}</span>

      {/* Header - grid column 2, row 1 */}
      <div className="building-header">
        <span className="building-name">{building.name}</span>
        <span className="building-count">
          {building.count}{building.maxCount !== undefined ? `/${building.maxCount}` : ''}
        </span>
      </div>

      {/* Build button - grid column 3, spans rows */}
      <button
        className={`build-btn ${affordable && !atMax ? '' : 'disabled'} ${isMonument ? 'monument-btn' : ''}`}
        onClick={() => build(buildingId)}
        disabled={!affordable || atMax}
      >
        {atMax ? 'Max' : '+'}
      </button>

      {/* Cost - grid column 2, row 2 */}
      <div className="building-cost">
        {Object.entries(cost).map(([resourceId, amount]) => {
          const resource = resources[resourceId as ResourceId]
          const hasEnough = resource && resource.amount.gte(amount)
          return (
            <span key={resourceId} className={`cost-item ${hasEnough ? '' : 'insufficient'}`}>
              {resource?.icon || '?'}{amount}
            </span>
          )
        })}
      </div>

      {/* Description - shown on hover, full width */}
      <p className="building-description">{building.description}</p>
    </div>
  )
}

// Locked building card showing next unlock
function LockedBuildingCard({ buildingId }: { buildingId: BuildingId }) {
  const building = useGameStore((state) => state.buildings[buildingId])
  const buildings = useGameStore((state) => state.buildings)

  if (!building.unlockRequirement) return null

  const req = building.unlockRequirement
  let progress = 0
  let progressText = req.description

  // Calculate progress for standard requirements
  if (req.buildingId && req.count) {
    const current = buildings[req.buildingId].count
    progress = Math.min(current / req.count, 1)
    const remaining = req.count - current
    if (remaining > 0) {
      progressText = `Build ${remaining} more ${buildings[req.buildingId].name}${remaining > 1 ? 's' : ''}`
    } else {
      progressText = 'Unlocking...'
    }
  }

  // Format effects
  const effects = building.effects.map(effect => {
    switch (effect.type) {
      case 'storage':
        return `+${effect.value} ${effect.resource} storage`
      case 'housing':
        return `+${effect.value} ${effect.antType} capacity`
      case 'unlock':
        if (effect.antType) return `Unlocks ${effect.antType}s`
        return 'Unlocks new buildings'
      case 'production':
        return `+${effect.value}% production speed`
      case 'productionCost':
        return `${effect.value}% colony production cost`
      case 'gathering':
        return `+${effect.value}% ${effect.resource || 'gathering'} rate`
      case 'defense':
        return `+${effect.value} defense`
      case 'eraProgress':
        return 'Advances to next Era!'
      default:
        return ''
    }
  }).filter(Boolean)

  return (
    <div className="locked-building-card">
      <div className="locked-overlay">
        <span className="lock-icon">🔒</span>
      </div>
      <span className="building-icon">{BUILDING_ICONS[buildingId] || '🏗️'}</span>
      <div className="locked-info">
        <div className="locked-header">
          <span className="building-name">{building.name}</span>
        </div>
        <div className="locked-description">{building.description}</div>
        {effects.length > 0 && (
          <div className="locked-effects">
            {effects.map((effect, i) => (
              <span key={i} className="locked-effect">{effect}</span>
            ))}
          </div>
        )}
        <div className="unlock-progress">
          <div className="unlock-progress-bar">
            <div
              className="unlock-progress-fill"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <span className="unlock-progress-text">{progressText}</span>
        </div>
      </div>
    </div>
  )
}

export function BuildingPanel() {
  const buildings = useGameStore((state) => state.buildings)
  const buildingIds = Object.keys(buildings).filter(
    (id) => buildings[id as BuildingId].unlocked
  ) as BuildingId[]

  // Separate monuments from regular buildings
  const regularBuildings = buildingIds.filter(id => !buildings[id].isMonument)
  const monuments = buildingIds.filter(id => buildings[id].isMonument)

  // Find next locked building to show
  const nextLockedId = getNextLockedBuilding(buildings)

  return (
    <div className="building-panel">
      <div className="panel-header">
        <h2>Buildings</h2>
      </div>

      <div className="buildings-list">
        {/* All buildings use Style 6 (index 5) - the combined pill+bar design */}
        {regularBuildings.map((id) => (
          <BuildingCard key={id} buildingId={id} styleIndex={5} />
        ))}
      </div>

      {/* Show next locked building */}
      {nextLockedId && !buildings[nextLockedId].isMonument && (
        <>
          <div className="unlock-divider">
            <span>Coming Soon</span>
          </div>
          <LockedBuildingCard buildingId={nextLockedId} />
        </>
      )}

      {monuments.length > 0 && (
        <>
          <div className="monument-divider">
            <span>Monuments</span>
          </div>
          <div className="buildings-list monuments">
            {monuments.map((id) => (
              <BuildingCard key={id} buildingId={id} />
            ))}
          </div>
        </>
      )}

      {/* Show monument as locked if it's the next unlock */}
      {nextLockedId && buildings[nextLockedId].isMonument && (
        <>
          <div className="monument-divider">
            <span>Monuments</span>
          </div>
          <LockedBuildingCard buildingId={nextLockedId} />
        </>
      )}
    </div>
  )
}
