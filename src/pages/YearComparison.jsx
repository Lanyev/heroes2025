import { useMemo, useState, useCallback, useEffect } from 'react'
import clsx from 'clsx'
import { EmptyState } from '../components/EmptyState'
import { SectionShell } from '../app/layout/SectionShell'
import { SectionHeader } from '../components/SectionHeader'
import { Icon } from '../components/Icon'
import { Stat } from '../components/Stat'
import { Select } from '../components/Select'
import { SortableTable } from '../components/SortableTable'
import { Dialog } from '../components/Dialog'
import { PlayerAvatarWithName } from '../components/PlayerAvatar'
import { getAvailableYears, filterRowsByYear, getYearColor } from '../data/yearComparison'
import { formatNumber, formatPercent, formatDuration, formatCompact, formatDecimal } from '../utils/format'

/** Máximo de años comparables a la vez. */
const MAX_YEARS = 5
/** Mínimo de años para que la comparación tenga sentido. */
const MIN_YEARS = 2

/**
 * Calcula el nivel de fiabilidad de una muestra según el número de partidas.
 * @param {number} matches
 * @returns {{label: string, tone: string}}
 */
function getConfidenceBadge(matches) {
  if (matches >= 30) return { label: 'Muestra alta', tone: 'positive' }
  if (matches >= 15) return { label: 'Muestra media', tone: 'neutral' }
  return { label: 'Muestra baja', tone: 'negative' }
}

/**
 * Calcula las métricas de resumen de un jugador en un año concreto.
 * @param {Array} rows
 */
function calculatePlayerYearOverview(rows) {
  if (!rows || rows.length === 0) {
    return {
      matches: 0,
      wins: 0,
      winRate: 0,
      avgHeroKills: 0,
      avgAssists: 0,
      avgTakedowns: 0,
      avgDeaths: 0,
      avgHeroDamage: 0,
      avgSiegeDamage: 0,
      avgDamageTaken: 0,
      avgHealingShielding: 0,
      avgSelfHealing: 0,
      avgExperience: 0,
      avgSpentDeadSeconds: 0,
      avgOnFire: 0,
      avgMercCampCaptures: 0,
      avgRegenGlobes: 0,
      avgGameTimeSeconds: 0
    }
  }

  const wins = rows.filter(r => r.winner).length
  const totalMatches = rows.length

  const sums = rows.reduce((acc, row) => ({
    heroKills: acc.heroKills + (row.heroKills || 0),
    assists: acc.assists + (row.assists || 0),
    takedowns: acc.takedowns + (row.takedowns || 0),
    deaths: acc.deaths + (row.deaths || 0),
    heroDamage: acc.heroDamage + (row.heroDamage || 0),
    siegeDamage: acc.siegeDamage + (row.siegeDamage || 0),
    damageTaken: acc.damageTaken + (row.damageTaken || 0),
    healingShielding: acc.healingShielding + (row.healingShielding || 0),
    selfHealing: acc.selfHealing + (row.selfHealing || 0),
    experience: acc.experience + (row.experience || 0),
    spentDeadSeconds: acc.spentDeadSeconds + (row.spentDeadSeconds || 0),
    onFire: acc.onFire + (row.onFire || 0),
    mercCampCaptures: acc.mercCampCaptures + (row.mercCampCaptures || 0),
    regenGlobes: acc.regenGlobes + (row.regenGlobes || 0),
    gameTimeSeconds: acc.gameTimeSeconds + (row.gameTimeSeconds || 0)
  }), {
    heroKills: 0, assists: 0, takedowns: 0, deaths: 0,
    heroDamage: 0, siegeDamage: 0, damageTaken: 0,
    healingShielding: 0, selfHealing: 0, experience: 0,
    spentDeadSeconds: 0, onFire: 0, mercCampCaptures: 0,
    regenGlobes: 0, gameTimeSeconds: 0
  })

  return {
    matches: totalMatches,
    wins,
    winRate: totalMatches > 0 ? wins / totalMatches : 0,
    avgHeroKills: totalMatches > 0 ? sums.heroKills / totalMatches : 0,
    avgAssists: totalMatches > 0 ? sums.assists / totalMatches : 0,
    avgTakedowns: totalMatches > 0 ? sums.takedowns / totalMatches : 0,
    avgDeaths: totalMatches > 0 ? sums.deaths / totalMatches : 0,
    avgHeroDamage: totalMatches > 0 ? sums.heroDamage / totalMatches : 0,
    avgSiegeDamage: totalMatches > 0 ? sums.siegeDamage / totalMatches : 0,
    avgDamageTaken: totalMatches > 0 ? sums.damageTaken / totalMatches : 0,
    avgHealingShielding: totalMatches > 0 ? sums.healingShielding / totalMatches : 0,
    avgSelfHealing: totalMatches > 0 ? sums.selfHealing / totalMatches : 0,
    avgExperience: totalMatches > 0 ? sums.experience / totalMatches : 0,
    avgSpentDeadSeconds: totalMatches > 0 ? sums.spentDeadSeconds / totalMatches : 0,
    avgOnFire: totalMatches > 0 ? sums.onFire / totalMatches : 0,
    avgMercCampCaptures: totalMatches > 0 ? sums.mercCampCaptures / totalMatches : 0,
    avgRegenGlobes: totalMatches > 0 ? sums.regenGlobes / totalMatches : 0,
    avgGameTimeSeconds: totalMatches > 0 ? sums.gameTimeSeconds / totalMatches : 0
  }
}

