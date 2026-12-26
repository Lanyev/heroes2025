import clsx from 'clsx'

/**
 * Cabecera de sección con insight opcional.
 * @param {Object} props
 * @param {string} props.title
 * @param {string} props.subtitle
 * @param {string} props.insight
 */
export function SectionHeader({ title, subtitle, insight, className }) {
  return (
    <div className={clsx('mb-3 sm:mb-4', className)}>
      <h3 className="text-[15px] sm:text-base font-semibold text-ink mb-0.5">{title}</h3>
      {subtitle && <p className="text-[13px] text-ink-3">{subtitle}</p>}
      {insight && <p className="text-[13px] font-medium text-brand-soft mt-1.5">{insight}</p>}
    </div>
  )
}
