# Geekos HotS Dashboard

**Versión:** 1.0.0

Dashboard interactivo para visualizar y analizar estadísticas multi-temporada (**2022–2026**) de *Heroes of the Storm* de la comunidad Geekos.

## 🚀 Instalación

```bash
# Instalar dependencias
npm install

# Ejecutar en modo desarrollo
npm run dev

# Construir para producción
npm run build

# Previsualizar build de producción
npm run preview
```

## 🌐 Despliegue en GitHub Pages

El proyecto está configurado para desplegarse automáticamente en GitHub Pages usando GitHub Actions.

### Configuración automática (recomendado)

1. **Habilita GitHub Pages en tu repositorio:**
   - Ve a `Settings` > `Pages` en tu repositorio de GitHub
   - En `Source`, selecciona `GitHub Actions`
   - Guarda los cambios

2. **Verifica el nombre del repositorio:**
   - Abre `vite.config.js`
   - Busca la línea con `const defaultRepoName = 'heroes2025'`
   - **Cámbialo** si tu repositorio tiene otro nombre
   - Si tu repositorio es de tipo usuario/organización (ej: `username.github.io`), cambia el `base` a `'/'` en lugar de `'/${defaultRepoName}/'`

3. **Haz push a la rama principal:**
   ```bash
   git add .
   git commit -m "Configurar GitHub Pages"
   git push
   ```

4. **Espera a que se complete el workflow:**
   - Ve a la pestaña `Actions` en tu repositorio
   - El workflow se ejecutará automáticamente y desplegará tu sitio
   - Tu sitio estará disponible en: `https://tu-usuario.github.io/nombre-del-repo/`

### Solución de problemas

**Error 404:**
- Verifica que el nombre del repositorio en `vite.config.js` coincida con el nombre real de tu repositorio
- Asegúrate de que GitHub Pages esté configurado para usar `GitHub Actions` como fuente
- Verifica que el workflow se haya completado exitosamente en la pestaña `Actions`

**Rutas no funcionan:**
- La navegación usa hash (`#/overview`, `#/heroes`, etc.) para funcionar correctamente en GitHub Pages y permitir URLs compartibles
- Si ves un 404 al cargar recursos, verifica que el `base` path en `vite.config.js` sea correcto (`'/'` para `username.github.io` o `'/nombre-del-repo/'` para otros repositorios)

**Imágenes no cargan:**
- Asegúrate de que el archivo `.nojekyll` esté presente en la carpeta `public/` (ya está incluido)
- Verifica que las imágenes estén en la carpeta `public/` y se hayan incluido en el commit

### Configuración manual (alternativa)

Si prefieres desplegar manualmente:

1. Construye el proyecto:
   ```bash
   npm run build
   ```
2. Configura GitHub Pages para usar la carpeta `dist` en `Settings` > `Pages`.
3. Asegúrate de actualizar el `base` path en `vite.config.js` antes de hacer build.

## 📁 Ubicación del CSV y recursos en `public/`

**IMPORTANTE:** El archivo CSV debe estar en la carpeta `public/` para que la aplicación pueda cargarlo.

```
proyecto/
├── public/
│   ├── structured_data.csv       ← CSV principal generado desde los replays
│   ├── players-card-images-index.json
│   ├── talents-index.json
│   ├── talent-dict-optimized.json
│   ├── talent-image-dict.json
│   ├── hero-images/              ← Retratos/avatares de héroes
│   ├── players-images/           ← Imágenes de jugadores/cartas
│   ├── talents/                  ← Iconos de talentos
│   ├── highlight-images/         ← Imágenes para highlights
│   ├── emotes/                   ← Iconos y emotes de premios/stats
│   ├── resources/                ← CSVs auxiliares (ej. tablas_awards.csv)
│   └── video/                    ← Clips opcionales para la presentación
├── src/
└── ...
```

Para actualizar el CSV desde el analizador de replays (`D:\Proyectos\heroes`):

```powershell
# Windows (PowerShell)
Copy-Item D:\Proyectos\heroes\structured_data.csv .\public\structured_data.csv -Force
```