/**
 * Busca el récord (máximo) de una métrica con su contexto de partida.
 * @param {Array} rows
 * @param {string} metricKey
 * @param {string} metricLabel
 * @param {'number'|'compact'|'time'} metricFormat
 */
function findRecord(rows, metricKey, metricLabel, metricFormat) {
  if (!rows || rows.length === 0) return null

  let maxValue = -Infinity
  let recordRow = null

  for (const row of rows) {
    const value = row[metricKey]
    if (value != null && value > maxValue) {
      maxValue = value
      recordRow = row
    }
  }

  if (!recordRow || maxValue === -Infinity) return null

  const gameTimeMinutes = recordRow.gameTimeSeconds ? recordRow.gameTimeSeconds / 60 : 0
  const perMinute = gameTimeMinutes > 0 ? maxValue / gameTimeMinutes : 0

  return {
    value: maxValue,
    perMinute,
    label: metricLabel,
    format: metricFormat,
    match: recordRow,
    context: {
      heroName: recordRow.heroName || 'N/D',
      map: recordRow.map || 'N/D',
      gameMode: recordRow.gameMode || 'N/D',
      gameTime: recordRow.gameTimeSeconds || 0,
      date: recordRow.dateISO || recordRow.dateObj?.toISOString()?.split('T')[0] || 'N/D',
      winner: recordRow.winner !== undefined ? (recordRow.winner ? 'Victoria' : 'Derrota') : 'N/D',
      team: recordRow.team || 'N/D'
    }
  }
}

/** Métricas con récord, en español. */
const RECORD_METRICS = [
  { key: 'heroKills', label: 'Bajas', format: 'number' },
  { key: 'assists', label: 'Asistencias', format: 'number' },
  { key: 'takedowns', label: 'Eliminaciones', format: 'number' },
  { key: 'heroDamage', label: 'Daño a héroes', format: 'compact' },
  { key: 'siegeDamage', label: 'Daño a estructuras', format: 'compact' },
  { key: 'damageTaken', label: 'Daño recibido', format: 'compact' },
  { key: 'healingShielding', label: 'Curación y protección', format: 'compact' },
  { key: 'selfHealing', label: 'Autocuración', format: 'compact' },
  { key: 'experience', label: 'Experiencia', format: 'compact' },
  { key: 'onFire', label: 'Tiempo en llamas', format: 'time' },
  { key: 'mercCampCaptures', label: 'Capturas de campamento', format: 'number' },
  { key: 'regenGlobes', label: 'Globos de regeneración', format: 'number' }
]

/**
 * Calcula todos los récords de un jugador en un año.
 * @param {Array} rows
 */
function calculatePlayerYearRecords(rows) {
  if (!rows || rows.length === 0) return []

  const records = []
  for (const metric of RECORD_METRICS) {
    const record = findRecord(rows, metric.key, metric.label, metric.format)
    if (record && record.value > 0) {
      records.push(record)
    }
  }

  return records
}

/**
 * Percentil de un array ya ordenado.
 * @param {Array} sortedArray
 * @param {number} p
 */
function percentile(sortedArray, p) {
  if (!sortedArray || sortedArray.length === 0) return 0
  const index = Math.ceil((p / 100) * sortedArray.length) - 1
  return sortedArray[Math.max(0, Math.min(index, sortedArray.length - 1))]
}

/**
 * Mediana de un array ya ordenado.
 * @param {Array} sortedArray
 */
function median(sortedArray) {
  return percentile(sortedArray, 50)
}

/**
 * Rango intercuartílico (IQR) de un array ya ordenado.
 * @param {Array} sortedArray
 */
function iqr(sortedArray) {
  return percentile(sortedArray, 75) - percentile(sortedArray, 25)
}

/** Métricas de constancia, en español. */
const CONSISTENCY_METRICS = [
  { key: 'heroDamage', label: 'Daño a héroes' },
  { key: 'takedowns', label: 'Eliminaciones' },
  { key: 'deaths', label: 'Muertes' },
  { key: 'healingShielding', label: 'Curación y protección' },
  { key: 'siegeDamage', label: 'Daño a estructuras' }
]

/**
 * Calcula las métricas de constancia de un jugador en un año.
 * @param {Array} rows
 */
function calculatePlayerYearConsistency(rows) {
  if (!rows || rows.length === 0) return {}

  const consistency = {}

  for (const metric of CONSISTENCY_METRICS) {
    const values = rows
      .map(r => r[metric.key])
      .filter(v => v != null && !isNaN(v))
      .sort((a, b) => a - b)

    if (values.length === 0) {
      consistency[metric.key] = {
        label: metric.label,
        median: 0,
        p90: 0,
        iqr: 0,
        hasData: false
      }
      continue
    }

    consistency[metric.key] = {
      label: metric.label,
      median: median(values),
      p90: percentile(values, 90),
      iqr: iqr(values),
      hasData: true
    }
  }

  return consistency
}

/**
 * Ordena los años de forma ascendente para identificar con claridad
 * cuál es el más antiguo y cuál el más reciente.
 * @param {Array<number>} years
 */
function sortYearsAscending(years) {
  return [...years].sort((a, b) => a - b)
}

/**
 * Calcula la diferencia entre el año más reciente y el más antiguo.
 * Δ = valor del año más reciente − valor del año más antiguo.
 * @param {Object} byYear - Objeto { [año]: valor }
 * @param {Array<number>} years
 * @returns {number}
 */
function computeDelta(byYear, years) {
  const ordered = sortYearsAscending(years)
  if (ordered.length < 2) return 0
  const oldest = ordered[0]
  const newest = ordered[ordered.length - 1]
  return (byYear[newest] || 0) - (byYear[oldest] || 0)
}

