import { useEffect, useRef } from 'react'
import { useGameStore } from '../store/gameStore'
import { TICK_RATE, AUTO_SAVE_INTERVAL, EVENT_CHECK_INTERVAL } from './constants'

// Custom hook to run the game loop
export function useGameLoop() {
  const tick = useGameStore((state) => state.tick)
  const save = useGameStore((state) => state.save)
  const autoSaveEnabled = useGameStore((state) => state.autoSaveEnabled)

  const lastTickRef = useRef<number>(Date.now())
  const lastSaveRef = useRef<number>(Date.now())

  useEffect(() => {
    const gameLoop = () => {
      const now = Date.now()
      const deltaMs = now - lastTickRef.current
      const deltaSeconds = deltaMs / 1000

      // Run game tick
      tick(deltaSeconds)
      lastTickRef.current = now

      // Auto-save check
      if (autoSaveEnabled && now - lastSaveRef.current >= AUTO_SAVE_INTERVAL) {
        save()
        lastSaveRef.current = now
      }
    }

    // Start the game loop
    const intervalId = setInterval(gameLoop, TICK_RATE)

    // Cleanup on unmount
    return () => {
      clearInterval(intervalId)
    }
  }, [tick, save, autoSaveEnabled])
}

// Hook to handle visibility change (for accurate offline progress)
export function useVisibilityHandler() {
  const lastUpdate = useGameStore((state) => state.lastUpdate)
  const calculateOfflineProgress = useGameStore((state) => state.calculateOfflineProgress)
  const save = useGameStore((state) => state.save)

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Tab became hidden - save the game
        save()
      } else {
        // Tab became visible - calculate offline progress
        calculateOfflineProgress(lastUpdate)
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [lastUpdate, calculateOfflineProgress, save])
}

// Hook to process the event system (exploration, raids, boss fights)
export function useEventSystem() {
  const processEventCheck = useGameStore((state) => state.processEventCheck)
  const resolveRaid = useGameStore((state) => state.resolveRaid)
  const resolveBossFight = useGameStore((state) => state.resolveBossFight)
  const processInjuryRecovery = useGameStore((state) => state.processInjuryRecovery)
  const eventSystem = useGameStore((state) => state.eventSystem)

  const lastEventCheckRef = useRef<number>(Date.now())

  useEffect(() => {
    const eventLoop = () => {
      const now = Date.now()

      // Check for new events periodically
      if (now - lastEventCheckRef.current >= EVENT_CHECK_INTERVAL) {
        processEventCheck()
        lastEventCheckRef.current = now
      }

      // Check if active raid has arrived
      if (eventSystem.activeRaid && eventSystem.activeRaid.arrivalTime <= now) {
        resolveRaid()
      }

      // Check if active boss fight has ended
      if (eventSystem.activeBossFight?.inProgress) {
        const fight = eventSystem.activeBossFight
        if (now >= fight.startTime + fight.duration) {
          resolveBossFight()
        }
      }

      // Process injury recovery (scouts and soldiers heal over time)
      processInjuryRecovery()
    }

    // Run event checks frequently for raid/boss timers
    const intervalId = setInterval(eventLoop, 100)

    return () => {
      clearInterval(intervalId)
    }
  }, [processEventCheck, resolveRaid, resolveBossFight, processInjuryRecovery, eventSystem])
}

// Hook to handle beforeunload (save on close)
export function useBeforeUnload() {
  const save = useGameStore((state) => state.save)

  useEffect(() => {
    const handleBeforeUnload = () => {
      save()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [save])
}

// Combined hook for all game lifecycle management
export function useGameLifecycle() {
  useGameLoop()
  useEventSystem()
  useVisibilityHandler()
  useBeforeUnload()
}
