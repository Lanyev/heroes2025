import clsx from 'clsx'
import { Icon } from './Icon'

/**
 * Estado de carga
 * @param {Object} props
 * @param {string} props.message - Loading message
 * @param {Object} props.progress - Progress object { loaded, total, message }
 */
export function LoadingState({ message = 'Cargando datos...', progress, className }) {
  const displayMessage = progress?.message || message
  const showProgress = progress && progress.loaded > 0

  return (
    <div
      className={clsx('flex flex-col items-center justify-center py-16 px-4 text-center', className)}
      role="status"
      aria-live="polite"
    >
      <div className="relative mb-6">
        <div className="w-14 h-14 border-4 border-line rounded-full" />
        <div className="w-14 h-14 border-4 border-brand border-t-transparent rounded-full absolute top-0 left-0 animate-spin" />
      </div>
      <p className="text-ink-2 text-base mb-2">{displayMessage}</p>
      {showProgress && (
        <div className="w-64 max-w-full">
          <div className="h-2 bg-elevated rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-300 ease-out"
              style={{
                width: progress.total ? `${(progress.loaded / progress.total) * 100}%` : '50%'
              }}
            />
          </div>
          {progress.total && (
            <p className="text-ink-3 text-[13px] mt-2 tabular-nums">
              {progress.loaded.toLocaleString('es-ES')} / {progress.total.toLocaleString('es-ES')} filas
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Estado de error
 * @param {Object} props
 * @param {string} props.error - Error message
 * @param {Function} props.onRetry - Optional retry handler
 */
export function ErrorState({ error, onRetry, className }) {
  return (
    <div
      className={clsx('flex flex-col items-center justify-center py-16 px-4 text-center', className)}
      role="alert"
    >
      <span className="grid place-items-center w-14 h-14 rounded-xl bg-error-bg text-negative mb-4">
        <Icon name="info" size={26} />
      </span>
      <h3 className="text-lg font-semibold text-ink mb-2">No se pudieron cargar los datos</h3>
      <p className="text-negative text-[13px] max-w-md mb-5">{error}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-ctl)] bg-brand hover:bg-brand/90 text-white text-[13px] font-medium transition-colors"
        >
          <Icon name="refresh" size={15} />
          Reintentar
        </button>
      )}
    </div>
  )
}
