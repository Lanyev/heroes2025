import { getPublicPath } from '../../utils/paths'
import { Icon } from '../../components/Icon'

/**
 * Cabecera de la aplicación: identidad + búsqueda global.
 *
 * @param {Object} props
 * @param {string} props.searchValue
 * @param {Function} props.onSearchChange
 * @param {Function} props.onSearchSubmit
 * @param {number} [props.matchCount]
 */
export function Header({ searchValue = '', onSearchChange, onSearchSubmit, matchCount }) {
  return (
    <header
      className="sticky top-0 z-40 border-b border-line bg-bg-2/85 backdrop-blur-md"
      style={{ height: 'var(--app-header-h)' }}
    >
      <div className="h-full max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 flex items-center gap-3 sm:gap-5">
        <a href="#/overview" className="flex items-center gap-2.5 shrink-0 group">
          <img
            src={getPublicPath('/banner_logo.png')}
            alt="Alan Awards 2025"
            className="h-8 sm:h-10 lg:h-12 object-contain"
          />
          <span className="hidden sm:flex flex-col leading-tight">
            <span className="text-[13px] lg:text-sm font-semibold text-ink uppercase tracking-tight">
              Alan Awards 2025
            </span>
            <span className="text-xs text-ink-3 hidden lg:block">
              Estadísticas de Heroes of the Storm
            </span>
          </span>
        </a>

        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            onSearchSubmit?.()
          }}
          className="flex-1 max-w-md ml-auto"
        >
          <label htmlFor="global-search" className="sr-only">
            Buscar jugador o héroe
          </label>
          <div className="flex items-center gap-2 bg-surface border border-line rounded-[var(--radius-ctl)] px-3 py-2 focus-within:border-brand/60 transition-colors">
            <Icon name="search" size={16} className="text-ink-4 shrink-0" />
            <input
              id="global-search"
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Buscar jugador o héroe…"
              className="w-full bg-transparent outline-none text-[13px] text-ink placeholder:text-ink-4"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => onSearchChange?.('')}
                aria-label="Borrar búsqueda"
                className="text-ink-4 hover:text-ink transition-colors shrink-0"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
          {matchCount !== undefined && searchValue && (
            <p className="sr-only" aria-live="polite">
              {matchCount} resultados para {searchValue}
            </p>
          )}
        </form>
      </div>
    </header>
  )
}
