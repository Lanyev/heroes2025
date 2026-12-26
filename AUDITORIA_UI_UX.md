# Auditoría UI/UX — Alan Awards Dashboard (`D:\Proyectos\heroes2`)

**Fecha:** 25 dic 2026 · **Alcance:** análisis de la interfaz existente, sin modificar código de la app
**Stack detectado:** React 18 + Vite 6 + Tailwind v4 + Recharts + framer-motion + PapaParse (datos CSV estáticos en `public/`)

---

## 1. Resumen ejecutivo

La app **funciona y tiene una identidad visual fuerte** (tema oscuro, acentos índigo/ámbar, emote de HotS, modo presentación). El problema no es que sea fea: es que **no está diseñada como un producto**, sino como un conjunto de pantallas pegadas. Concretamente:

0. **Hay un fallo funcional en el flujo más común: "filtrar hasta cero resultados" deja la página en blanco o rompe React.** `EmptyState` devuelve `null` (`src/components/EmptyState.jsx:21`) y, además, `Overview`, `Stats`, `Players` y `Maps` hacen `return` **antes** de sus `useMemo`/`useReducedMotion` posteriores (violación del orden de hooks → *"Rendered fewer hooks than expected"*). El filtro no vacío es el camino que el usuario recorre constantemente.
1. **La navegación no escala.** Hay 6 pestañas como botones gigantes, sin URL, sin estado persistente y una de ellas ya está rota (Statistics no aparece en el menú aunque su código esté importado).
2. **Los filtros están escondidos y contradicen a las páginas.** La barra global arranca colapsada con un chip `Año: 2025` y un botón "Expandir" tirado a la derecha; en móvil ese botón es un `+` sin etiqueta. En la página *Comparación* el filtro global dice "Año 2025" mientras la página compara 2026 vs 2025.
3. **Hay dos verdades sobre "partidas".** El KPI dice `14.862 partidas`; el footer dice `89.968 partidas registradas`. Son filas CSV vs partidas, pero nada lo explica. La app tiene tres componentes de KPI distintos (`MetricCard`, `KpiCard`, `ComparisonKpiCard`) y dos modales de 38 KB casi idénticos.
4. **Legibilidad por debajo del suelo.** 32 usos de `text-[10px]`, 90 tarjetas de héroe con texto de 9 px, iconos de navegación que son emojis del sistema (distintos en cada SO), y `text-[10px]` en los títulos de KPI.
5. **Accesibilidad de la tabla es nula.** `<th onClick>` y `<tr onClick>` no son focusables, el tooltip de "mejores jugadores" sólo existe en hover de ratón, y hay **0 llamadas a `.focus()`** en toda la app: al abrir un modal el foco se queda atrás y el lector de pantalla no anuncia nada.
6. **Medio-ingles en la interfaz.** "Geeko Year vs Year", "Compare a single Geeko across multiple seasons", pestañas *Overview / Records / Consistency*, "Matches in 2026: 6 — Baja".

**Veredicto:** el rediseño no debe ser un *repintado*. Debe ser un **sistema de diseño + una arquitectura de información**, tackled en 3 fases (higiene → sistema → patrones). El 80 % del beneficio viene de las fases 0 y 1.

---

## 2. Cómo se evaluó (evidencia)

- App levantada en `npm run dev -- --port 5188` y recorrida con el navegador embebido: Overview, Héroes, Jugadores, Comparación.
- Vista móvil real verificada a **390 px** con un iframe de prueba (el viewport del iframe *es* el ancho del media query).
- Lectura del código de `src/app/**`, `src/pages/**`, `src/components/**`, `src/data/**`, `src/styles/**`.
- Conteos automáticos sobre `src/**/*.{jsx,tsx}`.

| Métrica de código | Valor | Lectura |
|---|---|---|
| `<div>/<span>` con `onClick` | 0 | ✅ correcto: se usa `<button>` |
| `aria-label` en toda la app | 10 | ⚠️ muy bajo |
| `<img>` sin `alt` | 17 | ⚠️ |
| Llamadas a `.focus()` | **0** | ❌ sin gestión de foco en modales/drawers |
| Manejadores de `Escape` | 13 | ✅ pero sin focus trap ni retorno de foco |
| `text-[10px]` | 32 | ❌ bajo el suelo de legibilidad (12 px) |
| Colores hexadecimales hardcodeados | 156 | ⚠️ el sistema de variables CSS existe pero se ignora |
| Iconos-emoji declarados en props | 23 | ⚠️ se renderizan distinto en cada SO |

