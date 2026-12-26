import clsx from 'clsx'
import { Icon } from './Icon'

/**
 * Estado vacío: explica qué pasó y ofrece la salida.
 * Antes devolvía `null`, así que un filtro sin resultados dejaba la página en blanco.
 *
 * @param {Object} props
 * @param {string} [props.title]
 * @param {string} [props.description]
 * @param {string} [props.message] - Alias de description (compatibilidad)
 * @param {string} [props.icon] - Nombre de icono (ver Icon.jsx)
 * @param {React.ReactNode} [props.action] - Acción principal
 * @param {Function} [props.onReset] - Si se pasa, muestra el botón "Limpiar filtros"
 * @param {string} [props.className]
 */
export function EmptyState({
  title = 'Sin resultados',
  description,
  message,
  icon = 'search',
  action,
  onReset,
  className
}) {
  const text = description || message || 'No hay datos que coincidan con los filtros seleccionados.'

  return (
    <div className={clsx('surface flex flex-col items-center text-center gap-3 px-6 py-12', className)}>
      <span className="grid place-items-center w-12 h-12 rounded-xl bg-elevated text-ink-3">
        <Icon name={icon} size={22} />
      </span>
      <div className="space-y-1">
        <p className="text-base font-semibold text-ink">{title}</p>
        <p className="text-[13px] text-ink-3 max-w-md">{text}</p>
      </div>
      {(action || onReset) && (
        <div className="flex items-center gap-2 pt-1">
          {action}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="px-3.5 py-2 rounded-[var(--radius-ctl)] bg-brand text-white text-[13px] font-medium hover:bg-brand/90 transition-colors"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      )}
    </div>
  )
}
