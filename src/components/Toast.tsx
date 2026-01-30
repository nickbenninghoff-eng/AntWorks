import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import { useGameStore } from '../store/gameStore'
import './Toast.css'

interface Toast {
  id: number
  message: string
  icon?: string
  type: 'unlock' | 'info' | 'success' | 'warning' | 'danger' | 'discovery' | 'boss'
}

interface ToastContextType {
  showToast: (message: string, type?: Toast['type'], icon?: string) => void
}

const ToastContext = createContext<ToastContextType | null>(null)

let toastId = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const showToast = useCallback((message: string, type: Toast['type'] = 'info', icon?: string) => {
    const id = ++toastId
    setToasts(prev => [...prev, { id, message, type, icon }])

    // Auto-dismiss after 3 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3000)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            {toast.icon ? (
              <span className="toast-icon">{toast.icon}</span>
            ) : toast.type === 'unlock' ? (
              <span className="toast-icon">🔓</span>
            ) : null}
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

// Component that watches for unlock notifications and shows toasts
export function UnlockNotifier() {
  const pendingUnlocks = useGameStore((state) => state.pendingUnlockNotifications)
  const clearUnlockNotifications = useGameStore((state) => state.clearUnlockNotifications)
  const { showToast } = useToast()

  useEffect(() => {
    if (pendingUnlocks.length > 0) {
      pendingUnlocks.forEach(name => {
        showToast(`${name} Unlocked!`, 'unlock')
      })
      clearUnlockNotifications()
    }
  }, [pendingUnlocks, showToast, clearUnlockNotifications])

  return null
}

// Component that watches for event notifications and shows toasts
export function EventNotifier() {
  const pendingEvents = useGameStore((state) => state.pendingEventNotifications)
  const clearEventNotifications = useGameStore((state) => state.clearEventNotifications)
  const { showToast } = useToast()

  useEffect(() => {
    if (pendingEvents.length > 0) {
      pendingEvents.forEach(event => {
        // Get toast type and icon based on event type
        let toastType: Toast['type'] = 'info'
        let icon = '📜'

        switch (event.type) {
          case 'resourceFind':
            toastType = 'success'
            icon = '🎁'
            break
          case 'resourceDiscovery':
            toastType = 'discovery'
            icon = '✨'
            break
          case 'threatWarning':
            toastType = 'warning'
            icon = '⚠️'
            break
          case 'raidIncoming':
            toastType = 'danger'
            icon = '⚔️'
            break
          case 'dangerEncountered':
            toastType = 'danger'
            icon = '💀'
            break
          case 'specialDiscovery':
            toastType = 'discovery'
            icon = '🌟'
            break
          case 'bossDiscovered':
            toastType = 'boss'
            icon = '👹'
            break
        }

        showToast(event.description, toastType, icon)
      })
      clearEventNotifications()
    }
  }, [pendingEvents, showToast, clearEventNotifications])

  return null
}
