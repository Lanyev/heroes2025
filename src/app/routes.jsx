import { Overview } from '../pages/Overview'
import { Heroes } from '../pages/Heroes'
import { Stats } from '../pages/Stats'
import { Players } from '../pages/Players'
import { Premios } from '../pages/Premios'
import { PremiosAnuales } from '../pages/PremiosAnuales'
import { Geekos } from '../pages/Geekos'
import { YearComparison } from '../pages/YearComparison'
import { Icon } from '../components/Icon'

/**
 * Configuración de rutas del dashboard.
 * El enrutado es por hash (#/heroes) para no depender de librerías externas
 * y permitir URLs compartibles, botón "atrás" y recarga en la misma vista.
 */
export const routes = [
  {
    id: 'overview',
    label: 'Resumen',
    icon: 'dashboard',
    component: Overview,
    description: 'Totales y tendencias de la comunidad'
  },
  {
    id: 'heroes',
    label: 'Héroes',
    icon: 'hero',
    component: Heroes,
    description: 'Rendimiento por héroe'
  },
  {
    id: 'stats',
    label: 'Estadísticas',
    icon: 'chart',
    component: Stats,
    description: 'Métricas de héroes en tabla'
  },
  {
    id: 'players',
    label: 'Jugadores',
    icon: 'players',
    component: Players,
    description: 'Ranking de la comunidad'
  },
  {
    id: 'comparison',
    label: 'Comparar',
    icon: 'compare',
    component: YearComparison,
    description: 'Un jugador, varios años'
  },
  {
    id: 'geekos',
    label: 'Geekos TCG',
    icon: 'cards',
    component: Geekos,
    description: 'Colección de cartas'
  },
  {
    id: 'premios',
    label: 'Premios',
    icon: 'award',
    component: Premios,
    description: 'Premios de la temporada'
  },
  {
    id: 'premios-anuales',
    label: 'Premios/Año',
    icon: 'calendar',
    component: PremiosAnuales,
    description: 'Premios por temporada y comparación entre años'
  }
]

/**
 * Barra de navegación principal.
 * Enlaces reales (hash) con `aria-current` y estado activo por subrayado.
 *
 * @param {Object} props
 * @param {string} props.activeRoute
 */
export function TabNav({ activeRoute }) {
  return (
    <nav aria-label="Secciones del dashboard" className="border-b border-line bg-bg-2/70 relative z-20">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
        <div className="flex gap-1 sm:gap-2 overflow-x-auto py-1.5 sm:py-2 scrollbar-hide">
          {routes.map((route) => {
            const active = activeRoute === route.id
            return (
              <a
                key={route.id}
                href={`#/${route.id}`}
                aria-current={active ? 'page' : undefined}
                className={`
                  relative flex items-center gap-2 px-3 py-2 rounded-[var(--radius-ctl)] text-[13px] font-medium
                  transition-colors duration-150 whitespace-nowrap shrink-0
                  ${active
                    ? 'text-white bg-brand/18 border border-brand/45'
                    : 'text-ink-3 border border-transparent hover:text-ink hover:bg-elevated/60'}
                `}
              >
                <Icon name={route.icon} size={16} className="shrink-0" />
                <span>{route.label}</span>
              </a>
            )
          })}
        </div>
      </div>
    </nav>
  )
}

/**
 * Devuelve el componente de página para un id de ruta
 */
export function getRouteComponent(routeId) {
  const route = routes.find((r) => r.id === routeId)
  return route?.component || Overview
}

/**
 * Devuelve la ruta activa a partir del hash de la URL
 */
export function getRouteFromHash(hash) {
  const id = (hash || '').replace(/^#\/?/, '').split('?')[0]
  return routes.some((r) => r.id === id) ? id : 'overview'
}
