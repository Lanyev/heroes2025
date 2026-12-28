/**
 * Premios por año (temporadas).
 *
 * Calcula los rankings de premios de cada año a partir del histórico de partidas,
 * limitado a los jugadores de la comunidad Geekos, y permite comparar un año
 * con los años ANTERIORES (nunca con los posteriores).
 *
 * Reglas de cálculo (verificadas contra el CSV curado de 2025):
 * - Sólo jugadores Geekos (resources/players.json).
 * - Se descartan las partidas de menos de 4 minutos (partidas abortadas / incompletas).
 * - Cada premio muestra las 5 mejores marcas distintas por jugador + héroe.
 *   Es decir: una entrada por combinación (jugador, héroe), con su mejor partida del año.
 * - Los premios "Less ..." se ordenan de menor a mayor (menor daño / menor curación).
 */

/**
 * Duración mínima de partida válida.
 *
 * - Los premios de estadística ignoran las partidas muy cortas (< 10 min): son
 *   "partidas de/training lobby" donde un solo jugador arrastra al equipo y
 *   falsea las marcas (p. ej. 59 asistencias en una partida de 6 minutos).
 * - Los premios "Less ..." y los de duración de partida sí aceptan partidas
 *   cortas a partir de 4 minutos (si no, no existiría ningún dato válido).
 */
export const MIN_GAME_SECONDS = 600
export const MIN_SHORT_GAME_SECONDS = 240

/** Número de entradas por premio. */
export const AWARD_SIZE = 5

/**
 * Categorías de premios (mismas del módulo "Premios" 2025).
 */
export const AWARD_CATEGORIES = [
  {
    id: 'combat',
    label: 'Combate',
    icon: 'sword',
    title: 'Estadísticas de combate'
  },
  {
    id: 'healer',
    label: 'Healers',
    icon: 'heart',
    title: 'Estadísticas de sanadores'
  },
  {
    id: 'tank',
    label: 'Tanks',
    icon: 'shield',
    title: 'Estadísticas de tanques'
  },
  {
    id: 'pve',
    label: 'PvE',
    icon: 'target',
    title: 'Estadísticas de PvE y recursos'
  },
  {
    id: 'match',
    label: 'Partidas',
    icon: 'clock',
    title: 'Records de partidas'
  }
]

/**
 * Definición de cada premio.
 * metric: campo de la fila normalizada.
 * direction: 'desc' (mayor es mejor) | 'asc' (menor es mejor).
 * role: filtra por rol de héroe (Tank / Healer).
 */
