import { useState, useEffect, useMemo, useCallback } from 'react'
import { useDataset } from '../data/useDataset'
import { Header } from './layout/Header'
import { FilterBar } from './layout/FilterBar'
import { TabNav, getRouteComponent, getRouteFromHash, routes } from './routes'
import { LoadingState, ErrorState } from '../components/LoadingState'
import { BannerLoader } from '../components/BannerLoader'
import { formatNumber } from '../utils/format'

/**
 * Contenedor principal de la aplicación.
 */
function App() {
  const [activeRoute, setActiveRoute] = useState(() => getRouteFromHash(window.location.hash))
  const [showBanner, setShowBanner] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  const {
    loading,
    error,
    rows,
    allRows,
    meta,
    filters,
    filterOptions,
    updateFilter,
    resetFilters,
    listedPlayers,
    loadingProgress,
    reload
  } = useDataset()

  // Enrutado por hash: URL compartible, botón "atrás" y recarga en la misma vista
  useEffect(() => {
    const onHashChange = () => setActiveRoute(getRouteFromHash(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // Si el usuario navega a otra sección, la búsqueda global deja de apply
  useEffect(() => {
    setSearchQuery('')
  }, [activeRoute])

  const PageComponent = useMemo(() => getRouteComponent(activeRoute), [activeRoute])
  const routeMeta = useMemo(() => routes.find((r) => r.id === activeRoute), [activeRoute])

  const navigate = useCallback((routeId) => {
    window.location.hash = `#/${routeId}`
    setActiveRoute(routeId)
  }, [])

  const handleSearchSubmit = useCallback(() => {
    if (!searchQuery.trim()) return
    navigate('heroes')
  }, [searchQuery, navigate])

  const pageProps = {
    rows,
    allRows,
    meta,
    listedPlayers,
    filters,
    resetFilters,
    searchQuery,
    onClearSearch: () => setSearchQuery('')
  }

  return (
    <>
      {showBanner && <BannerLoader onComplete={() => setShowBanner(false)} />}

      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>

      <Header
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
      />

      {!showBanner && (
        <div className="min-h-screen flex flex-col">
          {!loading && !error && (
            <>
              <FilterBar
                filters={filters}
                filterOptions={filterOptions}
                meta={meta}
                updateFilter={updateFilter}
                resetFilters={resetFilters}
              />
              <TabNav activeRoute={activeRoute} />
            </>
          )}

          <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
            <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
              {loading ? (
                <LoadingState message="Cargando datos del CSV..." progress={loadingProgress} />
              ) : error ? (
                <ErrorState error={error} onRetry={reload} />
              ) : (
                <>
                  <div className="mb-4 sm:mb-6">
                    <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-ink tracking-tight">
                      {routeMeta?.label}
                    </h1>
                    <p className="text-[13px] sm:text-sm text-ink-3 mt-1">
                      {routeMeta?.description}
                      {meta?.totalRows ? (
                        <span className="text-ink-4">
                          {' '}
                          · {formatNumber(meta.totalRows)} filas de partida en el histórico
                        </span>
                      ) : null}
                    </p>
                  </div>

                  <PageComponent {...pageProps} />
                </>
              )}
            </div>
          </main>

          <footer className="border-t border-line bg-bg-2/40 py-5">
            <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
              <div className="text-center space-y-1.5">
                <p className="text-sm font-semibold text-ink-2">Alan Awards Dashboard 2023-2025</p>
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13px] text-ink-3">
                  <span>{formatNumber(meta?.totalRows || 0)} filas de partida</span>
                  {meta?.players?.length > 0 && <span>· {formatNumber(meta.players.length)} jugadores</span>}
                  {meta?.heroes?.length > 0 && <span>· {meta.heroes.length} héroes</span>}
                  {meta?.maps?.length > 0 && <span>· {meta.maps.length} mapas</span>}
                  {meta?.dateMin && meta?.dateMax && (
                    <span className="hidden sm:inline">
                      ·{' '}
                      {new Date(meta.dateMin).toLocaleDateString('es-ES', { year: 'numeric', month: 'short' })} -{' '}
                      {new Date(meta.dateMax).toLocaleDateString('es-ES', { year: 'numeric', month: 'short' })}
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-4 mt-2">
                  Estadísticas de Heroes of the Storm de la comunidad Geekos
                </p>
              </div>
            </div>
          </footer>
        </div>
      )}
    </>
  )
}

export default App
