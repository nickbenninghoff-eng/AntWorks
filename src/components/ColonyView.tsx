import { useEffect, useRef, useCallback, useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { ColonyRenderer } from '../game/ColonyRenderer'
import { ActiveRaid } from '../types/events'
import './ColonyView.css'

export function ColonyView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<ColonyRenderer | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [initialized, setInitialized] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(100)
  const [isPanning, setIsPanning] = useState(false)
  const panStartRef = useRef<{ x: number; y: number } | null>(null)
  const wasPanningRef = useRef(false)
  const prevResetCounterRef = useRef<number>(0)
  const prevRaidRef = useRef<ActiveRaid | null>(null)
  const prevRaidResultIdRef = useRef<string | null>(null)

  const click = useGameStore((state) => state.click)
  const ants = useGameStore((state) => state.ants)
  const buildings = useGameStore((state) => state.buildings)
  const totalClicks = useGameStore((state) => state.totalClicks)
  const workerAssignments = useGameStore((state) => state.workerAssignments)
  const resetCounter = useGameStore((state) => state.resetCounter)
  const increaseResourceCapacity = useGameStore((state) => state.increaseResourceCapacity)
  const activeRaid = useGameStore((state) => state.eventSystem.activeRaid)
  const lastRaidResult = useGameStore((state) => state.eventSystem.lastRaidResult)
  const lastResolvedRaidId = useGameStore((state) => state.eventSystem.lastResolvedRaidId)

  // Initialize renderer
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // Track if this effect has been cleaned up (for StrictMode)
    let isMounted = true

    const renderer = new ColonyRenderer()
    rendererRef.current = renderer

    const initRenderer = async () => {
      try {
        // Wait a frame for the container to have dimensions
        await new Promise(resolve => requestAnimationFrame(resolve))

        // Check if we've been unmounted during the wait
        if (!isMounted) return

        const rect = container.getBoundingClientRect()
        console.log('Container dimensions:', rect.width, rect.height)

        if (rect.width === 0 || rect.height === 0) {
          // Use fallback dimensions
          await renderer.init(container, 600, 400)
        } else {
          await renderer.init(container, rect.width, rect.height)
        }

        // Check again after async init
        if (!isMounted) {
          renderer.destroy()
          return
        }

        setInitialized(true)
      } catch (e) {
        if (!isMounted) return
        console.error('Failed to init renderer:', e)
        setError(e instanceof Error ? e.message : 'Failed to initialize')
      }
    }

    initRenderer()

    // Handle resize
    const handleResize = () => {
      if (container && rendererRef.current) {
        const rect = container.getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) {
          rendererRef.current.resize(rect.width, rect.height)
        }
      }
    }

    window.addEventListener('resize', handleResize)

    return () => {
      isMounted = false
      window.removeEventListener('resize', handleResize)
      renderer.destroy()
      rendererRef.current = null
    }
  }, [])

  // Update ants when count changes
  useEffect(() => {
    if (rendererRef.current && initialized) {
      rendererRef.current.updateAnts({
        queen: ants.queen.count,
        worker: ants.worker.count,
        soldier: ants.soldier.count,
        forager: ants.forager.count,
        nurse: ants.nurse.count,
        scout: ants.scout.count,
        drone: ants.drone.count
      })
    }
  }, [ants, initialized])

  // Update buildings when they change
  useEffect(() => {
    if (rendererRef.current && initialized) {
      rendererRef.current.updateBuildings(buildings)

      // Check for pending dirt storage bonus from newly built tunnels
      const dirtBonus = rendererRef.current.getPendingDirtStorageBonus()
      if (dirtBonus > 0) {
        increaseResourceCapacity('dirt', dirtBonus)
      }
    }
  }, [buildings, initialized, increaseResourceCapacity])

  // Update worker assignments for ant task routing
  useEffect(() => {
    if (rendererRef.current && initialized) {
      rendererRef.current.updateWorkerAssignments(workerAssignments)
    }
  }, [workerAssignments, initialized])

  // Handle game reset
  useEffect(() => {
    if (rendererRef.current && initialized) {
      // Only reset if counter actually changed (not on initial mount)
      if (prevResetCounterRef.current !== 0 && resetCounter !== prevResetCounterRef.current) {
        rendererRef.current.reset()
      }
      prevResetCounterRef.current = resetCounter
    }
  }, [resetCounter, initialized])

  // Handle raid events - spawn enemies when raid starts
  useEffect(() => {
    if (rendererRef.current && initialized) {
      // Detect new raid starting
      if (activeRaid && !prevRaidRef.current) {
        // New raid started - spawn enemies
        rendererRef.current.spawnRaidEnemies(
          activeRaid.id,
          activeRaid.strength,
          activeRaid.enemyType,
          activeRaid.enemyCount
        )
      }
      prevRaidRef.current = activeRaid
    }
  }, [activeRaid, initialized])

  // Handle raid resolution - trigger visuals when raid resolves
  useEffect(() => {
    if (rendererRef.current && initialized && lastRaidResult && lastResolvedRaidId) {
      // Check if this is a new resolution (not already processed)
      if (lastResolvedRaidId !== prevRaidResultIdRef.current) {
        // Raid resolved - trigger visual resolution (victory if outcome is not a defeat)
        const victory = lastRaidResult.outcome === 'crushingVictory' ||
                       lastRaidResult.outcome === 'victory' ||
                       lastRaidResult.outcome === 'costlyVictory'
        rendererRef.current.resolveRaidVisuals(victory)
        prevRaidResultIdRef.current = lastResolvedRaidId
      }
    }
  }, [lastRaidResult, lastResolvedRaidId, initialized])

  // Handle mouse wheel zoom
  useEffect(() => {
    const container = containerRef.current
    if (!container || !initialized) return

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (rendererRef.current) {
        const rect = container.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top
        // Zoom in/out based on wheel direction
        const zoomDelta = e.deltaY > 0 ? -0.1 : 0.1
        rendererRef.current.zoom(zoomDelta, x, y)
      }
    }

    container.addEventListener('wheel', handleWheel, { passive: false })

    // Update zoom level display periodically
    const zoomInterval = setInterval(() => {
      if (rendererRef.current) {
        setZoomLevel(Math.round(rendererRef.current.getZoom() * 100))
      }
    }, 100)

    return () => {
      container.removeEventListener('wheel', handleWheel)
      clearInterval(zoomInterval)
    }
  }, [initialized])

  // Handle pan start
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Only start pan with left mouse button
    if (e.button !== 0) return

    const rect = containerRef.current?.getBoundingClientRect()
    if (rect && rendererRef.current) {
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      panStartRef.current = { x: e.clientX, y: e.clientY }
      wasPanningRef.current = false
      rendererRef.current.startPan(x, y)
    }
  }, [])

  // Handle pan move
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!panStartRef.current || !rendererRef.current) return

    const rect = containerRef.current?.getBoundingClientRect()
    if (rect) {
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top

      // Check if we've moved enough to consider it a pan (5px threshold)
      const dx = e.clientX - panStartRef.current.x
      const dy = e.clientY - panStartRef.current.y
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        wasPanningRef.current = true
        setIsPanning(true)
      }

      rendererRef.current.updatePan(x, y)
    }
  }, [])

  // Handle pan end
  const handleMouseUp = useCallback(() => {
    if (rendererRef.current) {
      rendererRef.current.endPan()
    }
    panStartRef.current = null
    setIsPanning(false)
  }, [])

  // Handle mouse leave (end pan if mouse leaves container)
  const handleMouseLeave = useCallback(() => {
    if (panStartRef.current && rendererRef.current) {
      rendererRef.current.endPan()
      panStartRef.current = null
      setIsPanning(false)
    }
  }, [])

  // Handle click on colony
  const handleClick = useCallback((e: React.MouseEvent) => {
    // Don't process click if we were just panning
    if (wasPanningRef.current) {
      wasPanningRef.current = false
      return
    }

    // Get click position relative to container
    const rect = containerRef.current?.getBoundingClientRect()
    if (rect && rendererRef.current) {
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const result = rendererRef.current.handleClick(x, y)

      // If a corpse was clicked, add dead insects resource instead of normal click
      if (result.harvestedCorpse && result.resourceValue > 0) {
        // Add to dead insects resource
        useGameStore.setState((state) => {
          const deadInsects = state.resources.deadInsects
          const amount = Math.min(
            result.resourceValue,
            deadInsects.capacity.toNumber() - deadInsects.amount.toNumber()
          )
          if (amount > 0) {
            return {
              resources: {
                ...state.resources,
                deadInsects: {
                  ...deadInsects,
                  amount: deadInsects.amount.add(amount)
                }
              }
            }
          }
          return {}
        })
        return  // Don't do normal crumb click
      }
    }

    // Normal click for crumbs
    click()
  }, [click])

  if (error) {
    return (
      <div className="colony-view colony-error" onClick={handleClick}>
        <div className="error-message">
          <p>Renderer error: {error}</p>
          <p>Click anywhere to gather crumbs!</p>
        </div>
        <div className="colony-overlay">
          <div className="click-hint">Click to gather crumbs!</div>
          <div className="click-counter">Clicks: {totalClicks.toLocaleString()}</div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`colony-view ${isPanning ? 'panning' : ''}`}
      ref={containerRef}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
    >
      <div className="colony-overlay">
        <div className="click-hint">Click to gather crumbs!</div>
        <div className="click-counter">Clicks: {totalClicks.toLocaleString()}</div>
        {zoomLevel !== 100 && (
          <div className="zoom-indicator">Zoom: {zoomLevel}%</div>
        )}
      </div>
    </div>
  )
}
