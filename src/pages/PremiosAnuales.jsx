import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  AWARD_CATEGORIES,
  AWARD_DEFINITIONS,
  buildAwardsByYear,
  buildYearComparison,
  getPreviousYears
} from '../data/awardsByYear'
import { AwardCard } from '../components/AwardCard'
import { LoadingState } from '../components/LoadingState'
import { Icon } from '../components/Icon'

/**
 * Premios por año.
 *
 * Rankings calculados desde el histórico completo de partidas, limitados a los
 * jugadores Geekos. Cada año se compara exclusivamente con los años ANTERIORES:
 * 2026 vs 2025/2024/2023/2022, 2025 vs 2024/2023/2022, 2024 vs 2023/2022, etc.
 */
export function PremiosAnuales({ allRows, listedPlayers }) {
  const [year, setYear] = useState(null)
  const [filter, setFilter] = useState('all')
  const [activeCategory, setActiveCategory] = useState(null)

  // Cálculo de los premios de todas las temporadas (una sola vez)
  const { years, byYear } = useMemo(() => {
    if (!allRows || !listedPlayers) return { years: [], byYear: {} }
    return buildAwardsByYear(allRows, listedPlayers)
  }, [allRows, listedPlayers])

  // Por defecto se muestra el año más reciente con datos (2026).
  // Esta página usa el histórico completo: el filtro global de fechas no aplica,
  // porque la comparación necesita todas las temporadas anteriores.
  useEffect(() => {
    if (year === null && years.length > 0) {
      setYear(years[0])
    }
  }, [years, year])

  // Comparación del año seleccionado contra sus años anteriores
  const comparison = useMemo(() => {
    if (year === null) return {}
    return buildYearComparison(byYear, year)
  }, [byYear, year])

  const previousYears = useMemo(
    () => (year === null ? [] : getPreviousYears(years, year)),
    [years, year]
  )

  // Premios del año seleccionado, agrupados por categoría
  const categories = useMemo(() => {
    if (year === null) return []
    const yearAwards = byYear[year] || {}

    return AWARD_CATEGORIES.map((cat) => {
      const tables = AWARD_DEFINITIONS
        .filter((def) => def.category === cat.id)
        .map((def) => yearAwards[def.id])
        .filter((table) => table && table.entries.length > 0)

      return { ...cat, tables }
    }).filter((cat) => cat.tables.length > 0)
  }, [byYear, year])

  const totalAwards = useMemo(
    () => categories.reduce((acc, cat) => acc + cat.tables.length, 0),
    [categories]
  )

  // Categorías visibles con el filtro actual
  const visibleCategories = useMemo(() => {
    if (filter === 'all') return categories
    return categories.filter((cat) => cat.id === filter)
  }, [categories, filter])

  // Categoría que se está leyendo (resalta la barra sticky)
  useEffect(() => {
    if (visibleCategories.length === 0) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (seen[0]) {
          setActiveCategory(seen[0].target.id.replace('cat-', ''))
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 }
    )

    const elements = visibleCategories
      .map((cat) => document.getElementById(`cat-${cat.id}`))
      .filter(Boolean)

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [visibleCategories])

  // Scroll suave hasta una categoría
  const scrollToCategory = useCallback((categoryId) => {
    const target = document.getElementById(`cat-${categoryId}`)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [])

  if (!listedPlayers || year === null) {
    return <LoadingState message="Calculando premios por año..." />
  }

  if (years.length === 0) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <span className="mb-4 inline-block text-ink-4">
            <Icon name="trophy" size={48} />
          </span>
          <p className="text-lg text-ink-3">No se encontraron datos de premios</p>
        </div>
      </div>
    )
  }

  // `active` = filtro aplicado; `inView` = categoría que se está leyendo ahora mismo
  const chipClass = (active, inView = false) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
      active
        ? 'bg-brand/18 border-brand/50 text-ink'
        : inView
          ? 'bg-bg-2 border-brand/60 text-ink-2'
          : 'bg-bg-2 border-line text-ink-3 hover:text-ink hover:border-line-strong'
    }`

  const comparisonLabel =
    previousYears.length > 0
      ? `Comparado contra ${previousYears.join(', ')}`
      : 'Primer año con datos: sin comparación'

  return (
    <div id="premios-anuales-container" className="min-h-screen">
      {/* Cabecera */}
      <section className="relative flex min-h-screen items-center overflow-hidden">
        <div className="relative w-full">
          {/* Fondo animado */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand/10 rounded-full blur-3xl animate-float" />
            <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-brand/10 rounded-full blur-3xl animate-float-delayed" />
          </div>

          {/* Trama de fondo */}
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: `
                linear-gradient(var(--color-brand) 1px, transparent 1px),
                linear-gradient(90deg, var(--color-brand) 1px, transparent 1px)
              `,
              backgroundSize: '50px 50px',
              boxShadow: `
                inset 0 0 100px rgba(99, 102, 241, 0.1),
                inset 0 0 200px rgba(99, 102, 241, 0.05)
              `
            }}
          />

          <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center px-4 py-8 text-center">
            <span className="block bg-gradient-to-r from-brand-soft via-purple-400 to-pink-400 bg-clip-text text-4xl font-black tracking-tight text-transparent md:text-5xl">
              Alan Awards {year}
            </span>
            <span className="mt-3 inline-flex items-center gap-2 text-[13px] text-brand-soft/80">
              <Icon name="trophy" size={16} />
              {totalAwards} premios · solo jugadores Geekos · {comparisonLabel}
            </span>
          </div>
        </div>
      </section>

      {/* Categorías, índice y rankings */}
      <section className="min-h-screen">
        {/* Índice de categorías con contador */}
        <div className="mx-auto max-w-7xl px-4 pb-4">
          <h2 className="t-label">Índice de categorías</h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visibleCategories.map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => scrollToCategory(cat.id)}
                  aria-label={`Ir a la categoría ${cat.label}, ${cat.tables.length} premios`}
                  className="flex w-full items-center gap-2.5 rounded-[var(--radius-card)] border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-brand/50"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand/12 text-brand-soft">
                    <Icon name={cat.icon} size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-ink">{cat.label}</span>
                    <span className="block text-xs text-ink-4">
                      {cat.tables.length} {cat.tables.length === 1 ? 'premio' : 'premios'}
                    </span>
                  </span>
                  <Icon name="chevronDown" size={16} className="shrink-0 text-ink-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Barra pegajosa: año + categoría */}
        <div className="sticky top-[var(--app-header-h)] z-30 border-b border-line bg-bg-2/90 backdrop-blur-lg">
          <div className="mx-auto max-w-7xl px-4">
            {/* Años */}
            <div
              className="flex items-center gap-1 overflow-x-auto py-2 scrollbar-hide"
              role="group"
              aria-label="Filtrar premios por año"
            >
              <span className="shrink-0 px-2 text-[11px] uppercase tracking-wide text-ink-4 font-semibold">
                Temporada
              </span>
              {years.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setYear(y)}
                  aria-pressed={year === y}
                  className={chipClass(year === y)}
                >
                  <Icon name="calendar" size={13} />
                  {y}
                  <span className="tabular-nums text-ink-4">{AWARD_DEFINITIONS.length}</span>
                </button>
              ))}
            </div>

            {/* Categorías */}
            <div
              className="flex items-center gap-1 overflow-x-auto pb-2 scrollbar-hide"
              role="group"
              aria-label="Filtrar premios por categoría"
            >
              <button
                type="button"
                onClick={() => setFilter('all')}
                aria-pressed={filter === 'all'}
                className={chipClass(filter === 'all')}
              >
                <Icon name="dashboard" size={13} />
                Todos
                <span className="tabular-nums text-ink-4">{totalAwards}</span>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilter(cat.id)}
                  aria-pressed={filter === cat.id}
                  title={
                    activeCategory === cat.id
                      ? `Estás viendo ${cat.label}`
                      : `Filtrar por ${cat.label}`
                  }
                  className={chipClass(filter === cat.id, activeCategory === cat.id)}
                >
                  <Icon name={cat.icon} size={13} />
                  {cat.label}
                  <span className="tabular-nums text-ink-4">{cat.tables.length}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Rankings */}
        <div className="mx-auto max-w-7xl px-4 pb-12">
          {visibleCategories.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-ink-3">No hay premios en esta categoría.</p>
          ) : (
            visibleCategories.map((cat, i) => (
              <section
                key={cat.id}
                id={`cat-${cat.id}`}
                className="mb-12 scroll-mt-[calc(var(--app-header-h)+72px)]"
                aria-labelledby={`cat-${cat.id}-titulo`}
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-brand/50 to-transparent" />
                  <h3 id={`cat-${cat.id}-titulo`} className="text-xl font-bold text-ink-2 tracking-wide px-4">
                    {cat.title}
                    <span className="ml-2 text-sm font-normal text-ink-4">{year}</span>
                  </h3>
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-brand/50 to-transparent" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {cat.tables.map((table, index) => (
                    <AwardCard
                      key={table.id}
                      table={table}
                      index={
                        visibleCategories
                          .slice(0, i)
                          .reduce((acc, prev) => acc + prev.tables.length, 0) + index
                      }
                      comparison={comparison[table.id]}
                      year={year}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
