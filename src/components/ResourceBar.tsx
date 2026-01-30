import { useGameStore } from '../store/gameStore'
import { ResourceId } from '../types'
import { DECIMAL_PLACES } from '../game/constants'
import Decimal from 'break_infinity.js'
import './ResourceBar.css'

function formatNumber(value: Decimal): string {
  if (value.lt(1000)) {
    return value.toFixed(DECIMAL_PLACES)
  } else if (value.lt(1000000)) {
    return value.div(1000).toFixed(1) + 'K'
  } else if (value.lt(1000000000)) {
    return value.div(1000000).toFixed(1) + 'M'
  } else {
    return value.div(1000000000).toFixed(1) + 'B'
  }
}

function formatPerSecond(value: Decimal): string {
  const num = value.toNumber()
  if (num === 0) return ''
  const sign = num > 0 ? '+' : ''
  return `${sign}${value.toFixed(1)}/s`
}

interface ResourceDisplayProps {
  resourceId: ResourceId
}

function ResourceDisplay({ resourceId }: ResourceDisplayProps) {
  const resource = useGameStore((state) => state.resources[resourceId])
  const getCapacity = useGameStore((state) => state.getResourceCapacity)

  const capacity = getCapacity(resourceId)
  const percentage = resource.amount.div(capacity).mul(100).toNumber()
  const isLow = percentage < 20
  const isFull = percentage >= 100

  return (
    <div className={`resource ${isLow ? 'low' : ''} ${isFull ? 'full' : ''}`}>
      <div className="resource-icon">{resource.icon}</div>
      <div className="resource-info">
        <div className="resource-name">{resource.name}</div>
        <div className="resource-amount">
          {formatNumber(resource.amount)} / {formatNumber(capacity)}
          <span className={`resource-rate ${resource.perSecond.lt(0) ? 'negative' : 'positive'}`}>
            {formatPerSecond(resource.perSecond)}
          </span>
        </div>
        <div className="resource-bar-container">
          <div
            className="resource-bar-fill"
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}

export function ResourceBar() {
  const resources = useGameStore((state) => state.resources)

  // Only show unlocked resources
  const unlockedResourceIds = (Object.keys(resources) as ResourceId[])
    .filter(id => resources[id].unlocked)

  return (
    <div className="resource-bar">
      {unlockedResourceIds.map((id) => (
        <ResourceDisplay key={id} resourceId={id} />
      ))}
    </div>
  )
}
