import { Select, Toggle } from '../../components/Select'
import { Icon } from '../../components/Icon'

/**
 * Barra de filtros global.
 * Antes arrancaba compactada (botón "Expandir" y un "+" sin etiqueta en móvil);
 * ahora los filtros están siempre visibles en una fila con scroll horizontal,
 * y los filtros activos se resumen en chips debajo.
 *
 * @param {Object} props
 * @param {Object} props.filters
 * @param {Object} props.filterOptions
 * @param {Object} props.meta
 * @param {Function} props.updateFilter
 * @param {Function} props.resetFilters
 */
export function FilterBar({ filters, filterOptions, meta, updateFilter, resetFilters }) {
  if (!filters || !filterOptions) return null

  const getAvailableYears = () => {
    if (!meta?.dateMin || !meta?.dateMax) return []
    const minYear = meta.dateMin.getFullYear()
    const maxYear = meta.dateMax.getFullYear()
    const years = []
    for (let year = minYear; year <= maxYear; year++) {
      years.push(year)
    }
    return years.sort((a, b) => b - a)
  }

  const availableYears = getAvailableYears()

  const getSelectedYear = () => {
    if (!filters.dateMin || !filters.dateMax || !meta?.dateMin || !meta?.dateMax) return null
    const minYear = filters.dateMin.getFullYear()
    const maxYear = filters.dateMax.getFullYear()

    const minDate = new Date(minYear, 0, 1)
    const maxDate = new Date(maxYear, 11, 31, 23, 59, 59, 999)
    if (
      filters.dateMin.getTime() === minDate.getTime() &&
      filters.dateMax.getTime() === maxDate.getTime() &&
      minYear === maxYear
    ) {
      return minYear
    }

    if (
      filters.dateMin.getTime() === meta.dateMin.getTime() &&
      filters.dateMax.getTime() === meta.dateMax.getTime()
    ) {
      return 'all'
    }

    return null
  }

  const selectedYear = getSelectedYear()

  const handleYearSelect = (year) => {
    if (year === 'all') {
      updateFilter('dateMin', meta.dateMin)
      updateFilter('dateMax', meta.dateMax)
    } else {
      const yearStart = new Date(year, 0, 1)
      const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999)
      updateFilter('dateMin', yearStart)
      updateFilter('dateMax', yearEnd)
    }
  }

  const getActiveFilters = () => {
    const active = []
    if (selectedYear && selectedYear !== 'all') {
      active.push({ type: 'year', value: selectedYear, label: `Año ${selectedYear}` })
    }
    if (filters.map !== 'all') active.push({ type: 'map', value: filters.map, label: `Mapa: ${filters.map}` })
    if (filters.role !== 'all') active.push({ type: 'role', value: filters.role, label: `Rol: ${filters.role}` })
    if (filters.player !== 'all') active.push({ type: 'player', value: filters.player, label: `Jugador: ${filters.player}` })
    if (filters.winner !== 'all') {
      const winnerLabel = filters.winner === 'wins' ? 'Victorias' : 'Derrotas'
      active.push({ type: 'winner', value: filters.winner, label: `Resultado: ${winnerLabel}` })
    }
    if (filters.onlyListedPlayers) active.push({ type: 'geekos', value: true, label: 'Solo Geekos' })
    return active
  }

  const activeFilters = getActiveFilters()

  const removeFilter = (filter) => {
    if (filter.type === 'year') handleYearSelect('all')
    else if (filter.type === 'geekos') updateFilter('onlyListedPlayers', false)
    else updateFilter(filter.type, 'all')
  }

  return (
    <div className="border-b border-line bg-bg/60 relative z-10">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
        <div className="flex items-center gap-3 py-2.5 overflow-x-auto scrollbar-hide lg:flex-wrap lg:overflow-visible">
          <span className="t-label hidden lg:inline shrink-0">Filtros</span>

          <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Filtrar por año">
            {['all', ...availableYears].map((year) => (
              <button
                key={year}
                type="button"
                onClick={() => handleYearSelect(year)}
                aria-pressed={selectedYear === year}
                className={`px-3 py-1.5 rounded-[var(--radius-ctl)] text-[13px] font-medium border transition-colors ${
                  selectedYear === year
                    ? 'bg-brand text-white border-brand'
                    : 'bg-surface border-line text-ink-3 hover:text-ink hover:border-line-strong'
                }`}
              >
                {year === 'all' ? 'Todos' : year}
              </button>
            ))}
          </div>

          <span className="w-px h-6 bg-line shrink-0" aria-hidden="true" />

          <Select
            inline
            label="Mapa"
            value={filters.map}
            onChange={(v) => updateFilter('map', v)}
            options={filterOptions.maps}
          />
          <Select
            inline
            label="Rol"
            value={filters.role}
            onChange={(v) => updateFilter('role', v)}
            options={filterOptions.roles}
          />
          <Select
            inline
            label="Jugador"
            value={filters.player}
            onChange={(v) => updateFilter('player', v)}
            options={filterOptions.players}
          />
          <Select
            inline
            label="Resultado"
            value={filters.winner}
            onChange={(v) => updateFilter('winner', v)}
            options={filterOptions.winner}
          />

          <Toggle
            id="only-listed-players"
            checked={filters.onlyListedPlayers}
            onChange={(v) => updateFilter('onlyListedPlayers', v)}
            label="Solo Geekos"
          />

          {activeFilters.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-ctl)] text-[13px] text-ink-3 hover:text-ink transition-colors"
            >
              <Icon name="refresh" size={14} />
              Limpiar todo
            </button>
          )}
        </div>

        {activeFilters.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap pb-2.5 -mt-0.5">
            <span className="t-label">Filtros activos</span>
            {activeFilters.map((filter) => (
              <span
                key={`${filter.type}-${filter.value}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand/15 border border-brand/40 text-[13px] text-ink"
              >
                {filter.label}
                <button
                  type="button"
                  onClick={() => removeFilter(filter)}
                  aria-label={`Quitar filtro ${filter.label}`}
                  className="text-ink-3 hover:text-ink transition-colors"
                >
                  <Icon name="close" size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