## 📊 Formato del CSV

El CSV debe contener las siguientes columnas (al menos):

| Columna | Descripción | Ejemplo |
|---------|-------------|---------|
| Year | Año de la partida | 2026 |
| FileName | Nombre del archivo replay (incluye fecha) | 2023-12-01 23.18.12 Silver City.StormReplay |
| PlayerName | Nombre del jugador | WatchdogMan |
| HeroName | Nombre del héroe | Zul'jin |
| Role | Rol del héroe | Ranged Assassin, Tank, Bruiser, Healer, Support, Melee Assassin, Mage |
| Map | Nombre del mapa | Caverna perdida |
| GameTime | Duración de la partida | 00:30:59 |
| Winner | Resultado | Yes/No, true/false, 1/0, Win/Loss |
| HeroDamage | Daño a héroes | 360891 |
| TotalSiegeDamage | Daño de asedio total | 264961 |
| DamageTaken | Daño recibido | 133549 |
| HealingShielding | Curación/escudos | 0 |
| HeroKills | Kills | 7 |
| Assists | Asistencias | 22 |
| Takedowns | Takedowns totales | 30 |
| Deaths | Muertes | 4 |
| Experience | Experiencia | 41809 |
| SpentDead | Tiempo muerto | 00:02:45 |
| OnFire | Tiempo "on fire" | 00:13:51 |
| Award | Premio obtenido | mvp |

### Normalización y carga

- **Caché y progreso:** `loadCsv.js` y `useDataset.js` muestran el progreso de carga y gestionan caché para acelerar recargas.
- **Alias de jugadores:** `loadPlayersList.js` y `normalizeRow.js` unifican alias conocidos de la comunidad.
- **Winner:** Acepta `Yes/No`, `true/false`, `TRUE/FALSE`, `Win/Loss`, `1/0`, `Sí/No`.
- **GameTime / SpentDead / OnFire:** Acepta `mm:ss`, `hh:mm:ss` o segundos como número.
- **Números:** Valores vacíos o `NaN` se convierten a `0`.
- **Fechas:** Se extraen de `FileName` (`YYYY-MM-DD HH.MM.SS MapName.StormReplay`) o del formato antiguo `Year + Name`.
- **Roles:** Se asignan automáticamente basándose en el nombre del héroe.

## 🎮 Funcionalidades

### Navegación y filtros globales
- Enrutado por hash (`#/overview`, `#/heroes`, `#/stats`, `#/players`, `#/comparison`, `#/geekos`, `#/premios`, `#/premios-anuales`) compatible con recarga, botón *Atrás* y enlaces compartibles.
- Filtros por año/rango de fechas, mapa, rol, jugador, resultado (Victorias/Derrotas) y búsqueda por texto.

### Secciones del dashboard

1. **Resumen (`#/overview`):** KPIs generales, totales y tendencias de la comunidad.
2. **Héroes (`#/heroes`):** Rendimiento por héroe, highlights y detalles con estadísticas de talentos.
3. **Estadísticas (`#/stats`):** Tabla avanzada sorteable de métricas de héroes, selector de métrica, filtro por mínimo de partidas, **Wilson Score**, panel de detalles (`HeroDetailsDrawer`) y exportación a CSV/PNG.
4. **Jugadores (`#/players`):** Ranking de la comunidad, estadísticas de KDA, highlights y modal de detalle por jugador.
5. **Comparar (`#/comparison`):** Comparación de un jugador a través de múltiples años/temporadas.
6. **Geekos TCG (`#/geekos`):** Colección interactiva de cartas estilo TCG de los jugadores de la comunidad.
7. **Premios (`#/premios`):** Premios de la temporada (Hall of Fame) y modo de presentación cinematográfica fullscreen.
8. **Premios/Año (`#/premios-anuales`):** Premios agrupados por temporada y comparación entre años.

## 🖼️ Imágenes de Héroes

La aplicación muestra avatares de héroes en la tabla, gráficos (tooltips) y panel de detalles. Si no hay imagen disponible, se muestra un placeholder con las iniciales del héroe.

