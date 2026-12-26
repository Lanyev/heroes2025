import { useMemo, useState } from 'react'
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
import { TalentDisplay, MapPerformanceTable, winRateTone, winRateBadgeVariant, WIN_RATE_POSITIVE } from './HeroModal'
import { formatNumber, formatPercent, formatCompact, formatDecimal, formatDuration } from '../utils/format'
import { getTalentStatsByHero } from '../data/heroTalentStats'

/**
 * Formatea el nombre de un talento: quita el prefijo del héroe y separa palabras
 * @param {string} talentName - Nombre del talento (p. ej. "AnduinLightbomb")
 * @param {string} heroName - Nombre del héroe que se elimina al inicio
 * @returns {string} - Nombre legible (p. ej. "Lightbomb")
 */
function formatTalentName(talentName, heroName) {
  if (!talentName) return ''

  let formatted = talentName

  // Se elimina el nombre del héroe si está al principio
  if (heroName && formatted.toLowerCase().startsWith(heroName.toLowerCase())) {
    formatted = formatted.substring(heroName.length)
  }

  // Se separan las mayúsculas (camelCase -> texto legible)
  formatted = formatted.replace(/([a-z])([A-Z])/g, '$1 $2')

  // Primera letra en mayúscula
  if (formatted.length > 0) {
    formatted = formatted.charAt(0).toUpperCase() + formatted.slice(1)
  }

  return formatted
}

/**
 * Colores (tokens) de las tarjetas de récords según el tipo de métrica
 * @param {string} recordType - Tipo de récord (p. ej. 'maxHeroDamage', 'maxDeaths')
 * @returns {Object} - Clases de fondo y borde
 */
function getRecordCardColors(recordType) {
  // Verde: métricas positivas (daño, curación, kills, asistencias, globos…)
  if (recordType.includes('HeroDamage') || recordType.includes('TotalDamage') ||
      recordType.includes('SiegeDamage') || recordType.includes('Healing') ||
      recordType.includes('Kills') || recordType.includes('Assists') ||
      recordType.includes('MercCampCaptures') || recordType.includes('RegenGlobes')) {
    return {
      card: 'bg-positive/10 border-positive/30',
      accent: 'border-positive/30'
    }
  }

  // Neutro: daño recibido (puede ser bueno o malo)
  if (recordType.includes('DamageTaken')) {
    return {
      card: 'bg-elevated/60 border-line-strong',
      accent: 'border-line-strong'
    }
  }

  // Rojo: muertes
  if (recordType.includes('Deaths')) {
    return {
      card: 'bg-negative/10 border-negative/30',
      accent: 'border-negative/30'
    }
  }

  // Destacado (récord principal)
  return {
    card: 'bg-brand/10 border-brand/30',
    accent: 'border-brand/30'
  }
}

/**
 * Modal de detalle de jugador
 * Muestra analítica profunda de un jugador seleccionado
 */