---

## 3. Hallazgos por severidad

### 🔴 Alta — rompen la tarea principal

| # | Hallazgo | Evidencia | Impacto |
|---|---|---|---|
| **H0** | **Filtrar a cero resultados = pantalla en blanco (o crash).** `EmptyState` devuelve `null` y se usa en 7 páginas. Peor: retorno temprano **antes** de hooks posteriores → React lanza "Rendered fewer hooks than expected" al pasar de N filas a 0. | `src/components/EmptyState.jsx:21`; `src/pages/Overview.jsx:53-55` → hooks en `:64,72`; `src/pages/Stats.jsx:178-182`; `src/pages/Players.jsx:271-275`; `src/pages/Maps.jsx:18-44` | El flujo "filtrar" (el más frecuente) termina en pantalla vacía sin causa ni acción de salida |
| H1 | **Filtro global oculto y contradictorio.** Compacto por defecto (`isCompact = true`), botón "Expandir" descolgado a la derecha. En móvil (`<span className="sm:hidden">+</span>`) es un `+` sin etiqueta ni `aria-expanded`. En *Comparación* el chip dice "Año: 2025" mientras la página compara 2026 vs 2025. | `src/app/layout/FilterBar.jsx:14, 95-135, 124-130` | El usuario no sabe qué datos está viendo ni por qué cambian entre pestañas |
| H2 | **Ambigüedad de "partidas".** KPI `14.862` vs footer `89.968 partidas registradas` vs `22.974 jugadores` (> partidas). | `src/app/App.jsx:94-120` vs `src/pages/Overview.jsx:98-107` | Duda constante sobre qué mide cada número; es el dato central del producto |
| H3 | **Tabla sin accesibilidad de teclado.** Cabeceras ordenables con `<th onClick>` y filas con `<tr onClick>`: no son focables ni activables con Enter/Espacio. El tooltip de "top jugadores" sólo aparece con `onMouseEnter`. Sin `scope="col"`, sin `aria-sort`, sin `<caption>`. | `src/components/SortableTable.jsx:191, 202, 215, 164-176` | Imposible ordenar o abrir un jugador con teclado; inservible con lector de pantalla |
| H4 | **Sin foco al abrir modales.** 0 llamadas a `.focus()`, sin focus trap, sin `role="dialog"`/`aria-modal`; el fondo sólo se congela con `overflow: hidden` (el foco sigue libre detrás). El click en el backdrop cierra el modal → cierres accidentales. | `src/components/HeroModal.jsx:230-244`, `PlayerModal.jsx:242-256`, `HeroDetailsDrawer.jsx`, `PlayerDetailsDrawer.jsx`, `GeekoCardModal.jsx` | El foco queda en la página de fondo; el usuario con teclado "pierde" la pantalla |
| H5 | **Half-English en la UI.** Página *Comparación* titled "Geeko Year vs Year", subtítulo en inglés, sub-pestañas *Overview / Records / Consistency*, etiquetas "Matches in 2026: 6 — Baja / Alta". | `src/pages/YearComparison.jsx` (títulos y tabs) | Rompe la confianza; la app es una experiencia de comunidad en español |
| **H6** | **Header desincronizado con los modales.** `--app-header-h: 64px` pero el header real mide `h-16 sm:h-20 lg:h-[84px]`. Los 4 modales calculan su padding con la variable obsoleta → en desktop el modal queda 20 px por debajo del header y **tapa el logo**. | `src/styles/index.css:29` vs `src/app/layout/Header.jsx:8`; usos en `HeroModal.jsx:233`, `PlayerModal.jsx:245`, `HeroDetailsDrawer.jsx:63`, `YearComparison.jsx:835` | Solapamiento visual en cada ficha de héroe/jugador |
| **H7** | **La delta de *Comparación* tiene el signo invertido.** La columna se titula "Δ (Último - Primero)" pero se calcula `firstYear = selectedYears[last]` y `lastYear = selectedYears[0]`. | `src/pages/YearComparison.jsx:522-523` | Un dato correcto con el signo equivocado es peor que no mostrarlo |

### 🟠 Media — fricción y ruido visual

