// Save/Load utilities
import { SAVE_KEY } from '../game/constants'

// Check if a save exists
export function hasSave(): boolean {
  return localStorage.getItem(SAVE_KEY) !== null
}

// Get save timestamp
export function getSaveTimestamp(): number | null {
  const saved = localStorage.getItem(SAVE_KEY)
  if (!saved) return null

  try {
    const data = JSON.parse(saved)
    return data.lastSave || null
  } catch {
    return null
  }
}

// Format offline time for display
export function formatOfflineTime(seconds: number): string {
  if (seconds < 60) {
    return `${Math.floor(seconds)} seconds`
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60)
    return `${minutes} minute${minutes !== 1 ? 's' : ''}`
  } else if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600)
    return `${hours} hour${hours !== 1 ? 's' : ''}`
  } else {
    const days = Math.floor(seconds / 86400)
    return `${days} day${days !== 1 ? 's' : ''}`
  }
}

// Download save as file
export function downloadSave(exportedData: string): void {
  const blob = new Blob([exportedData], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `antworks-save-${Date.now()}.txt`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// Read save from file
export async function readSaveFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file)
  })
}
