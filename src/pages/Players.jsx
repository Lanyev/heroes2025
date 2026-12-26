import { useMemo, useState, useCallback } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LabelList
} from 'recharts'
import { ChartCard } from '../components/ChartCard'
import { SectionShell } from '../app/layout/SectionShell'
import { SectionHeader } from '../components/SectionHeader'
import { EmptyState } from '../components/EmptyState'
import { Stat } from '../components/Stat'
import { Badge } from '../components/Badge'
import { SortableTable } from '../components/SortableTable'
import { PlayerModal } from '../components/PlayerModal'
import { PlayerAvatarWithName } from '../components/PlayerAvatar'
import { getTopPlayersByMatches, getTopPlayersByWinRate, getPlayerDetails } from '../data/metrics'
import { formatNumber, formatPercent, formatCompact } from '../utils/format'

/**
 * Por debajo de este número de partidas el ratio de victorias no es fiable.
 */
const LOW_SAMPLE_THRESHOLD = 10

/**
 * Calculate player detailed stats
 */
function getPlayerStats(rows) {
  const stats = new Map()

  for (const row of rows) {
    const name = row.playerName
    if (!name) continue

    if (!stats.has(name)) {
      stats.set(name, {
        name,
        matches: 0,
        wins: 0,
        kills: 0,
        deaths: 0,
        assists: 0,
        heroDamage: 0,
        siegeDamage: 0,
        totalDamage: 0,
        damageTaken: 0,
        healing: 0,
        maxKills: 0,
        maxDeaths: 0,
        maxAssists: 0,
        maxHeroDamage: 0,
        maxTotalDamage: 0,
        maxDamageTaken: 0,
        maxHealing: 0
      })
    }

    const s = stats.get(name)
    s.matches++
    if (row.winner) s.wins++

    const currentKills = row.heroKills || 0
    const currentDeaths = row.deaths || 0
    const currentAssists = row.assists || 0
    const currentHeroDamage = row.heroDamage || 0
    const currentSiegeDamage = row.siegeDamage || 0
    const currentTotalDamage = currentHeroDamage + currentSiegeDamage
    const currentDamageTaken = row.damageTaken || 0
    const currentHealing = row.healingShielding || 0

    s.kills += currentKills
    s.deaths += currentDeaths
    s.assists += currentAssists
    s.heroDamage += currentHeroDamage
    s.siegeDamage += currentSiegeDamage
    s.totalDamage += currentTotalDamage
    s.damageTaken += currentDamageTaken
    s.healing += currentHealing

    // Track maximums per match
    if (currentKills > s.maxKills) s.maxKills = currentKills
    if (currentDeaths > s.maxDeaths) s.maxDeaths = currentDeaths
    if (currentAssists > s.maxAssists) s.maxAssists = currentAssists
    if (currentHeroDamage > s.maxHeroDamage) s.maxHeroDamage = currentHeroDamage
    if (currentTotalDamage > s.maxTotalDamage) s.maxTotalDamage = currentTotalDamage
    if (currentDamageTaken > s.maxDamageTaken) s.maxDamageTaken = currentDamageTaken
    if (currentHealing > s.maxHealing) s.maxHealing = currentHealing
  }

  // Calculate averages and winrate
  for (const s of stats.values()) {
    s.winRate = s.matches > 0 ? s.wins / s.matches : 0
    s.avgKills = s.matches > 0 ? s.kills / s.matches : 0
    s.avgDeaths = s.matches > 0 ? s.deaths / s.matches : 0
    s.avgAssists = s.matches > 0 ? s.assists / s.matches : 0
    s.avgDamage = s.matches > 0 ? s.heroDamage / s.matches : 0
    s.avgTotalDamage = s.matches > 0 ? s.totalDamage / s.matches : 0
    s.avgDamageTaken = s.matches > 0 ? s.damageTaken / s.matches : 0
    s.avgHealing = s.matches > 0 ? s.healing / s.matches : 0
    s.kda = s.deaths > 0 ? (s.kills + s.assists) / s.deaths : s.kills + s.assists
  }

  return Array.from(stats.values()).sort((a, b) => b.matches - a.matches)
}

/**
 * Column definitions for players table.
 * Cada columna lleva un `title` con la definición completa: la cabecera no
 * admite tooltips propios, así que se aplican en las celdas y en la leyenda.
 */
