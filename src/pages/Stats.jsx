import { useMemo, useState, useRef, useCallback } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, LabelList
} from 'recharts'
import { ChartCard } from '../components/ChartCard'
import { SectionShell } from '../app/layout/SectionShell'
import { SectionHeader } from '../components/SectionHeader'
import { EmptyState } from '../components/EmptyState'
import { Stat } from '../components/Stat'
import { Icon } from '../components/Icon'
import { Badge } from '../components/Badge'
import { SearchInput } from '../components/SearchInput'
import { HeroMetricPicker } from '../components/HeroMetricPicker'
import { HeroAvatar } from '../components/HeroAvatar'
import { SortableTable } from '../components/SortableTable'
// TODO: HeroDetailsDrawer es un duplicado de HeroModal. Se mantiene aquí por
// compatibilidad hasta que el agente padre lo unifique con HeroModal.
import { HeroDetailsDrawer } from '../components/HeroDetailsDrawer'
import { ChartExportButton, TableExportButton } from '../components/ChartExportButton'
import { HeroChartTooltip, createTooltipConfig } from '../components/HeroChartTooltip'
import { truncateForChart } from '../components/TruncatedText'
import {
  getHeroStatsTable,
  getTopHeroesByMetric,
  getHeroDetails,
  getTopPlayersByWinrate,
  HERO_METRICS,
  HERO_TABLE_COLUMNS
} from '../data/heroMetrics'
import { exportTableToCsv } from '../data/exportHelpers'
import {
  formatNumber,
  formatPercent,
  formatCompact,
  formatDecimal,
  formatDuration
} from '../utils/format'

/**
 * Por debajo de este número de partidas el ratio de victorias no es fiable.
 */
const LOW_SAMPLE_THRESHOLD = 20

/**
 * Etiquetas legibles para la tabla de héroes.
 * HERO_TABLE_COLUMNS es compartido con otras vistas, así que aquí se derivan
 * las etiquetas y definiciones completas sin tocar ese módulo.
 */
const HERO_COLUMN_LABELS = {
  winRate: { label: 'Ratio de victorias', title: 'Victorias divididas entre las partidas jugadas' },
  pickRate: { label: 'Ratio de uso', title: 'Partidas del héroe sobre el total de partidas' },
  kda: { label: 'KDA', title: '(Bajas + asistencias) por muerte' },
  dpm: { label: 'Daño por minuto', title: 'Daño total medio por minuto de partida' },
  avgTotalDamage: { label: 'Daño total prom.', title: 'Promedio de daño total por partida (héroes y asedio)' },
  avgHeroDamage: { label: 'Daño prom. a héroe', title: 'Promedio de daño causado a héroes enemigos por partida' },
  avgHealingShielding: { label: 'Curación prom.', title: 'Promedio de curación y protección por partida' },
  avgDamageTaken: { label: 'Daño prom. a tanqueado', title: 'Promedio de daño recibido por partida' },
  avgDeaths: { label: 'Muertes prom.', title: 'Promedio de muertes por partida' },
  avgSpentDeadSeconds: { label: 'Tiempo muerto prom.', title: 'Promedio de tiempo muerto por partida' },
  maxTotalDamage: { label: 'Daño total máx.', title: 'Máximo de daño total en una partida' },
  maxHeroDamage: { label: 'Daño máx. a héroe', title: 'Máximo de daño a héroes en una partida' },
  maxHealingShielding: { label: 'Curación máx.', title: 'Máximo de curación y protección en una partida' },
  maxDamageTaken: { label: 'Daño máx. a tanqueado', title: 'Máximo de daño recibido en una partida' }
}

const HERO_STATS_COLUMNS = HERO_TABLE_COLUMNS.map((col) => {
  const override = HERO_COLUMN_LABELS[col.key]
  return override ? { ...col, ...override } : col
})

/**
 * Formatea el valor de una celda según el tipo de columna
 */
function formatHeroCell(value, type) {
  if (value === null || value === undefined) return '-'

  switch (type) {
    case 'number':
      return formatNumber(value)
    case 'percent':
      return formatPercent(value)
    case 'compact':
      return formatCompact(value)
    case 'decimal':
      return formatDecimal(value, 2)
    case 'duration':
      return formatDuration(value)
    default:
      return value
  }
}

/**
 * Formatea el valor de una barra según la métrica mostrada
 */
