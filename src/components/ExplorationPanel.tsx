import { useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { AnyGameEvent } from '../types/events'
import './ExplorationPanel.css'

function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  return `${Math.floor(seconds / 3600)}h ago`
}

function getEventIcon(event: AnyGameEvent): string {
  switch (event.type) {
    case 'resourceFind':
      return '🎁'
    case 'resourceDiscovery':
      return '✨'
    case 'threatWarning':
      return '⚠️'
    case 'raidIncoming':
      return '⚔️'
    case 'dangerEncountered':
      return '💀'
    case 'specialDiscovery':
      return '🌟'
    case 'bossDiscovered':
      return '👹'
    default:
      return '📜'
  }
}

function RecentEvent({ event }: { event: AnyGameEvent }) {
  return (
    <div className={`recent-event event-${event.type}`}>
      <span className="event-icon">{getEventIcon(event)}</span>
      <div className="event-content">
        <span className="event-description">{event.description}</span>
        <span className="event-time">{formatTimeAgo(event.timestamp)}</span>
      </div>
    </div>
  )
}

function ScoutAssignment() {
  const scouts = useGameStore((state) => state.ants.scout)
  const eventSystem = useGameStore((state) => state.eventSystem)
  const setScoutsExploring = useGameStore((state) => state.setScoutsExploring)

  if (!scouts.unlocked || scouts.count === 0) {
    return (
      <div className="scout-assignment locked">
        <div className="assignment-message">
          Build a Scout Outpost to unlock scouts.
        </div>
      </div>
    )
  }

  const exploring = eventSystem.scoutsExploring
  const resting = eventSystem.scoutsResting
  const injured = eventSystem.injuredScouts
  const available = scouts.count - injured

  return (
    <div className="scout-assignment">
      <div className="assignment-header">
        <span className="assignment-label">Scout Assignment</span>
        <span className="assignment-count">{scouts.count} total</span>
      </div>

      {injured > 0 && (
        <div className="injured-notice">
          {injured} scout{injured > 1 ? 's' : ''} injured and recovering
        </div>
      )}

      <div className="assignment-controls">
        <div className="assignment-row">
          <span className="row-label">Exploring</span>
          <div className="row-controls">
            <button
              className="assign-btn"
              onClick={() => setScoutsExploring(Math.max(0, exploring - 1))}
              disabled={exploring <= 0}
            >
              -
            </button>
            <span className="assign-count">{exploring}</span>
            <button
              className="assign-btn"
              onClick={() => setScoutsExploring(Math.min(available, exploring + 1))}
              disabled={exploring >= available}
            >
              +
            </button>
          </div>
        </div>

        <div className="assignment-row idle">
          <span className="row-label">Resting</span>
          <span className="assign-count">{resting}</span>
        </div>
      </div>

      <div className="assignment-warning">
        Exploring is fruitful but risky.
      </div>
    </div>
  )
}

export function ExplorationPanel() {
  const [collapsed, setCollapsed] = useState(false)
  const eventSystem = useGameStore((state) => state.eventSystem)
  const scouts = useGameStore((state) => state.ants.scout)

  const recentEvents = eventSystem.recentEvents.slice(0, 5)
  const scoutsExploring = eventSystem.scoutsExploring
  const hasRecentThreat = recentEvents.some(e =>
    e.type === 'threatWarning' || e.type === 'dangerEncountered'
  )

  return (
    <div className={`exploration-panel ${collapsed ? 'collapsed' : ''}`}>
      <div className="panel-header" onClick={() => setCollapsed(!collapsed)}>
        <h3>The Unknown</h3>
        {collapsed && (
          <div className="collapsed-summary">
            <span className="summary-stat">
              {scoutsExploring > 0 ? `${scoutsExploring} exploring` : 'idle'}
            </span>
            {hasRecentThreat && <span className="summary-alert">⚠️</span>}
          </div>
        )}
        <span className="collapse-icon">{collapsed ? '▶' : '▼'}</span>
      </div>

      {!collapsed && (
        <>
          <div className="exploration-intro">
            {scouts.unlocked && scouts.count > 0 ? (
              <p>
                {eventSystem.scoutsExploring > 0
                  ? `${eventSystem.scoutsExploring} scout${eventSystem.scoutsExploring > 1 ? 's' : ''} venture into the darkness...`
                  : 'Your scouts await orders to explore.'}
              </p>
            ) : (
              <p>The world beyond is vast and mysterious. Build a Scout Outpost to begin exploration.</p>
            )}
          </div>

          <ScoutAssignment />

          <div className="discoveries-section">
            <div className="section-title">Recent Discoveries</div>
            <div className="discoveries-list">
              {recentEvents.length === 0 ? (
                <div className="no-discoveries">
                  No discoveries yet. Send scouts to explore!
                </div>
              ) : (
                recentEvents.map((event) => (
                  <RecentEvent key={event.id} event={event} />
                ))
              )}
            </div>
          </div>

          {eventSystem.discoveredResources.length > 5 && (
            <div className="discovered-resources">
              <div className="section-title">Discovered Resources</div>
              <div className="resource-tags">
                {eventSystem.discoveredResources
                  .filter(r => !['crumbs', 'dirt', 'water', 'sand', 'grassFibers'].includes(r))
                  .map((resourceId) => (
                    <span key={resourceId} className="resource-tag">
                      {resourceId}
                    </span>
                  ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
