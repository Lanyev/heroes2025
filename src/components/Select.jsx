import { useId } from 'react'
import clsx from 'clsx'
import { Icon } from './Icon'

/**
 * Select con etiqueta accesible (htmlFor/id) y modo en línea para las barras de filtros.
 *
 * @param {Object} props
 * @param {string} props.label
 * @param {string} props.value
 * @param {Function} props.onChange
 * @param {Array<{value: string, label: string}>} props.options
 * @param {boolean} [props.inline]
 */
export function Select({ label, value, onChange, options = [], className, inline = false, id }) {
  const generatedId = useId()
  const selectId = id || generatedId

  const select = (
    <select
      id={selectId}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={clsx(
        'bg-surface border border-line rounded-[var(--radius-ctl)] px-3 py-2',
        'text-[13px] text-ink font-medium cursor-pointer',
        'hover:border-line-strong transition-colors',
        'appearance-none bg-no-repeat bg-right pr-8',
        inline && 'min-w-[120px]'
      )}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%2393a2bd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M6 8l4 4 4-4'/%3e%3c/svg%3e\")",
        backgroundPosition: 'right 0.5rem center',
        backgroundSize: '1.1em 1.1em'
      }}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value} className="bg-surface">
          {opt.label}
        </option>
      ))}
    </select>
  )

  if (!label) {
    return <div className={className}>{select}</div>
  }

  if (inline) {
    return (
      <div className={clsx('flex items-center gap-2 shrink-0', className)}>
        <label htmlFor={selectId} className="t-label whitespace-nowrap">
          {label}
        </label>
        {select}
      </div>
    )
  }

  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      <label htmlFor={selectId} className="t-label">
        {label}
      </label>
      {select}
    </div>
  )
}

/**
 * Interruptor etiquetado (patrón de referencia del proyecto)
 */
export function Toggle({ id, checked, onChange, label }) {
  return (
    <div
      className={clsx(
        'flex items-center gap-2 px-3 py-2 rounded-[var(--radius-ctl)] border transition-colors shrink-0',
        checked
          ? 'bg-brand/15 border-brand/50'
          : 'bg-surface border-line hover:border-line-strong'
      )}
    >
      <input
        type="checkbox"
        id={id}
        checked={checked || false}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-[var(--color-brand)] cursor-pointer"
      />
      <label htmlFor={id} className={clsx('text-[13px] font-medium whitespace-nowrap', checked ? 'text-ink' : 'text-ink-3')}>
        {label}
      </label>
    </div>
  )
}

/**
 * Botón de filtro en formato chip, con estado presionado accesible
 */
export function ChipButton({ active, onClick, children, icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium border transition-colors',
        active
          ? 'bg-brand/18 border-brand/50 text-ink'
          : 'bg-surface border-line text-ink-3 hover:text-ink hover:border-line-strong'
      )}
    >
      {icon && <Icon name={icon} size={13} />}
      {children}
    </button>
  )
}