| # | Hallazgo | Evidencia |
|---|---|---|
| M1 | **Navegación frágil en móvil.** A 390 px la barra de pestañas desborda: "Geeko TCG" queda cortado y "Premios" es invisible. Sin indicador de scroll, sin degradado, sin menú hamburguesa. Además los iconos emoji se ocultan en móvil (`hidden sm:inline`), dejando botones de texto sin identidad. | `src/app/routes.jsx:67-84` (verificado a 390 px) |
| M2 | **90 tarjetas de héroe con micro-texto.** Cada tarjeta repite "Partidas / Win Rate" en ~9 px, sin separación visual entre el valor y la etiqueta. Sin paginación: scroll infinito de 15 filas. | `src/pages/Heroes.jsx`, `src/components/HeroAvatar.jsx` |
| M3 | **Codificación visual invertida en el gráfico de roles.** La opacidad de la barra codifica el valor (`rgba(99,102,241, valor/máx)`), así que *más* = más brillante y *menos* casi desaparece; "Support" queda invisible. | `src/pages/Overview.jsx:44-51, 386-388` |
| M4 | **Rótulos de eje truncados.** `YAxis width={80}` corta "Ranged Assassin" en dos líneas; las etiquetas del eje X van rotadas -45° con `fontSize={10}` y se solapan en pantallas estrechas. | `src/pages/Overview.jsx:289-302, 359-366` |
| M5 | **Color sin semántica.** Los dos rankings de *Jugadores* usan índigo y ámbar sin relación con nada; el eje de Win Rate va de 0 a 100 %, lo que aplasta las diferencias reales (49 % vs 42 % se ven casi iguales). | `src/pages/Players.jsx` (charts) |
| M6 | **Columna de la tabla cortada.** `minWidth = columnas × 100px` fuerza scroll horizontal en tablas de 12+ columnas; el encabezado se trunca a `max-w-[80px]` y no hay primera columna fija al hacer scroll. | `src/components/SortableTable.jsx:185, 202` |
| M7 | **Filtro invisible alterando el resultado.** Con el filtro "Geekos" activo, *Tabla de Jugadores* muestra "9 jugadores" mientras el footer dice 22.974 — sin explicación visible del recorte. | `src/pages/Players.jsx` + `src/app/App.jsx:101-105` |
| M8 | **Ruido de micro-insights sin contexto.** "Bueno", "Normal", "Excelente" se calculan con umbrales fijos dentro de `MetricCard` (win rate > 55 % = "Muy alto"), sin decir contra qué población. | `src/components/MetricCard.jsx:16-58` |
| M9 | **Interiores vacíos en Overvew.** 3 tarjetas grandes + 3 centradas en un grid de 6 columnas deja huecos muertos; las 4 tarjetas de "Estadísticas de Combate" quedan con alturas distintas porque unas llevan línea extra. | `src/pages/Overview.jsx:92-196` |
| M10 | **Coste de render.** `MetricCard` usa `useMemo` para devuelve objetos de clases *y* `motion` con `key={value}` por tarjeta; en la vista de Héroes son 90 tarjetas animadas. | `src/components/MetricCard.jsx:90-167, 225-245` |
| M11 | **El mismo dato se pinta de dos colores.** El win rate es verde/rojo con umbral 0.55/0.45 en unos sitios y 0.50 en otros → el mismo 50 % es "verde" en la tabla y "neutro" en el modal. | `SortableTable.jsx:321` (0.55) vs `HeroModal.jsx:274,306` (0.50), `PlayerModal.jsx:290,322`, `Heroes.jsx:219-220` |
| M12 | **Estilos de tooltip muertos.** El CSS global define `.recharts-default-tooltip` con `!important` sobre fondo, borde y color de ítems: los ~14 `contentStyle` inline de los charts **no aplican** (gana el `!important`), y el CSS global pisa también los tooltips con componente propio (`HeroChartTooltip`). | `src/styles/index.css:263-278` vs `Overview.jsx:305-312, 368-375`, `Players.jsx:325-332, 385-392`, `Stats.jsx:268-275…` |
| M13 | **Existe un filtro de búsqueda global en el estado que no tiene ningún input en la UI.** `filters.search` está cableado y aplicado, pero ningún componente lo expone. | `src/data/filters.js:34, 83-90` |
| M14 | **El hover-lift de las tarjetas de héroe se recorta.** `.hero-card` usa `overflow: hidden` y a la vez `transform: translateY(-6px) scale(1.02)`: la elevación se corta contra el contenedor. | `src/styles/index.css:655, 698` + `src/pages/Heroes.jsx:113` |
| M15 | **Etiquetas sin `htmlFor`/`id`** en `Select`, `SearchInput` y `HeroMetricPicker` → controles sin nombre accesible. (El checkbox "Geekos" sí está bien etiquetado y sirve de patrón.) | `src/components/Select.jsx:16-18`, `SearchInput.jsx:15`, `HeroMetricPicker.jsx:38-41` vs `FilterBar.jsx:225-239` |
| M16 | **El filtro de *Premios* es `sticky` dentro de un contenedor que nunca scrollea** (scrollea el `body`) → el sticky no se comporta como se espera y puede tapar contenido. | `src/pages/Premios.jsx:329-330, 388` |
| M17 | **El error filtra rutas internas y "Reintentar" recarga toda la página**, perdiendo pestaña, filtros y scroll. | `src/components/LoadingState.jsx:69-77` + `src/app/App.jsx:68, 81` |
| M18 | **El banner de carga bloquea el scroll 2,5 s y su "saltar" es un `<div onClick>`**: un usuario de teclado queda atrapado. | `src/components/BannerLoader.jsx:28, 66-88` |
| M19 | **Doble scroll anidado** en tablas de jugadores y stats (`overflow-y-auto` + `overflow-x-auto` dentro del `overflow-x-auto` de `SortableTable`), con cabecera sticky que pierde contexto al desplazar. | `src/pages/Players.jsx:420`, `Stats.jsx:456` + `SortableTable.jsx:184-186` |
| M20 | **Modo presentación: controles que nunca reaparecen en táctil** (la actividad sólo escucha `mousemove`/`keydown`), teclas capturadas globalmente aunque haya un diálogo abierto, y atajos con contraste ~2.5:1. | `src/components/presentation/PresentationControls.jsx:21-50`, `src/pages/Presentation.jsx:249-275, 390-404` |

