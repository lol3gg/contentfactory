import { useEffect, useState } from 'react'
import { BRANDS } from '../../data/brands'
import { eligibleAvatarClips, pickAvatarInsert } from '../../lib/avatar-insert'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'

interface CopyConfig {
  configured: boolean
  provider: string
  voiceConfigured: boolean
  missing: string[]
}

interface CopyJob {
  id: string
  status: string
  error?: string
  outputUrl?: string
  title?: string
  voiceMode?: string
}

interface AvatarLook {
  id: string
  name: string
  previewImageUrl: string
  status: string
}

interface AvatarGroup {
  id: string
  name: string
  looks: AvatarLook[]
}

const BRANDS_CHOICE: { id: BrandId; label: string }[] = [
  { id: 'beauty-suite', label: 'Beauty Suite' },
  { id: 'manny-flow', label: 'Manny Flow' },
  { id: 'devology', label: 'Devology' },
]

export function CopyStudio() {
  const { state } = useFactory()
  const [config, setConfig] = useState<CopyConfig | null>(null)
  const [brandId, setBrandId] = useState<BrandId>('beauty-suite')
  const [title, setTitle] = useState('Avatar Nicola')
  const [video, setVideo] = useState<File | null>(null)
  const [photos, setPhotos] = useState<File[]>([])
  const [duration, setDuration] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [job, setJob] = useState<CopyJob | null>(null)
  const [groups, setGroups] = useState<AvatarGroup[]>([])
  const [groupId, setGroupId] = useState('')
  const [lookId, setLookId] = useState('')

  useEffect(() => {
    let stop = false
    fetch('/api/copy/config')
      .then((res) => res.json())
      .then((data: CopyConfig) => {
        if (!stop) setConfig(data)
      })
      .catch(() => {
        if (!stop) setConfig({ configured: false, provider: 'heygen', voiceConfigured: false, missing: [] })
      })
    return () => {
      stop = true
    }
  }, [])

  useEffect(() => {
    if (!config?.configured) return
    let stop = false
    fetch('/api/copy/avatars')
      .then((res) => res.json())
      .then((data: { groups?: AvatarGroup[] }) => {
        if (!stop) setGroups(data.groups ?? [])
      })
      .catch(() => {
        if (!stop) setGroups([])
      })
    return () => {
      stop = true
    }
  }, [config?.configured])

  useEffect(() => {
    if (!job || (job.status !== 'queued' && job.status !== 'processing')) return
    const timer = window.setInterval(async () => {
      const res = await fetch(`/api/copy/jobs?id=${encodeURIComponent(job.id)}`)
      const data = (await res.json()) as CopyJob
      if (data?.id) setJob(data)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [job])

  const clips = eligibleAvatarClips((state.avatarClips ?? []).filter((clip) => clip.brandId === brandId))
  const nextInsert = pickAvatarInsert(2, state.avatarClips ?? [])

  async function onVideo(file: File | null) {
    setVideo(file)
    setDuration(null)
    if (!file) return
    const url = URL.createObjectURL(file)
    const el = document.createElement('video')
    el.preload = 'metadata'
    el.src = url
    el.onloadedmetadata = () => {
      setDuration(Math.round(el.duration))
      URL.revokeObjectURL(url)
    }
  }

  async function upload(file: File, kind: 'video' | 'photo') {
    const body = new FormData()
    body.set('brand', brandId)
    body.set('kind', kind)
    body.set('file', file)
    const res = await fetch('/api/copy/upload', { method: 'POST', body })
    const data = (await res.json()) as { url?: string; error?: string }
    if (!res.ok || !data.url) throw new Error(data.error || 'Upload non riuscito')
    return data.url
  }

  const looks = groups.find((group) => group.id === groupId)?.looks ?? []

  async function start() {
    if (!video || (!lookId && photos.length === 0)) return
    setBusy(true)
    setNote(null)
    try {
      const videoUrl = await upload(video, 'video')
      const photoUrls: string[] = []
      for (const photo of photos.slice(0, 12)) photoUrls.push(await upload(photo, 'photo'))
      const res = await fetch('/api/copy/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandId,
          title,
          videoUrl,
          photoUrls,
          groupId,
          lookId,
          durationSec: duration ?? 30,
        }),
      })
      const data = (await res.json()) as CopyJob & { error?: string }
      if (!res.ok) throw new Error(data.error || 'Job non avviato')
      setJob(data)
    } catch (error) {
      setNote(error instanceof Error ? error.message : 'Errore')
    } finally {
      setBusy(false)
    }
  }

  const configured = Boolean(config?.configured)
  const durationOk = duration == null || (duration >= 25 && duration <= 40)

  return (
    <div className="px">
      <section className="px-hero">
        <div>
          <p className="px-kicker">Copy</p>
          <h2>Avatar parlante</h2>
          <p className="px-lead">
            Carica un video di Nicola e circa 10 foto del volto. Il server crea l’avatar e una versione in cui l’avatar prende il posto della persona, con le stesse parole, i gesti e i tempi.
          </p>
        </div>
      </section>

      {!configured && (
        <p className="px-warn" role="status">
          Non configurato. {config?.missing?.length ? `Mancano sul server: ${config.missing.join(', ')}.` : 'Le funzioni Copy non rispondono da questo avvio.'} Nessuna chiamata al provider è partita.
        </p>
      )}

      <section className="px-panel px-copy">
        <label>
          Brand del montaggio
          <select value={brandId} onChange={(e) => setBrandId(e.target.value as BrandId)}>
            {BRANDS_CHOICE.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.label}
              </option>
            ))}
          </select>
        </label>
        {groups.length > 0 && (
          <label>
            Gruppo avatar HeyGen
            <select
              value={groupId}
              onChange={(e) => {
                setGroupId(e.target.value)
                setLookId('')
              }}
            >
              <option value="">Nuovo gruppo dalle foto</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {looks.length > 0 && (
          <div className="px-looks">
            {looks.map((look) => (
              <button
                key={look.id}
                type="button"
                className={lookId === look.id ? 'on' : ''}
                onClick={() => setLookId(look.id)}
              >
                {look.previewImageUrl ? <img src={look.previewImageUrl} alt="" /> : null}
                <span>{look.name}</span>
              </button>
            ))}
          </div>
        )}
        <p className="px-note">
          La voce italiana configurata sul server viene applicata all’audio originale, così parole e tempi restano. HeyGen fa il lip-sync del look scelto.
        </p>
        <label>
          Titolo
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          Video di Nicola
          <input
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            onChange={(e) => onVideo(e.target.files?.[0] ?? null)}
          />
        </label>
        {duration != null && (
          <p className={durationOk ? 'px-note' : 'px-warn'}>
            Durata {duration}s. In montaggio si usano clip da 25 a 40 secondi.
          </p>
        )}
        <label>
          Foto di riferimento (circa 10, pose e outfit diversi)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => setPhotos(Array.from(e.target.files ?? []).slice(0, 12))}
          />
        </label>
        <p className="px-note">{photos.length} foto selezionate. Meglio 8–12, ideali 10.</p>
        <button type="button" className="px-go" disabled={!configured || busy || !video || (!lookId && photos.length === 0)} onClick={start}>
          {busy ? 'Carico…' : 'Crea avatar'}
        </button>
        {note && <p className="px-warn">{note}</p>}
        {job && (
          <p className="px-note" role="status">
            Job {job.status}
            {job.error ? ` · ${job.error}` : ''}
            {job.outputUrl ? ' · video pronto' : ''}
          </p>
        )}
        {job?.outputUrl && <video className="px-result" src={job.outputUrl} controls playsInline />}
      </section>

      <section className="px-panel">
        <h3>Clip per il montaggio</h3>
        <p className="px-note">
          Inserite solo ogni 3 video, 25–40s, transizione crossfade. {BRANDS[brandId].name}
          {nextInsert ? ` · prossima clip utile: ${nextInsert.title}` : ''}
        </p>
        {clips.length === 0 ? (
          <p className="px-empty">Nessuna clip pronta in questo brand.</p>
        ) : (
          <ul className="px-clips">
            {clips.map((clip) => (
              <li key={clip.id}>
                <video src={clip.outputUrl} muted playsInline preload="metadata" />
                <div>
                  <strong>{clip.title}</strong>
                  <p>
                    {clip.durationSec}s · {clip.transition}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