const PLAYER_TABLE_COLUMNS = [
  { key: 'name', label: 'Jugador', sortable: true, type: 'string', title: 'Nombre del jugador' },
  { key: 'matches', label: 'Partidas', sortable: true, type: 'number', title: 'Partidas jugadas con el filtro actual' },
  { key: 'winRate', label: 'Ratio de victorias', sortable: true, type: 'percent', title: 'Victorias divididas entre las partidas jugadas' },
  { key: 'kda', label: 'KDA', sortable: true, type: 'decimal', title: '(Bajas + asistencias) por muerte' },
  // Promedios primero
  { key: 'avgKills', label: 'Bajas prom.', sortable: true, type: 'decimal', title: 'Promedio de bajas por partida' },
  { key: 'avgDeaths', label: 'Muertes prom.', sortable: true, type: 'decimal', title: 'Promedio de muertes por partida' },
  { key: 'avgAssists', label: 'Asistencias prom.', sortable: true, type: 'decimal', title: 'Promedio de asistencias por partida' },
  { key: 'avgDamage', label: 'Daño prom.', sortable: true, type: 'compact', title: 'Promedio de daño causado a héroes enemigos por partida' },
  { key: 'avgTotalDamage', label: 'Daño total prom.', sortable: true, type: 'compact', title: 'Promedio de daño total por partida (héroes y asedio)' },
  { key: 'avgDamageTaken', label: 'Daño prom. a tanqueado', sortable: true, type: 'compact', title: 'Promedio de daño recibido por partida' },
  { key: 'avgHealing', label: 'Curación prom.', sortable: true, type: 'compact', title: 'Promedio de curación y protección por partida' },
  // Máximos después de los promedios
  { key: 'maxKills', label: 'Bajas máx.', sortable: true, type: 'number', title: 'Máximo de bajas en una partida' },
  { key: 'maxAssists', label: 'Asistencias máx.', sortable: true, type: 'number', title: 'Máximo de asistencias en una partida' },
  { key: 'maxHeroDamage', label: 'Daño máx. a héroe', sortable: true, type: 'compact', title: 'Máximo de daño a héroes en una partida' },
  { key: 'maxTotalDamage', label: 'Daño total máx.', sortable: true, type: 'compact', title: 'Máximo de daño total en una partida' },
  { key: 'maxDamageTaken', label: 'Daño máx. a tanqueado', sortable: true, type: 'compact', title: 'Máximo de daño recibido en una partida' },
  { key: 'maxHealing', label: 'Curación máx.', sortable: true, type: 'compact', title: 'Máximo de curación y protección en una partida' }
]

/**
 * Players page with player statistics
 */