### 🟡 Baja — deuda y limpieza

| # | Hallazgo | Evidencia |
|---|---|---|
| B1 | **Código muerto**: `Stats.jsx` (19 KB) está importado en `routes.jsx:3` pero su ruta está comentada; `Maps.jsx` (9,4 KB) no se importa en ningún sitio; `TalentIcon.jsx` está vacío (0 bytes). | `src/app/routes.jsx:25-30`, `src/pages/Maps.jsx`, `src/components/TalentIcon.jsx` |
| B2 | **Sin routing real.** La navegación es `useState` en `App.jsx`: no hay URL, ni historial del navegador, ni deep-links, ni botón "atrás" hacia una vista concreta. | `src/app/App.jsx:13, 51-54` |
| B3 | **Tres componentes de KPI** (`MetricCard`, `KpiCard`, `ComparisonKpiCard`) y **dos modales** (`HeroModal` 38 KB / `PlayerModal` 37 KB) casi paralelos: cualquier mejora hay que aplicarla dos veces. | `src/components/` |
| B4 | **156 colores hexadecimales** frente al sistema de variables CSS ya existente (`--bg-surface-1`, `--bg-layer-mid`, `--accent`…), que se usa sólo parcialmente. | `src/styles/index.css:5-65` vs hex en `.jsx` |
| B5 | **Iconos = emojis del sistema**: se ven distintos en cada SO y en el screenshot los emojis salen en escala de grises. `MetricCard` ya tiene un caso especial para `⏳` y `⏱️` con PNG propio. | `src/components/MetricCard.jsx:264-299`, `src/app/routes.jsx:18-50` |
| B6 | **App sin `<title>` por sección** y sin `aria-label` en el landmark principal ni `lang` por página. | `index.html:7` |
| B7 | **18 `<img>` sin `alt`** (emotes, avatares, logos). | `src/components/**` |

### 🔁 Duplicación estructural (el coste real del rediseño)

