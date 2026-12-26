import clsx from 'clsx'

/**
 * Envoltorio de sección de página.
 * @param {Object} props
 * @param {string} props.title
 * @param {string} props.description
 * @param {React.ReactNode} props.children
 */
export function SectionShell({ title, description, children, className, isPrimary, isSecondary }) {
  return (
    <section className={clsx('relative', className)}>
      {(title || description) && (
        <div className={clsx('mb-3 sm:mb-4', isPrimary && 'mb-4 sm:mb-5')}>
          {title && (
            <h2
              className={clsx(
                'font-semibold text-ink tracking-tight',
                isPrimary ? 'text-lg sm:text-xl' : 'text-base sm:text-lg'
              )}
            >
              {title}
            </h2>
          )}
          {description && <p className="text-[13px] text-ink-3 mt-0.5">{description}</p>}
        </div>
      )}
      {children}
    </section>
  )
}
