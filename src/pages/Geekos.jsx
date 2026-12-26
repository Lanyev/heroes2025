import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { GeekoTCGCard } from '../components/geekos/GeekoTCGCard'
import { GeekoCardModal } from '../components/geekos/GeekoCardModal'
import { buildGeekoCards, RARITIES } from '../utils/geekoCards'

// Import TCG styles
import '../styles/tcg-cards.css'

/**
 * Cabecera de la página (el h1 lo pinta el shell de la app).
 */
function PageHeader({ total }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/12 text-brand-soft">
          <Icon name="cards" size={22} />
        </span>
        <h2 className="text-2xl font-bold text-ink md:text-3xl">Colección de cartas TCG</h2>
      </div>
      <p className="mt-2 max-w-2xl text-[13px] text-ink-3 md:text-sm">
        Colección exclusiva de cartas de los jugadores Geekos. Cada carta refleja el estilo de juego y sus
        estadísticas reales. Pasa el mouse sobre las cartas para ver los efectos holográficos.
      </p>
      <p className="mt-1 text-[13px] text-ink-4">
        {total} {total === 1 ? 'carta' : 'cartas'} en la colección
      </p>
    </div>
  )
}

/**
 * Página de la colección TCG de los jugadores Geekos.
 *
 * @param {Object} props
 * @param {Array} props.rows - Filas del dataset ya filtradas
 */
export function Geekos({ rows }) {
  const [selectedCard, setSelectedCard] = useState(null)
  const [rarityFilter, setRarityFilter] = useState('all')
  const shouldReduceMotion = useReducedMotion()

  // Datos de todas las cartas
  const allCards = useMemo(() => buildGeekoCards(rows), [rows])

  // Rarezas disponibles en la colección
  const rarityOptions = useMemo(() => Object.values(RARITIES), [])

  // Conteo por rareza
  const rarityCounts = useMemo(() => {
    const counts = {}
    for (const card of allCards) {
      counts[card.rarity.id] = (counts[card.rarity.id] || 0) + 1
    }
    return counts
  }, [allCards])

  // Filtro por rareza
  const visibleCards = useMemo(() => {
    if (rarityFilter === 'all') return allCards
    return allCards.filter((card) => card.rarity.id === rarityFilter)
  }, [allCards, rarityFilter])

  // Apertura del modal con la carta en foco
  const handleCardClick = (card) => {
    setSelectedCard(card)
  }

  const handleCloseModal = () => {
    setSelectedCard(null)
  }

  const resetFilters = () => {
    setRarityFilter('all')
  }

  // Variantes de animación
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.1
      }
    }
  }

  const cardVariants = {
    hidden: {
      opacity: 0,
      y: 30,
      scale: 0.95
    },
    show: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: shouldReduceMotion ? 0 : 0.4,
        ease: 'easeOut'
      }
    }
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title="Sin datos de cartas"
        description="No hay datos para generar las cartas de la colección."
        icon="cards"
      />
    )
  }

  return (
    <div className="py-4">
      <div className="mx-auto max-w-7xl px-1 sm:px-2 lg:px-4">
        <PageHeader total={allCards.length} />

        {/* Filtro por rareza */}
        {allCards.length > 0 && (
          <div className="mb-4">
            <span className="t-label" id="geekos-rareza-label">
              Filtrar por rareza
            </span>
            <div
              className="mt-2 flex flex-wrap gap-1.5"
              role="group"
              aria-labelledby="geekos-rareza-label"
            >
              <button
                type="button"
                onClick={() => setRarityFilter('all')}
                aria-pressed={rarityFilter === 'all'}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  rarityFilter === 'all'
                    ? 'bg-brand/18 border-brand/50 text-ink'
                    : 'bg-bg-2 border-line text-ink-3 hover:text-ink hover:border-line-strong'
                }`}
              >
                <Icon name="cards" size={13} />
                Todas
                <span className="tabular-nums text-ink-4">{allCards.length}</span>
              </button>
              {rarityOptions.map((rarity) => (
                <button
                  key={rarity.id}
                  type="button"
                  onClick={() => setRarityFilter(rarity.id)}
                  aria-pressed={rarityFilter === rarity.id}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    rarityFilter === rarity.id
                      ? 'bg-brand/18 border-brand/50 text-ink'
                      : 'bg-bg-2 border-line text-ink-3 hover:text-ink hover:border-line-strong'
                  }`}
                >
                  <Icon name="trophy" size={13} />
                  {rarity.name}
                  <span className="tabular-nums text-ink-4">{rarityCounts[rarity.id] || 0}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Rejilla de cartas */}
        {visibleCards.length === 0 ? (
          <EmptyState
            title="Sin cartas"
            description="No hay cartas que coincidan con el filtro de rareza seleccionado."
            icon="cards"
            onReset={resetFilters}
          />
        ) : (
          <motion.div
            className="tcg-grid"
            variants={containerVariants}
            initial="hidden"
            animate="show"
          >
            {visibleCards.map((card, index) => (
              <motion.button
                key={card.id}
                type="button"
                onClick={() => handleCardClick(card)}
                aria-label={`Ver la carta de ${card.playerName}, ${card.archetype.name}, rareza ${card.rarity.name}`}
                variants={cardVariants}
                className="block w-full justify-self-stretch text-left"
              >
                <GeekoTCGCard card={card} index={index} />
              </motion.button>
            ))}
          </motion.div>
        )}

        {/* Modal con la carta en foco */}
        <GeekoCardModal
          card={selectedCard}
          isOpen={!!selectedCard}
          onClose={handleCloseModal}
        />

        {/* Pie de página */}
        <div className="mt-10 border-t border-line py-6 text-center">
          <p className="text-xs text-ink-4">Efectos inspirados en el estilo Pokémon TCG · Alan Awards 2025</p>
        </div>
      </div>
    </div>
  )
}

export default Geekos