/**
 * Puntos de color por año: sólo decoración, el año siempre se muestra como texto.
 * @param {number} year
 */
function yearDotStyle(year) {
  return { backgroundColor: getYearColor(year) }
}

/**
 * Página de comparación de años: un mismo jugador entre temporadas.
 */
export function YearComparison({ allRows, meta, listedPlayers }) {
  // Filtrar las filas para quedarse sólo con los jugadores Geekos
  const geekosRows = useMemo(() => {
    if (!allRows || allRows.length === 0 || !listedPlayers || listedPlayers.size === 0) {
      return []
    }
    return allRows.filter(row => row.playerName && listedPlayers.has(row.playerName))
  }, [allRows, listedPlayers])

  // Años disponibles en el dataset
  const availableYears = useMemo(() => {
    if (!allRows || allRows.length === 0) return []
    return getAvailableYears(allRows)
  }, [allRows])

  // Lista de jugadores Geekos
  const geekoPlayers = useMemo(() => {
    if (!listedPlayers || listedPlayers.size === 0) return []
    return Array.from(listedPlayers).sort()
  }, [listedPlayers])

  // Estado
  const [selectedPlayer, setSelectedPlayer] = useState('')
  const [selectedYears, setSelectedYears] = useState([])
  const [activeTab, setActiveTab] = useState('overview')
  const [selectedMatchRecord, setSelectedMatchRecord] = useState(null)

  // Inicializar con el primer jugador y los dos años más recientes
  useEffect(() => {
    if (geekoPlayers.length > 0 && !selectedPlayer) {
      setSelectedPlayer(geekoPlayers[0])
    }
    if (availableYears.length >= 2 && selectedYears.length === 0) {
      setSelectedYears([availableYears[0], availableYears[1]])
    } else if (availableYears.length === 1 && selectedYears.length === 0) {
      setSelectedYears([availableYears[0]])
    }
  }, [geekoPlayers, availableYears, selectedPlayer, selectedYears.length])

  // Filas del jugador seleccionado en cada año seleccionado
  const playerYearRows = useMemo(() => {
    if (!selectedPlayer || selectedYears.length === 0) return {}
    const playerRows = geekosRows.filter(r => r.playerName === selectedPlayer)
    const result = {}
    for (const year of selectedYears) {
      result[year] = filterRowsByYear(playerRows, year)
    }
    return result
  }, [geekosRows, selectedPlayer, selectedYears])

  // Métricas de resumen por año
  const overviewByYear = useMemo(() => {
    const result = {}
    for (const year of selectedYears) {
      result[year] = calculatePlayerYearOverview(playerYearRows[year] || [])
    }
    return result
  }, [playerYearRows, selectedYears])

  // Récords por año
  const recordsByYear = useMemo(() => {
    const result = {}
    for (const year of selectedYears) {
      result[year] = calculatePlayerYearRecords(playerYearRows[year] || [])
    }
    return result
  }, [playerYearRows, selectedYears])

  // Métricas de constancia por año
  const consistencyByYear = useMemo(() => {
    const result = {}
    for (const year of selectedYears) {
      result[year] = calculatePlayerYearConsistency(playerYearRows[year] || [])
    }
    return result
  }, [playerYearRows, selectedYears])

  // Años ordenados: el más reciente primero (como los presenta el selector)
  const orderedYears = useMemo(
    () => sortYearsAscending(selectedYears).reverse(),
    [selectedYears]
  )

  // Años extremos para explicar la delta
  const oldestYear = sortYearsAscending(selectedYears)[0]
  const newestYear = sortYearsAscending(selectedYears)[selectedYears.length - 1]

  // Estado vacío global
  if (!allRows || allRows.length === 0) {
    return (
      <EmptyState
        title="Sin datos para comparar"
        description="No hay partidas cargadas. Carga un dataset para comparar temporadas."
        icon="search"
      />
    )
  }

  // Estado vacío: hay jugadores Geekos pero ninguna partida
  if (geekosRows.length === 0 && listedPlayers && listedPlayers.size > 0) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <SectionShell title="Comparar años" isPrimary>
          <EmptyState
            title="No hay datos de jugadores Geekos"
            description="Los jugadores Geekos no tienen partidas registradas en el dataset actual."
            icon="players"
          />
        </SectionShell>
      </div>
    )
  }

  const canCompare = selectedPlayer && selectedYears.length >= MIN_YEARS
  const playerOptions = geekoPlayers.map(name => ({ value: name, label: name }))
  const currentYear = new Date().getFullYear()

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Cabecera y controles */}
      <SectionShell
        title="Comparar años"
        description="Compara un jugador entre temporadas"
        isPrimary
      >
        {/* Aviso: esta página gestiona sus propios años */}
        <div className="flex items-start gap-2.5 rounded-[var(--radius-ctl)] border border-line bg-elevated/60 px-3.5 py-2.5 mb-4">
          <span className="mt-0.5 shrink-0 text-brand-soft">
            <Icon name="info" size={16} />
          </span>
          <p className="text-[13px] text-ink-3">
            Esta página usa su propia selección de años e{' '}
            <span className="text-ink-2 font-medium">ignora el filtro global de año</span>{' '}
            de la barra superior. Las estadísticas mostradas usan todos los años disponibles.
          </p>
        </div>

        {/* Selector de jugador */}
        <div className="mb-4 max-w-sm">
          <Select
            label="Jugador"
            value={selectedPlayer}
            onChange={setSelectedPlayer}
            options={[{ value: '', label: 'Seleccionar…' }, ...playerOptions]}
          />
        </div>

        {/* Selector de años (propio de la página) */}
        <YearPicker
          availableYears={availableYears}
          selectedYears={selectedYears}
          onYearsChange={setSelectedYears}
        />

        {/* Aviso si falta años para comparar */}
        {!canCompare && selectedYears.length > 0 && (
          <div className="mt-3 flex items-start gap-2.5 rounded-[var(--radius-ctl)] border border-line bg-negative/10 px-3.5 py-2.5">
            <span className="mt-0.5 shrink-0 text-negative">
              <Icon name="info" size={16} />
            </span>
            <p className="text-[13px] text-ink-2">
              Selecciona al menos {MIN_YEARS} años diferentes para comparar.
            </p>
          </div>
        )}
      </SectionShell>

      {!canCompare ? (
        <EmptyState
          title="Faltan datos para comparar"
          description="Selecciona un jugador y al menos 2 años diferentes para empezar a comparar temporadas."
          icon="compare"
        />
      ) : (
        <>
          {/* Cabecera del jugador comparado */}
          <div className="surface p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <PlayerAvatarWithName name={selectedPlayer} size="md" />
              <div className="min-w-0 flex-1">
                <p className="t-label">Comparando</p>
                <p className="text-base sm:text-lg font-bold text-ink truncate">
                  {selectedPlayer} · {orderedYears.join(' vs ')}
                </p>
              </div>
              <span className="hidden sm:inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand/40 bg-brand/12 px-3 py-1 text-[13px] text-brand-soft">
                <Icon name="compare" size={14} />
                {selectedYears.length} de {MAX_YEARS} años
              </span>
            </div>
          </div>

          {/* Indicadores por año: tamaño de muestra y estado de la temporada */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {orderedYears.map(year => {
              const overview = overviewByYear[year]
              const matches = overview?.matches || 0
              const isRunning = year === currentYear
              const tone = matches === 0 ? 'neutral' : isRunning ? 'negative' : 'positive'
              const hint = matches === 0
                ? 'Sin partidas registradas'
                : isRunning
                  ? 'Temporada en curso'
                  : 'Año completo'

              return (
                <Stat
                  key={year}
                  variant="tile"
                  icon="calendar"
                  label={`Partidas ${year}`}
                  value={formatNumber(matches)}
                  hint={hint}
                  tone={tone}
                />
              )
            })}
          </div>

          {/* Aviso de fiabilidad de la muestra */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[var(--radius-ctl)] border border-line bg-surface px-3.5 py-2.5">
            <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-3">
              <Icon name="info" size={14} />
              Muestra por año
            </span>
            {orderedYears.map(year => {
              const matches = overviewByYear[year]?.matches || 0
              const confidence = getConfidenceBadge(matches)
              return (
                <span key={year} className="inline-flex items-center gap-1.5 text-[13px] text-ink-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={yearDotStyle(year)}
                    aria-hidden="true"
                  />
                  {year}: {confidence.label}
                </span>
              )
            })}
          </div>

          {/* Pestañas internas */}
          <div className="border-b border-line">
            <div role="tablist" aria-label="Vistas de la comparación" className="flex gap-1 overflow-x-auto">
              {[
                { id: 'overview', label: 'Resumen' },
                { id: 'records', label: 'Récords' },
                { id: 'consistency', label: 'Constancia' }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={activeTab === tab.id}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={clsx(
                    'px-4 py-3 text-[13px] font-semibold transition-colors border-b-2 whitespace-nowrap',
                    activeTab === tab.id
                      ? 'text-brand-soft border-brand-soft'
                      : 'text-ink-3 border-transparent hover:text-ink-2'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Contenido de las pestañas */}
          <div className="mt-4">
            {activeTab === 'overview' && (
              <div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" tabIndex={0}>
                <OverviewTab
                  selectedYears={orderedYears}
                  overviewByYear={overviewByYear}
                  oldestYear={oldestYear}
                  newestYear={newestYear}
                />
              </div>
            )}

            {activeTab === 'records' && (
              <div role="tabpanel" id="panel-records" aria-labelledby="tab-records" tabIndex={0}>
                <RecordsTab
                  selectedYears={orderedYears}
                  recordsByYear={recordsByYear}
                  onViewMatchStats={setSelectedMatchRecord}
                />
              </div>
            )}

            {activeTab === 'consistency' && (
              <div role="tabpanel" id="panel-consistency" aria-labelledby="tab-consistency" tabIndex={0}>
                <ConsistencyTab
                  selectedYears={orderedYears}
                  consistencyByYear={consistencyByYear}
                />
              </div>
            )}
          </div>
        </>
      )}

      <MatchStatsModal
        record={selectedMatchRecord}
        onClose={() => setSelectedMatchRecord(null)}
      />
    </div>
  )
}

/**
 * Selector de años propio de la página.
 * Avisa cuando se intenta pasar del máximo o por debajo del mínimo,
 * en lugar de aplicar el límite en silencio.
 */
function YearPicker({ availableYears, selectedYears, onYearsChange }) {
  const [notice, setNotice] = useState(null)

  const sortedYears = useMemo(
    () => sortYearsAscending(availableYears).reverse(),
    [availableYears]
  )

  const handleToggle = useCallback((year) => {
    setNotice(null)

    if (selectedYears.includes(year)) {
      if (selectedYears.length <= MIN_YEARS) {
        setNotice({
          tone: 'warning',
          text: `Debes mantener al menos ${MIN_YEARS} años seleccionados para comparar.`
        })
        return
      }
      onYearsChange(selectedYears.filter(y => y !== year))
      return
    }

    if (selectedYears.length >= MAX_YEARS) {
      setNotice({
        tone: 'warning',
        text: `Máximo ${MAX_YEARS} años a la vez. Quita un año antes de añadir ${year}.`
      })
      return
    }

    onYearsChange([...selectedYears, year].sort((a, b) => b - a))
  }, [selectedYears, onYearsChange])

  const handleSelectAll = useCallback(() => {
    const toSelect = sortedYears.slice(0, MAX_YEARS)
    onYearsChange(toSelect)
    setNotice(
      sortedYears.length > MAX_YEARS
        ? {
            tone: 'info',
            text: `Se seleccionaron los ${MAX_YEARS} años más recientes de ${sortedYears.length} disponibles.`
          }
        : null
    )
  }, [sortedYears, onYearsChange])

  const handleReset = useCallback(() => {
    onYearsChange(sortedYears.slice(0, MIN_YEARS))
    setNotice(null)
  }, [sortedYears, onYearsChange])

  const allSelected = sortedYears.length > 0 && selectedYears.length === Math.min(MAX_YEARS, sortedYears.length)

  return (
    <div className="surface p-4">
      <div className="flex flex-col lg:flex-row lg:items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <h3 className="text-[15px] font-semibold text-ink">Años a comparar</h3>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-elevated px-2.5 py-0.5 text-[13px] text-ink-3">
              <Icon name="users" size={13} />
              Solo Geekos
            </span>
          </div>

          {sortedYears.length === 0 ? (
            <p className="text-[13px] text-ink-3">No hay años disponibles para comparar.</p>
          ) : (
            <div role="group" aria-label="Años a comparar" className="flex flex-wrap gap-2">
              {sortedYears.map(year => {
                const isSelected = selectedYears.includes(year)
                return (
                  <button
                    key={year}
                    type="button"
                    onClick={() => handleToggle(year)}
                    aria-pressed={isSelected}
                    className={clsx(
                      'inline-flex items-center justify-center gap-2 min-h-[36px] px-4',
                      'rounded-[var(--radius-ctl)] border text-[13px] font-medium transition-colors',
                      isSelected
                        ? 'bg-brand/18 border-brand/60 text-ink'
                        : 'bg-surface border-line text-ink-3 hover:text-ink hover:border-line-strong'
                    )}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={yearDotStyle(year)}
                      aria-hidden="true"
                    />
                    {year}
                  </button>
                )
              })}
            </div>
          )}

          <p className="mt-2.5 text-[13px] text-ink-4">
            El color de cada año es sólo una ayuda visual; el año se muestra siempre como texto.
          </p>
        </div>

        {/* Contador y acciones */}
        <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-3">
            <Icon name="calendar" size={14} />
            {selectedYears.length} de {MAX_YEARS} años seleccionados
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              disabled={allSelected}
              className="px-3 py-2 rounded-[var(--radius-ctl)] bg-surface border border-line text-[13px] font-medium text-ink-2 hover:text-ink hover:border-line-strong transition-colors disabled:opacity-40 disabled:hover:text-ink-2"
            >
              Seleccionar todos
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={selectedYears.length === Math.min(MIN_YEARS, sortedYears.length)}
              className="px-3 py-2 rounded-[var(--radius-ctl)] bg-surface border border-line text-[13px] font-medium text-ink-2 hover:text-ink hover:border-line-strong transition-colors disabled:opacity-40 disabled:hover:text-ink-2"
            >
              Usar los 2 más recientes
            </button>
          </div>
        </div>
      </div>

      {/* Avisos del selector (límite de años) */}
      <div aria-live="polite" className="mt-3 min-h-[20px]">
        {notice && (
          <p
            className={clsx(
              'inline-flex items-center gap-1.5 text-[13px]',
              notice.tone === 'warning' ? 'text-negative' : 'text-ink-3'
            )}
          >
            <Icon name="info" size={14} />
            {notice.text}
          </p>
        )}
        {!notice && selectedYears.length < MIN_YEARS && (
          <p className="inline-flex items-center gap-1.5 text-[13px] text-negative">
            <Icon name="info" size={14} />
            Selecciona al menos {MIN_YEARS} años para poder comparar.
          </p>
        )}
      </div>
    </div>
  )
}

/** Métricas de la tabla comparativa, en español. */
const OVERVIEW_METRICS = [
  { key: 'matches', label: 'Partidas', format: 'number' },
  { key: 'winRate', label: 'Win rate', format: 'percent' },
  { key: 'avgGameTimeSeconds', label: 'Duración media', format: 'duration' },
  { key: 'avgHeroKills', label: 'Bajas por partida', format: 'decimal' },
  { key: 'avgAssists', label: 'Asistencias por partida', format: 'decimal' },
  { key: 'avgTakedowns', label: 'Eliminaciones por partida', format: 'decimal' },
  { key: 'avgDeaths', label: 'Muertes por partida', format: 'decimal' },
  { key: 'avgHeroDamage', label: 'Daño medio a héroes', format: 'compact' },
  { key: 'avgSiegeDamage', label: 'Daño medio a estructuras', format: 'compact' },
  { key: 'avgDamageTaken', label: 'Daño medio recibido', format: 'compact' },
  { key: 'avgHealingShielding', label: 'Curación y protección media', format: 'compact' },
  { key: 'avgSelfHealing', label: 'Autocuración media', format: 'compact' }
]

/**
 * Pestaña de resumen: tabla comparativa métrica × año con la delta.
 */
function OverviewTab({ selectedYears, overviewByYear, oldestYear, newestYear }) {
  const [sort, setSort] = useState({ key: null, direction: 'asc' })

  const metrics = OVERVIEW_METRICS

  const formatValue = (val, format) => {
    switch (format) {
      case 'percent':
        return formatPercent(val)
      case 'duration':
        return formatDuration(val)
      case 'compact':
        return formatCompact(val)
      case 'decimal':
        return formatDecimal(val, 1)
      default:
        return formatNumber(val)
    }
  }

  // Filas de la tabla: una por métrica, con los valores de cada año y la delta
  const rows = useMemo(() => {
    return metrics.map(metric => {
      const valuesByYear = {}
      for (const year of selectedYears) {
        valuesByYear[year] = overviewByYear[year]?.[metric.key] || 0
      }
      const row = { name: metric.label, format: metric.format, valuesByYear }
      for (const year of selectedYears) {
        row[`y${year}`] = valuesByYear[year]
      }
      row.delta = computeDelta(valuesByYear, selectedYears)
      return row
    })
  }, [metrics, overviewByYear, selectedYears])

  const handleSort = useCallback((key) => {
    setSort(prev => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
      }
      return { key, direction: 'asc' }
    })
  }, [])

  // Ordenación (el componente SortableTable no ordena por sí mismo)
  const sortedRows = useMemo(() => {
    if (!sort.key) return rows
    const factor = sort.direction === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      if (sort.key === 'name') return a.name.localeCompare(b.name, 'es') * factor
      const av = a[sort.key] ?? 0
      const bv = b[sort.key] ?? 0
      return (av - bv) * factor
    })
  }, [rows, sort])

  const columns = [
    { key: 'name', label: 'Métrica', sortable: true },
    ...selectedYears.map(year => ({
      key: `y${year}`,
      label: (
        <span className="inline-flex items-center gap-1.5" title={`Valores de ${year}`}>
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={yearDotStyle(year)}
            aria-hidden="true"
          />
          {year}
        </span>
      ),
      sortable: true
    })),
    {
      key: 'delta',
      label: (
        <span title="Diferencia entre el año más reciente y el más antiguo seleccionado">
          Δ (reciente − antiguo)
        </span>
      ),
      sortable: true
    }
  ]

  const renderCell = (row, col) => {
    if (col.key === 'name') {
      return <span className="text-ink font-medium">{row.name}</span>
    }
    if (col.key === 'delta') {
      const tone = row.delta > 0 ? 'text-positive' : row.delta < 0 ? 'text-negative' : 'text-ink-3'
      return (
        <span className={clsx('font-semibold tabular-nums', tone)}>
          {row.delta > 0 ? '+' : ''}
          {formatValue(row.delta, row.format)}
        </span>
      )
    }
    return (
      <span className="text-ink-2 tabular-nums">
        {formatValue(row[col.key], row.format)}
      </span>
    )
  }

  const deltaExplanation = selectedYears.length >= 2
    ? `Δ = valor de ${newestYear} − valor de ${oldestYear}. Es la diferencia entre el año más reciente y el más antiguo seleccionado.`
    : 'Selecciona al menos 2 años para ver la diferencia entre temporadas.'

  return (
    <div className="space-y-3">
      <SortableTable
        caption={`Comparativa por métrica entre ${selectedYears.join(', ')}`}
        columns={columns}
        rows={sortedRows}
        sort={sort.key ? sort : null}
        onSort={handleSort}
        renderCell={renderCell}
        pageSize={25}
        emptyMessage="No hay métricas que comparar"
      />

      <p className="flex items-start gap-2 text-[13px] text-ink-3">
        <span className="mt-0.5 shrink-0 text-brand-soft">
          <Icon name="info" size={14} />
        </span>
        {deltaExplanation}
      </p>
    </div>
  )
}

