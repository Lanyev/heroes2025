import { useEffect, useMemo, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts'
import { Dialog } from './Dialog'
import { Stat } from './Stat'
import { Icon } from './Icon'
import { Badge } from './Badge'
import { HeroAvatar } from './HeroAvatar'
import { PlayerAvatar } from './PlayerAvatar'
import { PlayerModal } from './PlayerModal'
import { HeroFunnyBlocks } from './HeroFunnyBlocks'
import { Emote } from './Emote'
import { formatNumber, formatPercent, formatCompact, formatDecimal, formatDuration } from '../utils/format'
import { getHeroFunnyHighlights } from '../data/heroHighlights'
import { getPlayerDetails } from '../data/metrics'
import {
  getTalentStatsByHero,
  getBestBuildByHero,
  getMostPickedTalentByLevel
} from '../data/heroTalentStats'
import { getTalentInfo } from '../utils/talentImages'

/* ============================================
   UMBRALES DE WIN RATE (únicos en toda la app)
   >= 0.55 positivo · <= 0.45 negativo · resto neutro
   ============================================ */
export const WIN_RATE_POSITIVE = 0.55
export const WIN_RATE_NEGATIVE = 0.45

/**
 * Tono de un valor de win rate (0-1) para los tiles de Stat
 * @param {number} rate
 * @returns {'positive'|'negative'|'neutral'}
 */
export function winRateTone(rate) {
  if (rate >= WIN_RATE_POSITIVE) return 'positive'
  if (rate <= WIN_RATE_NEGATIVE) return 'negative'
  return 'neutral'
}

/**
 * Variante de Badge para un win rate (0-1)
 * @param {number} rate
 * @returns {'success'|'danger'|'default'}
 */
export function winRateBadgeVariant(rate) {
  if (rate >= WIN_RATE_POSITIVE) return 'success'
  if (rate <= WIN_RATE_NEGATIVE) return 'danger'
  return 'default'
}

/**
 * Componente para mostrar un talento con su imagen y nombre legible
 */
export function TalentDisplay({ talentName, size = 32, showName = true, className = '' }) {
  const [imageUrl, setImageUrl] = useState(null)
  const [displayName, setDisplayName] = useState(talentName || '')
  const [isLoading, setIsLoading] = useState(true)
  const [imageError, setImageError] = useState(false)

  useEffect(() => {
    if (!talentName) {
      setIsLoading(false)
      return
    }

    let cancelled = false

    async function loadTalentInfo() {
      try {
        const { imageUrl: url, displayName: name } = await getTalentInfo(talentName)

        if (!cancelled) {
          setImageUrl(url)
          setDisplayName(name)
          setIsLoading(false)
        }
      } catch {
        // Si falla la carga se muestra el placeholder, sin ruido en consola
        if (!cancelled) {
          setImageUrl(null)
          setIsLoading(false)
        }
      }
    }

    loadTalentInfo()

    return () => {
      cancelled = true
    }
  }, [talentName])

  const handleImageError = () => {
    setImageError(true)
  }

  if (isLoading) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className="bg-elevated rounded animate-pulse" style={{ width: size, height: size }} />
        {showName && <span className="text-ink text-sm">{talentName}</span>}
      </div>
    )
  }

  const showPlaceholder = !imageUrl || imageError

  return (
    <div className={`flex items-center gap-2 ${className}`} title={talentName}>
      {showPlaceholder ? (
        <div
          className="bg-elevated rounded flex items-center justify-center text-ink-3 text-xs font-bold shrink-0"
          style={{
            width: size,
            height: size,
            minWidth: size,
            minHeight: size
          }}
        >
          ?
        </div>
      ) : (
        <img
          src={imageUrl}
          alt={displayName}
          className="rounded shrink-0"
          style={{
            width: size,
            height: size,
            minWidth: size,
            minHeight: size
          }}
          onError={handleImageError}
        />
      )}
      {showName && (
        <span className="text-ink text-sm font-medium">{displayName}</span>
      )}
    </div>
  )
}

