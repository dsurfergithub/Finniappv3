# Finni v2 — Product Spec

> Personal finance SPA con meses financieros personalizados, importación automática desde Excel bancario, edición completa de categorías, y forecast multi-mes con escenarios.

## Origen

Finni v1 era un single-file HTML con vanilla JS y meses naturales. Finni v2 nace para resolver tres límites: la fricción de meter movimientos a mano (→ importer Excel), los meses naturales que no encajan con quien cobra el último viernes (→ meses financieros anclados a nómina), y la falta de previsión proactiva (→ forecast con escenarios).

---

## Stack

- React 18 + Vite, deploy Vercel
- localStorage `finni_v2` (schema versionado, migración automática)
- SheetJS (dynamic import → no infla bundle inicial)
- Lucide icons
- Sin backend, sin API externa, sin telemetría
- PWA (manifest + apple-touch-icon) para instalación en pantalla de inicio

## Estética

Dark-neon estilo Revolut. Paleta morada (`#b794ff`), glows sutiles en elementos activos, gradientes en tarjetas principales, tipografía Space Grotesk (display) + Inter (body) + JetBrains Mono (números).

---

## Modelo de datos clave

```ts
NominaAncla {
  id, fecha, importe, concepto, movimientoId?,
  nombrePersonalizado?, clavePersonalizada?
}

MesFinanciero (derivado de NominasAncla) {
  id, nombre, clave,        // "Marzo 2026", "2026-03"
  inicio, fin,              // ISO dates
  esEstimado,               // último mes sin nómina siguiente
  anclaNominaId, anclaImporte, anclaConcepto
}

Movimiento {
  id, fecha, importe, concepto,
  categoria, subcategoria?,
  fuente: 'manual' | 'import:caixabank' | 'recurrente',
  hash,                     // dedup por (fecha+importe+concepto)
  tags?: string[], notas?
}

Categoria {
  id, nombre, color, icono?,
  tipo: 'gasto' | 'ingreso' | 'ambos'
}

Recurrente (derivado de movimientos) {
  firma, conceptoEjemplo, tipo,
  importeMedio, frecuencia: 'mensual'|'semanal'|...,
  confianza: 0-100, itemIds
}
```

---

## Funcionalidades por pantalla

### Onboarding (primera apertura)
- Pantalla bloqueante hasta importar un Excel
- CTA único: "Subir mi primer Excel"

### Importer (wizard 2 pasos)
1. **Preview**: detecta formato CaixaBank, parsea movimientos, muestra resumen (nuevos / duplicados / categorías auto-creadas / saldo actual)
2. **Confirmar nóminas**: agrupa ingresos por firma de concepto, pre-selecciona el grupo de mayor importe, permite marcar/desmarcar cada ingreso individual, muestra preview en vivo de los meses financieros que se crearán

### Dashboard
- Selector de mes financiero (anterior/siguiente + picker con todos los meses)
- Saldo real de la cuenta (cuando el Excel lo trae)
- Balance del mes
- Stats ingresos/gastos
- Progreso del presupuesto vs previsión
- **Gráfico de evolución**: barras agrupadas previsto/real de los últimos 6 meses financieros
- **Gráfico por categoría**: switch entre barras horizontales y donut, pulsar → detalle con movimientos

### Movimientos
- Lista filtrable por mes con buscador (concepto, categoría, tags)
- Selección múltiple → categorizar en lote o borrar
- Tap en movimiento → editar categoría, tags propios, notas
- FAB para añadir movimiento manual

### Forecast
- Gráfico SVG de proyección de saldo a 6 meses
- Banda optimista/pesimista calculada del histórico
- Lista de recurrentes confirmados, gestionables con switches
- Sliders por categoría para ajustar la previsión base
- Detección automática con score de confianza

### Categorías
- Lista ordenada por gasto histórico
- Pulsar → editor: nombre, color (paleta), icono (40 opciones), tipo
- Fusionar dos categorías en una
- Eliminar (movimientos pasan a "Sin clasificar")
- Crear desde cero

### Ajustes
- Importar otro Excel (Datos)
- Editar nóminas ancla manualmente (añadir, cambiar fecha, borrar)
- Export/import JSON
- Reset

---

## Algoritmos críticos

### Detección formato bancario
Fingerprint por keywords en cabecera. CaixaBank se identifica por la combinación `F. VALOR + CATEGORÍA + DESCRIPCIÓN + IMPORTE`.

### Dedup
Hash determinista de `fecha|importe|concepto` (normalizado a minúsculas, trim). Re-importar el mismo Excel no duplica nada.

### Mes financiero
- Anclado a una nómina
- Termina el día anterior a la siguiente nómina
- Nombre automático: el mes natural que más días cubre el rango
- Último mes (sin nómina posterior) → estimado a +30 días

### Detección de recurrentes
Agrupa movimientos por firma de concepto (palabras significativas tras normalizar). Calcula cadencia media, varianza de importe, score de confianza. `confianza >= 70` se pre-confirma automáticamente.

### Proyección de saldo
Para cada mes futuro: saldo inicial + flujo recurrente (constante) + flujo no recurrente (media del histórico o ajuste manual). Tres líneas: base, optimista (mejor caso del histórico por categoría), pesimista (peor caso).

---

## No incluido (potenciales próximos pasos)

- Reglas persistentes de recategorización (re-categorizar no se aprende para imports futuros)
- Soporte para otros bancos (BBVA, Santander, ING, N26...)
- Multi-cuenta
- Animaciones spring physics estilo Revolut completas (Framer Motion) — actualmente solo CSS transitions
- Detección de duplicados fuzzy (mismo movimiento con descripción ligeramente distinta)
- Export a Excel/CSV
- Notificaciones push de presupuesto superado