| Patrón repetido | Veces | Ubicaciones |
|---|---|---|
| Tabla "Rendimiento por mapa" | 5 | `HeroModal.jsx:479-507`, `PlayerModal.jsx:706-734`, `PlayerDetailsDrawer.jsx:243-271`, `HeroDetailsDrawer.jsx:260-288`, `Maps.jsx:189-227` |
| Lógica de ordenación de columnas | 5 | `Heroes.jsx:54-85`, `Stats.jsx:71-103`, `Players.jsx:160-191`, `HeroModal.jsx:553-564`, `PlayerModal.jsx:665-676` |
| Relleno de barras "color por opacidad = valor" | 4 | `Overview.jsx:48-51`, `Stats.jsx:134-151`, `Players.jsx:142-150`, `Maps.jsx:53-61` |
| `contentStyle` de tooltip de Recharts | 14 | `Overview.jsx:305-312, 368-375`, `Stats.jsx:268-275, 336-343, 407-414`, `Players.jsx:325-332, 385-392`, `Maps.jsx:99-104, 160-167`, `HeroModal.jsx:437-442`, `PlayerModal.jsx:578-583` |
| Cabecera de tabla ordenable reimplementada | 5 | `SortableTable.jsx:191`, `HeroModal.jsx:518-549`, `PlayerModal.jsx:630-661`, `HeroDetailsDrawer.jsx:299-330`, `PlayerDetailsDrawer.jsx` |
| Componentes de KPI | 3 (+1 muerto) | `MetricCard` (348 líneas), `KpiCard` (90), `ComparisonKpiCard` (nunca importado) |
| Modales/drawers de ficha | 4 (+1 no usado) | `HeroModal` (757 líneas) ↔ `HeroDetailsDrawer` (364) implementan **lo mismo**; igual `PlayerModal` (717) ↔ `PlayerDetailsDrawer` (272) |
| Selectores de año con semánticas distintas | 3 | `FilterBar.jsx:160-184` (selección única), `YearSelector.jsx:62-90` (múltiple 2-5, color por año), `YearComparison.jsx:363-368` |
| Contenedor de modal (gradiente + blur + rounded) | 5 | `HeroModal.jsx:241`, `PlayerModal.jsx:253`, `HeroDetailsDrawer.jsx:71`, `YearComparison.jsx:838` |
| Animaciones: CSS keyframes vs framer-motion | 2 sistemas | `styles/index.css:188-505` (~20 keyframes, **no respetan `prefers-reduced-motion`**) frente a `framer-motion` (sí lo respeta) |

**Consecuencia:** cualquier mejora de UI (un token nuevo, un radio, un focus ring, una traducción) hay que aplicarla **5-14 veces**. Este es el argumento central para hacer el rediseño *por sistema*, no *pantalla por pantalla*.

---

## 4. Plan de rediseño

### 4.1 Objetivo de diseño en una frase

> Una app de esports donde **en 5 segundos** se entiende qué se está viendo, y en **dos clics** se llega al jugador o al héroe que se busca.

### 4.2 Sistema de diseño (capa base)

**Tokens.** Consolidar todo en `styles/index.css` como variables de Tailwind v4 (`@theme`), y eliminar hex sueltos:

```css
@theme {
  --color-bg-base:  #0b1120;
  --color-surface-1: #131c2e;   /* tarjetas */
  --color-surface-2: #0f1728;   /* tablas / paneles hundidos */
  --color-line:      #1f2a40;
  --color-brand:     #6366f1;   /* acción / selección */
  --color-accent:    #f59e0b;   /* sólo "destacado" */
  --color-pos:       #10b981;
  --color-neg:       #f43f5e;
  --text-1: #f8fafc;  --text-2: #94a3b8;  --text-3: #64748b;
  --radius-card: 14px;  --radius-pill: 999px;
  --space-section: 24px;
}
```

**Reglas duras** (las que hoy se incumplen en 156 sitios):
- Escala tipográfica mínima: `12px` (etiqueta) / `14px` (cuerpo) / `16px` (valor secundario) / `28-40px` (valor KPI). **Nada por debajo de 12 px.**
- **3 tamaños de card**, no 5: `hero` (KPI principal), `stat` (KPI secundario), `tile` (dato compacto). Un solo componente.
- **Un solo acento semántico**: índigo = acción/selección. Ámbar = "destacado" y nada más. Verde/rojo = bueno/malo únicamente.
- Iconografía: SVG inline propio (`src/components/icons/`), nunca emoji. Se eliminan los 23 `icon:` con emoji y el caso especial `⏳`/`⏱️`.
- Radios y sombras: 3 sombras (`sm/md/lg`) derivadas de las que ya existen en `index.css:37-64`.

### 4.3 Arquitectura de información

**Shell nuevo** (sticky, 64 px):

