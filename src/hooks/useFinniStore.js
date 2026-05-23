// Hook central de estado de Finni v2

import { useState, useEffect, useCallback, useMemo } from 'react'
import { storage } from '../lib/storage/storage'
import { construirMesesFinancieros, movimientosEnMes } from '../lib/finmes/finmes'

export function useFinniStore() {
  const [state, setState] = useState(() => {
    const existing = storage.load()
    return existing || storage.initialize()
  })

  useEffect(() => { storage.save(state) }, [state])

  const isEmpty = state.movimientos.length === 0
  const tieneNominasConfiguradas = (state.nominasAncla || []).length > 0

  // --- Meses financieros derivados ---
  const mesesFinancieros = useMemo(() => {
    if (!state.nominasAncla || state.nominasAncla.length === 0) return []
    return construirMesesFinancieros(state.nominasAncla)
  }, [state.nominasAncla])

  const mesActual = useMemo(() => {
    if (mesesFinancieros.length === 0) return null
    const hoy = new Date().toISOString().slice(0, 10)
    return mesesFinancieros.find(m => hoy >= m.inicio && hoy <= m.fin) ||
           mesesFinancieros[mesesFinancieros.length - 1]
  }, [mesesFinancieros])

  // --- Selectores derivados ---
  const movimientosPorMes = useCallback((mes) => {
    if (!mes) return []
    return movimientosEnMes(state.movimientos, mes)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
  }, [state.movimientos])

  const categoriaPorId = useCallback((id) => {
    return state.categorias.find(c => c.id === id) ||
           { id: 'sin-clasificar', nombre: 'Sin clasificar', color: '#7a7a92', tipo: 'ambos' }
  }, [state.categorias])

  // --- Mutaciones movimientos ---
  const addMovimiento = useCallback((mov) => {
    setState(s => ({
      ...s,
      movimientos: [{ ...mov, id: mov.id || crypto.randomUUID() }, ...s.movimientos]
    }))
  }, [])

  const updateMovimiento = useCallback((id, updates) => {
    setState(s => ({
      ...s,
      movimientos: s.movimientos.map(m => m.id === id ? { ...m, ...updates } : m)
    }))
  }, [])

  const updateMovimientos = useCallback((ids, updates) => {
    const idsSet = new Set(ids)
    setState(s => ({
      ...s,
      movimientos: s.movimientos.map(m => idsSet.has(m.id) ? { ...m, ...updates } : m)
    }))
  }, [])

  const deleteMovimiento = useCallback((id) => {
    setState(s => ({
      ...s,
      movimientos: s.movimientos.filter(m => m.id !== id)
    }))
  }, [])

  // --- Mutaciones categorías ---
  const addCategoria = useCallback((cat) => {
    setState(s => ({
      ...s,
      categorias: [...s.categorias, { ...cat, id: cat.id || crypto.randomUUID() }]
    }))
  }, [])

  const updateCategoria = useCallback((id, updates) => {
    setState(s => ({
      ...s,
      categorias: s.categorias.map(c => c.id === id ? { ...c, ...updates } : c)
    }))
  }, [])

  // Fusionar: todos los movimientos de catFromId pasan a catToId, luego se borra catFromId
  const fusionarCategorias = useCallback((catFromId, catToId) => {
    if (catFromId === catToId) return
    setState(s => ({
      ...s,
      movimientos: s.movimientos.map(m =>
        m.categoria === catFromId ? { ...m, categoria: catToId } : m
      ),
      categorias: s.categorias.filter(c => c.id !== catFromId)
    }))
  }, [])

  const deleteCategoria = useCallback((id) => {
    // Movimientos de esa categoría pasan a 'sin-clasificar'
    setState(s => ({
      ...s,
      movimientos: s.movimientos.map(m =>
        m.categoria === id ? { ...m, categoria: 'sin-clasificar' } : m
      ),
      categorias: s.categorias.filter(c => c.id !== id)
    }))
  }, [])

  // --- Nóminas ancla ---
  const setNominasAncla = useCallback((nominas) => {
    setState(s => ({ ...s, nominasAncla: nominas }))
  }, [])

  const updateNominaAncla = useCallback((id, updates) => {
    setState(s => ({
      ...s,
      nominasAncla: s.nominasAncla.map(n => n.id === id ? { ...n, ...updates } : n)
    }))
  }, [])

  const removeNominaAncla = useCallback((id) => {
    setState(s => ({
      ...s,
      nominasAncla: s.nominasAncla.filter(n => n.id !== id)
    }))
  }, [])

  const addNominaAncla = useCallback((nomina) => {
    setState(s => ({
      ...s,
      nominasAncla: [...s.nominasAncla, { id: crypto.randomUUID(), ...nomina }]
    }))
  }, [])

  // --- Recurrentes ---
  const setRecurrentes = useCallback((recs) => {
    setState(s => ({ ...s, recurrentes: recs }))
  }, [])

  const updateRecurrente = useCallback((id, updates) => {
    setState(s => ({
      ...s,
      recurrentes: s.recurrentes.map(r => r.id === id ? { ...r, ...updates } : r)
    }))
  }, [])

  // --- Ajustes forecast ---
  const setAjusteForecast = useCallback((catId, ajuste) => {
    setState(s => ({
      ...s,
      ajustesForecast: { ...s.ajustesForecast, [catId]: ajuste }
    }))
  }, [])

  // --- Bulk import desde parser ---
  const bulkImport = useCallback(({ movimientos, categorias, saldoActual, fechaSaldoActual, banco, nominasAncla }) => {
    setState(s => {
      const existingCatIds = new Set(s.categorias.map(c => c.id))
      const nuevasCats = categorias.filter(c => !existingCatIds.has(c.id))

      const tieneSinClasificar = [...s.categorias, ...nuevasCats].some(c => c.id === 'sin-clasificar')
      const catsBase = tieneSinClasificar ? [] : [{
        id: 'sin-clasificar', nombre: 'Sin clasificar',
        color: '#7a7a92', tipo: 'ambos'
      }]

      // Merge nóminas ancla: añadir nuevas, mantener existentes
      const nominasFinales = nominasAncla
        ? [...(s.nominasAncla || []), ...nominasAncla.filter(n =>
            !s.nominasAncla?.some(existing => existing.fecha === n.fecha && existing.importe === n.importe)
          )]
        : s.nominasAncla

      return {
        ...s,
        categorias: [...s.categorias, ...nuevasCats, ...catsBase],
        movimientos: [...movimientos, ...s.movimientos]
          .sort((a, b) => b.fecha.localeCompare(a.fecha)),
        nominasAncla: nominasFinales,
        cuenta: {
          ...s.cuenta,
          banco: banco || s.cuenta?.banco,
          saldoActual: saldoActual ?? s.cuenta?.saldoActual,
          fechaSaldo: fechaSaldoActual ?? s.cuenta?.fechaSaldo
        }
      }
    })
  }, [])

  // --- Reset / export / import ---
  const resetAll = useCallback(() => {
    storage.clear()
    setState(storage.initialize())
  }, [])

  const exportar = useCallback(() => storage.exportJSON(), [])
  const importar = useCallback(async (file) => {
    const newState = await storage.importJSON(file)
    setState(newState)
  }, [])

  return {
    state, isEmpty, tieneNominasConfiguradas,
    // meses
    mesesFinancieros, mesActual,
    // selectores
    movimientosPorMes, categoriaPorId,
    // movimientos
    addMovimiento, updateMovimiento, updateMovimientos, deleteMovimiento,
    // categorías
    addCategoria, updateCategoria, fusionarCategorias, deleteCategoria,
    // nóminas
    setNominasAncla, updateNominaAncla, removeNominaAncla, addNominaAncla,
    // recurrentes
    setRecurrentes, updateRecurrente,
    // forecast
    setAjusteForecast,
    // utilidades
    bulkImport, resetAll, exportar, importar
  }
}
