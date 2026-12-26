# Rediseño UI/UX — Alan Awards Dashboard

**Estado:** implementado · **Fecha:** 25 dic 2026 · **Documento de auditoría:** [`AUDITORIA_UI_UX.md`](./AUDITORIA_UI_UX.md)

Este documento resume **qué se cambió** respecto a la auditoría y cómo se validó. No sustituye a la auditoría: es el registro de la intervención.

---

## 1. Correcciones de los fallos más graves

| Hallazgo | Antes | Ahora |
|---|---|---|
| **Filtro sin resultados** | Pantalla en blanco: `EmptyState` devolvía `null` | `EmptyState` real con título, descripción y botón **Limpiar filtros** (`src/components/EmptyState.jsx`) |
| **Crash de hooks** | `return` antes de `useMemo`/`useReducedMotion` en Overview, Stats, Players → *"Rendered fewer hooks than expected"* | Todos los hooks se ejecutan antes de cualquier retorno; el estado vacío va al final |
| **Delta invertida** | "Δ (Último − Primero)" calculaba primero − último | `computeDelta` = valor del año más reciente − del más antiguo, con explicación visible del signo (`src/pages/YearComparison.jsx`) |
| **Modal tapado por la navegación** | El overlay heredaba el `z-index` del contenedor de la página | `Dialog` se monta en `document.body` con `createPortal` (`src/components/Dialog.jsx`) |
| **Header desincronizado** | `--app-header-h: 64px` con un header de 84 px | La variable se actualiza por breakpoint (64 / 80 / 84 px) y el header usa `height: var(--app-header-h)` |
| **Filtro global contradictorio** | Compactado, botón "Expandir" y "+" sin etiqueta en móvil | Fila de filtros siempre visible, con etiquetas, chips de filtros activos y "Limpiar todo" |
| **Filtro vs. página** | *Comparar* usaba años propios mientras la barra global filtraba por año | Aviso explícito: *"Esta página usa su propia selección de años e ignora el filtro global de año"* |
| **Medio-ingles** | "Geeko Year vs Year", "Records", "Matches in 2026" | Toda la interfaz en español: "Comparar años", "Récords", "Partidas en 2026", "Ratio de victorias" |
| **Error con rutas internas** | Mostraba `/public/structured_data.csv` y recargaba la página | Mensaje sin detalles de implementación y **Reintentar** que recarga los datos sin perder el estado |
| **Código muerto** | `Maps.jsx`, `TalentIcon.jsx` (vacío), `ComparisonKpiCard.jsx`, `PlayerDetailsDrawer.jsx`, `MetricCard.jsx` | Eliminados (a la papelera, recuperables). `Stats.jsx` pasó a estar **accesible** desde el menú |

---

## 2. Sistema de diseño

**Tokens (`src/styles/index.css`)** — bloque `@theme` de Tailwind v4: `bg`, `bg-2`, `surface`, `elevated`, `line`, `brand`, `accent`, `positive`, `negative`, `ink`… más `--chart-1/2/3`, `--chart-axis`, `--chart-label`, `--chart-grid` para los gráficos.

> Nota: el color se llama `--color-bg` y **no** `--color-base`, porque `text-base` es la utilidad de tamaño de fuente de Tailwind y el choque hacía que los títulos se pintaran del color del fondo.

**Componentes nuevos**

| Archivo | Qué resuelve |
|---|---|
| `src/components/Icon.jsx` | 29 iconos SVG propios (sustituyen a los emoji del sistema, que se veían distintos en cada SO) |
| `src/components/Stat.jsx` | Componente **único** de métrica (`hero` / `stat` / `tile`), con `hint` explícito y tonos semánticos |
| `src/components/Dialog.jsx` | Diálogo único: `role="dialog"`, `aria-modal`, foco inicial, trampa de foco, Escape, devolución del foco, scroll del fondo bloqueado, renderizado por portal |
| `src/components/EmptyState.jsx` | Estado vacío con causa y acción |
| `src/components/SortableTable.jsx` | Tabla única: `aria-sort` en cabeceras con `<button>`, `<caption>`, `scope="col"`, filas operables con teclado, tooltip que también aparece en `focus`, paginación de 25 filas |
| `src/components/Select.jsx` | `Select` con `htmlFor`/`id` + variantes `inline`, `Toggle` y `ChipButton` |

