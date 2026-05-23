// Formateadores — todo en español, locale es-ES, EUR por defecto

const formatterEUR = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

const formatterEURCompact = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
})

export function formatMoney(n, { compact = false, withSign = false } = {}) {
  const value = compact ? formatterEURCompact.format(Math.abs(n)) : formatterEUR.format(Math.abs(n))
  if (withSign) {
    if (n > 0) return `+${value}`
    if (n < 0) return `−${value}`
  }
  return n < 0 ? `−${value}` : value
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
                       'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export function formatMonth(mesYYYYMM, { short = false } = {}) {
  const [year, month] = mesYYYYMM.split('-').map(Number)
  const arr = short ? MESES_CORTOS : MESES
  return `${arr[month - 1]} ${year}`
}

export function formatDayMonth(fechaISO) {
  const d = new Date(fechaISO)
  return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`
}

export function getCurrentMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function shiftMonth(mesYYYYMM, delta) {
  const [year, month] = mesYYYYMM.split('-').map(Number)
  const d = new Date(year, month - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