### Agregar imágenes manualmente

1. Coloca las imágenes en `public/hero-images/`
2. Usa el formato de nombre "slug": minúsculas, sin acentos, guiones en lugar de espacios
3. Formatos soportados: `.webp`, `.png`, `.jpg` (en ese orden de prioridad)

| Héroe | Archivo |
|-------|---------|
| Alexstrasza | `alexstrasza.png` |
| Li-Ming | `li-ming.png` |
| Lt. Morales | `lt-morales.png` |
| E.T.C. | `etc.png` |
| Kel'Thuzad | `kelthuzad.png` |
| The Lost Vikings | `the-lost-vikings.png` |

### Descarga automática (opcional)

1. Edita `hero-images.manifest.json` y añade URLs a cada héroe:
   ```json
   { "name": "Alexstrasza", "slug": "alexstrasza", "url": "https://ejemplo.com/alexstrasza.png" }
   ```
2. Ejecuta:
   ```bash
   npm run download:hero-images

   # Opciones:
   npm run download:hero-images -- --force    # Re-descarga existentes
   npm run download:hero-images -- --dry-run  # Solo muestra qué haría
   ```

## 🛠️ Tecnologías y Herramientas

- **React** v18.3.1 — Biblioteca de UI
- **Vite** v6.3.5 — Build tool y bundler
- **TailwindCSS** v4.1.10 — Framework de estilos CSS
- **Framer Motion** v12.24.7 — Animaciones
- **PapaParse** v5.5.3 — Parsing de archivos CSV
- **Recharts** v2.15.3 — Gráficos y visualización de datos
- **html-to-image** v1.11.13 — Exportación de gráficos a PNG
- **clsx** v2.1.1 — Utilidades de clases CSS
- **@vitejs/plugin-react** v4.5.2 y **@tailwindcss/vite** v4.1.10

## 📈 Wilson Score

La tabla de estadísticas de héroes utiliza **Wilson Score Lower Bound** para ranking de winrate. Esto penaliza a héroes con muy pocas partidas, evitando que un `2/2` (100%) aparezca por encima de un `80/100` (80%).

Los héroes con menos de 20 partidas se marcan con `?` indicando datos limitados.

## 🏅 Premios (Hall of Fame) y presentación

- El tablero de premios lee `tablas_awards.csv` desde `public/resources/` y calcula premios por año en `src/data/awardsByYear.js`.
- El CSV contiene varias tablas lado a lado: cada tabla inicia con el nombre del premio (por ejemplo `Top Kills`, `Top Hero Damage`, `Partida mas Corta`), luego sus headers y filas de datos, separadas por una columna vacía.
- Los nombres de premio reconocidos están definidos en `src/data/loadAwardsCSV.js`.

### Modo presentación cinematográfica

- En `Premios`, haz clic en el título **“HALL OF FAME”** para abrir la presentación fullscreen (ideal para ceremonia/stream).
- Controles: `→` o `espacio` avanza, `←` retrocede, `R` reinicia, `Esc` cierra. Incluye **skip rápido de videos**.
- Videos opcionales en `public/video/`:
  - `top_kills.mp4`, `top_damage.mp4`, `top_deaths.mp4`, `top_siege.mp4`, `top_assists.mp4`
  - `top_time_death.mp4`, `short_match.mp4`, `longest_match.mp4`, `top_tank.mp4`, `top_mercenaries.mp4`
  - `top_kills_whealer.mp4`, `top_damage_whealer.mp4`, `less_tank.mp4`, `top_globes.mp4`, `top_onfire.mp4`, `top_healing.mp4`
  - `top_exp.mp4`, `top_minion.mp4`, `top_selfhealing.mp4`
- Si falta un video, se muestra la intro/podio en modo texto sin romper la presentación.

## 🔧 Estructura del proyecto

