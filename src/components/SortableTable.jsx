import { useState, useRef, useEffect, useMemo } from 'react'
import clsx from 'clsx'
import { Badge } from './Badge'
import { HeroAvatar } from './HeroAvatar'
import { Icon } from './Icon'
import { formatNumber, formatPercent, formatCompact, formatDecimal, formatDuration } from '../utils/format'

/**
 * Formatea el valor de una celda según el tipo de columna
 */
function formatCellValue(value, type) {
  if (value === null || value === undefined) return '-'

  switch (type) {
    case 'number':
      return formatNumber(value)
    case 'percent':
      return formatPercent(value)
    case 'compact':
      return formatCompact(value)
    case 'decimal':
      return formatDecimal(value, 2)
    case 'duration':
      return formatDuration(value)
    case 'string':
    default:
      return value
  }
}

/**
 * Icono de orden de la cabecera
 */
function SortIcon({ direction }) {
  if (!direction) {
    return (
      <svg className="w-3.5 h-3.5 text-ink-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
      </svg>
    )
  }

  return (
    <svg className="w-3.5 h-3.5 text-brand-soft" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={direction === 'asc' ? 'M5 15l7-7 7 7' : 'M19 9l-7 7-7-7'} />
    </svg>
  )
}

/**
 * Tabla ordenable única del producto.
 * Accesible por teclado, con paginación y columna de nombre fija.
 *
 * @param {Object} props
 * @param {Array} props.columns - Columnas [{key, label, sortable, type}]
 * @param {Array} props.rows - Filas
 * @param {Object} props.sort - Estado de orden {key, direction}
 * @param {Function} props.onSort - Handler de orden
 * @param {Function} [props.onRowClick] - Click de fila
 * @param {Function} [props.renderCell] - Renderizador de celda
 * @param {boolean} [props.showHeroAvatar]
 * @param {string} [props.emptyMessage]
 * @param {string} [props.caption] - Texto para lectores de pantalla
 * @param {number} [props.pageSize=25]
 */