/**
 * Tabla "Rendimiento por mapa" (compartida por HeroModal y PlayerModal)
 * @param {Object} props
 * @param {Array} props.maps - Lista de mapas con name, matches y winRate
 * @param {number} [props.limit=8] - Máximo de filas mostradas
 */
export function MapPerformanceTable({ maps, limit = 8 }) {
  if (!maps || maps.length === 0) return null

  return (
    <div className="surface overflow-hidden">
      <table className="w-full">
        <caption className="sr-only">Rendimiento por mapa: partidas jugadas y porcentaje de victorias</caption>
        <thead>
          <tr className="bg-elevated/50 border-b border-line">
            <th scope="col" className="text-left px-4 py-2 t-label">Mapa</th>
            <th scope="col" className="text-right px-4 py-2 t-label">Partidas</th>
            <th scope="col" className="text-right px-4 py-2 t-label">Ratio de victorias</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {maps.slice(0, limit).map((map) => (
            <tr key={map.name} className="hover:bg-elevated/50 transition-colors">
              <td className="px-4 py-2 text-sm text-ink">{map.name}</td>
              <td className="px-4 py-2 text-right text-sm text-ink-2 tabular-nums">{map.matches}</td>
              <td className="px-4 py-2 text-right">
                <Badge variant={winRateBadgeVariant(map.winRate)}>
                  {formatPercent(map.winRate)}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Hero details modal
 * Muestra analítica profunda de un héroe seleccionado
 */
export function HeroModal({ hero, rows, onClose }) {
  // Estado de orden de la tabla de jugadores
  const [playerSort, setPlayerSort] = useState({ column: 'matches', direction: 'desc' })
  // Estado de las pestañas de talentos
  const [selectedTalentLevel, setSelectedTalentLevel] = useState(1)
  // Estado del modal de jugador abierto desde la tabla
  const [selectedPlayer, setSelectedPlayer] = useState(null)

  const name = hero?.name
  const role = hero?.role

  // Highlights de humor (sin logs: si falla, se muestra el resto del modal)
  const funnyHighlights = useMemo(() => {
    if (!rows || !name) return []
    try {
      return getHeroFunnyHighlights(rows, name)
    } catch {
      return []
    }
  }, [rows, name])

  // Estadísticas de talento por nivel
  const talentStats = useMemo(() => {
    if (!rows || !name) return {}
    try {
      return getTalentStatsByHero(rows, name)
    } catch {
      return {}
    }
  }, [rows, name])

  // Selecciona el primer nivel de talento con datos disponibles
  useEffect(() => {
    if (Object.keys(talentStats).length > 0 && !talentStats[selectedTalentLevel]) {
      const firstAvailableLevel = [1, 4, 7, 10, 13, 16, 20].find(level => talentStats[level] && talentStats[level].length > 0)
      if (firstAvailableLevel) {
        setSelectedTalentLevel(firstAvailableLevel)
      }
    }
  }, [talentStats, selectedTalentLevel])

  // Mejor build del héroe
  const bestBuild = useMemo(() => {
    if (!rows || !name) return null
    try {
      return getBestBuildByHero(rows, name, 5)
    } catch {
      return null
    }
  }, [rows, name])

  // Ultimate (nivel 10) más tomado
  const mostPickedUltimate = useMemo(() => {
    if (!rows || !name) return null
    try {
      return getMostPickedTalentByLevel(rows, name, 10)
    } catch {
      return null
    }
  }, [rows, name])

  // Talento de nivel 20 más tomado
  const mostPickedL20 = useMemo(() => {
    if (!rows || !name) return null
    try {
      return getMostPickedTalentByLevel(rows, name, 20)
    } catch {
      return null
    }
  }, [rows, name])

  if (!hero) return null

  const { kpis, maps, players, trend } = hero

  // Jugadores ordenados por la columna activa
  const sortedPlayers = [...(players || [])]
    .sort((a, b) => {
      if (playerSort.column === 'matches') {
        return playerSort.direction === 'desc' ? b.matches - a.matches : a.matches - b.matches
      }
      return playerSort.direction === 'desc' ? b.winRate - a.winRate : a.winRate - b.winRate
    })
    .slice(0, 8)

  const openPlayerModal = (playerName) => {
    // Se pasa el nombre del héroe actual para filtrar las estadísticas del jugador
    const playerDetails = getPlayerDetails(rows, playerName, name)
    if (playerDetails) {
      setSelectedPlayer(playerDetails)
    }
  }

  const togglePlayerSort = (column) => {
    setPlayerSort(prev => ({
      column,
      direction: prev.column === column && prev.direction === 'desc' ? 'asc' : 'desc'
    }))
  }

  const sortIcon = (column) => {
    if (playerSort.column !== column) return null
    return playerSort.direction === 'desc' ? 'arrowDown' : 'arrowUp'
  }

  return (
    <>
      <Dialog
        open
        onClose={onClose}
        title={`Ficha de ${name}`}
        maxWidth="max-w-4xl"
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[var(--radius-card)]">
          {/* Cabecera: título + KPIs (visible sin hacer scroll) */}
          <div className="shrink-0 border-b border-line bg-surface px-4 sm:px-6 pt-4 sm:pt-5 pb-4">
            <div className="flex items-start gap-4 pr-10">
              <div className="shrink-0">
                <HeroAvatar
                  name={name}
                  role={role}
                  size="xl"
                  showBorder={true}
                />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-xl sm:text-2xl font-bold text-ink truncate">{name}</h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge variant="info" size="md" className="shrink-0">{role}</Badge>
                  <span className="t-meta whitespace-nowrap">
                    Partidas: <span className="text-ink-2 tabular-nums">{formatNumber(kpis.matches)}</span>
                  </span>
                  <span className="t-meta whitespace-nowrap">
                    % de picks: <span className="text-ink-2 tabular-nums">{formatPercent(kpis.pickRate)}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
              <Stat
                label="Ratio de victorias"
                value={formatPercent(kpis.winRate)}
                hint={kpis.winRateWilson ? `Wilson ${formatPercent(kpis.winRateWilson)}` : undefined}
                icon="trophy"
                variant="tile"
                tone={winRateTone(kpis.winRate)}
              />
              <Stat
                label="KDA"
                value={formatDecimal(kpis.kda, 2)}
                hint={`${formatDecimal(kpis.avgKills, 1)}/${formatDecimal(kpis.avgDeaths, 1)}/${formatDecimal(kpis.avgAssists, 1)}`}
                icon="sword"
                variant="tile"
              />
              <Stat
                label="DPM"
                value={formatCompact(kpis.dpm)}
                hint="Daño por minuto"
                icon="target"
                variant="tile"
              />
              <Stat
                label="Tiempo muerto medio"
                value={formatDuration(kpis.avgSpentDeadSeconds)}
                hint="Por partida"
                icon="skull"
                variant="tile"
              />
            </div>
          </div>

          {/* Cuerpo con scroll propio */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {/* Desglose de rendimiento */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="surface p-4">
                <h3 className="t-label mb-2 flex items-center gap-2">
                  <Icon name="sword" size={14} />
                  Ofensiva
                </h3>
                <dl className="divide-y divide-line">
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-sm text-ink-3">Daño medio a héroes</dt>
                    <dd className="text-sm font-semibold text-ink tabular-nums">{formatCompact(kpis.avgHeroDamage || 0)}</dd>
                  </div>
                  {kpis.avgHealingShielding > 0 && (
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-sm text-ink-3">Curación y escudo medios</dt>
                      <dd className="text-sm font-semibold text-ink tabular-nums">{formatCompact(kpis.avgHealingShielding)}</dd>
                    </div>
                  )}
                  {kpis.avgSiegeDamage > 0 && (
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-sm text-ink-3">Daño medio a estructuras</dt>
                      <dd className="text-sm font-semibold text-ink tabular-nums">{formatCompact(kpis.avgSiegeDamage)}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="surface p-4">
                <h3 className="t-label mb-2 flex items-center gap-2">
                  <Icon name="shield" size={14} />
                  Defensa
                </h3>
                <dl className="divide-y divide-line">
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-sm text-ink-3">Daño recibido medio</dt>
                    <dd className="text-sm font-semibold text-ink tabular-nums">{formatCompact(kpis.avgDamageTaken || 0)}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-sm text-ink-3">Tiempo muerto medio</dt>
                    <dd className="text-sm font-semibold text-ink tabular-nums">{formatDuration(kpis.avgSpentDeadSeconds)}</dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Gráfica de tendencia */}
            {trend && trend.length > 0 && (
              <section>
                <h3 className="text-base font-semibold text-ink mb-3 flex items-center gap-2">
                  <Icon name="chart" size={16} />
                  Tendencia en el Tiempo
                </h3>
                <div className="surface p-4">
                  <div className="h-64 sm:h-72 chart-primary">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trend}>
                        <CartesianGrid />
                        <XAxis
                          dataKey="period"
                          angle={-45}
                          textAnchor="end"
                          height={50}
                        />
                        <YAxis yAxisId="left" />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          domain={[0, 1]}
                          tickFormatter={(v) => formatPercent(v, 0)}
                        />
                        <Tooltip
                          contentStyle={{
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            borderRadius: '10px',
                            padding: '8px 10px'
                          }}
                          labelStyle={{ color: 'var(--color-ink)', fontWeight: 600 }}
                          itemStyle={{ color: 'var(--color-ink-2)' }}
                          formatter={(value, name) => {
                            if (name === 'Ratio de victorias') return [formatPercent(value), name]
                            return [formatNumber(value), name]
                          }}
                        />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="matches"
                          name="Partidas"
                          dot={{ className: 'chart-line-dot', r: 4 }}
                          activeDot={{ className: 'chart-line-dot', r: 6 }}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="winRate"
                          name="Ratio de victorias"
                          strokeDasharray="6 4"
                          dot={{ className: 'chart-line-dot', r: 4 }}
                          activeDot={{ className: 'chart-line-dot', r: 6 }}
                        />
                        <ReferenceLine yAxisId="right" y={WIN_RATE_POSITIVE} strokeDasharray="5 5" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>
            )}

            {/* Rendimiento por mapa */}
            {maps && maps.length > 0 && (
              <section>
                <h3 className="text-base font-semibold text-ink mb-3 flex items-center gap-2">
                  <Icon name="target" size={16} />
                  Rendimiento por Mapa
                </h3>
                <MapPerformanceTable maps={maps} />
              </section>
            )}

            {/* Jugadores con este héroe */}
            {players && players.length > 0 && (
              <section>
                <h3 className="text-base font-semibold text-ink mb-3 flex items-center gap-2">
                  <Icon name="users" size={16} />
                  Jugadores con este Héroe
                </h3>
                <div className="surface overflow-hidden">
                  <table className="w-full">
                    <caption className="sr-only">Jugadores que han jugado este héroe: partidas y porcentaje de victorias</caption>
                    <thead>
                      <tr className="bg-elevated/50 border-b border-line">
                        <th scope="col" className="text-left px-4 py-2 t-label">Jugador</th>
                        <th
                          scope="col"
                          aria-sort={playerSort.column === 'matches' ? (playerSort.direction === 'desc' ? 'descending' : 'ascending') : 'none'}
                          className="text-right px-4 py-2"
                        >
                          <button
                            type="button"
                            onClick={() => togglePlayerSort('matches')}
                            className="inline-flex items-center justify-end gap-1 t-label hover:text-ink transition-colors"
                          >
                            Partidas
                            {sortIcon('matches') && <Icon name={sortIcon('matches')} size={14} />}
                          </button>
                        </th>
                        <th
                          scope="col"
                          aria-sort={playerSort.column === 'winRate' ? (playerSort.direction === 'desc' ? 'descending' : 'ascending') : 'none'}
                          className="text-right px-4 py-2"
                        >
                          <button
                            type="button"
                            onClick={() => togglePlayerSort('winRate')}
                            className="inline-flex items-center justify-end gap-1 t-label hover:text-ink transition-colors"
                          >
                            Ratio de victorias
                            {sortIcon('winRate') && <Icon name={sortIcon('winRate')} size={14} />}
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {sortedPlayers.map((player) => (
                        <tr
                          key={player.name}
                          className="hover:bg-elevated/50 transition-colors"
                        >
                          <td className="px-4 py-2">
                            <button
                              type="button"
                              onClick={() => openPlayerModal(player.name)}
                              className="flex items-center gap-2 text-left rounded-[var(--radius-ctl)] hover:text-brand-soft transition-colors"
                              aria-label={`Ver ficha de ${player.name}`}
                            >
                              <PlayerAvatar
                                name={player.name}
                                size="sm"
                                showBorder={true}
                              />
                              <span className="text-sm text-ink">{player.name}</span>
                            </button>
                          </td>
                          <td className="px-4 py-2 text-right text-sm text-ink-2 tabular-nums">{player.matches}</td>
                          <td className="px-4 py-2 text-right">
                            <Badge variant={winRateBadgeVariant(player.winRate)}>
                              {formatPercent(player.winRate)}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Estadísticas de talento */}
            {(Object.keys(talentStats).length > 0 || bestBuild || mostPickedUltimate || mostPickedL20) && (
              <>
                {/* Ultimate (nivel 10) y talento de nivel 20 más tomados */}
                {(mostPickedUltimate || mostPickedL20) && (
                  <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {mostPickedUltimate && (
                      <div>
                        <h3 className="text-base font-semibold text-ink mb-3 flex items-center gap-2">
                          <Icon name="zap" size={16} />
                          Ultimate (Nivel 10) más tomado
                        </h3>
                        <div className="surface p-4">
                          <div className="flex items-center gap-3">
                            <Emote emoji="⚡" size={32} />
                            <div className="flex-1 min-w-0">
                              <TalentDisplay
                                talentName={mostPickedUltimate.talent}
                                size={40}
                                showName={true}
                              />
                              <p className="t-meta mt-1">Ultimate más popular</p>
                            </div>
                          </div>
                          <dl className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-line">
                            <div>
                              <dt className="t-label">Pick %</dt>
                              <dd className="text-sm font-semibold text-ink tabular-nums mt-1">{formatDecimal(mostPickedUltimate.pickPct, 1)}%</dd>
                            </div>
                            <div>
                              <dt className="t-label">Win %</dt>
                              <dd className="mt-1">
                                <Badge variant={winRateBadgeVariant(mostPickedUltimate.winPct / 100)}>
                                  {formatDecimal(mostPickedUltimate.winPct, 1)}%
                                </Badge>
                              </dd>
                            </div>
                            <div>
                              <dt className="t-label">Partidas</dt>
                              <dd className="text-sm font-semibold text-ink tabular-nums mt-1">{formatNumber(mostPickedUltimate.games)}</dd>
                            </div>
                          </dl>
                        </div>
                      </div>
                    )}

                    {mostPickedL20 && (
                      <div>
                        <h3 className="text-base font-semibold text-ink mb-3 flex items-center gap-2">
                          <Icon name="award" size={16} />
                          Talento Nivel 20 más tomado
                        </h3>
                        <div className="surface p-4">
                          <div className="flex items-center gap-3">
                            <Emote emoji="⭐" size={32} />
                            <div className="flex-1 min-w-0">
                              <TalentDisplay
                                talentName={mostPickedL20.talent}
                                size={40}
                                showName={true}
                              />
                              <p className="t-meta mt-1">Talento de nivel 20 más popular</p>
                            </div>
                          </div>
                          <dl className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-line">
                            <div>
                              <dt className="t-label">Pick %</dt>
                              <dd className="text-sm font-semibold text-ink tabular-nums mt-1">{formatDecimal(mostPickedL20.pickPct, 1)}%</dd>
                            </div>
                            <div>
                              <dt className="t-label">Win %</dt>
                              <dd className="mt-1">
                                <Badge variant={winRateBadgeVariant(mostPickedL20.winPct / 100)}>
                                  {formatDecimal(mostPickedL20.winPct, 1)}%
                                </Badge>
                              </dd>
                            </div>
                            <div>
                              <dt className="t-label">Partidas</dt>
                              <dd className="text-sm font-semibold text-ink tabular-nums mt-1">{formatNumber(mostPickedL20.games)}</dd>
                            </div>
                          </dl>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* Talentos más tomados por nivel */}
                {Object.keys(talentStats).length > 0 && (
                  <section>
                    <h3 className="text-base font-semibold text-ink mb-3 flex items-center gap-2">
                      <Icon name="hero" size={16} />
                      Talentos más tomados
                    </h3>
                    <div className="surface overflow-hidden">
                      {/* Pestañas de nivel */}
                      <div
                        role="tablist"
                        aria-label="Niveles de talento"
                        className="flex flex-wrap gap-2 p-4 border-b border-line bg-elevated/40"
                      >
                        {[1, 4, 7, 10, 13, 16, 20].map(level => {
                          const hasData = talentStats[level] && talentStats[level].length > 0
                          if (!hasData) return null
                          const isActive = selectedTalentLevel === level
                          return (
                            <button
                              key={level}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              aria-controls="talent-table-panel"
                              onClick={() => setSelectedTalentLevel(level)}
                              className={`px-3 py-1.5 rounded-[var(--radius-ctl)] text-sm font-medium transition-colors ${
                                isActive
                                  ? 'bg-brand text-white'
                                  : 'bg-elevated text-ink-3 hover:text-ink'
                              }`}
                            >
                              Nivel {level}
                            </button>
                          )
                        })}
                      </div>

                      {/* Tabla de talentos del nivel seleccionado */}
                      {talentStats[selectedTalentLevel] && talentStats[selectedTalentLevel].length > 0 && (
                        <div id="talent-table-panel" role="tabpanel" className="overflow-x-auto">
                          <table className="w-full">
                            <caption className="sr-only">
                              Talentos más tomados en el nivel {selectedTalentLevel}: porcentaje de elección y de victorias
                            </caption>
                            <thead>
                              <tr className="bg-elevated/50 border-b border-line">
                                <th scope="col" className="text-left px-4 py-2 t-label">Talento</th>
                                <th scope="col" className="text-right px-4 py-2 t-label">Pick %</th>
                                <th scope="col" className="text-right px-4 py-2 t-label">Win %</th>
                                <th scope="col" className="text-right px-4 py-2 t-label">Partidas</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                              {talentStats[selectedTalentLevel].map((stat, idx) => (
                                <tr key={idx} className="hover:bg-elevated/50 transition-colors">
                                  <td className="px-4 py-2">
                                    <TalentDisplay
                                      talentName={stat.talent}
                                      size={28}
                                      showName={true}
                                    />
                                  </td>
                                  <td className="px-4 py-2 text-right text-sm text-ink-2 tabular-nums">
                                    {formatDecimal(stat.pickPct, 1)}%
                                  </td>
                                  <td className="px-4 py-2 text-right">
                                    <Badge variant={winRateBadgeVariant(stat.winPct / 100)}>
                                      {formatDecimal(stat.winPct, 1)}%
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-2 text-right text-sm text-ink-2 tabular-nums">
                                    {formatNumber(stat.games)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </section>
                )}
              </>
            )}

            {/* Bloques de humor */}
            {funnyHighlights && funnyHighlights.length > 0 && (
              <HeroFunnyBlocks blocks={funnyHighlights} />
            )}
          </div>
        </div>
      </Dialog>

      {/* Modal del jugador abierto desde la tabla */}
      {selectedPlayer && (
        <PlayerModal
          player={selectedPlayer}
          rows={rows}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </>
  )
}
