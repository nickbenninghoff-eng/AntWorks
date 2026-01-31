import { useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { BossId, AnyGameEvent } from '../types/events'
import { predictRaidOutcome } from '../game/eventSystem'
import './DefensePanel.css'

function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  return `${Math.floor(seconds / 3600)}h ago`
}

function getDefenseEventIcon(event: AnyGameEvent): string {
  switch (event.type) {
    case 'raidIncoming':
      return '⚔️'
    case 'threatWarning':
      return '⚠️'
    case 'bossDiscovered':
      return '👹'
    default:
      return '🛡️'
  }
}

function RecentDefenseEvent({ event }: { event: AnyGameEvent }) {
  return (
    <div className={`recent-defense-event event-${event.type}`}>
      <span className="event-icon">{getDefenseEventIcon(event)}</span>
      <div className="event-content">
        <span className="event-description">{event.description}</span>
        <span className="event-time">{formatTimeAgo(event.timestamp)}</span>
      </div>
    </div>
  )
}

function formatCountdown(arrivalTime: number): string {
  const remaining = Math.max(0, arrivalTime - Date.now())
  const seconds = Math.ceil(remaining / 1000)
  return `${seconds}s`
}

function SoldierAssignment() {
  const soldiers = useGameStore((state) => state.ants.soldier)
  const eventSystem = useGameStore((state) => state.eventSystem)
  const setSoldiersOnGuard = useGameStore((state) => state.setSoldiersOnGuard)

  if (!soldiers.unlocked || soldiers.count === 0) {
    return (
      <div className="soldier-assignment locked">
        <div className="assignment-message">
          Build a Guard Post to unlock soldiers.
        </div>
      </div>
    )
  }

  const onGuard = eventSystem.soldiersOnGuard
  const resting = eventSystem.soldiersResting
  const injured = eventSystem.injuredSoldiers
  const available = soldiers.count - injured

  return (
    <div className="soldier-assignment">
      <div className="assignment-header">
        <span className="assignment-label">Soldier Assignment</span>
        <span className="assignment-count">{soldiers.count} total</span>
      </div>

      {injured > 0 && (
        <div className="injured-notice">
          {injured} soldier{injured > 1 ? 's' : ''} recovering from wounds
        </div>
      )}

      <div className="assignment-controls">
        <div className="assignment-row">
          <span className="row-label">On Guard</span>
          <div className="row-controls">
            <button
              className="assign-btn"
              onClick={() => setSoldiersOnGuard(Math.max(0, onGuard - 1))}
              disabled={onGuard <= 0}
            >
              -
            </button>
            <span className="assign-count">{onGuard}</span>
            <button
              className="assign-btn"
              onClick={() => setSoldiersOnGuard(Math.min(available, onGuard + 1))}
              disabled={onGuard >= available}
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

      <div className="assignment-info">
        Resting soldiers consume less food but cannot defend.
      </div>
    </div>
  )
}

function RaidWarning() {
  const eventSystem = useGameStore((state) => state.eventSystem)
  const getColonyDefense = useGameStore((state) => state.getColonyDefense)
  const raid = eventSystem.activeRaid

  if (!raid) return null

  const now = Date.now()
  const arriving = raid.arrivalTime <= now
  const colonyDefense = getColonyDefense()
  const prediction = predictRaidOutcome(colonyDefense, raid.strength)

  // Progress bar
  const totalWarningTime = raid.warningTime * 1000
  const elapsed = now - (raid.arrivalTime - totalWarningTime)
  const progress = Math.min(1, elapsed / totalWarningTime)

  return (
    <div className={`raid-warning ${arriving ? 'arriving' : ''}`}>
      <div className="raid-header">
        <span className="raid-alert">THREAT APPROACHING</span>
      </div>

      <div className="raid-description">
        {raid.description}
      </div>

      <div className="raid-stats">
        <div className="raid-stat">
          <span className="stat-label">Threat:</span>
          <span className="stat-value threat">~{raid.strength}</span>
        </div>
        <div className="raid-stat">
          <span className="stat-label">Defense:</span>
          <span className="stat-value defense">{colonyDefense}</span>
        </div>
      </div>

      <div className="raid-progress">
        <div
          className="raid-progress-fill"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <div className="raid-countdown">
        {arriving ? 'NOW!' : `Arriving in: ${formatCountdown(raid.arrivalTime)}`}
      </div>

      <div className="raid-prediction">
        {prediction}
      </div>
    </div>
  )
}