```
┌──────────────────────────────────────────────────────────┐
│ [logo] Alan Awards      [ 🔍 buscar jugador o héroe ]   │  ← header con búsqueda global
├──────────────────────────────────────────────────────────┤
│  Resumen │ Héroes │ Jugadores │ Comparar │ Premios    │  ← tabs con underline, no botones
├──────────────────────────────────────────────────────────┤
│ [Año ▾] [Mapa ▾] [Rol ▾] [Resultado ▾]  ●Geekos   [Limpiar] │  ← filtros SIEMPRE visibles
├──────────────────────────────────────────────────────────┤
│  contenido                                                │
└──────────────────────────────────────────────────────────┘
```

Decisiones concretas:
1. **Navegación por *tabs* reales con `role="tablist"`** y **underline animado** (ya existe la animación `tabUnderline` en `index.css:228-247`, sin usar). Se elimina el aspecto "botón grande" actual.
2. **Rutas con URL**: `react-router` (o un `hashchange` mínimo) para que exista *atrás*, deep-link y recarga en la misma vista. Es la mayor mejora de usabilidad por línea de código.
3. **Búsqueda global en el header** que filtra y lleva a Héroes/Jugadores. Hoy el usuario tiene que entrar a cada pestaña y usar el buscador local.
4. **`<Stat>` indica su contexto**: cada tarjeta de la cabecera lleva un chip con el nombre de la pestaña y el rango activo ("Overview · 2025 · 9 Geekos"). Se elimina la contradicción con "Comparación".
5. **Filtros siempre visibles** en una sola fila con la etiqueta dentro del control (patrón "combobox con etiqueta"). El modo compacto deja de existir; si hace falta, en móvil va en un *sheet* inferior con el estado siempre resumido en chips bajo el header.
6. **Comparación** consume el filtro global de año o lo desactiva explícitamente con un aviso ("Esta página gestiona sus propios años").

### 4.4 Patrones de componente a rehacer

| Componente actual | Problema | Nuevo patrón |
|---|---|---|
| `MetricCard` (tiers A/B/C + `priority` + `microInsight`) | 5 tamaños, umbrales duros sin contexto | **`<Stat>`**: un componente, prop `variant: hero|stat|tile`, prop `hint` explícita (texto con fuente: "vs. promedio 2025"), micro-insight calculado contra la población, no absoluto |
| `KpiCard` / `ComparisonKpiCard` | Duplican `MetricCard` | Se eliminan; todo pasa por `<Stat>` |
| `SortableTable` | Orden por clic en `<th>`, tooltip de hover, scroll sin columna fija | `<th>` con `<button>` + `aria-sort`, primera columna *sticky*, tooltip también en *focus*, contador de filas, `empty state` con acción, columnas configurables y persistentes, exportar CSV (ya hay `exportHelpers.js`) |
| `HeroModal` / `PlayerModal` | 38 KB cada uno, casi gemelos | Un `<DetailDrawer>` parametrizado por tipo (ficha de héroe / de jugador), con `role="dialog"`, `aria-modal`, foco inicial, *focus trap*, cierre con `Escape` y devolución del foco al disparador |
| Barras de ranking | Color sin semántica, escalas que aplastan diferencias | Barras contra el **máximo de la columna** (no 0-100 %), etiqueta con el valor dentro, color de acento único, orden por defecto = el de la métrica |
| Gráfico de roles | Opacidad = valor (invertido) | Color de acento con opacidad **constante**; el valor se codifica en la longitud, y las categorías pequeñas van a una lista aparte ("Support — 212 partidas") |

### 4.5 Responsive (390 px verificado)

| Móvil hoy | Móvil propuesto |
|---|---|
| Tabs desbordan, "Premios" invisible | Tabs con scroll-snap + degradado de fin + indicador "· · ·" |
| Iconos de tab ocultos | Icono + texto siempre (SVG, 16 px) |
| KPIs a una columna, emojis gigantes | Grid 2 col con `<Stat variant="tile">`; el KPI hero a ancho completo |
| Filtro = botón `+` | Botón "Filtros (2)" que abre un sheet; chips activos siempre visibles debajo |
| 90 tarjetas de héroe en scroll infinito | Grid 2 col, filtros por rol arriba, "cargar más" a 24 y paginación real en tablas |
| Tabla con scroll horizontal de 1200 px | En móvil la tabla pasa a **tarjetas** (una por fila) o columnas prioritarias con "ver más" |

### 4.6 Roadmap

