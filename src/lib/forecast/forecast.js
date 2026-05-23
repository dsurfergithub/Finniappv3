// Motor de forecast.
// Proyecta el saldo de la cuenta a N meses adelante usando:
// 1. El saldo actual conocido (del Excel)
// 2. Gastos/ingresos recurrentes confirmados
// 3. Gasto base mensual estimado (histórico de categorías no recurrentes)
// 4. Ajustes manuales por categoría (sliders)

import { sumarDias, parseISO, toISO, diasEntre } from '../finmes/finmes'
import { estimarMensualidadRecurrentes } from './recurrentes'

// Calcula el gasto medio mensual de cada categoría a partir del histórico,
// excluyendo los movimientos que ya cuentan como recurrentes
export function calcularBaseMensualPorCategoria(movimientos, recurrentesConfirmados, meses) {
  const idsRecurrentes = new Set()
  for (const r of recurrentesConfirmados) {
    for (const id of r.itemIds) idsRecurrentes.add(id)
  }

  // Solo movimientos no recurrentes
  const noRecurrentes = movimientos.filter(m => !idsRecurrentes.has(m.id))

  // Agrupar por categoría y mes financiero
  const porCatMes = new Map()  // catId -> { mesClave -> total }
  for (const mov of noRecurrentes) {
    const mes = meses.find(me => mov.fecha >= me.inicio && mov.fecha <= me.fin)
    if (!mes) continue
    const catId = mov.categoria || 'sin-clasificar'
    if (!porCatMes.has(catId)) porCatMes.set(catId, new Map())
    const map = porCatMes.get(catId)
    map.set(mes.clave, (map.get(mes.clave) || 0) + mov.importe)
  }

  // Calcular media por categoría
  const resultado = []
  for (const [catId, mesMap] of porCatMes) {
    const valores = Array.from(mesMap.values())
    if (valores.length === 0) continue
    const total = valores.reduce((a, b) => a + b, 0)
    const media = total / valores.length
    const optimista = Math.min(...valores) // menor gasto absoluto
    const pesimista = Math.max(...valores.map(Math.abs)) * (media < 0 ? -1 : 1)
    // Para gastos (negativos): optimista = menor abs (más cerca de 0), pesimista = mayor abs
    const min = Math.min(...valores)
    const max = Math.max(...valores)
    resultado.push({
      categoria: catId,
      media,
      optimista: media < 0 ? max : min,  // si gasto: el "mejor" es el menos negativo (max)
      pesimista: media < 0 ? min : max,  // si gasto: el "peor" es el más negativo (min)
      mesesContados: valores.length
    })
  }

  return resultado
}

// Proyecta saldo a N meses financieros adelante
export function proyectarSaldo({
  saldoInicial,
  fechaInicial,
  mesesFuturos,           // array de meses financieros futuros (con inicio/fin)
  recurrentesConfirmados,
  baseMensualPorCategoria,
  ajustesPorCategoria = {}  // { catId: { optimista, base, pesimista } } - sliders del usuario
}) {
  if (saldoInicial === null || saldoInicial === undefined) return null

  const puntos = [{
    fecha: fechaInicial,
    base: saldoInicial,
    optimista: saldoInicial,
    pesimista: saldoInicial,
    mesClave: null,
    etiqueta: 'Saldo actual'
  }]

  const estimMensual = estimarMensualidadRecurrentes(recurrentesConfirmados)
  const flujoRecurrenteMensual = estimMensual.balance  // ingresos - gastos recurrentes

  let saldoBase = saldoInicial
  let saldoOpt = saldoInicial
  let saldoPes = saldoInicial

  for (const mes of mesesFuturos) {
    // Flujo recurrente del mes (mismo en los 3 escenarios)
    const flujoRecurrente = flujoRecurrenteMensual

    // Flujo no recurrente (categoría a categoría)
    let flujoNoRecBase = 0
    let flujoNoRecOpt = 0
    let flujoNoRecPes = 0

    for (const b of baseMensualPorCategoria) {
      const ajuste = ajustesPorCategoria[b.categoria]
      const base = ajuste?.base ?? b.media
      const opt = ajuste?.optimista ?? b.optimista
      const pes = ajuste?.pesimista ?? b.pesimista
      flujoNoRecBase += base
      flujoNoRecOpt += opt
      flujoNoRecPes += pes
    }

    saldoBase += flujoRecurrente + flujoNoRecBase
    saldoOpt += flujoRecurrente + flujoNoRecOpt
    saldoPes += flujoRecurrente + flujoNoRecPes

    puntos.push({
      fecha: mes.fin,
      base: saldoBase,
      optimista: saldoOpt,
      pesimista: saldoPes,
      mesClave: mes.clave,
      etiqueta: mes.nombre
    })
  }

  return {
    puntos,
    saldoInicial,
    fechaInicial,
    flujoRecurrenteMensual,
    estimMensual
  }
}

// Genera N meses financieros futuros usando la cadencia detectada
export function generarMesesFuturos(meses, n, opciones = {}) {
  if (!meses || meses.length === 0) return []

  const ordenados = [...meses].sort((a, b) => a.inicio.localeCompare(b.inicio))
  const ultimo = ordenados[ordenados.length - 1]
  const penultimo = ordenados[ordenados.length - 2]

  // Cadencia: distancia entre el inicio del último y el inicio del penúltimo
  let cadencia = 30  // default
  if (penultimo) {
    cadencia = diasEntre(penultimo.inicio, ultimo.inicio)
  }

  const futuros = []
  let inicioActual = sumarDias(ultimo.inicio, cadencia)
  for (let i = 0; i < n; i++) {
    const inicio = inicioActual
    const fin = sumarDias(inicio, cadencia - 1)
    // Nombrar automáticamente
    const nombre = nombrarFuturo(inicio, fin)
    futuros.push({
      id: `futuro-${inicio}`,
      nombre: nombre.nombre,
      clave: nombre.clave,
      inicio,
      fin,
      esProyectado: true
    })
    inicioActual = sumarDias(inicio, cadencia)
  }

  return futuros
}

function nombrarFuturo(inicio, fin) {
  const MESES_NAT = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                     'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
  // Mes con más días dentro del rango
  const inicioD = parseISO(inicio)
  const finD = parseISO(fin)
  const cont = {}
  let d = new Date(inicioD)
  while (d <= finD) {
    const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
    cont[k] = (cont[k] || 0) + 1
    d.setDate(d.getDate() + 1)
  }
  let mejor = null, max = 0
  for (const [k, v] of Object.entries(cont)) {
    if (v > max) { mejor = k; max = v }
  }
  const [y, m] = mejor.split('-').map(Number)
  return { nombre: `${MESES_NAT[m-1]} ${y}`, clave: mejor }
}
