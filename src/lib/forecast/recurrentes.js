// Detección de gastos/ingresos recurrentes.
// Heurística: mismo concepto (firma) + apareció en al menos N meses distintos +
// importe relativamente estable.

function firmaConcepto(concepto) {
  return String(concepto).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\d+/g, '')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 3)
    .slice(0, 4)
    .join(' ')
    .trim()
}

export function detectarRecurrentes(movimientos, { minOcurrencias = 2 } = {}) {
  if (!movimientos || movimientos.length === 0) return []

  // Agrupar por firma
  const grupos = new Map()
  for (const m of movimientos) {
    const firma = firmaConcepto(m.concepto)
    if (!firma) continue
    if (!grupos.has(firma)) grupos.set(firma, [])
    grupos.get(firma).push(m)
  }

  const recurrentes = []
  for (const [firma, items] of grupos) {
    if (items.length < minOcurrencias) continue

    items.sort((a, b) => a.fecha.localeCompare(b.fecha))
    const importes = items.map(i => i.importe)
    const importeMedio = importes.reduce((a, b) => a + b, 0) / items.length
    const importeAbs = Math.abs(importeMedio)

    // Calcular varianza relativa
    const varianza = importes.reduce((acc, v) => acc + Math.pow(v - importeMedio, 2), 0) / items.length
    const desviacion = Math.sqrt(varianza)
    const coefVariacion = importeAbs > 0 ? desviacion / importeAbs : 0

    // Calcular cadencia (días entre ocurrencias)
    const intervalos = []
    for (let i = 1; i < items.length; i++) {
      const d1 = new Date(items[i - 1].fecha)
      const d2 = new Date(items[i].fecha)
      intervalos.push(Math.round((d2 - d1) / (1000 * 60 * 60 * 24)))
    }
    const cadenciaMedia = intervalos.length > 0
      ? intervalos.reduce((a, b) => a + b, 0) / intervalos.length
      : null

    // Clasificar la cadencia
    let frecuencia = 'irregular'
    if (cadenciaMedia !== null) {
      if (cadenciaMedia >= 25 && cadenciaMedia <= 35) frecuencia = 'mensual'
      else if (cadenciaMedia >= 6 && cadenciaMedia <= 8) frecuencia = 'semanal'
      else if (cadenciaMedia >= 13 && cadenciaMedia <= 16) frecuencia = 'quincenal'
      else if (cadenciaMedia >= 85 && cadenciaMedia <= 95) frecuencia = 'trimestral'
      else if (cadenciaMedia >= 350 && cadenciaMedia <= 380) frecuencia = 'anual'
    }

    // Score de confianza: más ocurrencias + cadencia regular + importe estable
    let confianza = 0
    confianza += Math.min(items.length * 20, 60)  // hasta 60 por ocurrencias
    if (frecuencia !== 'irregular') confianza += 25
    if (coefVariacion < 0.05) confianza += 15
    else if (coefVariacion < 0.15) confianza += 8

    recurrentes.push({
      firma,
      conceptoEjemplo: items[items.length - 1].concepto,
      categoria: items[items.length - 1].categoria,
      tipo: importeMedio > 0 ? 'ingreso' : 'gasto',
      importeMedio,
      importeMin: Math.min(...importes),
      importeMax: Math.max(...importes),
      ocurrencias: items.length,
      cadenciaMedia,
      frecuencia,
      coefVariacion,
      confianza: Math.min(confianza, 100),
      primeraFecha: items[0].fecha,
      ultimaFecha: items[items.length - 1].fecha,
      itemIds: items.map(i => i.id)
    })
  }

  // Ordenar por confianza descendente
  recurrentes.sort((a, b) => b.confianza - a.confianza)
  return recurrentes
}

// Estimar gasto total mensual basado en recurrentes confirmados
export function estimarMensualidadRecurrentes(recurrentesConfirmados) {
  let totalGastos = 0
  let totalIngresos = 0

  for (const r of recurrentesConfirmados) {
    // Normalizar a "por mes"
    let factorMensual = 1
    if (r.frecuencia === 'semanal') factorMensual = 4.33
    else if (r.frecuencia === 'quincenal') factorMensual = 2.17
    else if (r.frecuencia === 'trimestral') factorMensual = 1 / 3
    else if (r.frecuencia === 'anual') factorMensual = 1 / 12

    const valorMensual = Math.abs(r.importeMedio) * factorMensual
    if (r.tipo === 'ingreso') totalIngresos += valorMensual
    else totalGastos += valorMensual
  }

  return { totalGastos, totalIngresos, balance: totalIngresos - totalGastos }
}
