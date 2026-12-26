import { useState, useEffect, useMemo, useCallback } from 'react'
import { loadAwardsCSV, formatAwardValue, getAwardColorClasses } from '../data/loadAwardsCSV'
import { LoadingState } from '../components/LoadingState'
import { Presentation } from './Presentation'
import { Emote } from '../components/Emote'
import { Icon } from '../components/Icon'

/**
 * Definición de las categorías de premios y sus tablas.
 */
const CATEGORY_DEFS = [
  {
    id: 'combat',
    label: 'Combate',
    icon: 'sword',
    title: 'Estadísticas de combate',
    names: ['Top Kills', 'Top Hero Damage', 'Top Deaths', 'Top Time Death', 'Top Assists']
  },
  {
    id: 'healer',
    label: 'Healers',
    icon: 'heart',
    title: 'Estadísticas de sanadores',
    names: ['Top Healing', 'Less Healing', 'Top Self Healing', 'Top Kills W/Healer', 'Top Damage W/Healer']
  },
  {
    id: 'tank',
    label: 'Tanks',
    icon: 'shield',
    title: 'Estadísticas de tanques',
    names: ['Top Tank Damage', 'Less Tank Damage']
  },
  {
    id: 'pve',
    label: 'PvE',
    icon: 'target',
    title: 'Estadísticas de PvE y recursos',
    names: ['Top Siege Damage', 'Top Capturas Mercenarios', 'Top Exp', 'Top Minion Killer', 'Top Globitos']
  },
  {
    id: 'match',
    label: 'Partidas',
    icon: 'clock',
    title: 'Records de partidas',
    names: ['Partida mas Corta', 'Partida mas Larga', 'Top Time OnFire']
  }
]

/**
 * Tarjeta de un premio: cabecera con el nombre del ranking y la lista de entradas.
 */
function AwardCard({ table, index }) {
  const [isHovered, setIsHovered] = useState(false)
  const colors = getAwardColorClasses(table.color)

  // Retardo escalonado de la animación de entrada
  const animationDelay = `${index * 0.1}s`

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
                    {entry.PlayerName || '-'}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-ink-4">
                    <span className="truncate">{entry.HeroName || '-'}</span>
                    {entry.Winner === 'Yes' && <span className="text-positive font-medium">Victoria</span>}
                    {entry.Winner === 'No' && <span className="text-negative/70 font-medium">Derrota</span>}
                  </div>
                </div>

                {/* Valor */}
                <div className="text-right">
                  <div className={`font-mono font-bold text-sm ${isFirst ? colors.accent : 'text-slate-300'}`}>
                    {formatAwardValue(value, table.isTime)}
                  </div>
                  <div className="text-xs text-ink-4 font-mono">{entry.GameTime || ''}</div>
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

      {/* Dato extra de los globos */}
      {table.name === 'Top Globitos' && table.entries[0]?.GperMin && (
        <div className="px-4 pb-3 text-xs text-ink-4">
          Top rate: {table.entries[0].GperMin} globos/min
        </div>
      )}
    </div>
  )
}

/**
 * Bloque de una categoría de premios, con ancla para el índice y el scroll suave.
 */
function CategorySection({ id, title, tables, startIndex }) {
  return (
    <section
      id={id}
      className="mb-12 scroll-mt-[calc(var(--app-header-h)+72px)]"
      aria-labelledby={`${id}-titulo`}
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-brand/50 to-transparent" />
        <h3 id={`${id}-titulo`} className="text-xl font-bold text-ink-2 tracking-wide px-4">
          {title}
        </h3>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-brand/50 to-transparent" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tables.map((table, i) => (
          <AwardCard key={table.name} table={table} index={startIndex + i} />
        ))}
      </div>
    </section>
  )
}

/**
 * Página de premios: rankings de la temporada con categorías y modo presentación.
 */
export function Premios() {
  const [tables, setTables] = useState({})
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [showPresentation, setShowPresentation] = useState(false)
  const [activeCategory, setActiveCategory] = useState(null)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      const data = await loadAwardsCSV()
      setTables(data)
      setLoading(false)
    }
    fetchData()
  }, [])

  const tableArray = useMemo(() => Object.values(tables), [tables])

  // Categorías con sus tablas
  const categories = useMemo(() => {
    return CATEGORY_DEFS.map((def) => ({
      ...def,
      tables: tableArray.filter((table) => def.names.includes(table.name))
    })).filter((cat) => cat.tables.length > 0)
  }, [tableArray])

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

  if (loading) {
    return <LoadingState message="Cargando rankings..." />
  }

  if (tableArray.length === 0) {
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

  // Modo presentación a pantalla completa
  if (showPresentation) {
    return <Presentation onExit={() => setShowPresentation(false)} />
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

  return (
    <div id="premios-container" className="min-h-screen">
      {/* Cabecera: acceso al modo presentación */}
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
            <button
              type="button"
              onClick={() => setShowPresentation(true)}
              aria-label="Abrir modo presentación"
              className="group inline-flex flex-col items-center"
            >
              <span className="block bg-gradient-to-r from-brand-soft via-purple-400 to-pink-400 bg-clip-text text-4xl font-black tracking-tight text-transparent transition-transform duration-300 group-hover:scale-105 md:text-5xl">
                Alan Awards 2025
              </span>
              <span className="mt-3 inline-flex items-center gap-2 text-[13px] text-brand-soft/80 transition-opacity group-hover:opacity-100">
                <Icon name="trophy" size={16} />
                Abrir modo presentación
              </span>
            </button>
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

        {/* Barra de categorías pegajosa (el scroll real es el del body) */}
        <div className="sticky top-[var(--app-header-h)] z-30 border-b border-line bg-bg-2/90 backdrop-blur-lg">
          <div className="mx-auto max-w-7xl px-4">
            <div className="flex items-center gap-1 overflow-x-auto py-2 scrollbar-hide" role="group" aria-label="Filtrar premios por categoría">
              <button
                type="button"
                onClick={() => setFilter('all')}
                aria-pressed={filter === 'all'}
                className={chipClass(filter === 'all')}
              >
                <Icon name="dashboard" size={13} />
                Todos
                <span className="tabular-nums text-ink-4">{tableArray.length}</span>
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
              <CategorySection
                key={cat.id}
                id={`cat-${cat.id}`}
                title={cat.title}
                tables={cat.tables}
                startIndex={visibleCategories
                  .slice(0, i)
                  .reduce((acc, prev) => acc + prev.tables.length, 0)}
              />
            ))
          )}
        </div>
      </section>
    </div>
  )
}