function BossThreat({ bossId }: { bossId: BossId }) {
  const boss = useGameStore((state) => state.bosses[bossId])
  const soldiers = useGameStore((state) => state.ants.soldier)
  const eventSystem = useGameStore((state) => state.eventSystem)
  const confrontBoss = useGameStore((state) => state.confrontBoss)

  const [showConfirm, setShowConfirm] = useState(false)
  const [commitSoldiers, setCommitSoldiers] = useState(5)

  if (!boss || !boss.discovered || boss.defeated) return null

  const availableSoldiers = soldiers.count - eventSystem.injuredSoldiers
  const inFight = eventSystem.activeBossFight?.bossId === bossId

  const handleConfront = () => {
    if (commitSoldiers > 0) {
      confrontBoss(bossId, commitSoldiers)
      setShowConfirm(false)
    }
  }

  return (
    <div className="boss-threat">
      <div className="boss-header">
        <span className="boss-icon">👹</span>
        <span className="boss-title">{boss.title}</span>
      </div>

      <div className="boss-description">
        {boss.description}
      </div>

      <div className="boss-stats">
        <span className="boss-strength">Strength: ~{boss.strength}</span>
      </div>

      {inFight ? (
        <div className="boss-fighting">
          Battle in progress...
        </div>
      ) : showConfirm ? (
        <div className="boss-confirm">
          <div className="confirm-label">Commit soldiers:</div>
          <div className="confirm-controls">
            <button
              className="assign-btn"
              onClick={() => setCommitSoldiers(Math.max(1, commitSoldiers - 1))}
              disabled={commitSoldiers <= 1}
            >
              -
            </button>
            <span className="commit-count">{commitSoldiers}</span>
            <button
              className="assign-btn"
              onClick={() => setCommitSoldiers(Math.min(availableSoldiers, commitSoldiers + 1))}
              disabled={commitSoldiers >= availableSoldiers}
            >
              +
            </button>
          </div>
          <div className="confirm-buttons">
            <button className="confirm-btn fight" onClick={handleConfront}>
              Fight!
            </button>
            <button className="confirm-btn cancel" onClick={() => setShowConfirm(false)}>
              Wait
            </button>
          </div>
        </div>
      ) : (
        <button
          className="confront-btn"
          onClick={() => {
            setCommitSoldiers(Math.min(5, availableSoldiers))
            setShowConfirm(true)
          }}
          disabled={availableSoldiers < 1 || eventSystem.activeRaid !== null}
        >
          Confront the Beast
        </button>
      )}
    </div>
  )
}

function BossFightProgress() {
  const eventSystem = useGameStore((state) => state.eventSystem)
  const bosses = useGameStore((state) => state.bosses)

  const fight = eventSystem.activeBossFight
  if (!fight || !fight.inProgress) return null

  const boss = bosses[fight.bossId]
  if (!boss) return null

  const now = Date.now()
  const elapsed = now - fight.startTime
  const progress = Math.min(1, elapsed / fight.duration)

  return (
    <div className="boss-fight-progress">
      <div className="fight-header">
        <span className="fight-icon">⚔️</span>
        <span className="fight-title">Fighting {boss.name}!</span>
      </div>

      <div className="fight-info">
        {fight.soldiersCommitted} soldier{fight.soldiersCommitted > 1 ? 's' : ''} in battle
      </div>

      <div className="fight-progress-bar">
        <div
          className="fight-progress-fill"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  )
}