export function Players({ rows, resetFilters }) {
  const [tableSort, setTableSort] = useState({ key: 'matches', direction: 'desc' })
  const [selectedPlayer, setSelectedPlayer] = useState(null)

  // La preferencia de movimiento se lee antes de cualquier retorno:
  // los hooks siempre deben ejecutarse en el mismo orden.
  const shouldReduceMotion = useReducedMotion()

  const topByMatches = useMemo(() => getTopPlayersByMatches(rows, 10), [rows])
  const topByWinRate = useMemo(() => getTopPlayersByWinRate(rows, LOW_SAMPLE_THRESHOLD, 10), [rows])
  const playerStats = useMemo(() => getPlayerStats(rows), [rows])

  // Máximo de cada columna: las barras escalan contra él, no contra un eje fijo
  const maxMatches = useMemo(() => {
    return topByMatches.length > 0 ? Math.max(...topByMatches.map(p => p.matches)) : 1
  }, [topByMatches])

  const maxWinRate = useMemo(() => {
    return topByWinRate.length > 0 ? Math.max(...topByWinRate.map(p => p.winRate)) : 1
  }, [topByWinRate])

  // Métricas de cabecera
  const avgWinRate = useMemo(() => {
    if (playerStats.length === 0) return 0
    return playerStats.reduce((acc, p) => acc + p.winRate, 0) / playerStats.length
  }, [playerStats])

  const bestByWinRate = useMemo(() => {
    return playerStats.reduce((best, p) => (!best || p.winRate > best.winRate ? p : best), null)
  }, [playerStats])

  // Sort player stats
  const sortedPlayerStats = useMemo(() => {
    const { key, direction } = tableSort

    // Get column definition to understand the type
    const columnDef = PLAYER_TABLE_COLUMNS.find(col => col.key === key)
    const isNumericType = columnDef && ['number', 'decimal', 'percent', 'compact', 'duration'].includes(columnDef.type)

    return [...playerStats].sort((a, b) => {
      let aVal = a[key]
      let bVal = b[key]

      // Handle null/undefined values - put them at the end
      const aIsNull = aVal === null || aVal === undefined || aVal === ''
      const bIsNull = bVal === null || bVal === undefined || bVal === ''

      if (aIsNull && bIsNull) return 0
      if (aIsNull) return 1
      if (bIsNull) return -1

      // Handle string sorting (for name, etc.)
      if (!isNumericType && typeof aVal === 'string' && typeof bVal === 'string') {
        return direction === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal)
      }

      // For numeric types, ensure we're comparing numbers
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
  }, [playerStats, tableSort])

  // Handle sort column click
  const handleSort = useCallback((key) => {
    setTableSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }))
  }, [])

  // Handle row click - open details drawer
  const handleRowClick = useCallback((row) => {
    const details = getPlayerDetails(rows, row.name)
    setSelectedPlayer(details)
  }, [rows])

  // Custom cell renderer for players table
  const renderPlayerCell = useCallback((row, column) => {
    if (column.key === 'name') {
      return (
        <div className="flex items-center gap-2">
          <PlayerAvatarWithName
            name={row.name}
            size="sm"
            showBorder={false}
          />
          {row.matches < LOW_SAMPLE_THRESHOLD && (
            <span title={`Muestra pequeña: ${row.matches} ${row.matches === 1 ? 'partida' : 'partidas'}`}>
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

    if (column.key === 'kda') {
      return (
        <Badge variant={row.kda >= 3 ? 'success' : row.kda <= 1.5 ? 'danger' : 'info'}>
          {row.kda.toFixed(2)}
        </Badge>
      )
    }

    if (column.key === 'matches') {
      return (
        <span className="text-ink-2 tabular-nums" title={column.title}>
          {formatNumber(row.matches)}
        </span>
      )
    }

    if (column.key === 'avgKills' || column.key === 'avgDeaths' || column.key === 'avgAssists') {
      return (
        <span className="text-ink-2 tabular-nums" title={column.title}>
          {row[column.key].toFixed(1)}
        </span>
      )
    }

    if (column.key === 'avgDamage' || column.key === 'avgTotalDamage' || column.key === 'avgDamageTaken' || column.key === 'avgHealing') {
      return (
        <span className="text-ink-2 tabular-nums" title={column.title}>
          {formatCompact(row[column.key])}
        </span>
      )
    }

    if (column.key === 'maxKills' || column.key === 'maxAssists') {
      return (
        <span className="text-ink-2 tabular-nums" title={column.title}>
          {formatNumber(row[column.key])}
        </span>
      )
    }

    if (column.key === 'maxHeroDamage' || column.key === 'maxTotalDamage' || column.key === 'maxDamageTaken' || column.key === 'maxHealing') {
      return (
        <span className="text-ink-2 tabular-nums" title={column.title}>
          {formatCompact(row[column.key])}
        </span>
      )
    }

    return null
  }, [])

  // Estado vacío: va después de todos los hooks para no romper el orden de render
  if (rows.length === 0) {
    return (
      <EmptyState
        title="Sin datos de jugadores"
        description="No hay partidas que coincidan con el filtro actual."
        icon="players"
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

  const matchesLeader = topByMatches[0]
  const winRateLeader = topByWinRate[0]

  return (
    <div className="space-y-4 sm:space-y-6 relative z-10">
      {/* Encabezado y métricas */}
      <SectionShell
        title="Jugadores"
        description="Comparativa de la comunidad con el filtro actual aplicado: las métricas se calculan sobre las partidas ya filtradas."
        isPrimary
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat
            variant="stat"
            icon="users"
            label="Jugadores activos"
            value={formatNumber(playerStats.length)}
            hint="Con al menos una partida en el filtro actual"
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
            icon="trophy"
            label="Ratio de victorias medio"
            value={formatPercent(avgWinRate)}
            hint="Media del ratio individual de cada jugador"
            tone={avgWinRate >= 0.5 ? 'positive' : 'neutral'}
          />
          <Stat
            variant="stat"
            icon="award"
            label="Mejor ratio de victorias"
            value={bestByWinRate ? formatPercent(bestByWinRate.winRate) : '—'}
            hint={
              !bestByWinRate
                ? 'Sin datos de jugadores'
                : bestByWinRate.matches < LOW_SAMPLE_THRESHOLD
                  ? `Muestra pequeña: ${bestByWinRate.matches} ${bestByWinRate.matches === 1 ? 'partida' : 'partidas'}`
                  : `${bestByWinRate.matches} partidas · el ranking exige ${LOW_SAMPLE_THRESHOLD} mínimo`
            }
          />
        </div>
      </SectionShell>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Top jugadores por partidas */}
        <motion.div variants={chartVariants} initial="initial" animate="animate">
          <ChartCard>
            <SectionHeader
              title="Jugadores más activos"
              subtitle="Los 10 con más partidas"
              insight={matchesLeader ? `${matchesLeader.name} lidera con ${formatNumber(matchesLeader.matches)} partidas` : undefined}
            />
            <div className="h-72 sm:h-80 chart-primary">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topByMatches} layout="vertical" margin={{ top: 4, right: 56, bottom: 4, left: 8 }}>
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
                  />
                  <Tooltip
                    cursor={{ fill: 'transparent' }}
                    formatter={(value, name, props) => {
                      return [`${formatNumber(value)} (victorias: ${formatPercent(props.payload.winRate)})`, 'Partidas']
                    }}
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
          </ChartCard>
        </motion.div>

        {/* Top jugadores por ratio de victorias */}
        <motion.div variants={chartVariants} initial="initial" animate="animate">
          <ChartCard>
            <SectionHeader
              title="Mayor ratio de victorias"
              subtitle={`Los 10 con mejor ratio (mínimo ${LOW_SAMPLE_THRESHOLD} partidas)`}
              insight={winRateLeader ? `${winRateLeader.name} con ${formatPercent(winRateLeader.winRate)} en ${winRateLeader.matches} partidas` : undefined}
            />
            <div className="h-72 sm:h-80 chart-primary">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topByWinRate} layout="vertical" margin={{ top: 4, right: 56, bottom: 4, left: 8 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={true}
                    vertical={false}
                  />
                  <XAxis
                    type="number"
                    domain={[0, maxWinRate]}
                    tickFormatter={(v) => formatPercent(v, 0)}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={110}
                  />
                  <Tooltip
                    cursor={{ fill: 'transparent' }}
                    formatter={(value, name, props) => {
                      return [`${formatPercent(value)} (${props.payload.matches} partidas)`, 'Ratio de victorias']
                    }}
                  />
                  <Bar
                    dataKey="winRate"
                    name="Ratio de victorias"
                    radius={[0, 6, 6, 0]}
                  >
                    <LabelList
                      dataKey="winRate"
                      position="right"
                      formatter={(value) => formatPercent(value)}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </motion.div>
      </div>

      {/* Tabla de jugadores */}
      <SectionShell
        title="Tabla de jugadores"
        description={`${formatNumber(sortedPlayerStats.length)} jugadores · haz clic en una fila para ver su detalle`}
        isSecondary
      >
        <SortableTable
          caption="Ranking de jugadores por partidas"
          columns={PLAYER_TABLE_COLUMNS}
          rows={sortedPlayerStats}
          sort={tableSort}
          onSort={handleSort}
          onRowClick={handleRowClick}
          renderCell={renderPlayerCell}
          emptyMessage="No hay datos de jugadores"
        />

        {/* Leyenda de abreviaturas: la cabecera no admite tooltips propios */}
        <p className="mt-3 text-[13px] text-ink-3">
          <span title="Promedio de bajas por partida">Bajas prom.</span> ·{' '}
          <span title="Promedio de muertes por partida">Muertes prom.</span> ·{' '}
          <span title="(Bajas + asistencias) por muerte">KDA</span> ·{' '}
          <span title="Promedio de daño causado a héroes enemigos por partida">Daño prom.</span> ·{' '}
          <span title="Promedio de daño recibido por partida">Daño a tanqueado</span> ·{' '}
          <span title="Promedio de curación y protección por partida">Curación prom.</span>
        </p>
      </SectionShell>

      {/* Player Modal */}
      {selectedPlayer && (
        <PlayerModal
          player={selectedPlayer}
          rows={rows}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </div>
  )
}