export const AWARD_DEFINITIONS = [
  // --- Combate ---
  {
    id: 'top-kills',
    name: 'Top Kills',
    valueLabel: 'Kills',
    metric: 'heroKills',
    direction: 'desc',
    category: 'combat',
    color: 'red',
    icon: '⚔️'
  },
  {
    id: 'top-hero-damage',
    name: 'Top Hero Damage',
    valueLabel: 'Daño',
    metric: 'heroDamage',
    direction: 'desc',
    category: 'combat',
    color: 'orange',
    icon: '💥'
  },
  {
    id: 'top-deaths',
    name: 'Top Deaths',
    valueLabel: 'Muertes',
    metric: 'deaths',
    direction: 'desc',
    category: 'combat',
    color: 'gray',
    icon: '☠️'
  },
  {
    id: 'top-time-death',
    name: 'Top Time Death',
    valueLabel: 'Tiempo Muerto',
    metric: 'spentDeadSeconds',
    direction: 'desc',
    isTime: true,
    category: 'combat',
    color: 'gray',
    icon: '💀'
  },
  {
    id: 'top-pct-time-death',
    name: 'Top % Tiempo Muerto',
    valueLabel: '% de la partida muerto',
    metric: 'deadPct',
    direction: 'desc',
    category: 'combat',
    color: 'gray',
    icon: '⏱️',
    // Porcentaje de la duración de la partida que el jugador estuvo muerto
    valueFn: (row) =>
      row.gameTimeSeconds > 0 ? (row.spentDeadSeconds / row.gameTimeSeconds) * 100 : 0,
    displayFn: (value) => `${value.toFixed(1)}%`
  },
  {
    id: 'top-assists',
    name: 'Top Assists',
    valueLabel: 'Asistencias',
    metric: 'assists',
    direction: 'desc',
    category: 'combat',
    color: 'blue',
    icon: '🤝'
  },

  // --- Healers ---
  {
    id: 'top-healing',
    name: 'Top Healing',
    valueLabel: 'Curación',
    metric: 'healingShielding',
    direction: 'desc',
    role: 'Healer',
    category: 'healer',
    color: 'green',
    icon: '💚'
  },
  {
    id: 'less-healing',
    name: 'Less Healing',
    valueLabel: 'Curación',
    metric: 'healingShielding',
    direction: 'asc',
    role: 'Healer',
    minSeconds: MIN_SHORT_GAME_SECONDS,
    category: 'healer',
    color: 'red',
    icon: '💔'
  },
  {
    id: 'top-self-healing',
    name: 'Top Self Healing',
    valueLabel: 'Auto-curación',
    metric: 'selfHealing',
    direction: 'desc',
    category: 'healer',
    color: 'lime',
    icon: '🩹'
  },
  {
    id: 'top-kills-w-healer',
    name: 'Top Kills W/Healer',
    valueLabel: 'Kills',
    metric: 'heroKills',
    direction: 'desc',
    role: 'Healer',
    category: 'healer',
    color: 'pink',
    icon: '💉'
  },
  {
    id: 'top-damage-w-healer',
    name: 'Top Damage W/Healer',
    valueLabel: 'Daño',
    metric: 'heroDamage',
    direction: 'desc',
    role: 'Healer',
    category: 'healer',
    color: 'pink',
    icon: '⚕️'
  },

  // --- Tanks ---
  {
    id: 'top-tank-damage',
    name: 'Top Tank Damage',
    valueLabel: 'Daño Recibido',
    metric: 'damageTaken',
    direction: 'desc',
    role: 'Tank',
    category: 'tank',
    color: 'cyan',
    icon: '🛡️'
  },
  {
    id: 'less-tank-damage',
    name: 'Less Tank Damage',
    valueLabel: 'Daño Recibido',
    metric: 'damageTaken',
    direction: 'asc',
    role: 'Tank',
    minSeconds: MIN_SHORT_GAME_SECONDS,
    category: 'tank',
    color: 'lightblue',
    icon: '🪶'
  },

  // --- PvE ---
  {
    id: 'top-siege-damage',
    name: 'Top Siege Damage',
    valueLabel: 'Daño Siege',
    metric: 'siegeDamage',
    direction: 'desc',
    category: 'pve',
    color: 'brown',
    icon: '🏰'
  },
  {
    id: 'top-mercenaries',
    name: 'Top Capturas Mercenarios',
    valueLabel: 'Capturas',
    metric: 'mercCampCaptures',
    direction: 'desc',
    category: 'pve',
    color: 'green',
    icon: '👹'
  },
  {
    id: 'top-exp',
    name: 'Top Exp',
    valueLabel: 'Experiencia',
    metric: 'experience',
    direction: 'desc',
    category: 'pve',
    color: 'gold',
    icon: '📈'
  },
  {
    id: 'top-minion-killer',
    name: 'Top Minion Killer',
    valueLabel: 'Daño a Minions',
    metric: 'minionDamage',
    direction: 'desc',
    category: 'pve',
    color: 'amber',
    icon: '🗡️'
  },
  {
    id: 'top-globitos',
    name: 'Top Globitos',
    valueLabel: 'Globos',
    metric: 'regenGlobes',
    direction: 'desc',
    category: 'pve',
    color: 'purple',
    icon: '🔮'
  },

  // --- Partidas ---
  {
    id: 'partida-mas-corta',
    name: 'Partida mas Corta',
    valueLabel: 'Duración',
    metric: 'gameTimeSeconds',
    direction: 'asc',
    isTime: true,
    minSeconds: MIN_SHORT_GAME_SECONDS,
    category: 'match',
    color: 'yellow',
    icon: '⚡'
  },
  {
    id: 'partida-mas-larga',
    name: 'Partida mas Larga',
    valueLabel: 'Duración',
    metric: 'gameTimeSeconds',
    direction: 'desc',
    isTime: true,
    minSeconds: MIN_SHORT_GAME_SECONDS,
    category: 'match',
    color: 'purple',
    icon: '⏰'
  },
  {
    id: 'top-time-onfire',
    name: 'Top Time OnFire',
    valueLabel: 'En Llamas',
    metric: 'onFire',
    direction: 'desc',
    isTime: true,
    category: 'match',
    color: 'orange',
    icon: '🔥'
  }
]

/**
 * Formatea segundos como HH:MM:SS (mismo formato que el CSV de premios).
 * @param {number} seconds
 * @returns {string}
 */
export function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

/**
 * Formatea un valor numérico de premio (K / M cuando es grande).
 * @param {number|string} value
 * @returns {string}
 */
export function formatAwardMetric(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '-'
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toLocaleString('es-ES')
}

/**
 * Extrae el año de una fila normalizada.
 * @param {Object} row
 * @returns {number|null}
 */
function getRowYear(row) {
  if (row.dateObj) {
    const y = row.dateObj.getFullYear()
    if (Number.isInteger(y)) return y
  }
  const parsed = Number.parseInt(String(row.year || ''), 10)
  return Number.isInteger(parsed) ? parsed : null
}