/**
 * Pestaña de récords: ficha por récord y por año.
 */
function RecordsTab({ selectedYears, recordsByYear, onViewMatchStats }) {
  return (
    <div className="space-y-4">
      <SectionHeader
        title="Récords por partida"
        subtitle="Máximo alcanzado en una sola partida de cada año"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {selectedYears.map(year => {
          const records = recordsByYear[year] || []
          return (
            <div key={year} className="surface p-4">
              <div className="flex items-center gap-2 mb-3">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={yearDotStyle(year)}
                  aria-hidden="true"
                />
                <h3 className="text-[15px] font-semibold text-ink">Récords de {year}</h3>
              </div>

              {records.length === 0 ? (
                <p className="text-[13px] text-ink-3">No hay récords disponibles para {year}.</p>
              ) : (
                <div className="space-y-3">
                  {records.map((record, idx) => (
                    <RecordCard
                      key={`${year}-${idx}`}
                      record={record}
                      year={year}
                      onViewMatchStats={onViewMatchStats}
                    />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Pestaña de constancia: mediana, P90 e IQR por métrica y año.
 */
function ConsistencyTab({ selectedYears, consistencyByYear }) {
  // Unión de las métricas disponibles en todos los años seleccionados
  const metricKeys = useMemo(() => {
    const keys = []
    for (const year of selectedYears) {
      for (const key of Object.keys(consistencyByYear[year] || {})) {
        if (!keys.includes(key)) keys.push(key)
      }
    }
    return keys
  }, [consistencyByYear, selectedYears])

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-[var(--radius-ctl)] border border-line bg-elevated/60 px-3.5 py-2.5">
        <span className="mt-0.5 shrink-0 text-brand-soft">
          <Icon name="info" size={16} />
        </span>
        <p className="text-[13px] text-ink-3">
          <span className="text-ink-2 font-medium">P90</span> es el percentil 90: representa una partida
          típica de alto rendimiento y es menos sensible a valores atípicos que el máximo. El{' '}
          <span className="text-ink-2 font-medium">IQR</span> mide la dispersión: cuanto menor, más
          constante es el jugador.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {metricKeys.map(metricKey => {
          const label =
            consistencyByYear[selectedYears[0]]?.[metricKey]?.label ||
            consistencyByYear[selectedYears[selectedYears.length - 1]]?.[metricKey]?.label ||
            metricKey

          const hasData = selectedYears.some(
            year => consistencyByYear[year]?.[metricKey]?.hasData
          )
          if (!hasData) return null

          // Delta: valor del año más reciente menos el del más antiguo
          const medians = {}
          const p90s = {}
          const iqrs = {}
          for (const year of selectedYears) {
            const cons = consistencyByYear[year]?.[metricKey]
            medians[year] = cons?.median || 0
            p90s[year] = cons?.p90 || 0
            iqrs[year] = cons?.iqr || 0
          }
          const deltaMedian = computeDelta(medians, selectedYears)
          const deltaP90 = computeDelta(p90s, selectedYears)
          const deltaIqr = computeDelta(iqrs, selectedYears)

          return (
            <div key={metricKey} className="surface p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="shrink-0 text-brand-soft">
                  <Icon name="chart" size={16} />
                </span>
                <h3 className="text-[15px] font-semibold text-ink">{label}</h3>
              </div>

              <ConsistencyTable
                metricKey={metricKey}
                selectedYears={selectedYears}
                consistencyByYear={consistencyByYear}
              />

              {selectedYears.length >= 2 && (
                <div className="mt-4 pt-4 border-t border-line grid grid-cols-3 gap-3">
                  <DeltaTile
                    label="Δ mediana"
                    value={formatCompact(deltaMedian)}
                    tone={deltaMedian > 0 ? 'positive' : deltaMedian < 0 ? 'negative' : 'neutral'}
                  />
                  <DeltaTile
                    label="Δ P90"
                    value={formatCompact(deltaP90)}
                    tone={deltaP90 > 0 ? 'positive' : deltaP90 < 0 ? 'negative' : 'neutral'}
                  />
                  <DeltaTile
                    label="Δ IQR"
                    value={formatCompact(deltaIqr)}
                    tone={deltaIqr < 0 ? 'positive' : deltaIqr > 0 ? 'negative' : 'neutral'}
                    hint="Menor IQR = más constante"
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Tabla de constancia de una métrica (un año por fila).
 */
function ConsistencyTable({ metricKey, selectedYears, consistencyByYear }) {
  const [sort, setSort] = useState({ key: null, direction: 'asc' })

  const rows = useMemo(() => {
    return selectedYears.map(year => {
      const cons = consistencyByYear[year]?.[metricKey]
      return {
        name: String(year),
        year,
        mediana: cons?.median || 0,
        p90: cons?.p90 || 0,
        iqr: cons?.iqr || 0
      }
    })
  }, [selectedYears, consistencyByYear, metricKey])

  const sortedRows = useMemo(() => {
    if (!sort.key) return rows
    const factor = sort.direction === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      if (sort.key === 'name') return (a.year - b.year) * factor
      return ((a[sort.key] ?? 0) - (b[sort.key] ?? 0)) * factor
    })
  }, [rows, sort])

  const handleSort = useCallback((key) => {
    setSort(prev => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
      }
      return { key, direction: 'asc' }
    })
  }, [])

  const columns = [
    { key: 'name', label: 'Año', sortable: true },
    { key: 'mediana', label: 'Mediana', sortable: true },
    { key: 'p90', label: 'P90', sortable: true },
    { key: 'iqr', label: 'IQR', sortable: true }
  ]

  const renderCell = (row, col) => {
    if (col.key === 'name') {
      return (
        <span className="inline-flex items-center gap-2 text-ink font-medium">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={yearDotStyle(row.year)}
            aria-hidden="true"
          />
          {row.year}
        </span>
      )
    }
    return <span className="text-ink-2 tabular-nums">{formatCompact(row[col.key])}</span>
  }

  return (
    <SortableTable
      caption={`Constancia por año: ${metricKey}`}
      columns={columns}
      rows={sortedRows}
      sort={sort.key ? sort : null}
      onSort={handleSort}
      renderCell={renderCell}
      pageSize={25}
      emptyMessage="No hay datos de constancia"
    />
  )
}

/**
 * Ficha de un delta de la pestaña de constancia.
 */
function DeltaTile({ label, value, tone = 'neutral', hint }) {
  const toneClass =
    tone === 'positive'
      ? 'text-positive'
      : tone === 'negative'
        ? 'text-negative'
        : 'text-ink-2'

  return (
    <div>
      <div className="t-label">{label}</div>
      <div className={clsx('text-[13px] font-semibold tabular-nums mt-1', toneClass)}>
        {value}
      </div>
      {hint && <div className="text-[13px] text-ink-4 mt-0.5">{hint}</div>}
    </div>
  )
}

/**
 * Ficha de un récord.
 */
function RecordCard({ record, year, onViewMatchStats }) {
  const hasMatchStats = !!record?.match

  const formatValue = (val) => {
    if (record.format === 'time') return formatDuration(val)
    if (record.format === 'number') return formatNumber(val)
    return formatCompact(val)
  }

  const isWin = record.context.winner === 'Victoria'

  return (
    <div className="rounded-[var(--radius-ctl)] border border-line bg-elevated/50 p-3">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <div className="t-label">{record.label}</div>
          <div className="text-xl font-bold text-ink mt-1 tabular-nums">
            {formatValue(record.value)}
          </div>
        </div>
        {hasMatchStats && (
          <button
            type="button"
            onClick={() => onViewMatchStats?.(record)}
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-ctl)] border border-line bg-surface text-[13px] font-medium text-ink-2 hover:text-ink hover:border-line-strong transition-colors"
          >
            <Icon name="chart" size={13} />
            Ver todas las estadísticas
          </button>
        )}
      </div>

      {record.context.gameTime > 0 && (
        <div className="text-[13px] text-ink-4 mb-2">
          Por minuto: <span className="text-ink-2">{formatValue(record.perMinute)}</span>
        </div>
      )}

      <dl className="pt-2.5 border-t border-line space-y-1">
        <ContextRow icon="hero" label="Héroe" value={record.context.heroName} />
        <ContextRow icon="target" label="Mapa" value={record.context.map} />
        {record.context.gameMode && record.context.gameMode !== 'N/D' && (
          <ContextRow icon="chart" label="Modo" value={record.context.gameMode} />
        )}
        <ContextRow icon="clock" label="Duración" value={formatDuration(record.context.gameTime)} />
        <ContextRow icon="calendar" label="Fecha" value={record.context.date} />
        <ContextRow
          icon={isWin ? 'trophy' : 'shield'}
          label="Resultado"
          value={record.context.winner}
          tone={isWin ? 'positive' : 'negative'}
        />
      </dl>
    </div>
  )
}

/**
 * Fila de contexto (metadatos de la partida).
 */
function ContextRow({ icon, label, value, tone = 'neutral' }) {
  const valueClass =
    tone === 'positive'
      ? 'text-positive'
      : tone === 'negative'
        ? 'text-negative'
        : 'text-ink-2'

  return (
    <div className="flex items-center gap-2 text-[13px]">
      <span className="shrink-0 text-ink-4">
        <Icon name={icon} size={13} />
      </span>
      <dt className="text-ink-4">{label}:</dt>
      <dd className={clsx('truncate', valueClass)}>{value}</dd>
    </div>
  )
}

/**
 * Modal con las estadísticas completas de la partida.
 */
function MatchStatsModal({ record, onClose }) {
  const match = record?.match

  if (!record) return null

  const formatMatchValue = (value, metricKey) => {
    // Duraciones (segundos)
    if (metricKey === 'onFire' || metricKey === 'spentDeadSeconds' || metricKey === 'gameTimeSeconds') {
      return formatDuration(value || 0)
    }
    // Defaults: números grandes (compacto tipo K/M)
    return formatCompact(value || 0)
  }

  const STAT_KEYS = [
    { key: 'heroKills', label: 'Bajas' },
    { key: 'assists', label: 'Asistencias' },
    { key: 'takedowns', label: 'Eliminaciones' },
    { key: 'deaths', label: 'Muertes' },
    { key: 'heroDamage', label: 'Daño a héroes' },
    { key: 'siegeDamage', label: 'Daño a estructuras' },
    { key: 'damageTaken', label: 'Daño recibido' },
    { key: 'healingShielding', label: 'Curación y protección' },
    { key: 'selfHealing', label: 'Autocuración' },
    { key: 'experience', label: 'Experiencia' },
    { key: 'spentDeadSeconds', label: 'Tiempo muerto' },
    { key: 'onFire', label: 'Tiempo en llamas' },
    { key: 'mercCampCaptures', label: 'Capturas de campamento' },
    { key: 'regenGlobes', label: 'Globos de regeneración' }
  ]

  return (
    <Dialog
      open={!!record}
      onClose={onClose}
      title="Estadísticas de la partida"
      maxWidth="max-w-4xl"
    >
      <div className="p-5 border-b border-line">
        <h3 className="text-base sm:text-lg font-bold text-ink pr-10">
          Estadísticas de la partida
        </h3>
        <p className="text-[13px] text-ink-3 mt-1">
          {record.context.heroName} · {record.context.map} · {formatDuration(record.context.gameTime)}
        </p>
      </div>

      <div className="p-5 overflow-y-auto space-y-4">
        <div className="rounded-[var(--radius-ctl)] border border-line bg-elevated/50 p-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13px] text-ink-2">
            <div><span className="text-ink-4">Héroe:</span> {record.context.heroName}</div>
            <div><span className="text-ink-4">Mapa:</span> {record.context.map}</div>
            {record.context.gameMode && record.context.gameMode !== 'N/D' && (
              <div><span className="text-ink-4">Modo:</span> {record.context.gameMode}</div>
            )}
            <div><span className="text-ink-4">Duración:</span> {formatDuration(record.context.gameTime)}</div>
            <div><span className="text-ink-4">Fecha:</span> {record.context.date}</div>
            <div><span className="text-ink-4">Resultado:</span> {record.context.winner}</div>
            {record.context.team && record.context.team !== 'N/D' && (
              <div className="sm:col-span-2"><span className="text-ink-4">Equipo:</span> {record.context.team}</div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {STAT_KEYS.map(({ key, label }) => (
            <div
              key={key}
              className="rounded-[var(--radius-ctl)] border border-line bg-elevated/50 p-3"
            >
              <div className="t-label">{label}</div>
              <div className="text-[13px] font-semibold text-ink mt-1 tabular-nums">
                {formatMatchValue(match?.[key], key)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Dialog>
  )
}
