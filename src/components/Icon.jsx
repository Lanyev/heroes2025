/**
 * Icono SVG propio del producto.
 * Sustituye a los emoji del sistema: se ven igual en cualquier SO
 * y se announcement como decorativos (aria-hidden) junto al texto.
 */
const ICONS = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  filter: (
    <>
      <path d="M3 5h18" />
      <path d="M7 12h10" />
      <path d="M10 19h4" />
    </>
  ),
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronLeft: <path d="m15 18-6-6 6-6" />,
  chevronRight: <path d="m9 18 6-6-6-6" />,
  close: (
    <>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </>
  ),
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>
  ),
  hero: (
    <>
      <path d="M14.5 4 20 9.5" />
      <path d="M4 20 9.5 14.5" />
      <path d="m9.5 14.5 3-6 3 6" />
      <path d="M4 4h4l3 4.5" />
    </>
  ),
  players: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20a6 6 0 0 1 12 0" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 5.6" />
      <path d="M17.5 14.2A6 6 0 0 1 21 20" />
    </>
  ),
  compare: (
    <>
      <path d="M8 4 4 8l4 4" />
      <path d="M4 8h9a4 4 0 0 1 4 4" />
      <path d="m16 20 4-4-4-4" />
      <path d="M20 16h-9a4 4 0 0 1-4-4" />
    </>
  ),
  cards: (
    <>
      <rect x="7" y="3" width="14" height="14" rx="2" />
      <path d="M4 7v12a2 2 0 0 0 2 2h11" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="9" r="5" />
      <path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" />
    </>
  ),
  trophy: (
    <>
      <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M7 6H4v2a3 3 0 0 0 3 3" />
      <path d="M17 6h3v2a3 3 0 0 1-3 3" />
      <path d="M10 19h4" />
      <path d="M12 14v5" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3.5" />
    </>
  ),
  sword: (
    <>
      <path d="M4 20 16 8" />
      <path d="m14 4 6 6-2 2-6-6z" />
      <path d="M4 16v4h4" />
    </>
  ),
  skull: (
    <>
      <path d="M12 3a7 7 0 0 0-7 7v3l2 2v3a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-3l2-2v-3a7 7 0 0 0-7-7z" />
      <circle cx="9.5" cy="11" r="1.4" />
      <circle cx="14.5" cy="11" r="1.4" />
    </>
  ),
  heart: <path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20h16" />
      <path d="M7 20v-6M12 20V8M17 20v-9" />
    </>
  ),
  users: (
    <>
      <circle cx="12" cy="7" r="3" />
      <path d="M6.5 20a5.5 5.5 0 0 1 11 0" />
      <path d="M4 11h3M17 11h3" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v10" />
      <path d="m8 11 4 4 4-4" />
      <path d="M4 19h16" />
    </>
  ),
  sort: (
    <>
      <path d="M8 4v16" />
      <path d="m5 7 3-3 3 3" />
      <path d="M16 20V4" />
      <path d="m13 17 3 3 3-3" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.3-5.6" />
      <path d="M20 4v4h-4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </>
  ),
  zap: <path d="M13 3 5 13h6l-1 8 8-10h-6z" />,
  shield: <path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z" />,
  arrowUp: (
    <>
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </>
  ),
  arrowDown: (
    <>
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </>
  )
}

/**
 * @param {Object} props
 * @param {keyof typeof ICONS} props.name
 * @param {number} [props.size=16]
 * @param {string} [props.className]
 */
export function Icon({ name, size = 16, className = '' }) {
  const content = ICONS[name]
  if (!content) return null

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {content}
    </svg>
  )
}

export const iconNames = Object.keys(ICONS)
