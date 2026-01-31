import { useEffect, useState } from 'react'
import { ResourceBar } from './components/ResourceBar'
import { PopulationPanel } from './components/PopulationPanel'
import { BuildingPanel } from './components/BuildingPanel'
import { ColonyView } from './components/ColonyView'
import { ExplorationPanel } from './components/ExplorationPanel'
import { DefensePanel } from './components/DefensePanel'
import { ToastProvider, UnlockNotifier, EventNotifier } from './components/Toast'
import { useGameLifecycle } from './game/GameLoop'
import { useGameStore } from './store/gameStore'
import { hasSave, formatOfflineTime } from './store/saveLoad'

function OfflineProgressModal({
  offlineTime,
  onClose
}: {
  offlineTime: number
  onClose: () => void
}) {
  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>Welcome Back!</h2>
        <p>You were away for {formatOfflineTime(offlineTime)}.</p>
        <p>Your colony continued working while you were gone!</p>
        <button className="modal-btn" onClick={onClose}>
          Continue
        </button>
      </div>
    </div>
  )
}

function SaveControls() {
  const save = useGameStore((state) => state.save)
  const exportSave = useGameStore((state) => state.exportSave)
  const importSave = useGameStore((state) => state.importSave)
  const reset = useGameStore((state) => state.reset)
  const lastSave = useGameStore((state) => state.lastSave)

  const [showImport, setShowImport] = useState(false)
  const [importData, setImportData] = useState('')
  const [showConfirmReset, setShowConfirmReset] = useState(false)

  const handleExport = () => {
    const data = exportSave()
    navigator.clipboard.writeText(data)
    alert('Save copied to clipboard!')
  }

  const handleImport = () => {
    if (importSave(importData)) {
      alert('Save imported successfully!')
      setShowImport(false)
      setImportData('')
    } else {
      alert('Failed to import save. Invalid data.')
    }
  }

  const handleReset = () => {
    reset()
    setShowConfirmReset(false)
  }

  const timeSinceLastSave = Math.floor((Date.now() - lastSave) / 1000)

  return (
    <div className="save-controls">
      <span className="save-status">
        Last saved: {timeSinceLastSave < 60 ? 'just now' : `${Math.floor(timeSinceLastSave / 60)}m ago`}
      </span>

      <button className="save-btn" onClick={save}>Save</button>
      <button className="save-btn" onClick={handleExport}>Export</button>
      <button className="save-btn" onClick={() => setShowImport(!showImport)}>Import</button>
      <button className="save-btn danger" onClick={() => setShowConfirmReset(true)}>Reset</button>

      {showImport && (
        <div className="import-dialog">
          <textarea
            value={importData}
            onChange={(e) => setImportData(e.target.value)}
            placeholder="Paste save data here..."
          />
          <button onClick={handleImport}>Import Save</button>
          <button onClick={() => setShowImport(false)}>Cancel</button>
        </div>
      )}

      {showConfirmReset && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Reset Game?</h2>
            <p>This will delete all your progress. Are you sure?</p>
            <div className="modal-buttons">
              <button className="modal-btn danger" onClick={handleReset}>
                Yes, Reset
              </button>
              <button className="modal-btn" onClick={() => setShowConfirmReset(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function EventPanels() {
  const scoutOutpostBuilt = useGameStore((state) => state.buildings.scoutOutpost?.count > 0)
  const guardPostBuilt = useGameStore((state) => state.buildings.guardPost?.count > 0)
  const hasActiveRaid = useGameStore((state) => state.eventSystem.activeRaid !== null)
  const hasActiveBossFight = useGameStore((state) => state.eventSystem.activeBossFight !== null)
  const hasEverHadThreat = useGameStore((state) => state.eventSystem.hasEverHadThreat)

  // Show panels if relevant buildings are built or there's active/past combat
  const showExploration = scoutOutpostBuilt
  // Defense panel shows permanently after first threat, or if guard post built, or during combat
  const showDefense = guardPostBuilt || hasActiveRaid || hasActiveBossFight || hasEverHadThreat

  if (!showExploration && !showDefense) {
    return null
  }

  return (
    <div className="event-panels">
      {showExploration && <ExplorationPanel />}
      {showDefense && <DefensePanel />}
    </div>
  )
}

function App() {
  const load = useGameStore((state) => state.load)

  const [loading, setLoading] = useState(true)
  const [offlineTime, setOfflineTime] = useState<number | null>(null)

  // Load game on mount
  useEffect(() => {
    if (hasSave()) {
      const savedLastUpdate = JSON.parse(localStorage.getItem('antworks_save') || '{}').lastUpdate
      const offlineSeconds = (Date.now() - savedLastUpdate) / 1000

      if (load() && offlineSeconds > 60) {
        setOfflineTime(offlineSeconds)
      }
    }
    setLoading(false)
  }, [load])

  // Start game lifecycle (loop, visibility, beforeunload)
  useGameLifecycle()

  if (loading) {
    return (
      <div className="loading">
        <h1>Ant Works</h1>
        <p>Loading colony...</p>
      </div>
    )
  }

  return (
    <ToastProvider>
      <UnlockNotifier />
      <EventNotifier />
      <div className="app">
        <header className="app-header">
          <h1>Ant Works</h1>
          <span className="era-badge">Era 1: The Crumb Age</span>
          <SaveControls />
        </header>

        <ResourceBar />

        <main className="app-main">
          <PopulationPanel />
          <EventPanels />
          <ColonyView />
          <BuildingPanel />
        </main>

        {offlineTime && (
          <OfflineProgressModal
            offlineTime={offlineTime}
            onClose={() => setOfflineTime(null)}
          />
        )}
      </div>
    </ToastProvider>
  )
}

export default App
