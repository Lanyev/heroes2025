import { useMemo } from 'react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LabelList
} from 'recharts'
import { Stat } from '../components/Stat'
import { ChartCard } from '../components/ChartCard'
import { SectionHeader } from '../components/SectionHeader'
import { SectionShell } from '../app/layout/SectionShell'
import { EmptyState } from '../components/EmptyState'
import {
  calculateOverviewMetrics,
  getRoleDistribution,
  getMatchesOverTime
} from '../data/metrics'
import { formatNumber, formatPercent, formatDuration, formatCompact } from '../utils/format'

/**
 * Resumen general: KPIs de cabecera, totales de combate y dos gráficos.
 */
export function Overview({ rows, resetFilters }) {
  const metrics = useMemo(() => calculateOverviewMetrics(rows), [rows])
  const roleDistribution = useMemo(() => getRoleDistribution(rows), [rows])
  const matchesOverTime = useMemo(() => getMatchesOverTime(rows), [rows])

  const totalMatches = metrics.totalMatches || 0
  const killsPerGame = totalMatches > 0 ? metrics.totalKills / totalMatches : 0
  const deathsPerGame = totalMatches > 0 ? metrics.totalDeaths / totalMatches : 0
  const assistsPerGame = totalMatches > 0 ? metrics.totalAssists / totalMatches : 0

  const matchesOverTimeInsight = useMemo(() => {
    if (matchesOverTime.length === 0) return null
    const peakWeek = matchesOverTime.reduce((max, item) =>
      item.matches > max.matches ? item : max, matchesOverTime[0]
    )
    return `Semana más activa: ${peakWeek.period} (${formatNumber(peakWeek.matches)} partidas)`
  }, [matchesOverTime])

  const roleDistributionInsight = useMemo(() => {
    if (roleDistribution.length === 0) return null
    const dominantRole = roleDistribution[0]
    return `Rol dominante: ${dominantRole.role} (${formatPercent(dominantRole.percentage)})`
  }, [roleDistribution])

  if (rows.length === 0) {
    return <EmptyState onReset={resetFilters} />
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* KPIs de cabecera */}
      <SectionShell title="Resumen general">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Stat
            variant="hero"
            icon="target"
            label="Partidas jugadas"
            value={formatNumber(metrics.totalMatches)}
            hint="Partidas únicas del filtro actual"
          />
          <Stat
            variant="hero"
            icon="trophy"
            label="Win rate"
            value={formatPercent(metrics.winRate)}
            hint="Victorias sobre partidas jugadas"
            tone={metrics.winRate >= 0.5 ? 'positive' : 'neutral'}
          />
          <Stat
            variant="hero"
            icon="sword"
            label="Takedowns por partida"
            value={metrics.avgTakedowns.toFixed(1)}
            hint="Eliminaciones + asistencias"
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
          <Stat
            variant="stat"
            icon="zap"
            label="Daño medio a héroes"
            value={formatCompact(metrics.avgHeroDamage)}
            hint="Daño causado a héroes enemigos"
          />
          <Stat
            variant="stat"
            icon="skull"
            label="Muertes por partida"
            value={metrics.avgDeaths.toFixed(1)}
            hint="Media por partida"
          />
          <Stat
            variant="stat"
            icon="clock"
            label="Duración media"
            value={formatDuration(metrics.avgGameTimeSeconds)}
            hint="Por partida"
          />
        </div>
      </SectionShell>

      {/* Totales de combate */}
      <SectionShell title="Estadísticas de combate">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat
            variant="tile"
            icon="sword"
            label="Kills totales"
            value={formatNumber(metrics.totalKills)}
            hint={totalMatches > 0 ? `≈ ${killsPerGame.toFixed(1)} por partida` : '—'}
          />
          <Stat
            variant="tile"
            icon="skull"
            label="Muertes totales"
            value={formatNumber(metrics.totalDeaths)}
            hint={totalMatches > 0 ? `≈ ${deathsPerGame.toFixed(1)} por partida` : '—'}
          />
          <Stat
            variant="tile"
            icon="users"
            label="Asistencias totales"
            value={formatNumber(metrics.totalAssists)}
            hint={totalMatches > 0 ? `≈ ${assistsPerGame.toFixed(1)} por partida` : '—'}
          />
          <Stat
            variant="tile"
            icon="clock"
            label="Tiempo muerto medio"
            value={formatDuration(metrics.avgSpentDeadSeconds)}
            hint="Por partida"
          />
        </div>
      </SectionShell>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        <ChartCard>
          <SectionHeader
            title="Partidas en el tiempo"
            subtitle="Agrupadas por semana"
            insight={matchesOverTimeInsight}
          />
          <div className="h-64 sm:h-72 chart-primary">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={matchesOverTime} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="chart-grid" vertical={false} />
                <XAxis
                  dataKey="period"
                  className="chart-axis"
                  tick={{ className: 'chart-tick' }}
                  angle={-45}
                  textAnchor="end"
                  height={56}
                  interval="preserveStartEnd"
                  minTickGap={16}
                />
                <YAxis
                  className="chart-axis"
                  tick={{ className: 'chart-tick' }}
                  width={44}
                />
                <Tooltip
                  cursor={{ stroke: 'var(--chart-grid)' }}
                  formatter={(value) => [formatNumber(value), 'Partidas']}
                />
                <Line
                  type="monotone"
                  dataKey="matches"
                  name="Partidas"
                  className="chart-line"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, className: 'chart-line-dot' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard>
          <SectionHeader
            title="Distribución por rol"
            subtitle="Partidas por rol"
            insight={roleDistributionInsight}
          />
          <div className="h-64 sm:h-72 chart-primary">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={roleDistribution}
                layout="vertical"
                margin={{ top: 8, right: 48, bottom: 4, left: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="chart-grid" horizontal={false} />
                <XAxis
                  type="number"
                  className="chart-axis"
                  tick={{ className: 'chart-tick' }}
                />
                <YAxis
                  dataKey="role"
                  type="category"
                  className="chart-axis"
                  tick={{ className: 'chart-tick' }}
                  width={120}
                />
                <Tooltip
                  cursor={{ fill: 'var(--chart-grid)' }}
                  formatter={(value, name, props) => [
                    `${formatNumber(value)} (${formatPercent(props.payload.percentage)})`,
                    'Partidas'
                  ]}
                />
                <Bar
                  dataKey="count"
                  name="Partidas"
                  radius={[0, 6, 6, 0]}
                  barSize={18}
                  className="chart-bar"
                >
                  <LabelList
                    dataKey="count"
                    position="right"
                    className="chart-bar-label"
                    formatter={(value) => formatNumber(value)}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  )
}