/**
 * Calcula el ranking de un premio para un conjunto de filas de un año.
 *
 * Devuelve las 5 mejores entradas para mostrar Y la mejor marca de cada jugador
 * (sobre todas sus partidas del año, no sólo el top 5), que es lo que permite
 * comparar "su marca anterior" aunque no haya entrado en el podio ese año.
 *
 * @param {Object} def - Definición del premio
 * @param {Array} rows - Filas normalizadas del año
 * @returns {{ entries: Array, playerBests: Map<string, Object> }}
 */
function computeAwardEntries(def, rows) {
  const candidates = []
  const minSeconds = def.minSeconds ?? MIN_GAME_SECONDS

  for (const row of rows) {
    const seconds = row.gameTimeSeconds || 0
    if (seconds < minSeconds) continue
    if (def.role && row.role !== def.role) continue

    const raw = row[def.metric]
    // normalizeRow ya deja los tiempos en segundos (spentDeadSeconds, onFire, gameTimeSeconds)
    const value = def.valueFn ? def.valueFn(row) : Number(raw || 0)
    if (!Number.isFinite(value) || value <= 0) continue

    // Porcentaje de la partida que el jugador estuvo muerto.
    // Sólo tiene sentido en los premios de "tiempo muerto" (y su variante por porcentaje).
    const showDeadPct = def.id === 'top-time-death' || def.id === 'top-pct-time-death'
    const deadPct =
      showDeadPct && row.gameTimeSeconds > 0
        ? (row.spentDeadSeconds / row.gameTimeSeconds) * 100
        : null

    candidates.push({
      playerName: row.playerName,
      heroName: row.heroName,
      role: row.role,
      value,
      displayValue: def.displayFn
        ? def.displayFn(value)
        : def.isTime
          ? formatDuration(value)
          : formatAwardMetric(value),
      gameTime: row.gameTimeSeconds ? formatDuration(row.gameTimeSeconds) : '',
      gameSeconds: seconds,
      winner: row.winner,
      dateISO: row.dateISO,
      map: row.map,
      deadPct,
      deadPctLabel: deadPct === null ? null : `${deadPct.toFixed(1)}%`,
      // Extra: globos por minuto para el premio "Top Globitos"
      gperMin:
        def.id === 'top-globitos'
          ? Number((row.regenGlobes / Math.max(1, seconds / 60)).toFixed(2))
          : null
    })
  }

  // El sort de JS es estable: en caso de empate se mantiene el orden del dataset
  const sign = def.direction === 'asc' ? 1 : -1
  candidates.sort((a, b) => sign * (a.value - b.value))

  // Una entrada por combinación (jugador, héroe)
  const seen = new Set()
  const allEntries = []
  for (const candidate of candidates) {
    const key = `${candidate.playerName}|${candidate.heroName}`
    if (seen.has(key)) continue
    seen.add(key)
    allEntries.push(candidate)
  }

  // Mejor marca de cada jugador (sobre todas sus partidas del año).
  // Se guarda aunque el jugador no entre en el top 5, para poder comparar
  // "su marca anterior" con años anteriores.
  const playerBests = new Map()
  for (const candidate of allEntries) {
    const current = playerBests.get(candidate.playerName)
    if (!current || sign * (candidate.value - current.value) < 0) {
      playerBests.set(candidate.playerName, {
        value: candidate.value,
        displayValue: candidate.displayValue,
        heroName: candidate.heroName,
        gameTime: candidate.gameTime
      })
    }
  }

  return { entries: allEntries.slice(0, AWARD_SIZE), playerBests }
}

/**
 * Calcula todos los premios de todos los años disponibles.
 *
 * @param {Array} rows - Filas normalizadas (cualquier filtrado)
 * @param {Set<string>} [geekosPlayers] - Nombres de jugadores Geekos normalizados
 * @returns {{ years: number[], byYear: Object }}
 */
export function buildAwardsByYear(rows, geekosPlayers = null) {
  const rowsByYear = new Map()

  for (const row of rows) {
    if (!row) continue
    if (geekosPlayers && !geekosPlayers.has(row.playerName)) continue

    const year = getRowYear(row)
    if (year === null || year < 2000) continue

    if (!rowsByYear.has(year)) rowsByYear.set(year, [])
    rowsByYear.get(year).push(row)
  }

  const years = Array.from(rowsByYear.keys()).sort((a, b) => b - a) // descendente
  const byYear = {}

  for (const year of years) {
    const yearRows = rowsByYear.get(year)
    const awards = {}

    for (const def of AWARD_DEFINITIONS) {
      const { entries, playerBests } = computeAwardEntries(def, yearRows)
      awards[def.id] = {
        id: def.id,
        name: def.name,
        valueLabel: def.valueLabel,
        isTime: def.isTime,
        color: def.color,
        icon: def.icon,
        category: def.category,
        direction: def.direction,
        entries,
        playerBests
      }
    }

    byYear[year] = awards
  }

  return { years, byYear }
}

