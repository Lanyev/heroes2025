import { useMemo, useState, useCallback } from 'react'
import { EmptyState } from '../components/EmptyState'
import { HeroAvatar } from '../components/HeroAvatar'
import { HeroModal } from '../components/HeroModal'
import { Badge } from '../components/Badge'
import { SectionShell } from '../app/layout/SectionShell'
import { Select } from '../components/Select'
import { Icon } from '../components/Icon'
import { getHeroStatsTable, getHeroDetails, HERO_TABLE_COLUMNS } from '../data/heroMetrics'
import { formatPercent, formatNumber } from '../utils/format'

/**
 * Página de héroes: rejilla de tarjetas con filtro por rol, búsqueda y orden por métrica.
 * Al pulsar una tarjeta se abre la ficha detallada del héroe.
 *
 * @param {Object} props
 * @param {Array} props.rows - Filas del dataset ya filtradas
 * @param {string} [props.searchQuery] - Búsqueda global del encabezado de la app
 */
export function Heroes({ rows, searchQuery = '', onClearSearch }) {
  const [searchText, setSearchText] = useState('')
  const [selectedHero, setSelectedHero] = useState(null)
  const [roleFilter, setRoleFilter] = useState('all')
  const [sortKey, setSortKey] = useState('matches')
  const [sortDirection, setSortDirection] = useState('desc')

  const globalQuery = (searchQuery || '').trim()
  const localQuery = searchText.trim()

  // Tabla de métricas por héroe
  const heroTable = useMemo(() => {
    return getHeroStatsTable(rows, { lowSampleThreshold: 20 })
  }, [rows])

  // Roles disponibles
  const roles = useMemo(() => {
    const uniqueRoles = new Set(heroTable.map((h) => h.role))
    return Array.from(uniqueRoles).sort()
  }, [heroTable])

  // Filtros (rol + búsqueda local + búsqueda global) y orden por métrica
  const filteredHeroes = useMemo(() => {
    let filtered = heroTable

    if (roleFilter !== 'all') {
      filtered = filtered.filter((h) => h.role === roleFilter)
    }

    if (localQuery) {
      const local = localQuery.toLowerCase()
      filtered = filtered.filter((h) => h.name.toLowerCase().includes(local))
    }

    if (globalQuery) {
      const global = globalQuery.toLowerCase()
      filtered = filtered.filter((h) => h.name.toLowerCase().includes(global))
    }

    const columnDef = HERO_TABLE_COLUMNS.find((col) => col.key === sortKey)
    const isNumericType =
      columnDef && ['number', 'decimal', 'percent', 'compact', 'duration'].includes(columnDef?.type)

    return [...filtered].sort((a, b) => {
      const aVal = a[sortKey]
      const bVal = b[sortKey]

      // Los valores sin dato van siempre al final
      const aIsNull = aVal === null || aVal === undefined || aVal === ''
      const bIsNull = bVal === null || bVal === undefined || bVal === ''

      if (aIsNull && bIsNull) return 0
      if (aIsNull) return 1
      if (bIsNull) return -1

      if (!isNumericType && typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
      }

      const aNum = typeof aVal === 'number' ? aVal : parseFloat(aVal)
      const bNum = typeof bVal === 'number' ? bVal : parseFloat(bVal)

      if (isNaN(aNum) && isNaN(bNum)) return 0
      if (isNaN(aNum)) return 1
      if (isNaN(bNum)) return -1

      const diff = aNum - bNum
      return sortDirection === 'asc' ? diff : -diff
    })
  }, [heroTable, roleFilter, localQuery, globalQuery, sortKey, sortDirection])

  // Abrir la ficha del héroe
  const handleHeroClick = useCallback(
    (heroName) => {
      const details = getHeroDetails(rows, heroName)
      setSelectedHero(details)
    },
    [rows]
  )

  // Opciones del selector de orden
  const sortOptions = useMemo(() => {
    return HERO_TABLE_COLUMNS.filter((col) => col.sortable).map((col) => ({
      value: col.key,
      label: col.label
    }))
  }, [])

  // Quitar todos los filtros aplicados
  const resetFilters = useCallback(() => {
    setRoleFilter('all')
    setSearchText('')
  }, [])

  if (rows.length === 0) {
    return (
      <EmptyState
        title="Sin datos de héroes"
        description="No hay partidas en el histórico para calcular estadísticas de héroes."
        icon="hero"
      />
    )
  }

  const chipClass = (active) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
      active
        ? 'bg-brand/18 border-brand/50 text-ink'
        : 'bg-bg-2 border-line text-ink-3 hover:text-ink hover:border-line-strong'
    }`

  return (
    <div className="relative z-10">
      <SectionShell>
        <div className="surface p-3 sm:p-4">
          <p className="text-[13px] text-ink-3">
            Selecciona un héroe para abrir su ficha detallada con métricas, mapas y jugadores.
          </p>

          {/* Filtros por rol */}
          <div className="mt-4">
            <span className="t-label" id="heroes-rol-label">
              Filtrar por rol
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-labelledby="heroes-rol-label">
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                aria-pressed={roleFilter === 'all'}
                className={chipClass(roleFilter === 'all')}
              >
                Todos
              </button>
              {roles.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRoleFilter(role)}
                  aria-pressed={roleFilter === role}
                  className={chipClass(roleFilter === role)}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          {/* Búsqueda y orden */}
          <div className="mt-4 flex flex-col lg:flex-row lg:items-end gap-3 lg:justify-between">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="heroes-search" className="t-label">
                Buscar héroe
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-4">
                  <Icon name="search" size={16} />
                </span>
                <input
                  id="heroes-search"
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Buscar héroe…"
                  className="w-full sm:w-64 bg-bg-2 border border-line rounded-[var(--radius-ctl)] pl-9 pr-9 py-2 text-[13px] text-ink placeholder:text-ink-4 hover:border-line-strong focus:border-brand/60 transition-colors"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={() => setSearchText('')}
                    aria-label="Limpiar la búsqueda local de héroes"
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-4 hover:text-ink transition-colors"
                  >
                    <Icon name="close" size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <Select
                label="Ordenar por"
                inline
                value={sortKey}
                onChange={setSortKey}
                options={sortOptions}
                className="min-w-[160px]"
              />
              <button
                type="button"
                onClick={() => setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                aria-label={
                  sortDirection === 'desc'
                    ? 'Cambiar a orden ascendente'
                    : 'Cambiar a orden descendente'
                }
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-ctl)] border border-line bg-bg-2 px-3 py-2 text-[13px] font-medium text-ink-2 hover:border-line-strong hover:text-ink transition-colors"
              >
                <Icon name={sortDirection === 'desc' ? 'arrowDown' : 'arrowUp'} size={15} />
                {sortDirection === 'desc' ? 'Descendente' : 'Ascendente'}
              </button>
            </div>
          </div>

          {/* Filtros activos */}
          {(globalQuery || searchText) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="t-label">Filtros activos</span>
              {globalQuery && (
                <button
                  type="button"
                  onClick={() => onClearSearch?.()}
                  aria-label={`Quitar la búsqueda global ${globalQuery}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/10 px-2.5 py-1 text-[13px] text-brand-soft hover:text-ink transition-colors"
                >
                  <Icon name="search" size={13} />
                  Búsqueda global: {globalQuery}
                  <Icon name="close" size={12} />
                </button>
              )}
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  aria-label={`Quitar el filtro de búsqueda local ${searchText}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-elevated px-2.5 py-1 text-[13px] text-ink-2 hover:text-ink transition-colors"
                >
                  Búsqueda local: {searchText}
                  <Icon name="close" size={13} />
                </button>
              )}
            </div>
          )}

          {/* Rejilla de héroes */}
          {filteredHeroes.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Sin héroes"
                description="No se encontraron héroes con los filtros seleccionados."
                icon="search"
                onReset={resetFilters}
              />
            </div>
          ) : (
            <ul className="mt-4 grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]">
              {filteredHeroes.map((hero) => (
                <li key={hero.name} className="flex">
                  <button
                    type="button"
                    onClick={() => handleHeroClick(hero.name)}
                    aria-label={`Ver estadísticas de ${hero.name}`}
                    className="group flex w-full flex-col items-center gap-2.5 rounded-[var(--radius-card)] border border-line bg-surface p-3 text-center transition-colors hover:border-brand/50 hover:shadow-[var(--shadow-pop)]"
                  >
                    <HeroAvatar name={hero.name} role={hero.role} size={64} showBorder={true} />

                    <div className="w-full min-w-0">
                      <h3 className="truncate text-sm font-semibold text-ink transition-colors group-hover:text-brand-soft">
                        {hero.name}
                      </h3>
                      <div className="mt-1.5 flex justify-center">
                        <Badge variant="info">{hero.role}</Badge>
                      </div>
                    </div>

                    <div className="grid w-full grid-cols-2 gap-2 border-t border-line pt-2.5">
                      <div className="text-left">
                        <span className="block text-xs text-ink-4">Partidas</span>
                        <span className="block text-[13px] font-semibold text-ink tabular-nums">
                          {formatNumber(hero.matches)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-xs text-ink-4">Win rate</span>
                        <span
                          className={`block text-[13px] font-semibold tabular-nums ${
                            hero.winRate >= 0.55
                              ? 'text-positive'
                              : hero.winRate <= 0.45
                                ? 'text-negative'
                                : 'text-ink'
                          }`}
                        >
                          {formatPercent(hero.winRate)}
                        </span>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Contador de tarjetas visibles */}
          <p className="mt-4 text-[13px] text-ink-3" aria-live="polite">
            {formatNumber(heroTable.length)} héroes · mostrando {formatNumber(filteredHeroes.length)}
          </p>
        </div>
      </SectionShell>

      {/* Ficha del héroe */}
      {selectedHero && (
        <HeroModal hero={selectedHero} rows={rows} onClose={() => setSelectedHero(null)} />
      )}
    </div>
  )
}