export function DefensePanel() {
  const [collapsed, setCollapsed] = useState(false)
  const eventSystem = useGameStore((state) => state.eventSystem)
  const getColonyDefense = useGameStore((state) => state.getColonyDefense)
  const buildings = useGameStore((state) => state.buildings)
  const bosses = useGameStore((state) => state.bosses)

  const colonyDefense = getColonyDefense()
  const guardPostCount = buildings.guardPost.count
  const barracksCount = buildings.soldierBarracks.count

  // Get defense-related events (raids, threats, boss discoveries)
  const defenseEvents = eventSystem.recentEvents
    .filter(e => e.type === 'raidIncoming' || e.type === 'threatWarning' || e.type === 'bossDiscovered')
    .slice(0, 5)

  // Get discovered but not defeated bosses
  const activeBosses = Object.entries(bosses)
    .filter(([, b]) => b.discovered && !b.defeated)
    .map(([id]) => id as BossId)

  const hasActiveRaid = eventSystem.activeRaid !== null
  const hasActiveBossFight = eventSystem.activeBossFight !== null

  return (
    <div className={`defense-panel ${collapsed ? 'collapsed' : ''}`}>
      <div className="panel-header" onClick={() => setCollapsed(!collapsed)}>
        <h3>Colony Defense</h3>
        {collapsed && (
          <div className="collapsed-summary">
            <span className="summary-stat defense-value">{colonyDefense}</span>
            {hasActiveRaid && <span className="summary-alert raid">⚔️</span>}
            {hasActiveBossFight && <span className="summary-alert boss">👹</span>}
            {!hasActiveRaid && !hasActiveBossFight && <span className="summary-status">✓</span>}
          </div>
        )}
        <span className="collapse-icon">{collapsed ? '▶' : '▼'}</span>
      </div>

      {!collapsed && (
        <>
          <div className="defense-stats">
            <div className="defense-stat main">
              <span className="stat-label">Defense Strength</span>
              <span className="stat-value">{colonyDefense}</span>
            </div>

            <div className="defense-breakdown">
              <div className="breakdown-item">
                <span>Soldiers:</span>
                <span>{eventSystem.soldiersOnGuard}</span>
              </div>
              {guardPostCount > 0 && (
                <div className="breakdown-item">
                  <span>Guard Posts:</span>
                  <span>+{guardPostCount * 10}</span>
                </div>
              )}
              {barracksCount > 0 && (
                <div className="breakdown-item">
                  <span>Barracks:</span>
                  <span>+{barracksCount * 2}</span>
                </div>
              )}
            </div>
          </div>

          <SoldierAssignment />

          {/* Current Status */}
          <div className="defense-status">
            <div className="section-title">Current Status</div>
            {hasActiveRaid ? (
              <RaidWarning />
            ) : hasActiveBossFight ? (
              <BossFightProgress />
            ) : (
              <div className="status-peaceful">
                All is quiet... for now.
              </div>
            )}
          </div>

          {/* Lurking Threats */}
          {activeBosses.length > 0 && !hasActiveBossFight && (
            <div className="lurking-threats">
              <div className="section-title">Lurking Threats</div>
              {activeBosses.map((bossId) => (
                <BossThreat key={bossId} bossId={bossId} />
              ))}
            </div>
          )}

          {/* Stats */}
          <div className="defense-history">
            <div className="history-stat">
              <span>Raids Defeated:</span>
              <span className="stat-wins">{eventSystem.totalRaidsDefeated}</span>
            </div>
            <div className="history-stat">
              <span>Raids Lost:</span>
              <span className="stat-losses">{eventSystem.totalRaidsLost}</span>
            </div>
            <div className="history-stat">
              <span>Bosses Slain:</span>
              <span className="stat-bosses">{eventSystem.totalBossesDefeated}</span>
            </div>
          </div>

          {/* Recent Defense Events */}
          {defenseEvents.length > 0 && (
            <div className="recent-defense-section">
              <div className="section-title">Recent Events</div>
              <div className="defense-events-list">
                {defenseEvents.map((event) => (
                  <RecentDefenseEvent key={event.id} event={event} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