/**
 * Años de comparación de un año dado: SOLO los anteriores (nunca los posteriores).
 * @param {number[]} years - Años disponibles, descendentes
 * @param {number} year - Año seleccionado
 * @returns {number[]} - Años anteriores, descendentes
 */
export function getPreviousYears(years, year) {
  return years.filter((y) => y < year).sort((a, b) => b - a)
}

/**
 * Calcula la comparación de un año con sus años anteriores.
 *
 * Para cada premio:
 * - previousBest: la mejor marca de cualquier año anterior (con su año y jugador).
 * - history: el ganador (#1) de cada año anterior.
 * - por entrada: si bate el récord histórico y cuál era su mejor marca anterior.
 *
 * @param {Object} byYear - Resultado de buildAwardsByYear
 * @param {number} year - Año seleccionado
 * @returns {Object} - { [awardId]: comparison }
 */
export function buildYearComparison(byYear, year) {
  const years = Object.keys(byYear)
    .map(Number)
    .sort((a, b) => b - a)
  const previousYears = getPreviousYears(years, year)

  const comparison = {}

  for (const def of AWARD_DEFINITIONS) {
    const current = byYear[year]?.[def.id]
    if (!current) continue

    const sign = def.direction === 'asc' ? 1 : -1

    // Mejor marca entre todos los años anteriores
    let previousBest = null
    // Mejor marca por jugador (para el "su mejor anterior")
    const bestByPlayer = new Map()
    // Ganadores de cada año anterior
    const history = []
    // Ranking completo (top 5) de cada año anterior, para poder desplegarlo
    const rankings = {}
    // Año anterior más reciente con datos: es el que se compara posición contra posición
    let lastRanking = null

    for (const prevYear of previousYears) {
      const prevAward = byYear[prevYear]?.[def.id]
      if (!prevAward || prevAward.entries.length === 0) continue

      const winner = prevAward.entries[0]
      history.push({
        year: prevYear,
        playerName: winner.playerName,
        heroName: winner.heroName,
        displayValue: winner.displayValue,
        value: winner.value
      })

      rankings[prevYear] = prevAward.entries
      if (!lastRanking) {
        lastRanking = { year: prevYear, entries: prevAward.entries }
      }

      for (const entry of prevAward.entries) {
        if (!previousBest || sign * (entry.value - previousBest.value) < 0) {
          previousBest = {
            value: entry.value,
            displayValue: entry.displayValue,
            year: prevYear,
            playerName: entry.playerName,
            heroName: entry.heroName
          }
        }
      }

      // Mejor marca de cada jugador en ese año, aunque no haya entrado en el top 5.
      // Sin esto, un jugador con marcas en años anteriores aparecería como
      // "sin marca previa" simplemente porque no llegó al podio de ese año.
      const prevPlayerBests = prevAward.playerBests
      if (prevPlayerBests) {
        for (const [playerName, best] of prevPlayerBests) {
          const currentPlayerBest = bestByPlayer.get(playerName)
          if (!currentPlayerBest || sign * (best.value - currentPlayerBest.value) < 0) {
            bestByPlayer.set(playerName, {
              value: best.value,
              displayValue: best.displayValue,
              year: prevYear,
              heroName: best.heroName
            })
          }
        }
      } else {
        // Fallback: si no hay mapa de jugadores, usar las entradas del top 5
        for (const entry of prevAward.entries) {
          const currentPlayerBest = bestByPlayer.get(entry.playerName)
          if (!currentPlayerBest || sign * (entry.value - currentPlayerBest.value) < 0) {
            bestByPlayer.set(entry.playerName, {
              value: entry.value,
              displayValue: entry.displayValue,
              year: prevYear,
              heroName: entry.heroName
            })
          }
        }
      }
    }

    const entries = current.entries.map((entry, index) => {
      const playerPrevious = bestByPlayer.get(entry.playerName) || null
      const isRecord = previousBest
        ? sign * (entry.value - previousBest.value) < 0
        : previousYears.length > 0
          ? null
          : true

      // Comparación posición contra posición con el año anterior más reciente:
      // la fila #1 se compara con el #1 de ese año, la #2 con la #2, etc.
      const positionPrevious = lastRanking?.entries?.[index] || null

      return {
        ...entry,
        isRecord,
        playerPrevious,
        previousBest,
        positionPrevious,
        positionPreviousYear: lastRanking?.year ?? null
      }
    })

    comparison[def.id] = {
      previousYears,
      previousBest,
      history,
      rankings,
      lastRanking,
      entries
    }
  }

  return comparison
}
