// Datos seed para primera ejecución — realistas, en español, contexto España

const hoy = new Date()
const mesActual = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`

function diaDelMesActual(dia) {
  const d = new Date(hoy.getFullYear(), hoy.getMonth(), dia)
  return d.toISOString().slice(0, 10)
}

function hashSimple(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0
  }
  return Math.abs(h).toString(36)
}

function mov(fecha, importe, concepto, categoria, fuente = 'manual') {
  return {
    id: crypto.randomUUID(),
    fecha,
    importe,
    concepto,
    categoria,
    fuente,
    hash: hashSimple(`${fecha}|${importe}|${concepto}`)
  }
}

export const SEED_CATEGORIAS = [
  { id: 'alimentacion', nombre: 'Alimentación', color: '#4ade80', icono: 'shopping-cart', tipo: 'gasto' },
  { id: 'hogar', nombre: 'Hogar', color: '#fbbf24', icono: 'home', tipo: 'gasto' },
  { id: 'transporte', nombre: 'Transporte', color: '#60a5fa', icono: 'car', tipo: 'gasto' },
  { id: 'ocio', nombre: 'Ocio', color: '#ff5478', icono: 'music', tipo: 'gasto' },
  { id: 'salud', nombre: 'Salud', color: '#a78bfa', icono: 'heart-pulse', tipo: 'gasto' },
  { id: 'suscripciones', nombre: 'Suscripciones', color: '#f472b6', icono: 'repeat', tipo: 'gasto' },
  { id: 'restaurantes', nombre: 'Restaurantes', color: '#fb923c', icono: 'utensils', tipo: 'gasto' },
  { id: 'salario', nombre: 'Salario', color: '#34d399', icono: 'briefcase', tipo: 'ingreso' },
  { id: 'sin-clasificar', nombre: 'Sin clasificar', color: '#7a7a92', icono: 'circle-help', tipo: 'ambos' }
]

export const SEED_MOVIMIENTOS = [
  mov(diaDelMesActual(1), 2150, 'Nómina mensual', 'salario'),
  mov(diaDelMesActual(1), -780, 'Alquiler piso', 'hogar', 'recurrente'),
  mov(diaDelMesActual(2), -12.99, 'Spotify Premium', 'suscripciones', 'recurrente'),
  mov(diaDelMesActual(3), -67.40, 'Mercadona', 'alimentacion'),
  mov(diaDelMesActual(4), -34.20, 'Repsol gasolina', 'transporte'),
  mov(diaDelMesActual(5), -28.50, 'Cena con María', 'restaurantes'),
  mov(diaDelMesActual(7), -89.30, 'Mercadona', 'alimentacion'),
  mov(diaDelMesActual(8), -15.99, 'Netflix', 'suscripciones', 'recurrente'),
  mov(diaDelMesActual(9), -45.00, 'Farmacia', 'salud'),
  mov(diaDelMesActual(10), -22.10, 'Cabify', 'transporte'),
  mov(diaDelMesActual(12), -52.80, 'Cine + cena', 'ocio'),
  mov(diaDelMesActual(14), -78.20, 'Carrefour', 'alimentacion'),
  mov(diaDelMesActual(15), -42.00, 'Luz Iberdrola', 'hogar', 'recurrente'),
  mov(diaDelMesActual(16), -18.50, 'Bar Casa Pepe', 'restaurantes'),
  mov(diaDelMesActual(18), -65.00, 'Camiseta Uniqlo', 'ocio'),
]

export const SEED_PREVISIONES = [
  { categoria: 'alimentacion', mes: mesActual, base: 320, escenarios: { optimista: 280, pesimista: 380 } },
  { categoria: 'hogar', mes: mesActual, base: 850, escenarios: { optimista: 820, pesimista: 900 }, recurrente: true },
  { categoria: 'transporte', mes: mesActual, base: 120, escenarios: { optimista: 90, pesimista: 160 } },
  { categoria: 'ocio', mes: mesActual, base: 180, escenarios: { optimista: 120, pesimista: 240 } },
  { categoria: 'restaurantes', mes: mesActual, base: 200, escenarios: { optimista: 140, pesimista: 280 } },
  { categoria: 'suscripciones', mes: mesActual, base: 35, escenarios: { optimista: 35, pesimista: 35 }, recurrente: true },
  { categoria: 'salud', mes: mesActual, base: 60, escenarios: { optimista: 30, pesimista: 100 } },
  { categoria: 'salario', mes: mesActual, base: 2150, escenarios: { optimista: 2150, pesimista: 2150 }, recurrente: true },
]