function formatMetricValue(value, metricKey) {
  if (value === null || value === undefined) return '—'
  if (['winRate', 'winRateWilson', 'pickRate'].includes(metricKey)) return formatPercent(value)
  if (['kda', 'avgKills', 'avgDeaths', 'avgAssists'].includes(metricKey)) return formatDecimal(value, 2)
  if (['avgSpentDeadSeconds'].includes(metricKey)) return formatDuration(value)
  return formatCompact(value)
}

/**
 * Heroes exploration page with full stats table, metric-driven charts, and details drawer
 */
export function Stats({ rows, resetFilters }) {
  // Local state
  const [searchText, setSearchText] = useState('')
  const [minMatches, setMinMatches] = useState(5)
  const [topN, setTopN] = useState(10)
  const [selectedMetric, setSelectedMetric] = useState('matches')
  const [tableSort, setTableSort] = useState({ key: 'matches', direction: 'desc' })
  const [selectedHero, setSelectedHero] = useState(null)
  const [showClassicCharts, setShowClassicCharts] = useState(false)

  // Refs for export
  const metricChartRef = useRef(null)
  const winrateChartRef = useRef(null)

  // La preferencia de movimiento se lee antes de cualquier retorno:
  // los hooks siempre deben ejecutarse en el mismo orden.
  const shouldReduceMotion = useReducedMotion()

  // Compute hero stats table once (memoized)
  const heroTable = useMemo(() => {
    return getHeroStatsTable(rows, { lowSampleThreshold: LOW_SAMPLE_THRESHOLD })
  }, [rows])

  // Apply search filter
  const searchFilteredTable = useMemo(() => {
    if (!searchText) return heroTable
    const search = searchText.toLowerCase()
    return heroTable.filter(h => h.name.toLowerCase().includes(search))
  }, [heroTable, searchText])

  // Apply min matches filter
  const filteredTable = useMemo(() => {
    return searchFilteredTable.filter(h => h.matches >= minMatches)
  }, [searchFilteredTable, minMatches])

  // Sort table
  const sortedTable = useMemo(() => {
    const { key, direction } = tableSort

    // Get column definition to understand the type
    const columnDef = HERO_STATS_COLUMNS.find(col => col.key === key)
    const isNumericType = columnDef && ['number', 'decimal', 'percent', 'compact', 'duration'].includes(columnDef.type)

    return [...filteredTable].sort((a, b) => {
      let aVal = a[key]
      let bVal = b[key]

      // Handle null/undefined values - put them at the end
      const aIsNull = aVal === null || aVal === undefined || aVal === ''
      const bIsNull = bVal === null || bVal === undefined || bVal === ''

      if (aIsNull && bIsNull) return 0
      if (aIsNull) return 1
      if (bIsNull) return -1

      // Handle string sorting (for name, role, etc.)
      if (!isNumericType && typeof aVal === 'string' && typeof bVal === 'string') {
        return direction === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal)
      }

      // For numeric types, ensure we're comparing numbers
      // Convert to numbers if they're not already
      const aNum = typeof aVal === 'number' ? aVal : (typeof aVal === 'string' ? parseFloat(aVal) : Number(aVal))
      const bNum = typeof bVal === 'number' ? bVal : (typeof bVal === 'string' ? parseFloat(bVal) : Number(bVal))

      // Handle NaN cases (invalid numbers) - put them at the end
      if (isNaN(aNum) && isNaN(bNum)) return 0
      if (isNaN(aNum)) return 1
      if (isNaN(bNum)) return -1

      // Handle numeric sorting with proper comparison
      const diff = aNum - bNum
      return direction === 'asc' ? diff : -diff
    })
  }, [filteredTable, tableSort])

  // Top heroes by selected metric
  const topByMetric = useMemo(() => {
    const metricConfig = HERO_METRICS.find(m => m.key === selectedMetric)
    const ascending = metricConfig ? !metricConfig.desc : false
    return getTopHeroesByMetric(heroTable, selectedMetric, topN, minMatches, ascending)
  }, [heroTable, selectedMetric, topN, minMatches])

  // Top heroes by winrate (Wilson) for classic chart
  const topByWinRate = useMemo(() => {
    return getTopHeroesByMetric(heroTable, 'winRateWilson', topN, Math.max(minMatches, 10), false)
  }, [heroTable, topN, minMatches])

  // Máximo de cada columna: las barras escalan contra él, no contra un eje fijo
  const maxMetric = useMemo(() => {
    return topByMetric.length > 0
      ? Math.max(...topByMetric.map(h => h[selectedMetric] || 0))
      : 1
  }, [topByMetric, selectedMetric])

  const maxMatches = useMemo(() => {
    return topByMetric.length > 0 ? Math.max(...topByMetric.map(h => h.matches)) : 1
  }, [topByMetric])

  const maxWinRate = useMemo(() => {
    return topByWinRate.length > 0 ? Math.max(...topByWinRate.map(h => h.winRateWilson)) : 1
  }, [topByWinRate])

  // Ratio de victorias ponderado por partidas de los héroes de la tabla
  const overallWinRate = useMemo(() => {
    const matches = heroTable.reduce((acc, h) => acc + h.matches, 0)
    const wins = heroTable.reduce((acc, h) => acc + h.wins, 0)
    return matches > 0 ? wins / matches : 0
  }, [heroTable])

  // Handle sort column click
  const handleSort = useCallback((key) => {
    setTableSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }))
  }, [])

  // Handle row click - open details drawer
  const handleRowClick = useCallback((row) => {
    const details = getHeroDetails(rows, row.name)
    setSelectedHero(details)
  }, [rows])

  // Handle table export
  const handleExportTable = useCallback(() => {
    exportTableToCsv(sortedTable, HERO_STATS_COLUMNS, 'heroes_stats')
  }, [sortedTable])

  // Get metric label for chart title
  const metricLabel = HERO_METRICS.find(m => m.key === selectedMetric)?.label || selectedMetric

  // Check if selected metric is a percentage
  const isPercentMetric = ['winRate', 'winRateWilson', 'pickRate'].includes(selectedMetric)

  // La escala del eje va del 0 al máximo de la columna. En los ratios de
  // victorias se mantiene visible la referencia del 50 %.
  const metricDomainMax = isPercentMetric && selectedMetric !== 'pickRate'
    ? Math.max(maxMetric, 0.5)
    : maxMetric
  const winRateDomainMax = Math.max(maxWinRate, 0.5)

  // Renderizador de celdas: sustituye el badge "?" de muestra pequeña por
  // una etiqueta con el motivo en texto claro.
  const renderHeroCell = useCallback((row, column) => {
    if (column.key === 'name') {
      return (
        <div className="flex items-center gap-2">
          <HeroAvatar name={row.name} role={row.role} size="sm" showBorder={true} />
          <span className="text-ink font-medium truncate max-w-[140px]" title={row.name}>
            {row.name}
          </span>
          {row.lowSample && (
            <span title={row.confidenceNote || `Muestra pequeña: ${row.matches} partidas`}>
              <Badge variant="warning">Muestra pequeña</Badge>
            </span>
          )}
        </div>
      )
    }

    if (column.key === 'winRate') {
      return (
        <Badge
          variant={row.winRate >= 0.55 ? 'success' : row.winRate <= 0.45 ? 'danger' : 'default'}
        >
          {formatPercent(row.winRate)}
        </Badge>
      )
    }

    return (
      <span className="text-ink-2 tabular-nums" title={column.title}>
        {formatHeroCell(row[column.key], column.type)}
      </span>
    )
  }, [])

  // Estado vacío: va después de todos los hooks para no romper el orden de render
  if (rows.length === 0) {
    return (
      <EmptyState
        title="Sin datos de héroes"
        description="No hay partidas que coincidan con el filtro actual."
        icon="hero"
        onReset={resetFilters}
      />
    )
  }

  // Chart animation variants
  const chartVariants = {
    initial: { opacity: 0, scale: 0.98 },
    animate: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: shouldReduceMotion ? 0 : 0.4,
        ease: 'easeOut'
      }
    }
  }

  const metricLeader = topByMetric[0]
  const metricLeaderHint = !metricLeader
    ? 'Sin datos para esta métrica'
    : metricLeader.matches < LOW_SAMPLE_THRESHOLD
      ? `Muestra pequeña: ${metricLeader.matches} ${metricLeader.matches === 1 ? 'partida' : 'partidas'}`
      : `${formatNumber(metricLeader.matches)} partidas · mínimo ${minMatches} aplicado`

  return (
    <div className="space-y-4 sm:space-y-6 relative z-10">
      {/* Contexto y métricas de cabecera */}
      <SectionShell
        title="Estadísticas de héroes"
        description="Ranking y tabla completa de los héroes del grupo, calculados sobre las partidas del filtro actual."
        isPrimary
      >
        <p className="t-meta mb-4 max-w-3xl">
          Esta página compara el rendimiento de cada héroe: número de partidas, ratio de victorias,
          daño por minuto y promedios de combate. Todos los datos proceden de las partidas ya
          filtradas por los controles globales, y el mínimo de partidas se puede ajustar abajo
          para descartar héroes con muestras pequeñas.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat
            variant="stat"
            icon="hero"
            label="Héroes analizados"
            value={formatNumber(heroTable.length)}
            hint="Héroes distintos en el filtro actual"
          />
          <Stat
            variant="stat"
            icon="chart"
            label="Partidas analizadas"
            value={formatNumber(rows.length)}
            hint="Filtradas por los controles globales"
          />
          <Stat
            variant="stat"
            icon="target"
            label={`Mejor por ${metricLabel.toLowerCase()}`}
            value={metricLeader ? formatMetricValue(metricLeader[selectedMetric], selectedMetric) : '—'}
            hint={metricLeaderHint}
          />
          <Stat
            variant="stat"
            icon="trophy"
            label="Ratio de victorias global"
            value={formatPercent(overallWinRate)}
            hint="Victorias sobre partidas de los héroes de la tabla"
            tone={overallWinRate >= 0.5 ? 'positive' : 'neutral'}
          />
        </div>
      </SectionShell>

      {/* Controles del análisis */}
      <SectionShell title="Filtros del análisis">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-end justify-between">
          <HeroMetricPicker
            selectedMetric={selectedMetric}
            onMetricChange={setSelectedMetric}
            minMatches={minMatches}
            onMinMatchesChange={setMinMatches}
            topN={topN}
            onTopNChange={setTopN}
          />

          <div className="flex items-end gap-3">
            <SearchInput
              value={searchText}
              onChange={setSearchText}
              placeholder="Buscar héroe..."
              className="w-48"
            />

            <button
              type="button"
              onClick={() => setShowClassicCharts(!showClassicCharts)}
              aria-pressed={showClassicCharts}
              className={`inline-flex items-center gap-2 px-3 py-2 text-[13px] font-medium rounded-[var(--radius-ctl)] border transition-colors ${
                showClassicCharts
                  ? 'bg-brand/15 border-brand/50 text-ink'
                  : 'bg-surface border-line text-ink-3 hover:text-ink hover:border-line-strong'
              }`}
            >
              <Icon name={showClassicCharts ? 'chart' : 'compare'} size={15} />
              {showClassicCharts ? 'Ver métrica seleccionada' : 'Ver gráficas clásicas'}
            </button>
          </div>
        </div>
      </SectionShell>

      {/* Gráficos */}
      {showClassicCharts ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Top por partidas */}
          <motion.div variants={chartVariants} initial="initial" animate="animate">
            <ChartCard>
              <SectionHeader
                title="Héroes más jugados"
                subtitle={`Los ${topN} con más partidas`}
              />
              <div className="h-96 chart-primary" ref={metricChartRef}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topByMetric} layout="vertical" margin={{ top: 4, right: 56, bottom: 4, left: 8 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={true}
                      vertical={false}
                    />
                    <XAxis
                      type="number"
                      domain={[0, maxMatches]}
                      tickFormatter={(v) => formatNumber(v)}
                    />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={110}
                      tickFormatter={(v) => truncateForChart(v, 14)}
                    />
                    <Tooltip
                      cursor={{ fill: 'transparent' }}
                      content={
                        <HeroChartTooltip
                          config={{
                            primaryLabel: 'Partidas',
                            showRole: true
                          }}
                        />
                      }
                    />
                    <Bar
                      dataKey="matches"
                      name="Partidas"
                      radius={[0, 6, 6, 0]}
                    >
                      <LabelList
                        dataKey="matches"
                        position="right"
                        formatter={(value) => formatNumber(value)}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-end mt-2">
                <ChartExportButton chartRef={metricChartRef} filename="heroes_picks" />
              </div>
            </ChartCard>
          </motion.div>

          {/* Top por ratio de victorias (Wilson) */}
          <motion.div variants={chartVariants} initial="initial" animate="animate">
            <ChartCard>
              <SectionHeader
                title="Héroes con mayor ratio de victorias"
                subtitle={`Los ${topN} por score de Wilson (mín. ${Math.max(minMatches, 10)} partidas)`}
              />
              <div className="h-96 chart-primary" ref={winrateChartRef}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topByWinRate} layout="vertical" margin={{ top: 4, right: 56, bottom: 4, left: 8 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={true}
                      vertical={false}
                    />
                    <XAxis
                      type="number"
                      domain={[0, winRateDomainMax]}
                      tickFormatter={(v) => formatPercent(v, 0)}
                    />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={110}
                      tickFormatter={(v) => truncateForChart(v, 14)}
                    />
                    <Tooltip
                      cursor={{ fill: 'transparent' }}
                      content={
                        <HeroChartTooltip
                          config={{
                            primaryLabel: 'Ratio de victorias (Wilson)',
                            showRole: true,
                            showWinRate: false
                          }}
                        />
                      }
                    />
                    <ReferenceLine
                      x={0.5}
                      shape={<line className="stroke-accent" />}
                      strokeDasharray="5 5"
                    />
                    <Bar
                      dataKey="winRateWilson"
                      name="Ratio de victorias (Wilson)"
                      radius={[0, 6, 6, 0]}
                    >
                      <LabelList
                        dataKey="winRateWilson"
                        position="right"
                        formatter={(value) => formatPercent(value)}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-end mt-2">
                <ChartExportButton chartRef={winrateChartRef} filename="heroes_winrate" />
              </div>
            </ChartCard>
          </motion.div>
        </div>
      ) : (
        /* Gráfico por métrica seleccionada */
        <motion.div variants={chartVariants} initial="initial" animate="animate">
          <ChartCard>
            <SectionHeader
              title={`Top héroes por ${metricLabel.toLowerCase()}`}
              subtitle={`Los ${topN} con mínimo ${minMatches} partidas`}
            />
            <div className="h-96 chart-primary" ref={metricChartRef}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topByMetric} layout="vertical" margin={{ top: 4, right: 56, bottom: 4, left: 8 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={true}
                    vertical={false}
                  />
                  <XAxis
                    type="number"
                    domain={[0, metricDomainMax]}
                    tickFormatter={isPercentMetric ? (v) => formatPercent(v, 0) : undefined}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={110}
                    tickFormatter={(v) => truncateForChart(v, 14)}
                  />
                  <Tooltip
                    cursor={{ fill: 'transparent' }}
                    content={
                      <HeroChartTooltip
                        config={createTooltipConfig(selectedMetric, metricLabel)}
                      />
                    }
                  />
                  {isPercentMetric && selectedMetric !== 'pickRate' && (
                    <ReferenceLine
                      x={0.5}
                      shape={<line className="stroke-accent" />}
                      strokeDasharray="5 5"
                    />
                  )}
                  <Bar
                    dataKey={selectedMetric}
                    name={metricLabel}
                    radius={[0, 6, 6, 0]}
                  >
                    <LabelList
                      dataKey={selectedMetric}
                      position="right"
                      formatter={(value) => formatMetricValue(value, selectedMetric)}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-end mt-2">
              <ChartExportButton chartRef={metricChartRef} filename={`heroes_${selectedMetric}`} />
            </div>
          </ChartCard>
        </motion.div>
      )}

      {/* Tabla completa de héroes */}
      <SectionShell
        title="Tabla completa de héroes"
        description={`${formatNumber(sortedTable.length)} héroes · haz clic en una fila para ver su detalle`}
        isSecondary
      >
        <div className="surface overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line bg-elevated/40">
            <span className="text-[13px] text-ink-3">
              Mostrando {formatNumber(sortedTable.length)} de {formatNumber(heroTable.length)} héroes
            </span>
            <TableExportButton onExport={handleExportTable} />
          </div>

          <SortableTable
            caption="Ranking de héroes por partidas"
            columns={HERO_STATS_COLUMNS}
            rows={sortedTable}
            sort={tableSort}
            onSort={handleSort}
            onRowClick={handleRowClick}
            renderCell={renderHeroCell}
            emptyMessage="No hay héroes que coincidan con los filtros"
            allRows={rows}
            getTopPlayersForHero={getTopPlayersByWinrate}
          />
        </div>

        {/* Leyenda de abreviaturas: la cabecera no admite tooltips propios */}
        <p className="mt-3 text-[13px] text-ink-3">
          <span title="(Bajas + asistencias) por muerte">KDA</span> ·{' '}
          <span title="Daño total medio por minuto de partida">Daño por minuto</span> ·{' '}
          <span title="Promedio de daño causado a héroes enemigos por partida">Daño a héroe</span> ·{' '}
          <span title="Promedio de daño recibido por partida">Daño a tanqueado</span> ·{' '}
          <span title="Promedio de curación y protección por partida">Curación</span>
        </p>
      </SectionShell>

      {/* Detalle del héroe */}
      {selectedHero && (
        <HeroDetailsDrawer
          hero={selectedHero}
          rows={rows}
          onClose={() => setSelectedHero(null)}
        />
      )}
    </div>
  )
}
