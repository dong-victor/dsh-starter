/**
 * Standalone client settings store for @dong-victor/dsh-starter, persisted in
 * localStorage and shared between the Plugin Manager detail section
 * (`plugins.detail.section`) and the right-sidebar Services tab.
 * @module dsh-starter/client/settingsStore
 */

export interface StarterSettings {
  autoSelectOnStart?: boolean
  autoScroll?: boolean
  javaHome?: string
  nodePath?: string
  pythonPath?: string
  mvnPath?: string
  splitRatio?: number
}

const STORAGE_KEY = 'dsh-starter:settings:v1'
const listeners = new Set<() => void>()

export function readStarterSettings(): StarterSettings {
  try {
    if (typeof window === 'undefined' || window.localStorage === undefined) return {}
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null || raw === '') return {}
    const parsed = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {}
    return parsed as StarterSettings
  } catch {
    return {}
  }
}

export function updateStarterSetting<K extends keyof StarterSettings>(
  key: K,
  value: StarterSettings[K],
): void {
  const next: StarterSettings = { ...readStarterSettings(), [key]: value }
  try {
    if (typeof window !== 'undefined' && window.localStorage !== undefined) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    }
  } catch {
    // storage quota or private mode — ignore
  }
  for (const listener of listeners) {
    try { listener() } catch { /* ignore */ }
  }
}

export function subscribeStarterSettings(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
