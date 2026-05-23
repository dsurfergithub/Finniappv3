// Mes financiero: rango definido por nóminas ancla.
// Cada nómina ancla define el inicio de un mes financiero, que termina
// el día anterior a la siguiente nómina.

const MESES_NAT = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                   'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

// --- Detectar candidatos a nómina en una lista de movimientos ---
// Devuelve ingresos agrupados por similitud de concepto + importe estable
export function detectarCandidatosNomina(movimientos) {
  // Solo ingresos > 0
  const ingresos = movimientos
    .filter(m => m.importe > 0)
    .map(m => ({ ...m }))

  if (ingresos.length === 0) return []

  // Agrupar por "firma" del concepto (primeras palabras significativas)
  const grupos = new Map()
  for (const ing of ingresos) {
    const firma = firmaConcepto(ing.concepto)
    if (!grupos.has(firma)) grupos.set(firma, [])
    grupos.get(firma).push(ing)
  }

  // Convertir a candidatos, priorizando los que aparecen varias veces o son grandes
  const candidatos = []
  for (const [firma, items] of grupos) {
    items.sort((a, b) => a.fecha.localeCompare(b.fecha))
    const importes = items.map(i => i.importe)
    const importeMedio = importes.reduce((a, b) => a + b, 0) / items.length
    const importeMax = Math.max(...importes)

    candidatos.push({
      firma,
      conceptoEjemplo: items[0].concepto,
      ocurrencias: items.length,
      importeMedio,
      importeMax,
      items,
      // Score: más ocurrencias + más importe = mejor candidato
      score: items.length * 100 + Math.log(importeMedio + 1) * 10
    })
  }

  candidatos.sort((a, b) => b.score - a.score)
  return candidatos
}

function firmaConcepto(concepto) {
  // Normaliza el concepto a una firma estable
  return String(concepto)
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\d+/g, '')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 3)
    .slice(0, 3)
    .join(' ')
    .trim()
}

// --- Calcular nombre automático del mes financiero ---
// Regla: mes natural que más días cubre el rango
export function nombrarMesAutomatico(fechaInicio, fechaFin) {
  const inicio = parseISO(fechaInicio)
  const fin = parseISO(fechaFin)
  const conteoMeses = {}

  let d = new Date(inicio)
  while (d <= fin) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    conteoMeses[key] = (conteoMeses[key] || 0) + 1
    d.setDate(d.getDate() + 1)
  }

  // El mes con más días gana
  let mejor = null
  let mejorDias = 0
  for (const [k, dias] of Object.entries(conteoMeses)) {
    if (dias > mejorDias) {
      mejor = k
      mejorDias = dias
    }
  }

  const [year, mes] = mejor.split('-').map(Number)
  return {
    nombre: `${MESES_NAT[mes - 1]} ${year}`,
    clave: mejor
  }
}

// --- Construir meses financieros desde nóminas ancla ---
// Recibe array de nóminas (con fecha ISO) y opcionalmente una fecha "fin estimado"
// del último mes (para meses futuros sin nómina siguiente)
export function construirMesesFinancieros(nominasAncla, opciones = {}) {
  if (!nominasAncla || nominasAncla.length === 0) return []

  const ordenadas = [...nominasAncla].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const meses = []

  for (let i = 0; i < ordenadas.length; i++) {
    const ancla = ordenadas[i]
    const inicio = ancla.fecha
    const siguiente = ordenadas[i + 1]

    let fin
    if (siguiente) {
      fin = restarDias(siguiente.fecha, 1)
    } else {
      // Último mes: estimar fin como ~30 días después o usar fechaFinEstimado
      fin = opciones.finUltimoMes || sumarDias(inicio, 30)
    }

    const nombre = ancla.nombrePersonalizado || nombrarMesAutomatico(inicio, fin).nombre
    const clave = ancla.clavePersonalizada || nombrarMesAutomatico(inicio, fin).clave

    meses.push({
      id: ancla.id || `mes-${inicio}`,
      nombre,
      clave,
      inicio,
      fin,
      esEstimado: !siguiente,
      anclaNominaId: ancla.movimientoId || null,
      anclaImporte: ancla.importe,
      anclaConcepto: ancla.concepto
    })
  }

  return meses
}

// --- Helpers de fechas ISO ---
export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function toISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function sumarDias(iso, dias) {
  const d = parseISO(iso)
  d.setDate(d.getDate() + dias)
  return toISO(d)
}

export function restarDias(iso, dias) {
  return sumarDias(iso, -dias)
}

export function diasEntre(iso1, iso2) {
  const d1 = parseISO(iso1)
  const d2 = parseISO(iso2)
  return Math.round((d2 - d1) / (1000 * 60 * 60 * 24))
}

// --- Filtrar movimientos por mes financiero ---
export function movimientosEnMes(movimientos, mes) {
  if (!mes) return []
  return movimientos.filter(m => m.fecha >= mes.inicio && m.fecha <= mes.fin)
}

// --- Encontrar el mes financiero al que pertenece una fecha ---
export function mesQueContiene(meses, fechaISO) {
  return meses.find(m => fechaISO >= m.inicio && fechaISO <= m.fin)
}

// --- Estimar próxima nómina por patrón ---
// Si las últimas 2-3 nóminas siguen un patrón (último viernes del mes, día fijo, etc.)
// proyecta la siguiente
export function estimarProximaNomina(nominas) {
  if (!nominas || nominas.length < 2) return null

  const ordenadas = [...nominas].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const ultima = ordenadas[ordenadas.length - 1]
  const penultima = ordenadas[ordenadas.length - 2]

  const diff = diasEntre(penultima.fecha, ultima.fecha)
  // Estimación simple: añadir mismo intervalo
  return sumarDias(ultima.fecha, diff)
}
