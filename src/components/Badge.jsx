import clsx from 'clsx'

/**
 * Badge / etiqueta de estado.
 * @param {Object} props
 * @param {string} props.children
 * @param {'default'|'success'|'warning'|'danger'|'info'} [props.variant='default']
 * @param {'sm'|'md'} [props.size='sm']
 */
export function Badge({ children, variant = 'default', size = 'sm', className }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded-full',
        size === 'sm' && 'px-2 py-0.5 text-xs',
        size === 'md' && 'px-3 py-1 text-[13px]',
        variant === 'default' && 'bg-elevated text-ink-3 border border-line',
        variant === 'success' && 'bg-positive/12 text-positive border border-positive/25',
        variant === 'warning' && 'bg-accent/12 text-accent border border-accent/25',
        variant === 'danger' && 'bg-negative/12 text-negative border border-negative/25',
        variant === 'info' && 'bg-brand/15 text-brand-soft border border-brand/30',
        className
      )}
    >
      {children}
    </span>
  )
}
