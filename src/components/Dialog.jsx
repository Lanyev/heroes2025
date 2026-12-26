import { useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import { Icon } from './Icon'

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Diálogo unificado del producto.
 * - role="dialog" + aria-modal
 * - foco inicial, trampa de foco y devolución del foco al disparador
 * - Escape cierra; el scroll del fondo se bloquea
 * - el click en el backdrop sólo cierra si fue un click real (down+up sobre el backdrop)
 *
 * @param {Object} props
 * @param {boolean} props.open
 * @param {Function} props.onClose
 * @param {string} [props.title] - Título accesible
 * @param {string} [props.maxWidth]
 * @param {boolean} [props.hideClose]
 * @param {React.ReactNode} props.children
 */
export function Dialog({
  open,
  onClose,
  title = 'Detalle',
  maxWidth = 'max-w-4xl',
  hideClose = false,
  children
}) {
  const panelRef = useRef(null)
  const previouslyFocused = useRef(null)
  const backdropDown = useRef(false)

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose?.()
        return
      }

      if (event.key !== 'Tab' || !panelRef.current) return

      const focusables = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      )
      if (focusables.length === 0) {
        event.preventDefault()
        return
      }

      const first = focusables[0]
      const last = focusables[focusables.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    },
    [onClose]
  )

  useEffect(() => {
    if (!open) return undefined

    previouslyFocused.current = document.activeElement
    const panel = panelRef.current
    if (panel) {
      const target = panel.querySelector('[data-autofocus]') || panel
      target.focus({ preventScroll: true })
    }

    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = overflow
      previouslyFocused.current?.focus?.({ preventScroll: true })
    }
  }, [open])

  if (!open) return null

  // Se renderiza en document.body para no heredar el z-index de la página
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(3, 7, 18, 0.78)' }}
      onMouseDown={(e) => {
        backdropDown.current = e.target === e.currentTarget
      }}
      onMouseUp={(e) => {
        if (backdropDown.current && e.target === e.currentTarget) {
          onClose?.()
        }
        backdropDown.current = false
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={clsx(
          'relative my-auto w-full surface shadow-[var(--shadow-pop)] flex flex-col max-h-[92vh] outline-none',
          maxWidth
        )}
      >
        {!hideClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute top-3 right-3 z-10 grid place-items-center w-9 h-9 rounded-[var(--radius-ctl)] border border-line text-ink-3 hover:text-ink hover:bg-elevated transition-colors"
          >
            <Icon name="close" size={16} />
          </button>
        )}
        {children}
      </div>
    </div>,
    document.body
  )
}
