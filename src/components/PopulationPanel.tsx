import { useGameStore } from '../store/gameStore'
import { ResourceId, AntId, WorkerAssignments, SoldierAssignments, ForagerAssignments } from '../types'
import { getAntProductionCost } from '../data/ants'
import './PopulationPanel.css'

// Generic assignment slider that works with any caste
function AssignmentSlider<T extends string>({
  task,
  label,
  icon,
  assignments,
  totalAnts,
  assignFn
}: {
  task: T
  label: string
  icon: string
  assignments: Record<T, number>
  totalAnts: number
  assignFn: (task: T, delta: number) => void
}) {
  const assigned = assignments[task]
  const maxAssignable = task === 'idle'
    ? totalAnts
    : totalAnts - Object.entries(assignments)
        .filter(([k]) => k !== task && k !== 'idle')
        .reduce((sum, [, v]) => sum + (v as number), 0)

  if (task === 'idle') {
    return (
      <div className="assignment idle">
        <span className="assignment-icon">{icon}</span>
        <span className="assignment-label">{label}</span>
        <span className="assignment-count">{assigned}</span>
      </div>
    )
  }

  return (
    <div className="assignment">
      <span className="assignment-icon">{icon}</span>
      <span className="assignment-label">{label}</span>
      <div className="assignment-controls">
        <button
          className="assign-btn"
          onClick={() => assignFn(task, -1)}
          disabled={assigned <= 0}
        >
          -
        </button>
        <span className="assignment-count">{assigned}</span>
        <button
          className="assign-btn"
          onClick={() => assignFn(task, 1)}
          disabled={assigned >= maxAssignable}
        >
          +
        </button>
      </div>
    </div>
  )
}

// Caste pill card (matches building card style but smaller)
function CasteCard({ antId, icon }: { antId: AntId; icon: string }) {
  const ant = useGameStore((state) => state.ants[antId])
  const getAntCapacity = useGameStore((state) => state.getAntCapacity)
  const queueAntProduction = useGameStore((state) => state.queueAntProduction)
  const canAfford = useGameStore((state) => state.canAfford)
  const queue = useGameStore((state) => state.productionQueue)
  const resources = useGameStore((state) => state.resources)
  const buildings = useGameStore((state) => state.buildings)
  const queensChamberBuilt = useGameStore((state) => state.buildings.queensChamber.count > 0)

  if (!ant.unlocked) return null

  const cap = getAntCapacity(antId)
  const pendingCount = queue.filter(q => q.antId === antId).length

  // Calculate scaled cost based on current ant count
  const scaledCost = getAntProductionCost(ant)

  // Apply production cost modifier from buildings (e.g., Nursery -10%)
  let costModifier = 1.0
  for (const building of Object.values(buildings)) {
    if (building.count > 0) {
      for (const effect of building.effects) {
        if (effect.type === 'productionCost' && effect.percentage) {
          costModifier += (effect.value / 100) * building.count
        }
      }
    }
  }
  // Apply the modifier (minimum 10% of original cost)
  const finalCost: Record<string, number> = {}
  for (const [resourceId, cost] of Object.entries(scaledCost)) {
    finalCost[resourceId] = Math.max(1, Math.ceil(cost * Math.max(0.1, costModifier)))
  }

  const canProduce = antId !== 'queen' &&
    ant.productionTime > 0 &&
    canAfford(finalCost as Record<ResourceId, number>) &&
    (ant.count + pendingCount) < cap &&
    queue.length < 5

  const isConsuming = antId !== 'queen' || queensChamberBuilt
  const showCost = antId !== 'queen' && ant.productionTime > 0

  const handleCardClick = () => {
    if (canProduce) {
      queueAntProduction(antId)
    }
  }

  // Determine card state
  const atCap = (ant.count + pendingCount) >= cap
  const queueFull = queue.length >= 5
  const affordable = canAfford(finalCost as Record<ResourceId, number>)

  let cardState = ''
  if (!showCost) {
    cardState = 'no-production'
  } else if (atCap) {
    cardState = 'at-cap'
  } else if (queueFull) {
    cardState = 'queue-full'
  } else if (!affordable) {
    cardState = 'unaffordable'
  } else {
    cardState = 'can-produce'
  }

  return (
    <div
      className={`caste-card ${cardState}`}
      onClick={handleCardClick}
    >
      <div className="caste-tooltip">
        <div className="tooltip-title">{ant.name}</div>
        <div className="tooltip-description">{ant.description}</div>
        <div className="tooltip-consumption">
          Consumes: {ant.foodConsumption}🍞/s, {ant.waterConsumption}💧/s per ant
        </div>
        {ant.count > 0 && isConsuming && (
          <div className="tooltip-total">
            Total: -{(ant.foodConsumption * ant.count).toFixed(1)}🍞/s, -{(ant.waterConsumption * ant.count).toFixed(1)}💧/s
          </div>
        )}
      </div>
      <span className="caste-icon">{icon}</span>
      <div className="caste-info">
        <div className="caste-header">
          <span className="caste-name">{ant.name}s</span>
        </div>
        <div className="caste-cost-display">
          {showCost ? (
            Object.entries(finalCost).map(([resId, cost]) => {
              const res = resources[resId as ResourceId]
              const hasEnough = res && res.amount.gte(cost)
              return (
                <span key={resId} className={`cost-item ${hasEnough ? '' : 'insufficient'}`}>
                  {res?.icon || '?'}{cost}
                </span>
              )
            })
          ) : (
            <span className="no-production">-</span>
          )}
        </div>
      </div>
      <span className="caste-count">{ant.count}/{cap}</span>
    </div>
  )
}