**Gráficos.** Los atributos SVG no admiten `var(--chart-1)`, así que el color se aplica con el contenedor `chart-primary`, que fija por selectores la serie, las barras, los ejes, la rejilla y los textos.

---

## 3. Navegación y flujos

- **Rutas por hash** (`#/heroes`, `#/players`, `#/comparison`…) sin dependencias externas: URL compartible, botón "atrás" del navegador y recarga en la misma vista.
- **Pestañas** con iconos SVG, `aria-current="page"` y desplazamiento horizontal con iconos siempre visibles.
- **Búsqueda global** en la cabecera: filtra héroes por nombre y deja un chip con opción de quitarla.
- **`<h1>` por sección** en el shell, con el contexto de datos ("89.968 filas de partida en el histórico"), y pie con etiquetas explícitas para no confundir *filas de partida* con *partidas*.
- Enlace **"Saltar al contenido"** y foco visible unificado en todos los controles.

---

## 4. Página a página

| Página | Cambios |
|---|---|
| **Resumen** | KPIs reorganizados (3 principales + 3 secundarios + 4 de combate), gráfico de roles sin codificar el valor por opacidad y con etiquetas numéricas, eje Y legible (120 px) |
| **Héroes** | Tarjetas legibles (antes 9 px), avatar que no se recorta, hover sin recorte, filtro por rol, orden por métrica, contador de resultados con `aria-live`, búsqueda global integrada |
| **Estadísticas** | Antes inalcanzable: ahora es una sección del menú, con selector de métrica, mínimo de partidas y Top N |
| **Jugadores** | Rankings escalados contra el máximo de su columna (el win rate ya no usa eje 0-100 %), tablas con cabeceras entendibles ("Daño prom.", "Daño máx. a héroe") y leyenda |
| **Comparar** | Traducida, delta corregida y explicada, aviso sobre el filtro global, límites de años (2-5) con aviso |
| **Geekos TCG** | Cartas activables con teclado, filtro por rareza con contadores, sin `<h1>` duplicado |
| **Premios** | Título que abre la presentación convertido en `<button>`, índice de categorías con contador y scroll suave, barra sticky arreglada |
| **Fichas (modales)** | `Dialog` con foco gestionado, KPIs con `<Stat>`, etiquetas en español, sin `console.*` |

---

## 5. Verificación

- `npm run build` **sin errores** (`✓ built`).
- Recorrido real en el navegador (1428 px) de Resumen, Héroes, Estadísticas, Jugadores, Comparar, Premios y la ficha de héroe.
- Comprobación en **390 px** (iframe de prueba): filtros desplazables, pestañas con iconos, KPIs a dos columnas y gráficos legibles.
- Barrido de código tras la intervención:

| Métrica | Antes | Ahora |
|---|---|---|
| `text-[10px]` | 32 | 0 |
| `<img>` sin `alt` | 17 | 0 |
| `aria-label` | 10 | 37 |
| `<div>/<span>` con `onClick` | 0 | 0 |
| Diálogos con gestión de foco | 0 | 1 componente común (`Dialog`) |
| Código muerto | 5 archivos | 0 |

**Pendiente a propósito:** `HeroDetailsDrawer.jsx` sigue duplicando `HeroModal.jsx` (lo usa *Estadísticas*). Conviene unificarlo en una siguiente iteración, junto con la exportación a CSV desde la cabecera de tabla y la vista de tarjetas para tablas en móvil.
