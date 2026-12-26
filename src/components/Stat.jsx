import clsx from 'clsx'
import { Icon } from './Icon'

/**
 * Componente único de métrica del producto.
 * Reemplaza a MetricCard / KpiCard / ComparisonKpiCard.
 *
 * @param {Object} props
 * @param {string} props.label - Etiqueta (mayúsculas, 12px)
 * @param {string|number} props.value - Valor principal
 * @param {string} [props.hint] - Contexto: de dónde sale el dato
 * @param {string} [props.icon] - Nombre de icono (ver Icon.jsx)
 * @param {'hero'|'stat'|'tile'} [props.variant='stat']
 * @param {'neutral'|'positive'|'negative'} [props.tone='neutral']
 * @param {string} [props.className]
 */
export function Stat({
  label,
  value,
  hint,
  icon,
  variant = 'stat',
  tone = 'neutral',
  className
}) {
  const toneClass =
    tone === 'positive'
      ? 'text-positive'
      : tone === 'negative'
        ? 'text-negative'
        : 'text-ink'

  return (
    <div className={clsx('surface relative overflow-hidden transition-colors duration-200 hover:border-line-strong', className)}>
      <div
        className={clsx(
          'flex gap-3',
          variant === 'hero' ? 'p-5' : variant === 'tile' ? 'p-3' : 'p-4'
        )}
      >
        <div className="min-w-0 flex-1">
          <p className={clsx('t-label', variant !== 'tile' && 'truncate')}>{label}</p>
          <p
            className={clsx(
              'font-semibold tracking-tight mt-1.5 tabular-nums',
              toneClass,
              variant === 'hero' ? 'text-3xl sm:text-4xl' : variant === 'tile' ? 'text-lg' : 'text-2xl'
            )}
          >
            {value}
          </p>
          {hint && (
            <p className={clsx('mt-1', variant === 'tile' ? 'text-xs text-ink-4' : 'text-[13px] text-ink-3')}>
              {hint}
            </p>
          )}
        </div>

        {icon && (
          <span
            className={clsx(
              'shrink-0 grid place-items-center rounded-xl bg-brand/12 text-brand-soft',
              variant === 'hero' ? 'w-11 h-11' : variant === 'tile' ? 'w-8 h-8' : 'w-9 h-9'
            )}
          >
            <Icon name={icon} size={variant === 'hero' ? 22 : variant === 'tile' ? 16 : 18} />
          </span>
        )}
      </div>
    </div>
  )
}