function ProductionQueue() {
  const queue = useGameStore((state) => state.productionQueue)
  const ants = useGameStore((state) => state.ants)
  const cancelProduction = useGameStore((state) => state.cancelProduction)

  return (
    <div className="production-queue-box">
      <div className="section-title">Production Queue</div>
      <div className="queue-list">
        {queue.length === 0 ? (
          <div className="queue-empty">No production in progress</div>
        ) : (
          queue.map((item, index) => {
            const ant = ants[item.antId as AntId]
            return (
              <div key={index} className="queue-item">
                <div className="queue-progress">
                  <div
                    className="queue-progress-fill"
                    style={{ width: `${item.progress * 100}%` }}
                  />
                </div>
                <span className="queue-label">{ant.name}</span>
                <span className="queue-percent">{Math.round(item.progress * 100)}%</span>
                <button
                  className="queue-cancel"
                  onClick={() => cancelProduction(index)}
                >
                  ×
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}


export function PopulationPanel() {
  const workerAssignments = useGameStore((state) => state.workerAssignments)
  const soldierAssignments = useGameStore((state) => state.soldierAssignments)
  const foragerAssignments = useGameStore((state) => state.foragerAssignments)
  const ants = useGameStore((state) => state.ants)
  const assignWorker = useGameStore((state) => state.assignWorker)
  const assignSoldier = useGameStore((state) => state.assignSoldier)
  const assignForager = useGameStore((state) => state.assignForager)
  const resources = useGameStore((state) => state.resources)
  const buildings = useGameStore((state) => state.buildings)

  return (
    <div className="population-panel">
      <div className="panel-header">
        <h2>Colony</h2>
      </div>

      {/* Caste cards - stacked pill cards */}
      <div className="caste-cards-section">
        <CasteCard antId="queen" icon="👑" />
        <CasteCard antId="worker" icon="🐜" />
        <CasteCard antId="soldier" icon="⚔️" />
        <CasteCard antId="forager" icon="🔍" />
        <CasteCard antId="nurse" icon="🩺" />
        <CasteCard antId="scout" icon="🔭" />
        <CasteCard antId="drone" icon="🪰" />
      </div>

      {/* Production Queue */}
      <ProductionQueue />

      {/* Assignments Section */}
      <div className="assignments-section">
        {/* Worker Assignments */}
        {ants.worker.count > 0 && (
          <>
            <div className="section-title">Worker Tasks</div>
            <AssignmentSlider<keyof WorkerAssignments>
              task="crumbs" label="Crumbs" icon="🍞"
              assignments={workerAssignments} totalAnts={ants.worker.count} assignFn={assignWorker}
            />
            <AssignmentSlider<keyof WorkerAssignments>
              task="dirt" label="Dirt" icon="🟫"
              assignments={workerAssignments} totalAnts={ants.worker.count} assignFn={assignWorker}
            />
            {/* Water always available - needed for worker production */}
            <AssignmentSlider<keyof WorkerAssignments>
              task="water" label="Water" icon="💧"
              assignments={workerAssignments} totalAnts={ants.worker.count} assignFn={assignWorker}
            />
            {/* Sand appears when Food Chamber is unlocked (requires sand) */}
            {buildings.foodChamber.unlocked && (
              <AssignmentSlider<keyof WorkerAssignments>
                task="sand" label="Sand" icon="🏖️"
                assignments={workerAssignments} totalAnts={ants.worker.count} assignFn={assignWorker}
              />
            )}
            {resources.grassFibers.unlocked && (
              <AssignmentSlider<keyof WorkerAssignments>
                task="grassFibers" label="Grass" icon="🌿"
                assignments={workerAssignments} totalAnts={ants.worker.count} assignFn={assignWorker}
              />
            )}
            <AssignmentSlider<keyof WorkerAssignments>
              task="idle" label="Idle" icon="💤"
              assignments={workerAssignments} totalAnts={ants.worker.count} assignFn={assignWorker}
            />
          </>
        )}

        {/* Soldier Assignments */}
        {ants.soldier.unlocked && ants.soldier.count > 0 && (
          <>
            <div className="section-title">Soldier Tasks</div>
            <AssignmentSlider<keyof SoldierAssignments>
              task="deadInsects" label="Insects" icon="🪲"
              assignments={soldierAssignments} totalAnts={ants.soldier.count} assignFn={assignSoldier}
            />
            <AssignmentSlider<keyof SoldierAssignments>
              task="smallPebbles" label="Pebbles" icon="🪨"
              assignments={soldierAssignments} totalAnts={ants.soldier.count} assignFn={assignSoldier}
            />
            <AssignmentSlider<keyof SoldierAssignments>
              task="idle" label="Idle" icon="💤"
              assignments={soldierAssignments} totalAnts={ants.soldier.count} assignFn={assignSoldier}
            />
          </>
        )}

        {/* Forager Assignments */}
        {ants.forager.unlocked && ants.forager.count > 0 && (
          <>
            <div className="section-title">Forager Tasks</div>
            {/* Crumbs and Water always available */}
            <AssignmentSlider<keyof ForagerAssignments>
              task="crumbs" label="Crumbs" icon="🍞"
              assignments={foragerAssignments} totalAnts={ants.forager.count} assignFn={assignForager}
            />
            <AssignmentSlider<keyof ForagerAssignments>
              task="water" label="Water" icon="💧"
              assignments={foragerAssignments} totalAnts={ants.forager.count} assignFn={assignForager}
            />
            {/* Nectar available when Foraging Station built (which is how foragers unlock) */}
            {resources.nectar.unlocked && (
              <AssignmentSlider<keyof ForagerAssignments>
                task="nectar" label="Nectar" icon="🍯"
                assignments={foragerAssignments} totalAnts={ants.forager.count} assignFn={assignForager}
              />
            )}
            {/* Pollen unlocks when Nursery is built */}
            {resources.pollen.unlocked && (
              <AssignmentSlider<keyof ForagerAssignments>
                task="pollen" label="Pollen" icon="🌸"
                assignments={foragerAssignments} totalAnts={ants.forager.count} assignFn={assignForager}
              />
            )}
            {/* Fungal Spores unlocks when Scout Outpost is built */}
            {resources.fungalSpores.unlocked && (
              <AssignmentSlider<keyof ForagerAssignments>
                task="fungalSpores" label="Spores" icon="🍄"
                assignments={foragerAssignments} totalAnts={ants.forager.count} assignFn={assignForager}
              />
            )}
            {/* Resin Drops - discovered by scouts */}
            {resources.resinDrops.unlocked && (
              <AssignmentSlider<keyof ForagerAssignments>
                task="resinDrops" label="Resin" icon="🟠"
                assignments={foragerAssignments} totalAnts={ants.forager.count} assignFn={assignForager}
              />
            )}
            {/* Shed Skin - always available since it's a basic resource */}
            {resources.shedSkin.unlocked && (
              <AssignmentSlider<keyof ForagerAssignments>
                task="shedSkin" label="Skin" icon="🦎"
                assignments={foragerAssignments} totalAnts={ants.forager.count} assignFn={assignForager}
              />
            )}
            <AssignmentSlider<keyof ForagerAssignments>
              task="idle" label="Idle" icon="💤"
              assignments={foragerAssignments} totalAnts={ants.forager.count} assignFn={assignForager}
            />
          </>
        )}
      </div>
    </div>
  )
}
