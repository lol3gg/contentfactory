import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { formatDuration } from '../../lib/format'

interface Props {
  title: string
  hook: string
  coverLabel: string
  durationSec: number
  accent: string
  compact?: boolean
  className?: string
}

/** Anteprima motion 2D editoriale riproducibile (demo locale, non file MP4). */
export function EditorialVideoPreview({
  title,
  hook,
  coverLabel,
  durationSec,
  accent,
  compact,
  className = '',
}: Props) {
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const raf = useRef<number | null>(null)
  const started = useRef(0)

  /** Durata anteprima UI: max 12s, proporzionale al video reale */
  const playLen = Math.min(12, Math.max(6, durationSec * 0.28))

  useEffect(() => {
    if (!playing) {
      if (raf.current) cancelAnimationFrame(raf.current)
      return
    }
    started.current = performance.now() - t * 1000
    const tick = (now: number) => {
      const elapsed = (now - started.current) / 1000
      if (elapsed >= playLen) {
        setT(playLen)
        setPlaying(false)
        return
      }
      setT(elapsed)
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current)
    }
  }, [playing, playLen])

  const progress = t / playLen
  const voiceOn = t >= 0.5
  const scene =
    progress < 0.22 ? 0 : progress < 0.48 ? 1 : progress < 0.74 ? 2 : 3

  function toggle() {
    if (t >= playLen - 0.05) setT(0)
    setPlaying((p) => !p)
  }

  return (
    <div
      className={`cover-9x16 editorial-preview${compact ? ' compact' : ''} ${className}`.trim()}
      style={{ ['--card-accent' as string]: accent }}
      aria-label={`Anteprima video: ${title}`}
    >
      <div className="editorial-stage" data-scene={scene} data-playing={playing || t > 0}>
        <div className="editorial-grid" aria-hidden />
        <div className={`editorial-vo${voiceOn ? ' on' : ''}`}>{voiceOn ? 'VO' : '0,5s'}</div>

        {scene === 0 && (
          <p className="editorial-hook kinetic">{hook}</p>
        )}
        {scene === 1 && (
          <div className="stamp editorial-stamp">{coverLabel}</div>
        )}
        {scene === 2 && (
          <div className="editorial-chart" aria-hidden>
            {[0.45, 0.7, 0.38, 0.92, 0.55].map((h, i) => (
              <span key={i} style={{ height: `${h * 100}%`, animationDelay: `${i * 0.08}s` }} />
            ))}
          </div>
        )}
        {scene === 3 && (
          <div className="editorial-receipt">
            <span>SCONTRINO B2B</span>
            <strong>{title.slice(0, 42)}{title.length > 42 ? '…' : ''}</strong>
            <em>2D editorial · no badge handle</em>
          </div>
        )}

        {!playing && t === 0 && (
          <div className="stamp idle-stamp">{coverLabel}</div>
        )}
      </div>

      <div className="editorial-chrome">
        <button type="button" className="editorial-play-btn" onClick={toggle} aria-label={playing ? 'Pausa' : 'Play'}>
          {playing ? <Pause size={14} /> : <Play size={14} />}
        </button>
        <div className="editorial-bar" aria-hidden>
          <span style={{ width: `${progress * 100}%` }} />
        </div>
        <span className="editorial-time">
          {formatDuration(Math.floor(progress * durationSec))}/{formatDuration(durationSec)}
        </span>
      </div>
    </div>
  )
}
