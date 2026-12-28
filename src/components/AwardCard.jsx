import { useState } from 'react'
import { formatAwardValue, getAwardColorClasses } from '../data/loadAwardsCSV'
import { Emote } from './Emote'
import { Icon } from './Icon'

/**
 * Tarjeta de un premio: cabecera con el nombre del ranking y la lista de entradas.
 *
 * Es compartida por la sección "Premios" (CSV curado) y por "Premios por Año"
 * (calculados desde el histórico). La comparación con años anteriores es opcional:
 * si no se pasa `comparison`, la tarjeta se ve exactamente igual que antes.
 *
 * @param {Object} props
 * @param {Object} props.table - Premio { name, valueLabel, entries, isTime, color, icon }
 * @param {number} props.index - Índice para el retardo escalonado de la animación
 * @param {Object} [props.comparison] - Comparación con años anteriores
 * @param {number} [props.year] - Año seleccionado (para las etiquetas)
 */
export function AwardCard({ table, index, comparison = null, year = null }) {
  const [isHovered, setIsHovered] = useState(false)
  // Años anteriores cuyo ranking completo se muestra desplegado
  const [expandedYears, setExpandedYears] = useState(() => new Set())
  const colors = getAwardColorClasses(table.color)

  // Retardo escalonado de la animación de entrada
  const animationDelay = `${index * 0.1}s`

  const history = comparison?.history || []
  const rankings = comparison?.rankings || {}

  const toggleYear = (yearKey) => {
    setExpandedYears((prev) => {
      const next = new Set(prev)
      if (next.has(yearKey)) next.delete(yearKey)
      else next.add(yearKey)
      return next
    })
  }

  return (
    <div
      className={`
        relative overflow-hidden rounded-xl border backdrop-blur-sm
        bg-gradient-to-br ${colors.bg} ${colors.border}
        transition-all duration-500 ease-out
        hover:shadow-2xl
        animate-card-enter
      `}
      style={{ animationDelay }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Resplandor animado de fondo */}
      <div className={`absolute inset-0 opacity-0 transition-opacity duration-500 ${isHovered ? 'opacity-100' : ''}`}>
        <div className={`absolute -top-20 -right-20 w-40 h-40 bg-gradient-radial ${colors.accent} opacity-10 blur-3xl`} />
        <div className={`absolute -bottom-20 -left-20 w-40 h-40 bg-gradient-radial ${colors.accent} opacity-10 blur-3xl`} />
      </div>

      {/* Cabecera */}
      <div className="relative p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <span className="shrink-0">
            <Emote emoji={table.icon} size="md" />
          </span>
          <div className="flex-1 min-w-0">
            <h3 className={`font-bold text-lg ${colors.accent} truncate tracking-wide`}>{table.name}</h3>
            <p className="text-xs text-ink-4 mt-0.5">{table.valueLabel}</p>
          </div>
          <div className={`px-2 py-1 rounded-md text-xs font-mono ${colors.badge}`}>TOP {table.entries.length}</div>
        </div>
      </div>

      {/* Contenido de la tabla */}
      <div className="relative p-3">
        <div className="space-y-1">
          {table.entries.map((entry, i) => {
            const isFirst = i === 0
            const value = entry[table.valueColumn]
            const display = entry.displayValue ?? formatAwardValue(value, table.isTime)
            const gameTime = entry.gameTime ?? entry.GameTime ?? ''
            const won = entry.winner === true || entry.Winner === 'Yes'
            const lost = entry.winner === false || entry.Winner === 'No'
            // El % sólo se anexa cuando el valor principal NO es ya un porcentaje
            const deadPctLabel = display.endsWith('%')
              ? null
              : entry.deadPctLabel ?? (entry.DeadPct ? `${entry.DeadPct}%` : null)
            const comparisonEntry = comparison?.entries?.[i]

            return (
              <div
                key={i}
                className={`
                  relative flex items-center gap-3 p-2 rounded-lg
                  transition-all duration-300
                  ${isFirst ? `bg-gradient-to-r ${colors.bg} border ${colors.border} shadow-lg` : 'hover:bg-white/5'}
                `}
              >
                {/* Posición */}
                <div
                  className={`
                    w-7 h-7 flex items-center justify-center rounded-md font-bold text-sm
                    ${
                      isFirst
                        ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-black shadow-lg shadow-amber-500/30'
                        : i === 1
                          ? 'bg-slate-400/20 text-slate-300'
                          : i === 2
                            ? 'bg-amber-900/30 text-amber-600'
                            : 'bg-slate-700/30 text-slate-500'
                    }
                  `}
                >
                  {i + 1}
                </div>

                {/* Jugador y héroe */}
                <div className="flex-1 min-w-0">
                  <div className={`font-semibold truncate ${isFirst ? 'text-white' : 'text-slate-200'}`}>
                    {entry.PlayerName || entry.playerName || '-'}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-ink-4">
                    <span className="truncate">{entry.HeroName || entry.heroName || '-'}</span>
                    {won && <span className="text-positive font-medium">Victoria</span>}
                    {lost && <span className="text-negative/70 font-medium">Derrota</span>}
                    {comparisonEntry?.isRecord === true && (
                      <span
                        title={`Supera la mejor marca de ${comparison.previousYears.join(', ')}`}
                        className="shrink-0 px-1 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide bg-amber-400/20 text-amber-300 border border-amber-400/40"
                      >
                        Récord
                      </span>
                    )}
                  </div>
                  {comparisonEntry && (
                    <div
                      className="text-[11px] text-ink-4 font-mono truncate"
                      title={
                        comparisonEntry.playerPrevious
                          ? `Su mejor marca anterior: ${comparisonEntry.playerPrevious.displayValue} (${comparisonEntry.playerPrevious.year})`
                          : undefined
                      }
                    >
                      {comparisonEntry.positionPrevious ? (
                        <>
                          {comparisonEntry.positionPreviousYear} #{i + 1} ·{' '}
                          {comparisonEntry.positionPrevious.playerName}
                          {comparisonEntry.positionPrevious.heroName
                            ? ` / ${comparisonEntry.positionPrevious.heroName}`
                            : ''}{' '}
                          {comparisonEntry.positionPrevious.displayValue}
                        </>
                      ) : comparisonEntry.playerPrevious ? (
                        <>
                          Antes: {comparisonEntry.playerPrevious.displayValue} ({comparisonEntry.playerPrevious.year})
                        </>
                      ) : (
                        'Sin marca previa'
                      )}
                    </div>
                  )}
                </div>

                {/* Valor */}
                <div className="text-right shrink-0">
                  <div className={`font-mono font-bold text-sm ${isFirst ? colors.accent : 'text-slate-300'}`}>
                    {display}
                  </div>
                  <div className="text-xs text-ink-4 font-mono">
                    {gameTime}
                    {deadPctLabel ? ` · ${deadPctLabel}` : ''}
                  </div>
                </div>

                {/* Brillo del primer puesto */}
                {isFirst && (
                  <div className="absolute inset-0 rounded-lg animate-pulse-subtle opacity-50 pointer-events-none">
                    <div className={`absolute inset-0 rounded-lg border-2 ${colors.border}`} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Comparación con años anteriores */}
      {comparison && history.length > 0 && (
        <div className="relative px-4 pb-3 pt-2 border-t border-white/10">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-wide text-ink-4 font-semibold">
              Años anteriores
            </span>
            {comparison.previousBest && (
              <span className="text-[11px] text-ink-4 font-mono truncate">
                Mejor previo: {comparison.previousBest.displayValue} ({comparison.previousBest.year})
              </span>
            )}
          </div>
          <ul className="mt-1.5 space-y-1">
            {history.map((item) => {
              const expanded = expandedYears.has(item.year)
              const fullRanking = rankings[item.year] || []

              return (
                <li key={item.year}>
                  <button
                    type="button"
                    onClick={() => toggleYear(item.year)}
                    aria-expanded={expanded}
                    aria-label={`${expanded ? 'Ocultar' : 'Ver'} el ranking completo de ${item.year}`}
                    className="w-full flex items-center gap-2 text-[11px] text-ink-3 font-mono text-left hover:text-ink-2 transition-colors"
                  >
                    <Icon
                      name={expanded ? 'chevronDown' : 'chevronRight'}
                      size={12}
                      className="shrink-0 text-ink-4"
                    />
                    <span className="w-9 shrink-0 text-ink-4">{item.year}</span>
                    <span className="truncate text-ink-2">{item.playerName}</span>
                    <span className="truncate text-ink-4">/ {item.heroName}</span>
                    <span className="ml-auto shrink-0 tabular-nums">{item.displayValue}</span>
                  </button>

                  {expanded && fullRanking.length > 0 && (
                    <ul className="mt-1 ml-3 space-y-0.5 border-l border-white/10 pl-2">
                      {fullRanking.map((ranked, rankIndex) => (
                        <li
                          key={`${item.year}-${rankIndex}`}
                          className="flex items-center gap-2 text-[11px] text-ink-4 font-mono"
                        >
                          <span className="w-3 shrink-0 text-right text-ink-4">{rankIndex + 1}</span>
                          <span className="truncate text-ink-3">{ranked.playerName}</span>
                          <span className="truncate">/ {ranked.heroName}</span>
                          <span className="ml-auto shrink-0 tabular-nums">{ranked.displayValue}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Dato extra de los globos */}
      {(table.name === 'Top Globitos' || table.id === 'top-globitos') &&
        (table.entries[0]?.GperMin || table.entries[0]?.gperMin) && (
          <div className="px-4 pb-3 text-xs text-ink-4">
            Top rate: {table.entries[0].GperMin ?? table.entries[0].gperMin} globos/min
          </div>
        )}
    </div>
  )
}