export function SortableTable({
  columns,
  rows,
  sort,
  onSort,
  onRowClick,
  renderCell,
  showHeroAvatar = false,
  emptyMessage = 'No hay datos',
  caption,
  className,
  allRows,
  getTopPlayersForHero,
  pageSize = 25
}) {
  const [tooltip, setTooltip] = useState(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [page, setPage] = useState(0)
  const tooltipRef = useRef(null)
  const tableRef = useRef(null)

  const totalRows = rows?.length || 0
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize))
  const safePage = Math.min(page, pageCount - 1)

  const visibleRows = useMemo(() => {
    if (!rows) return []
    const start = safePage * pageSize
    return rows.slice(start, start + pageSize)
  }, [rows, safePage, pageSize])

  useEffect(() => {
    setPage(0)
  }, [rows, sort?.key, sort?.direction])

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (tooltip) {
        setMousePosition({ x: e.clientX, y: e.clientY })
      }
    }

    if (tooltip) {
      window.addEventListener('mousemove', handleMouseMove)
      return () => {
        window.removeEventListener('mousemove', handleMouseMove)
      }
    }
  }, [tooltip])

  useEffect(() => {
    if (tooltip && tooltipRef.current) {
      const tooltipEl = tooltipRef.current

      tooltipEl.style.visibility = 'hidden'
      tooltipEl.style.display = 'block'
      const tooltipWidth = tooltipEl.offsetWidth
      const tooltipHeight = tooltipEl.offsetHeight
      tooltipEl.style.visibility = 'visible'

      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight

      const offsetX = 15
      const offsetY = 15

      let left = mousePosition.x + offsetX
      let top = mousePosition.y + offsetY

      if (left + tooltipWidth > viewportWidth - 10) {
        left = mousePosition.x - tooltipWidth - offsetX
      }
      if (left < 10) {
        left = 10
      }
      if (top + tooltipHeight > viewportHeight - 10) {
        top = mousePosition.y - tooltipHeight - offsetY
      }
      if (top < 10) {
        top = 10
      }

      tooltipEl.style.left = `${left}px`
      tooltipEl.style.top = `${top}px`
      tooltipEl.style.transform = 'none'
    }
  }, [tooltip, mousePosition])

  const handleHeaderClick = (column) => {
    if (column.sortable && onSort) {
      onSort(column.key)
    }
  }

  const openTooltipFor = (row, event) => {
    if (!allRows || !getTopPlayersForHero || !row.name) return

    const topPlayers = getTopPlayersForHero(allRows, row.name, 3, 3)
    if (topPlayers.length === 0) return

    if (event && event.clientX !== undefined) {
      setMousePosition({ x: event.clientX, y: event.clientY })
    } else if (event && event.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect()
      setMousePosition({ x: rect.left + 40, y: rect.bottom })
    }

    setTooltip({
      heroName: row.name,
      players: topPlayers
    })
  }

  const handleRowKeyDown = (event, row) => {
    if (!onRowClick) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onRowClick(row)
    }
  }

  if (!rows || rows.length === 0) {
    return (
      <div className={clsx('surface text-center py-10 text-ink-3', className)}>
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className={clsx('relative', className)} ref={tableRef}>
      <div className="surface overflow-hidden">
        <div className="overflow-x-auto scrollbar-visible">
          <table className="w-full">
            <caption className="sr-only">{caption || 'Tabla de datos'}</caption>
            <thead className="sticky top-0 z-20">
              <tr className="bg-elevated/70 backdrop-blur-sm">
                {columns.map((col) => {
                  const isSorted = sort?.key === col.key
                  const ariaSort = !col.sortable
                    ? undefined
                    : isSorted
                      ? sort.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'

                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={ariaSort}
                      className={clsx(
                        'px-3 py-2.5 text-[13px] font-medium text-ink-2 whitespace-nowrap',
                        col.key === 'name' ? 'text-left' : 'text-right'
                      )}
                    >
                      {col.sortable ? (
                        <button
                          type="button"
                          onClick={() => handleHeaderClick(col)}
                          className={clsx(
                            'inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 -mx-1.5 transition-colors hover:text-ink hover:bg-elevated',
                            isSorted && 'text-ink'
                          )}
                        >
                          <span className="truncate max-w-[110px] sm:max-w-none">{col.label}</span>
                          <SortIcon direction={isSorted ? sort.direction : null} />
                        </button>
                      ) : (
                        <span className="truncate max-w-[110px] sm:max-w-none">{col.label}</span>
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visibleRows.map((row, idx) => (
                <tr
                  key={row.name || idx}
                  onClick={() => onRowClick?.(row)}
                  onKeyDown={(e) => handleRowKeyDown(e, row)}
                  onMouseEnter={(e) => openTooltipFor(row, e)}
                  onMouseLeave={() => setTooltip(null)}
                  onFocus={(e) => openTooltipFor(row, e)}
                  onBlur={() => setTooltip(null)}
                  tabIndex={onRowClick ? 0 : undefined}
                  aria-label={onRowClick ? `Ver detalles de ${row.name || 'la fila'}` : undefined}
                  className={clsx(
                    'transition-colors',
                    onRowClick && 'cursor-pointer hover:bg-elevated/50 focus:bg-elevated/60 focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-soft'
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={clsx(
                        'px-3 py-2.5 text-[13px]',
                        col.key === 'name' ? 'text-left' : 'text-right'
                      )}
                    >
                      {renderCell ? renderCell(row, col) : (
                        <CellContent row={row} column={col} showHeroAvatar={showHeroAvatar} />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pageCount > 1 && (
          <div className="flex items-center justify-between gap-3 px-3 py-2.5 border-t border-line text-[13px] text-ink-3">
            <span aria-live="polite">
              Mostrando {safePage * pageSize + 1}–{Math.min((safePage + 1) * pageSize, totalRows)} de {formatNumber(totalRows)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={safePage === 0}
                className="grid place-items-center w-8 h-8 rounded-[var(--radius-ctl)] border border-line text-ink-2 hover:bg-elevated disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
                aria-label="Página anterior"
              >
                <Icon name="chevronLeft" size={15} />
              </button>
              <span className="px-1 tabular-nums">
                {safePage + 1} / {pageCount}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                disabled={safePage >= pageCount - 1}
                className="grid place-items-center w-8 h-8 rounded-[var(--radius-ctl)] border border-line text-ink-2 hover:bg-elevated disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
                aria-label="Página siguiente"
              >
                <Icon name="chevronRight" size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {tooltip && (
        <div
          ref={tooltipRef}
          className="fixed z-50 surface shadow-[var(--shadow-pop)] p-3 min-w-[240px] pointer-events-none"
        >
          <div className="mb-3 pb-2 border-b border-line">
            <div className="font-semibold text-ink truncate">{tooltip.heroName}</div>
          </div>

          <div className="flex items-center justify-between gap-4 text-[13px] font-medium text-ink-3 mb-2 pb-1 border-b border-line">
            <span>Jugador</span>
            <div className="flex items-center gap-3 shrink-0">
              <span>Partidas</span>
              <span>Win rate</span>
            </div>
          </div>

          <div className="space-y-1.5">
            {tooltip.players.map((player, idx) => (
              <div key={player.name} className="flex items-center justify-between gap-4 text-sm">
                <span className="text-ink-2 truncate">
                  {idx + 1}. {player.name}
                </span>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-ink text-right min-w-[50px] tabular-nums">{formatNumber(player.matches)}</span>
                  <Badge
                    variant={player.winRate >= 0.55 ? 'success' : player.winRate <= 0.45 ? 'danger' : 'default'}
                    size="sm"
                  >
                    {formatPercent(player.winRate)}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Renderizador por defecto de celda
 */
function CellContent({ row, column, showHeroAvatar = false }) {
  const value = row[column.key]

  if (column.key === 'name') {
    return (
      <div className="flex items-center gap-2">
        {showHeroAvatar && (
          <HeroAvatar
            name={value}
            role={row.role}
            size="sm"
            showBorder={true}
          />
        )}
        <span className="text-ink font-medium truncate max-w-[140px]" title={value}>
          {value}
        </span>
        {row.lowSample && (
          <Badge variant="warning" size="sm" title={row.confidenceNote}>
            ?
          </Badge>
        )}
      </div>
    )
  }

  if (column.key === 'winRate') {
    return (
      <Badge
        variant={value >= 0.55 ? 'success' : value <= 0.45 ? 'danger' : 'default'}
        className="text-xs"
      >
        {formatPercent(value)}
      </Badge>
    )
  }

  return (
    <span className="text-ink-2 tabular-nums">
      {formatCellValue(value, column.type)}
    </span>
  )
}