```
src/
├── main.jsx
├── app/
│   ├── App.jsx
│   ├── routes.jsx
│   └── layout/
│       ├── FilterBar.jsx
│       ├── Header.jsx
│       └── SectionShell.jsx
├── components/
│   ├── AwardCard.jsx, Badge.jsx, BannerLoader.jsx, ChartCard.jsx
│   ├── ChartExportButton.jsx, Dialog.jsx, Emote.jsx, EmptyState.jsx
│   ├── HeroAvatar.jsx, HeroChartTooltip.jsx, HeroDetailsDrawer.jsx
│   ├── HeroFunnyBlocks.jsx, HeroMetricPicker.jsx, HeroModal.jsx
│   ├── Icon.jsx, KpiCard.jsx, LoadingState.jsx, PlayerAvatar.jsx
│   ├── PlayerModal.jsx, SearchInput.jsx, SectionHeader.jsx, Select.jsx
│   ├── SortableTable.jsx, Stat.jsx, TruncatedText.jsx, YearSelector.jsx
│   ├── geekos/
│   │   ├── GeekoCardModal.jsx
│   │   └── GeekoTCGCard.jsx
│   └── presentation/
│       ├── AwardIntroSlide.jsx
│       ├── AwardPodiumSlide.jsx
│       ├── AwardVideoIntro.tsx
│       ├── GroupedMatchPodiumSlide.jsx
│       ├── PresentationControls.jsx
│       ├── ProgressBar.jsx
│       └── index.js
├── data/
│   ├── awardsByYear.js, exportHelpers.js, filters.js
│   ├── heroHighlights.js, heroHighlightsJokes.js, heroMetrics.js, heroTalentStats.js
│   ├── loadAwardsCSV.js, loadAwardsForPresentation.js, loadCsv.js, loadPlayersList.js
│   ├── metrics.js, normalize.js, normalizeRow.js
│   ├── playerHighlights.js, playerHighlightsJokes.js
│   └── useDataset.js, yearComparison.js
├── pages/
│   ├── Overview.jsx
│   ├── Heroes.jsx
│   ├── Stats.jsx
│   ├── Players.jsx
│   ├── YearComparison.jsx
│   ├── Geekos.jsx
│   ├── Premios.jsx
│   ├── PremiosAnuales.jsx
│   └── Presentation.jsx
├── styles/
│   ├── index.css
│   └── tcg-cards.css
└── utils/
    ├── date.js, format.js, geekoCards.js, heroImage.js
    └── paths.js, slug.js, stats.js, talentImages.js
```

## 🎨 Créditos de Iconos

Los iconos utilizados en este proyecto son obra de los siguientes artistas:

- **Lorc** - http://lorcblog.blogspot.com
- **Delapouite** - https://delapouite.com
- **John Colburn** - http://ninmunanmu.com
- **Felbrigg** - http://blackdogofdoom.blogspot.co.uk
- **John Redman** - http://www.uniquedicetowers.com
- **Carl Olsen** - https://twitter.com/unstoppableCarl
- **Sbed** - http://opengameart.org/content/95-game-icons
- **PriorBlue**
- **Willdabeast** - http://wjbstories.blogspot.com
- **Viscious Speed** - http://viscious-speed.deviantart.com (CC0)
- **Lord Berandas** - http://berandas.deviantart.com
- **Irongamer** - http://ecesisllc.wix.com/home
- **HeavenlyDog** - http://www.gnomosygoblins.blogspot.com
- **Lucas**
- **Faithtoken** - http://fungustoken.deviantart.com
- **Skoll**
- **Andy Meneely** - http://www.se.rit.edu/~andy/
- **Cathelineau**
- **Kier Heyl**
- **Aussiesim**
- **Sparker** - http://citizenparker.com
- **Zeromancer** (CC0)
- **Rihlsul**
- **Quoting**
- **Guard13007** - https://guard13007.com
- **DarkZaitzev** - http://darkzaitzev.deviantart.com
- **SpencerDub**
- **GeneralAce135**
- **Zajkonur**
- **Catsu**
- **Starseeker**
- **Pepijn Poolman**
- **Pierre Leducq**
- **Caro Asercion**

## 📄 Licencia

MIT
