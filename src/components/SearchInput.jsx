import { useId } from 'react'
import clsx from 'clsx'
import { Icon } from './Icon'

/**
 * Campo de búsqueda con etiqueta asociada.
 * @param {Object} props
 * @param {string} props.value
 * @param {Function} props.onChange
 * @param {string} props.placeholder
 * @param {string} [props.label]
 */
export function SearchInput({
  value,
  onChange,
  placeholder = 'Buscar…',
  label = 'Buscar',
  className,
  showLabel = false
}) {
  const id = useId()

  return (
    <div className={clsx('relative flex flex-col gap-1.5', className)}>
      {showLabel && (
        <label htmlFor={id} className="t-label">
          {label}
        </label>
      )}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Icon name="search" size={15} className="text-ink-4" />
        </div>
        <input
          id={id}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={showLabel ? undefined : label}
          className={clsx(
            'w-full bg-surface border border-line rounded-[var(--radius-ctl)]',
            'pl-9 pr-9 py-2 text-[13px] text-ink font-medium',
            'placeholder:text-ink-4',
            'hover:border-line-strong transition-colors'
          )}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Borrar búsqueda"
            className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-ink-4 hover:text-ink transition-colors"
          >
            <Icon name="close" size={14} />
          </button>
        )}
      </div>
    </div>
  )
}
