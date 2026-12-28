import { useRef, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/** Velocidades de reproducción disponibles. */
const SPEEDS = [1, 1.5, 2]

/**
 * Componente de introducción con video para premios
 * Muestra un video fullscreen con botón Play centrado
 * El video solo se reproduce cuando el usuario presiona Play
 *
 * Controles rápidos:
 * - "Saltar" salta el video y pasa directamente a la fase de texto.
 * - Selector de velocidad (1x / 1.5x / 2x) para avanzar más rápido.
 */
export function AwardVideoIntro({ videoSrc, isVisible, onVideoStarted, onSkip, onEnded }) {
  const videoRef = useRef(null)
  const [playButtonVisible, setPlayButtonVisible] = useState(true)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

  // Resetear cuando cambia el video o se oculta
  useEffect(() => {
    if (!isVisible && videoRef.current) {
      videoRef.current.pause()
      videoRef.current.currentTime = 0
      videoRef.current.muted = true
      setPlayButtonVisible(true)
      setIsPlaying(false)
      setSpeed(1)
    }
  }, [isVisible])

  // Resetear cuando cambia el videoSrc
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.currentTime = 0
      videoRef.current.muted = true
      videoRef.current.playbackRate = 1
      setPlayButtonVisible(true)
      setIsPlaying(false)
      setSpeed(1)
    }
  }, [videoSrc])

  // Detectar cuando el video comienza a reproducirse
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handlePlay = () => {
      setIsPlaying(true)
    }

    const handlePause = () => {
      setIsPlaying(false)
    }

    video.addEventListener('play', handlePlay)
    video.addEventListener('pause', handlePause)

    return () => {
      video.removeEventListener('play', handlePlay)
      video.removeEventListener('pause', handlePause)
    }
  }, [])

  const handlePlay = () => {
    if (!videoRef.current) return

    // Resetear video al inicio
    videoRef.current.currentTime = 0

    // Habilitar audio
    videoRef.current.muted = false
    videoRef.current.volume = 0.7
    videoRef.current.playbackRate = speed

    // Reproducir
    videoRef.current.play()
      .then(() => {
        // Ocultar botón Play con fade out
        setPlayButtonVisible(false)
        // Notificar al padre que el video comenzó
        if (onVideoStarted) {
          onVideoStarted()
        }
      })
      .catch((error) => {
        console.error('Error al reproducir video:', error)
      })
  }

  /** Salta el video: lo lleva al final y avisa al padre para pasar de fase. */
  const handleSkip = () => {
    const video = videoRef.current
    if (video) {
      try {
        if (Number.isFinite(video.duration)) video.currentTime = video.duration
      } catch (error) {
        console.warn('No se pudo saltar el video:', error)
      }
    }
    if (onSkip) onSkip()
  }

  /** Cambia la velocidad de reproducción (1x -> 1.5x -> 2x -> 1x). */
  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]
    setSpeed(next)
    if (videoRef.current) videoRef.current.playbackRate = next
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isVisible ? 1 : 0 }}
      transition={{ duration: 0.5 }}
      className={`
        absolute inset-0
        ${isVisible ? '' : 'pointer-events-none'}
      `}
    >
      {/* Video container - fondo negro fullscreen */}
      <div className="absolute inset-0 bg-black" />

      {/* Video container - limitado a 900px máximo y centrado */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-full h-full max-w-[900px] max-h-[900px] flex items-center justify-center">
          <video
            ref={videoRef}
            src={videoSrc}
            playsInline
            preload="none"
            muted={true}
            controls={false}
            onEnded={() => {
              setIsPlaying(false)
              if (onEnded) onEnded()
            }}
            className={`w-full h-full object-contain transition-opacity duration-500 ${
              isPlaying ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      </div>

      {/* Overlay negro que se oculta cuando el video se reproduce */}
      <AnimatePresence>
        {!isPlaying && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-black z-[5]"
          />
        )}
      </AnimatePresence>

      {/* Controles rápidos: saltar y velocidad */}
      {isVisible && (
        <div className="absolute top-5 right-5 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={cycleSpeed}
            title={`Velocidad ${speed}x (clic para cambiar)`}
            aria-label={`Cambiar velocidad de reproducción, ahora ${speed}x`}
            className="px-3 py-1.5 rounded-lg bg-slate-800/70 backdrop-blur-sm border border-slate-700/60 text-slate-300 hover:text-white hover:bg-slate-700/60 text-xs font-mono transition-colors"
          >
            {speed}x
          </button>

          <button
            type="button"
            onClick={handleSkip}
            title="Saltar video (S)"
            aria-label="Saltar video"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/70 backdrop-blur-sm border border-slate-700/60 text-slate-300 hover:text-white hover:bg-slate-700/60 text-xs font-medium transition-colors"
          >
            {/* Icono de avance rápido */}
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z" />
            </svg>
            Saltar
          </button>
        </div>
      )}

      {/* Botón Play centrado */}
      <AnimatePresence>
        {playButtonVisible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 flex items-center justify-center z-10"
          >
            <motion.button
              onClick={handlePlay}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="
                group relative
                w-24 h-24 md:w-32 md:h-32
                rounded-full
                bg-white/10 backdrop-blur-md
                border-2 border-white/30
                flex items-center justify-center
                cursor-pointer
                transition-all duration-300
                hover:bg-white/20 hover:border-white/50
                focus:outline-none focus:ring-4 focus:ring-white/30
              "
            >
              {/* Icono Play */}
              <motion.div
                initial={{ x: -2 }}
                animate={{ x: 0 }}
                transition={{ duration: 0.2 }}
                className="
                  w-0 h-0
                  border-l-[24px] md:border-l-[32px] border-l-white
                  border-t-[16px] md:border-t-[20px] border-t-transparent
                  border-b-[16px] md:border-b-[20px] border-b-transparent
                  ml-1 md:ml-2
                "
              />

              {/* Texto opcional */}
              <span className="absolute -bottom-12 text-white/80 text-sm md:text-base font-medium whitespace-nowrap">
                Play intro
              </span>

              {/* Glow effect */}
              <div className="absolute inset-0 rounded-full bg-white/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
