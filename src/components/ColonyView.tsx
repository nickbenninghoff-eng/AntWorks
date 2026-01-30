import { useEffect, useRef, useCallback, useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { ColonyRenderer } from '../game/ColonyRenderer'
import './ColonyView.css'

export function ColonyView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<ColonyRenderer | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [initialized, setInitialized] = useState(false)
  const prevResetCounterRef = useRef<number>(0)

  const click = useGameStore((state) => state.click)
  const ants = useGameStore((state) => state.ants)
  const buildings = useGameStore((state) => state.buildings)
  const totalClicks = useGameStore((state) => state.totalClicks)
  const workerAssignments = useGameStore((state) => state.workerAssignments)
  const resetCounter = useGameStore((state) => state.resetCounter)
  const increaseResourceCapacity = useGameStore((state) => state.increaseResourceCapacity)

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

  // Handle click on colony
  const handleClick = useCallback((e: React.MouseEvent) => {
    click()

    // Get click position relative to container
    const rect = containerRef.current?.getBoundingClientRect()
    if (rect && rendererRef.current) {
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      rendererRef.current.handleClick(x, y)
    }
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
    <div className="colony-view" ref={containerRef} onClick={handleClick}>
      <div className="colony-overlay">
        <div className="click-hint">Click to gather crumbs!</div>
        <div className="click-counter">Clicks: {totalClicks.toLocaleString()}</div>
      </div>
    </div>
  )
}