export function PlayerModal({ player, rows, onClose }) {
  // Estado de orden de la tabla de héroes
  const [heroSort, setHeroSort] = useState({ column: 'matches', direction: 'desc' })

  const name = player?.name
  const heroName = player?.heroName

  // Talentos más tomados por nivel para este jugador con el héroe seleccionado
  const mostPickedTalents = useMemo(() => {
    if (!heroName || !rows || !name) return null
    try {
      // Se filtran las filas de este jugador con este héroe
      const playerHeroRows = rows.filter(r => r.playerName === name && r.heroName === heroName)
      if (playerHeroRows.length === 0) return null

      // Estadísticas de talento por nivel
      const talentStats = getTalentStatsByHero(playerHeroRows, heroName)
      if (!talentStats || Object.keys(talentStats).length === 0) return null

      // Talento más tomado de cada nivel
      const mostPicked = {}
      const levels = [1, 4, 7, 10, 13, 16, 20]

      for (const level of levels) {
        if (talentStats[level] && talentStats[level].length > 0) {
          mostPicked[level] = {
            talent: talentStats[level][0].talent,
            pickPct: talentStats[level][0].pickPct,
            winPct: talentStats[level][0].winPct,
            games: talentStats[level][0].games
          }
        }
      }

      return Object.keys(mostPicked).length > 0 ? mostPicked : null
    } catch {
      return null
    }
  }, [rows, name, heroName])

  // Récords personales del jugador, ordenados por importancia
  const bestRecords = useMemo(() => {
    if (!player?.matches || player.matches.length === 0) return null

    let maxKills = 0, maxAssists = 0, maxHeroDamage = 0, maxTotalDamage = 0, maxDeaths = 0, maxHealing = 0
    let maxDamageTaken = 0, maxSiegeDamage = 0, maxSelfHealing = 0, maxMercCampCaptures = 0, maxRegenGlobes = 0
    let maxKillsMatch = null, maxAssistsMatch = null, maxHeroDamageMatch = null, maxTotalDamageMatch = null
    let maxDeathsMatch = null, maxHealingMatch = null, maxDamageTakenMatch = null, maxSiegeDamageMatch = null
    let maxSelfHealingMatch = null, maxMercCampCapturesMatch = null, maxRegenGlobesMatch = null

    for (const match of player.matches) {
      if (match.kills > maxKills) {
        maxKills = match.kills
        maxKillsMatch = match
      }
      if (match.assists > maxAssists) {
        maxAssists = match.assists
        maxAssistsMatch = match
      }
      if (match.heroDamage > maxHeroDamage) {
        maxHeroDamage = match.heroDamage
        maxHeroDamageMatch = match
      }
      if (match.totalDamage > maxTotalDamage) {
        maxTotalDamage = match.totalDamage
        maxTotalDamageMatch = match
      }
      if (match.deaths > maxDeaths) {
        maxDeaths = match.deaths
        maxDeathsMatch = match
      }
      if (match.healingShielding > maxHealing) {
        maxHealing = match.healingShielding
        maxHealingMatch = match
      }
      if ((match.damageTaken || 0) > maxDamageTaken) {
        maxDamageTaken = match.damageTaken || 0
        maxDamageTakenMatch = match
      }
      if ((match.siegeDamage || 0) > maxSiegeDamage) {
        maxSiegeDamage = match.siegeDamage || 0
        maxSiegeDamageMatch = match
      }
      if ((match.selfHealing || 0) > maxSelfHealing) {
        maxSelfHealing = match.selfHealing || 0
        maxSelfHealingMatch = match
      }
      if ((match.mercCampCaptures || 0) > maxMercCampCaptures) {
        maxMercCampCaptures = match.mercCampCaptures || 0
        maxMercCampCapturesMatch = match
      }
      if ((match.regenGlobes || 0) > maxRegenGlobes) {
        maxRegenGlobes = match.regenGlobes || 0
        maxRegenGlobesMatch = match
      }
    }

    const records = [
      { type: 'maxHeroDamage', value: maxHeroDamage, match: maxHeroDamageMatch, label: 'Daño máximo con héroe', priority: 1 },
      { type: 'maxTotalDamage', value: maxTotalDamage, match: maxTotalDamageMatch, label: 'Daño total máximo', priority: 2 },
      { type: 'maxSiegeDamage', value: maxSiegeDamage, match: maxSiegeDamageMatch, label: 'Daño a estructuras máximo', priority: 3 },
      { type: 'maxKills', value: maxKills, match: maxKillsMatch, label: 'Kills en una partida', priority: 4 },
      { type: 'maxHealing', value: maxHealing, match: maxHealingMatch, label: 'Curación máxima', priority: 5 },
      { type: 'maxSelfHealing', value: maxSelfHealing, match: maxSelfHealingMatch, label: 'Auto-curación máxima', priority: 6 },
      { type: 'maxDamageTaken', value: maxDamageTaken, match: maxDamageTakenMatch, label: 'Daño recibido máximo', priority: 7 },
      { type: 'maxAssists', value: maxAssists, match: maxAssistsMatch, label: 'Asistencias en una partida', priority: 8 },
      { type: 'maxMercCampCaptures', value: maxMercCampCaptures, match: maxMercCampCapturesMatch, label: 'Capturas de mercenarios', priority: 9 },
      { type: 'maxRegenGlobes', value: maxRegenGlobes, match: maxRegenGlobesMatch, label: 'Globos de regeneración', priority: 10 },
      { type: 'maxDeaths', value: maxDeaths, match: maxDeathsMatch, label: 'Muertes en una partida', priority: 11 }
    ].filter(r => r.value > 0).sort((a, b) => a.priority - b.priority)

    return records
  }, [player])

  if (!player) return null

  const { kpis, heroes, maps, trend } = player

  // Rol del héroe seleccionado (define el KPI de curación o daño recibido)
  const primaryRole = heroName ? heroes.find(h => h.name === heroName)?.role : null
  const isSupport = primaryRole === 'Support' || primaryRole === 'Healer'

  // Héroes ordenados por la columna activa
  const sortedHeroes = [...(heroes || [])]
    .sort((a, b) => {
      if (heroSort.column === 'matches') {
        return heroSort.direction === 'desc' ? b.matches - a.matches : a.matches - b.matches
      }
      return heroSort.direction === 'desc' ? b.winRate - a.winRate : a.winRate - b.winRate
    })
    .slice(0, 10)

  const toggleHeroSort = (column) => {
    setHeroSort(prev => ({
      column,
      direction: prev.column === column && prev.direction === 'desc' ? 'asc' : 'desc'
    }))
  }

  const sortIcon = (column) => {
    if (heroSort.column !== column) return null
    return heroSort.direction === 'desc' ? 'arrowDown' : 'arrowUp'
  }

  return (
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
            <div className="shrink-0 hidden sm:block">
              <PlayerAvatar name={name} size={80} />
            </div>
            <div className="shrink-0 sm:hidden">
              <PlayerAvatar name={name} size={60} />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-xl sm:text-2xl font-bold text-ink truncate">{name}</h2>
              {heroName && (
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <HeroAvatar
                    name={heroName}
                    role={heroes.find(h => h.name === heroName)?.role || 'Unknown'}
                    size="sm"
                    showBorder={true}
                  />
                  <span className="text-sm text-ink-3 truncate">{heroName}</span>
                  <Badge variant="info" size="sm" className="shrink-0">
                    {heroes.find(h => h.name === heroName)?.role || 'Unknown'}
                  </Badge>
                </div>
              )}
              <div className="flex items-center gap-3 mt-1 flex-wrap">
                <span className="t-meta whitespace-nowrap">
                  Partidas: <span className="text-ink-2 tabular-nums">{formatNumber(kpis.matches)}</span>
                </span>
                <span className="t-meta whitespace-nowrap">
                  Récord: <span className="text-ink-2 tabular-nums">{kpis.wins}W - {kpis.losses}L</span>
                </span>
              </div>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
            <Stat
              label="Ratio de victorias"
              value={formatPercent(kpis.winRate)}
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
              label={isSupport ? 'Avg Healing' : 'Daño recibido medio'}
              value={formatCompact(isSupport ? kpis.avgHealingShielding : kpis.avgDamageTaken)}
              hint="Por partida"
              icon={isSupport ? 'heart' : 'shield'}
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
                Output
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
                Survivability
              </h3>
              <dl className="divide-y divide-line">
                <div className="flex items-center justify-between py-2">
                  <dt className="text-sm text-ink-3">Daño recibido medio</dt>
                  <dd className="text-sm font-semibold text-ink tabular-nums">{formatCompact(kpis.avgDamageTaken)}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-sm text-ink-3">Tiempo muerto medio</dt>
                  <dd className="text-sm font-semibold text-ink tabular-nums">{formatDuration(kpis.avgSpentDeadSeconds)}</dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Talentos más pickeados por nivel (sólo al filtrar por héroe) */}
          {heroName && mostPickedTalents && (
            <section>
              <h3 className="text-base font-semibold text-ink mb-3 flex items-center gap-2">
                <Icon name="hero" size={16} />
                Talentos Más Pickeados
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
                {[1, 4, 7, 10, 13, 16, 20].map(level => {
                  const talentData = mostPickedTalents[level]
                  if (!talentData) return null

                  return (
                    <div key={level} className="surface p-3 transition-colors hover:border-line-strong">
                      <div className="flex flex-col items-center gap-2">
                        <div className="bg-brand/15 text-brand-soft rounded px-2 py-0.5">
                          <span className="text-xs font-semibold">L{level}</span>
                        </div>
                        <TalentDisplay
                          talentName={talentData.talent}
                          size={32}
                          showName={false}
                          className="justify-center"
                        />
                        <div className="text-center w-full min-h-[3rem] flex flex-col justify-center">
                          <div className="text-xs font-medium text-ink leading-tight break-words" title={talentData.talent}>
                            {formatTalentName(talentData.talent, heroName)}
                          </div>
                          <div className="flex items-center justify-center gap-1.5 mt-1.5">
                            <span className="text-xs text-ink-3 tabular-nums">{formatDecimal(talentData.pickPct, 0)}%</span>
                            <Badge
                              variant={winRateBadgeVariant(talentData.winPct / 100)}
                              size="sm"
                              className="px-1 py-0"
                            >
                              {formatDecimal(talentData.winPct, 0)}%
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Mejores registros personales */}
          {bestRecords && bestRecords.length > 0 && (
            <section>
              <h3 className="text-base font-semibold text-ink mb-3 flex items-center gap-2">
                <Icon name="award" size={16} />
                Mejores Registros Personales
              </h3>
              <div className="space-y-4">
                {/* Récord destacado */}
                {bestRecords[0] && (() => {
                  const colors = getRecordCardColors(bestRecords[0].type)
                  return (
                    <div className={`rounded-[var(--radius-card)] border p-5 ${colors.card}`}>
                      <div className="flex items-start gap-3">
                        {bestRecords[0].match?.heroName && (
                          <HeroAvatar
                            name={bestRecords[0].match.heroName}
                            role={bestRecords[0].match.heroRole}
                            size="md"
                            showBorder={true}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-3xl sm:text-4xl font-bold text-ink tabular-nums mb-1">
                            {bestRecords[0].type.includes('Damage') || bestRecords[0].type.includes('Healing') || bestRecords[0].type.includes('Siege')
                              ? formatCompact(bestRecords[0].value)
                              : formatNumber(bestRecords[0].value)}
                          </p>
                          <p className="text-sm font-medium text-ink-2">{bestRecords[0].label}</p>
                        </div>
                      </div>
                      {bestRecords[0].match && (
                        <div className={`text-xs text-ink-3 space-y-0.5 pt-3 mt-3 border-t ${colors.accent}`}>
                          <p>Con {bestRecords[0].match.heroName} en {bestRecords[0].match.map}</p>
                          {bestRecords[0].match.replayName && (
                            <p className="text-ink-4">{bestRecords[0].match.replayName}</p>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })()}

                {/* Récords secundarios */}
                {bestRecords.slice(1).length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {bestRecords.slice(1).map((record, idx) => {
                      const colors = getRecordCardColors(record.type)
                      return (
                        <div key={idx} className={`rounded-[var(--radius-card)] border p-4 ${colors.card}`}>
                          <div className="flex items-start gap-2">
                            {record.match?.heroName && (
                              <HeroAvatar
                                name={record.match.heroName}
                                role={record.match.heroRole}
                                size="sm"
                                showBorder={true}
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-xl font-bold text-ink tabular-nums mb-1">
                                {record.type.includes('Damage') || record.type.includes('Healing') || record.type.includes('Siege')
                                  ? formatCompact(record.value)
                                  : formatNumber(record.value)}
                              </p>
                              <p className="text-xs text-ink-3 leading-tight">{record.label}</p>
                            </div>
                          </div>
                          {record.match && (
                            <div className={`text-xs text-ink-4 space-y-0.5 pt-2 mt-2 border-t ${colors.accent}`}>
                              <p className="truncate">Con {record.match.heroName} en {record.match.map}</p>
                              {record.match.replayName && (
                                <p className="truncate">{record.match.replayName}</p>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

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
                          if (name === 'Win Rate') return [formatPercent(value), name]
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
                        name="Win Rate"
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

          {/* Rendimiento por héroe (sólo si no se está filtrando por un héroe) */}
          {heroes && heroes.length > 0 && !heroName && (
            <section>
              <h3 className="text-base font-semibold text-ink mb-3 flex items-center gap-2">
                <Icon name="hero" size={16} />
                Rendimiento por Héroe
              </h3>
              <div className="surface overflow-hidden">
                <table className="w-full">
                  <caption className="sr-only">Rendimiento por héroe: partidas jugadas y porcentaje de victorias</caption>
                  <thead>
                    <tr className="bg-elevated/50 border-b border-line">
                      <th scope="col" className="text-left px-4 py-2 t-label">Héroe</th>
                      <th
                        scope="col"
                        aria-sort={heroSort.column === 'matches' ? (heroSort.direction === 'desc' ? 'descending' : 'ascending') : 'none'}
                        className="text-right px-4 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => toggleHeroSort('matches')}
                          className="inline-flex items-center justify-end gap-1 t-label hover:text-ink transition-colors"
                        >
                          Partidas
                          {sortIcon('matches') && <Icon name={sortIcon('matches')} size={14} />}
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={heroSort.column === 'winRate' ? (heroSort.direction === 'desc' ? 'descending' : 'ascending') : 'none'}
                        className="text-right px-4 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => toggleHeroSort('winRate')}
                          className="inline-flex items-center justify-end gap-1 t-label hover:text-ink transition-colors"
                        >
                          Win Rate
                          {sortIcon('winRate') && <Icon name={sortIcon('winRate')} size={14} />}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {sortedHeroes.map((heroRow) => (
                      <tr key={heroRow.name} className="hover:bg-elevated/50 transition-colors">
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-2">
                            <HeroAvatar
                              name={heroRow.name}
                              role={heroRow.role}
                              size="sm"
                              showBorder={true}
                            />
                            <span className="text-sm text-ink">{heroRow.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2 text-right text-sm text-ink-2 tabular-nums">{heroRow.matches}</td>
                        <td className="px-4 py-2 text-right">
                          <Badge variant={winRateBadgeVariant(heroRow.winRate)}>
                            {formatPercent(heroRow.winRate)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
        </div>
      </div>
    </Dialog>
  )
}
