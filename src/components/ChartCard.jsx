import clsx from 'clsx'

/**
 * Contenedor de gráfico.
 * @param {Object} props
 * @param {string} props.title
 * @param {string} props.subtitle
 * @param {React.ReactNode} props.children
 */
export function ChartCard({ title, subtitle, children, className }) {
  return (
    <div className={clsx('surface relative', className)}>
      {title && (
        <div className="px-4 sm:px-5 py-3 border-b border-line">
          <h3 className="text-[15px] sm:text-base font-semibold text-ink">{title}</h3>
          {subtitle && <p className="text-[13px] text-ink-3 mt-0.5">{subtitle}</p>}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  )
}
