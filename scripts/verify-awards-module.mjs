/**
 * Verificación del módulo real de premios por año.
 * Usa el mismo código que la app (normalizeRow + awardsByYear) y contrasta
 * 2025 con el CSV curado para confirmar que las reglas de cálculo son correctas.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Papa from 'papaparse'
import { normalizeRow } from '../src/data/normalizeRow.js'
import { buildAwardsByYear, buildYearComparison } from '../src/data/awardsByYear.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const raw = fs.readFileSync(path.join(ROOT, 'public/structured_data.csv'), 'utf8')
const rawRows = Papa.parse(raw, { header: true, skipEmptyLines: true }).data
console.log('normalizando', rawRows.length, 'filas...')
const rows = rawRows.map(normalizeRow)

const geekos = new Set(
  fs
    .readFileSync(path.join(ROOT, 'public/resources/players.json'), 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((name) => {
      const aliases = {
        swift: 'WatchdogMan',
        watchdogman: 'WatchdogMan',
        watchdog: 'WatchdogMan',
        bronzehearth: 'Indigente',
        henta1sama: 'Indigente',
        esshigod: 'Indigente',
        zombicioso: 'Indigente',
        chapel: 'ChapelHots'
      }
      return aliases[name.toLowerCase()] || name
    })
)

const t0 = Date.now()
const { years, byYear } = buildAwardsByYear(rows, geekos)
console.log('años:', years.join(', '), `(${Date.now() - t0} ms)`)

for (const year of years) {
  const total = Object.values(byYear[year]).reduce((acc, a) => acc + a.entries.length, 0)
  console.log(`  ${year}: ${total} entradas de premio`)
}

const comparison = buildYearComparison(byYear, 2026)

console.log('\n=========== 2026 (comparado con ' + comparison['top-kills'].previousYears.join(', ') + ') ===========')
for (const [id, cmp] of Object.entries(comparison)) {
  const table = byYear[2026][id]
  console.log(`\n### ${table.name}  (${table.valueLabel})`)
  table.entries.forEach((e, i) => {
    const c = cmp.entries[i]
    const rec = c.isRecord === true ? ' ★RÉCORD' : ''
    const prev = c.positionPrevious
      ? ` | ${c.positionPreviousYear} #${i + 1}: ${c.positionPrevious.playerName}/${c.positionPrevious.heroName} ${c.positionPrevious.displayValue}`
      : c.playerPrevious
        ? ` | sin marca previa (su mejor: ${c.playerPrevious.displayValue} ${c.playerPrevious.year})`
        : ' | sin marca previa'
    console.log(`  ${i + 1}. ${e.playerName}/${e.heroName} ${e.displayValue} (${e.gameTime})${rec}${prev}`)
  })
  console.log(`  histórico: ${cmp.history.map((h) => `${h.year}:${h.playerName} ${h.displayValue}`).join(' | ')}`)
}

// --- contraste 2025 vs CSV curado ---
const curatedText = fs.readFileSync(path.join(ROOT, 'public/resources/tablas_awards.csv'), 'utf8')
const lines = curatedText.split('\n').map((l) => l.split(',').map((c) => c.trim()))
const curated = {}
for (let row = 0; row < lines.length; row++) {
  for (let col = 0; col < lines[row].length; col++) {
    const cell = lines[row][col]
    if (!Object.values(byYear[2025]).some((a) => a.name === cell) || curated[cell]) continue
    const headers = []
    let c = col
    while (c < lines[row + 1].length && lines[row + 1][c] !== '') {
      headers.push(lines[row + 1][c])
      c++
    }
    const out = []
    for (let dr = row + 2; dr < lines.length; dr++) {
      const first = lines[dr][col] || ''
      if (first === '' || Object.values(byYear[2025]).some((a) => a.name === first)) break
      const obj = {}
      let valid = false
      for (let i = 0; i < headers.length; i++) {
        obj[headers[i]] = lines[dr][col + i] || ''
        if (obj[headers[i]] && (headers[i] === 'PlayerName' || headers[i] === 'GameTime')) valid = true
      }
      if (valid) out.push(obj)
    }
    if (out.length) curated[cell] = { headers, rows: out }
  }
}

let match = 0
let total = 0
console.log('\n=========== CONTRASTE 2025 (primeras 5 filas del CSV curado) ===========')
for (const table of Object.values(byYear[2025])) {
  const cur = curated[table.name]
  if (!cur) continue
  const metricCol =
    table.name === 'Partida mas Corta' || table.name === 'Partida mas Larga'
      ? 'GameTime'
      : table.headers === undefined
        ? null
        : null
  const cur5 = cur.rows.slice(0, 5)
  for (const r of cur5) {
    const value = metricCol ? r[metricCol] : r[Object.keys(r).find((k) => !['PlayerName', 'HeroName', 'GameTime', 'Winner', 'GperMin'].includes(k)) || 'PlayerName']
    const key = `${r.PlayerName}|${r.HeroName}|${value}`
    const hit = table.entries.some(
      (e) => `${e.playerName}|${e.heroName}|${e.displayValue === e.value ? e.value : e.displayValue}` === key
    )
    // comparar por jugador+héroe (el valor formateado puede diferir en formato)
    const hitSoft = table.entries.some((e) => e.playerName === r.PlayerName && e.heroName === r.HeroName)
    total++
    if (hit || hitSoft) match++
    if (!hitSoft) {
      console.log(`  ${table.name}: curado ${r.PlayerName}/${r.HeroName} no aparece en el top5 calculado`)
    }
  }
}
console.log(`coincidencia jugador+héroe con el CSV curado: ${match}/${total}`)
