// Storage layer — localStorage versioned wrapper

const STORAGE_KEY = 'finni_v2'
const SCHEMA_VERSION = 2

const DEFAULT_STATE = {
  schemaVersion: SCHEMA_VERSION,
  movimientos: [],
  categorias: [],
  reglas: [],
  memoria: {},
  previsiones: [],
  mapeosBanco: [],
  nominasAncla: [],
  recurrentes: [],
  ajustesForecast: {},
  cuenta: {
    banco: null,
    saldoActual: null,
    fechaSaldo: null
  },
  meta: {
    creadoEn: null,
    ultimaModificacion: null
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return migrate(JSON.parse(raw))
  } catch (e) {
    console.error('Error leyendo storage:', e)
    return null
  }
}

function save(state) {
  try {
    const next = {
      ...state,
      meta: { ...state.meta, ultimaModificacion: new Date().toISOString() }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    return true
  } catch (e) {
    console.error('Error guardando storage:', e)
    return false
  }
}

function migrate(state) {
  if (!state.schemaVersion || state.schemaVersion < 2) {
    return {
      ...DEFAULT_STATE,
      ...state,
      nominasAncla: state.nominasAncla || [],
      recurrentes: state.recurrentes || [],
      ajustesForecast: state.ajustesForecast || {},
      schemaVersion: SCHEMA_VERSION
    }
  }
  return state
}

function initialize() {
  const existing = load()
  if (existing) return existing
  const initial = {
    ...DEFAULT_STATE,
    meta: { creadoEn: new Date().toISOString(), ultimaModificacion: new Date().toISOString() }
  }
  save(initial)
  return initial
}

function exportJSON() {
  const state = load() || DEFAULT_STATE
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `finni-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

async function importJSON(file) {
  const text = await file.text()
  const parsed = JSON.parse(text)
  const migrated = migrate(parsed)
  save(migrated)
  return migrated
}

function clear() {
  localStorage.removeItem(STORAGE_KEY)
}

export const storage = {
  load, save, initialize, exportJSON, importJSON, clear,
  SCHEMA_VERSION, DEFAULT_STATE
}