**Fase 0 — Higiene (1–2 días, riesgo bajo, sin tocar la arquitectura)**
- [ ] **Implementar `EmptyState`** (hoy devuelve `null`) con título, descripción y botón "Limpiar filtros".
- [ ] **Corregir el orden de hooks** en `Overview`, `Stats`, `Players`, `Maps`: todo hook antes de cualquier `return`; el estado vacío va a un componente hijo.
- [ ] **Sincronizar `--app-header-h`** con el header real (o medirlo) para que los modales no se solapen.
- [ ] **Invertir/corregir el signo de la Δ** de *Comparación* para que coincida con su etiqueta.
- [ ] **Unificar los umbrales de color** del win rate (0.55/0.45) en todos los componentes.
- [ ] Traducir *Comparación* al español y unificar mayúsculas/minúsculas en toda la app.
- [ ] Bajar todo `text-[10px]` a `text-xs` (32 sitios) y subir los rótulos de tarjeta de héroe.
- [ ] Quitar `Stats` de `routes.jsx` o activarlo; borrar `Maps.jsx` y `TalentIcon.jsx`.
- [ ] Poner `alt` a los 18 `<img>`, `aria-label` a los botones de icono y `htmlFor`/`id` a `Select`/`SearchInput`/`HeroMetricPicker`.
- [ ] Corregir el pie: "89.968 filas de partida · 14.862 partidas · 22.974 jugadores" con etiquetas explícitas.
- [ ] Arreglar la codificación por opacidad del gráfico de roles y el `minWidth` de la tabla.
- [ ] Dejar de filtrar la ruta del CSV en el mensaje de error y que "Reintentar" reintente la carga sin recargar la página.

**Fase 1 — Sistema de diseño (3–5 días)**
- [ ] Tokens `@theme` + migrar los 156 hex a variables.
- [ ] Un único componente `<Stat>` y eliminar `KpiCard` / `ComparisonKpiCard`.
- [ ] Un único `<DataTable>` y un único `<Dialog>`: matan de golpe 5 copias de la tabla de mapas, 5 de ordenación, 4 de color-por-opacidad y 14 de estilos de tooltip.
- [ ] Iconos SVG propios (24 iconos: héroe, jugador, mapa, trofeo, filtro, buscar…).
- [ ] Escala tipográfica y escala de espaciado formal; una sola sombra por nivel.

**Fase 2 — Flujos (4–6 días)**
- [ ] Header con búsqueda global.
- [ ] Tabs con `role="tablist"` + URL por ruta.
- [ ] Fila de filtros siempre visible (desktop) / sheet (móvil), con estado visible en todas las pestañas.
- [ ] Tabla nueva: `aria-sort`, columna fija, *focus* en tooltip, paginación, exportar.
- [ ] `<DetailDrawer>` unificado con gestión de foco; *focus trap* + `Escape` + retorno de foco.

**Fase 3 — Pulido (2–3 días)**
- [ ] Sistema de gráficos: escala, color semántico, tooltips unificados.
- [ ] Micro-copys: "Good/Bad" traducidos y con contexto ("por encima del promedio de la comunidad").
- [ ] Estados vacíos con acción ("Sin partidas en 2026 · ver 2025").
- [ ] Animación de entrada por sección, respetando `prefers-reduced-motion` (ya se usa en `Overview.jsx:24`).

**Riesgos a vigilar**
- El dataset es grande (89.968 filas): cualquier cambio en el filtrado o en `applyFilters` afecta al tiempo de carga. Medir antes/después.
- `Presentation` (modo podio, 4 componentes, ~64 KB) vive dentro de *Premios*; el rediseño de *Premios* no debe romperlo.
- La app se despliega con GitHub Pages (`public/.nojekyll`, `vite.config.js` con `base`): comprobar que el *base path* sigue funcionando con las nuevas rutas (hash routing o `base` correcto).

---

## 5. Cómo medir el éxito

| Métrica | Hoy | Objetivo |
|---|---|---|
| Clics para llegar a un jugador desde el inicio | 2 (pestaña → buscador) | 1 (búsqueda global) |
| Páginas que no se pueden alcanzar por teclado | todas las tablas | 0 |
| Elementos con texto < 12 px | 32 + 90 tarjetas | 0 |
| Colores hex fuera del sistema de tokens | 156 | 0 |
| Textos en inglés | 1 sección completa | 0 |
| Profundidad máxima de scroll (móvil) | ~6 pantallas | ~3 pantallas |

---

*Documento generado a partir de inspección del código y de ejecución real de la app en escritorio (1851 px) y móvil (390 px). No se modificó ningún archivo de la aplicación.*
