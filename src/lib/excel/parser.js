// Parser de extractos bancarios.
// Por ahora detecta formato CaixaBank (categorías incluidas) y deja
// estructura preparada para añadir más bancos.
//
// SheetJS se carga dinámicamente para no inflar el bundle inicial.

// --- Hash determinista para dedup (fecha|importe|concepto) ---
function hashMov(fecha, importe, concepto) {
  const s = `${fecha}|${importe.toFixed(2)}|${concepto.trim().toLowerCase()}`
  let h = 5381
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h + s.charCodeAt(i)) | 0
  }
  return Math.abs(h).toString(36)
}

// --- Normalización ---
function parseFechaES(str) {
  // "06/03/2026" -> "2026-03-06"
  if (!str) return null
  const m = String(str).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!m) return null
  const [_, d, mo, y] = m
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`
}

function parseImporteES(str) {
  // "-33.82" / "1,052.07" / "-1.234,56" (toleramos varios formatos)
  if (str === null || str === undefined || str === '') return null
  if (typeof str === 'number') return str

  let s = String(str).trim().replace(/\s/g, '').replace(/€/g, '')
  // Si hay coma y punto, asumo coma = miles, punto = decimal (formato del Excel)
  // Si solo hay coma, asumo coma = decimal
  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/,/g, '')
  } else if (s.includes(',') && !s.includes('.')) {
    s = s.replace(',', '.')
  }
  const n = parseFloat(s)
  return isNaN(n) ? null : n
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// --- Paleta determinista para categorías auto-creadas ---
const PALETTE = [
  '#4ade80', '#fbbf24', '#60a5fa', '#ff5478', '#a78bfa',
  '#f472b6', '#fb923c', '#34d399', '#22d3ee', '#facc15',
  '#c084fc', '#fb7185', '#94a3b8', '#84cc16', '#06b6d4', '#f59e0b'
]

function colorForCategoria(nombre, existingIds) {
  // Color determinista por nombre, evitando colisiones con categorías existentes
  let hash = 0
  for (let i = 0; i < nombre.length; i++) {
    hash = ((hash << 5) - hash + nombre.charCodeAt(i)) | 0
  }
  return PALETTE[Math.abs(hash) % PALETTE.length]
}

// --- Detección de formato ---
// Devuelve { banco: 'caixabank' | null, sheetName, headerRow }
export function detectFormat(workbook, XLSX) {
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' })

    // Buscar fila de headers en las primeras 10 filas
    for (let i = 0; i < Math.min(10, rows.length); i++) {
      const row = rows[i].map(c => String(c || '').toUpperCase().trim())

      // Fingerprint CaixaBank: F. VALOR + CATEGORÍA + DESCRIPCIÓN + IMPORTE
      if (row.includes('F. VALOR') &&
          row.some(c => c.includes('CATEGOR')) &&
          row.some(c => c.includes('DESCRIPCI')) &&
          row.some(c => c.includes('IMPORTE'))) {
        return {
          banco: 'caixabank',
          sheetName,
          headerRow: i,
          columnas: {
            fecha: row.indexOf('F. VALOR'),
            categoria: row.findIndex(c => c.includes('CATEGOR') && !c.includes('SUB')),
            subcategoria: row.findIndex(c => c.includes('SUBCATEGOR')),
            descripcion: row.findIndex(c => c.includes('DESCRIPCI')),
            comentario: row.findIndex(c => c.includes('COMENTARIO')),
            importe: row.findIndex(c => c.includes('IMPORTE')),
            saldo: row.findIndex(c => c.includes('SALDO'))
          }
        }
      }
    }
  }
  return null
}

// --- Parser principal ---
export async function parseExcel(file, existingState) {
  const XLSX = await import('xlsx')
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false })

  const format = detectFormat(workbook, XLSX)
  if (!format) {
    throw new Error('No reconozco el formato de este Excel. Por ahora solo soportamos extractos de CaixaBank.')
  }

  if (format.banco === 'caixabank') {
    return parseCaixaBank(workbook, format, existingState, XLSX)
  }

  throw new Error(`Banco "${format.banco}" no implementado todavía.`)
}

function parseCaixaBank(workbook, format, existingState, XLSX) {
  const sheet = workbook.Sheets[format.sheetName]
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' })
  const { columnas, headerRow } = format

  const existingHashes = new Set(existingState.movimientos.map(m => m.hash))
  const existingCatIds = new Set(existingState.categorias.map(c => c.id))
  const nuevasCategorias = new Map()  // id -> categoria
  const movimientosNuevos = []
  const movimientosDuplicados = []
  const errores = []

  let ultimoSaldo = null
  let fechaUltimoSaldo = null

  for (let i = headerRow + 1; i < rows.length; i++) {
    const row = rows[i]
    if (!row || row.every(c => !c || String(c).trim() === '')) continue

    const fechaStr = row[columnas.fecha]
    const fecha = parseFechaES(fechaStr)
    const importe = parseImporteES(row[columnas.importe])
    const concepto = String(row[columnas.descripcion] || '').trim()
    const categoriaBanco = String(row[columnas.categoria] || '').trim()
    const subcategoriaBanco = String(row[columnas.subcategoria] || '').trim()
    const saldo = parseImporteES(row[columnas.saldo])

    if (!fecha || importe === null || !concepto) {
      errores.push({ fila: i + 1, motivo: 'Datos incompletos', raw: row })
      continue
    }

    // Auto-crear categoría si no existe
    let categoriaId = null
    if (categoriaBanco) {
      categoriaId = slugify(categoriaBanco)
      if (!existingCatIds.has(categoriaId) && !nuevasCategorias.has(categoriaId)) {
        const tipo = importe > 0 ? 'ingreso' : 'gasto'
        // Si una categoría tiene tanto + como -, se marca como "ambos"
        // (lo refinamos al final tras procesar todo)
        nuevasCategorias.set(categoriaId, {
          id: categoriaId,
          nombre: categoriaBanco,
          color: colorForCategoria(categoriaBanco, existingCatIds),
          tipo,
          _tiposVistos: new Set([tipo])
        })
      } else if (nuevasCategorias.has(categoriaId)) {
        const cat = nuevasCategorias.get(categoriaId)
        cat._tiposVistos.add(importe > 0 ? 'ingreso' : 'gasto')
      }
    } else {
      categoriaId = 'sin-clasificar'
      if (!existingCatIds.has('sin-clasificar') && !nuevasCategorias.has('sin-clasificar')) {
        nuevasCategorias.set('sin-clasificar', {
          id: 'sin-clasificar',
          nombre: 'Sin clasificar',
          color: '#7a7a92',
          tipo: 'ambos',
          _tiposVistos: new Set(['ambos'])
        })
      }
    }

    const hash = hashMov(fecha, importe, concepto)
    const mov = {
      id: crypto.randomUUID(),
      fecha,
      importe,
      concepto,
      categoria: categoriaId,
      subcategoria: subcategoriaBanco || undefined,
      saldoTras: saldo,
      fuente: 'import:caixabank',
      hash
    }

    if (existingHashes.has(hash)) {
      movimientosDuplicados.push(mov)
    } else {
      movimientosNuevos.push(mov)
      existingHashes.add(hash)
    }

    // Trackear el saldo más reciente
    if (saldo !== null && (!fechaUltimoSaldo || fecha >= fechaUltimoSaldo)) {
      ultimoSaldo = saldo
      fechaUltimoSaldo = fecha
    }
  }

  // Refinar tipos de categorías nuevas: si vieron + y -, son "ambos"
  const categoriasFinales = Array.from(nuevasCategorias.values()).map(cat => {
    const { _tiposVistos, ...rest } = cat
    return {
      ...rest,
      tipo: _tiposVistos.size > 1 ? 'ambos' : Array.from(_tiposVistos)[0]
    }
  })

  // Detectar candidatos a nómina: agrupar ingresos por firma de concepto
  const ingresos = movimientosNuevos.filter(m => m.importe > 0)
  const grupos = new Map()
  for (const ing of ingresos) {
    const firma = firmaConceptoNomina(ing.concepto)
    if (!firma) continue
    if (!grupos.has(firma)) grupos.set(firma, [])
    grupos.get(firma).push(ing)
  }

  const candidatosNomina = []
  for (const [firma, items] of grupos) {
    items.sort((a, b) => a.fecha.localeCompare(b.fecha))
    const importes = items.map(i => i.importe)
    const importeMedio = importes.reduce((a, b) => a + b, 0) / items.length
    // Filtro: ingresos importantes (>500€) o que aparecen 2+ veces
    if (importeMedio < 500 && items.length < 2) continue
    candidatosNomina.push({
      firma,
      conceptoEjemplo: items[items.length - 1].concepto,
      ocurrencias: items.length,
      importeMedio,
      importes,
      items: items.map(i => ({
        movimientoId: i.id,
        fecha: i.fecha,
        importe: i.importe,
        concepto: i.concepto
      }))
    })
  }
  candidatosNomina.sort((a, b) => b.importeMedio - a.importeMedio)

  return {
    banco: 'caixabank',
    movimientosNuevos,
    movimientosDuplicados,
    categoriasNuevas: categoriasFinales,
    candidatosNomina,
    errores,
    saldoActual: ultimoSaldo,
    fechaSaldoActual: fechaUltimoSaldo,
    stats: {
      totalEnExcel: movimientosNuevos.length + movimientosDuplicados.length,
      nuevos: movimientosNuevos.length,
      duplicados: movimientosDuplicados.length,
      errores: errores.length,
      categoriasAuto: categoriasFinales.length
    }
  }
}

function firmaConceptoNomina(concepto) {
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
