import { useState } from 'react'
import { BarChart3, CheckCircle2, RotateCcw } from 'lucide-react'
import { BRANDS } from '../../data/brands'
import { formatDuration, formatWhen } from '../../lib/format'
import { brandAvgViews, targetScore } from '../../lib/target-score'
import { ensurePublishPackage } from '../../lib/publish-pack'
import { ensureTargetScore } from '../../lib/target-score'
import { useFactory } from '../../store/FactoryContext'
import type { VideoItem } from '../../types'
import { CreativeChecklistPanel } from './CreativeChecklist'
import { EditorialVideoPreview } from './EditorialVideoPreview'
import { PublishActions } from './PublishActions'
import { PublishTracker } from './PublishTracker'

const QUICK_TAGS = ['Hook più forte', 'Ritmo', 'Testo/Pronuncia', 'Grafica']

const STATUS_LABEL: Record<VideoItem['status'], string> = {
  in_production: 'In produzione da Grok Bot',
  in_review: 'In revisione',
  revision: 'Rifacimento',
  ready: 'Pronto',
  published: 'Pubblicato',
}

interface Props {
  video: VideoItem
  onOpenArchive?: (videoId: string) => void
}

export function VideoCard({ video, onOpenArchive }: Props) {
  const { state, approveVideo, requestRevision, setPlatformStatus, toggleChecklist } = useFactory()
  const ts = targetScore(video, brandAvgViews(video.brandId, state.videos))
  const brand = BRANDS[video.brandId]
  const [showRevision, setShowRevision] = useState(false)
  const [note, setNote] = useState('')
  const [tags, setTags] = useState<string[]>([])

  function toggleTag(tag: string) {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  function submitRevision() {
    const text = note.trim() || 'Richiesta rifacimento senza nota aggiuntiva'
    requestRevision(video.id, text, tags)
    setNote('')
    setTags([])
    setShowRevision(false)
  }

  const canReview = video.status === 'in_review' || video.status === 'revision'
  const showPublish = video.status === 'ready' || video.status === 'published'
  const enriched = ensureTargetScore(ensurePublishPackage(video))
  const pack = enriched.publishPackage
  const target = enriched.targetScore

  return (
    <article
      className="video-card split-card"
      style={{ ['--card-accent' as string]: brand.accent, ['--accent' as string]: brand.accent, ['--accent-dark' as string]: brand.accentDark, ['--accent-soft' as string]: brand.accentSoft }}
    >
      <div className="split-left">
        {video.videoUrl ? (
          <>
            <video
              className="cover-9x16 real-video-preview"
              src={video.videoUrl}
              poster={video.tiktokSchedule?.coverDataUrl || undefined}
              controls
              playsInline
              preload="metadata"
            />
            <p className="tiny muted preview-hint">Video reale 9:16 (MP4)</p>
          </>
        ) : (
          <>
            <EditorialVideoPreview
              title={video.title}
              hook={video.hook}
              coverLabel={video.coverLabel}
              durationSec={video.durationSec}
              accent={brand.accent}
            />
            <p className="tiny muted preview-hint">Anteprima motion 2D · play per vedere (demo, non MP4)</p>
          </>
        )}

        <div className="split-actions">
          {canReview && (
            <>
              <button type="button" className="btn btn-primary" onClick={() => approveVideo(video.id)}>
                <CheckCircle2 size={16} /> Approva
              </button>
              <button type="button" className="btn btn-warn" onClick={() => setShowRevision((v) => !v)}>
                <RotateCcw size={16} /> Chiedi rifacimento
              </button>
            </>
          )}
          {showPublish && <PublishActions />}
          {onOpenArchive && (
            <button type="button" className="btn btn-ghost" onClick={() => onOpenArchive(video.id)}>
              <BarChart3 size={15} /> Analisi video
            </button>
          )}
        </div>
      </div>

      <div className="split-right">
        <div className="video-meta-row">
          <span className={`status-pill ${video.status}`}>{STATUS_LABEL[video.status]}</span>
          <span className="status-pill" style={{ background: brand.accentSoft, color: brand.accentDark }}>
            {brand.name}
          </span>
          <span className="demo-chip">Demo</span>
          {target && (
            <span className="status-pill ready" title={target.rationale}>
              Target {target.score}/100
            </span>
          )}
          <span className="tiny muted">{formatDuration(video.durationSec)} · {formatWhen(video.createdAt)}</span>
        </div>

        <h3>{video.title}</h3>
        <p className="video-hook">{video.hook}</p>
        <div className="reach-line">
          <strong>{ts.label}</strong>
          <span className="tiny muted">Target score {ts.score}/100 · {ts.audience}</span>
          {video.commissionedToGrok && <span className="grok-badge">Commissionato a Grok Bot</span>}
        </div>

        <div className="insight-grid">
          <div className="why-box">
            <strong>Perché l’agente l’ha creato</strong>
            <p>{video.whyCreated}</p>
            <div className="tag-row">
              <span className="tag">{video.angle}</span>
              <span className="tag">{video.format}</span>
            </div>
            <p className="tiny muted" style={{ marginTop: 6 }}>
              Problema B2B: {video.problemB2B}
            </p>
          </div>

          <div className="numbers-box">
            <strong>Note sui numeri recenti</strong>
            <p>{video.recentNumbers}</p>
          </div>
        </div>

        {video.revisions.length > 0 && (
          <div className="numbers-box revision-history">
            <strong>Storico revisioni ({video.revisions.length})</strong>
            <div className="revision-history-list">
              {video.revisions.map((r) => (
                <div key={r.id} className="revision-history-item">
                  <p>{r.note}</p>
                  <div className="tag-row">
                    {r.tags.map((t) => (
                      <span key={t} className="tag" style={{ background: 'rgb(196 122 18 / 0.14)', color: '#9a5d0c' }}>
                        {t}
                      </span>
                    ))}
                    <span className="tiny muted">{formatWhen(r.at)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="checklist-inline-row">
          <span className="tiny muted checklist-inline-label">Checklist creativa bloccata</span>
          <CreativeChecklistPanel
            value={video.checklist}
            onToggle={(key) => toggleChecklist(video.id, key)}
            compact
            pills
          />
        </div>

        {video.tiktokSchedule && (
          <div className="publish-pack tt-schedule">
            <strong>
              TikTok · {video.tiktokSchedule.account} ·{' '}
              {video.tiktokSchedule.canceledAt
                ? 'annullato'
                : video.tiktokSchedule.timing === 'now'
                  ? 'pubblicazione immediata'
                  : 'programmato'}
            </strong>
            <p className="tiny muted">
              {formatWhen(video.tiktokSchedule.scheduledAt)} · riepilogo Telegram: {video.tiktokSchedule.telegramSummary}
            </p>
            <div className="tt-schedule-body">
              {video.tiktokSchedule.coverDataUrl && (
                <img
                  className="tt-cover"
                  src={video.tiktokSchedule.coverDataUrl}
                  alt={'Cover ' + video.tiktokSchedule.coverTitle}
                />
              )}
              <div>
                <p className="tiny publish-pack-caption" style={{ whiteSpace: 'pre-line' }}>
                  {video.tiktokSchedule.caption.split('\n\n').slice(0, 3).join('\n\n')}
                </p>
                <div className="tag-row">
                  {video.tiktokSchedule.hashtags.map((h) => (
                    <span key={h} className="tag">
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {pack && !(video.videoUrl && !video.tiktokSchedule) && !video.tiktokSchedule && (
          <div className="publish-pack">
            <strong>Pacchetto pubblicazione</strong>
            <p className="tiny muted">
              Cover: {pack.coverLabel} @ {pack.coverFrameSec}s — {pack.coverReason}
            </p>
            <div className="tag-row">
              {pack.hashtags.slice(0, 6).map((h) => (
                <span key={h} className="tag">
                  {h}
                </span>
              ))}
            </div>
            <p className="tiny publish-pack-caption">{pack.caption.split('\n').slice(0, 4).join(' · ')}…</p>
          </div>
        )}

        {showRevision && (
          <div className="revision-form">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Cosa deve cambiare? Es. hook più netto, ritmo più veloce…"
            />
            <div className="revision-form-foot">
              <div className="quick-tags">
                {QUICK_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`quick-tag${tags.includes(tag) ? ' on' : ''}`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              <div className="actions-row">
                <button type="button" className="btn btn-warn" onClick={submitRevision}>
                  Invia richiesta
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowRevision(false)}>
                  Annulla
                </button>
              </div>
            </div>
          </div>
        )}

        {showPublish && (
          <div className="publish-block">
            <p className="tiny muted publish-block-label">Pubblicazione · 3 piattaforme</p>
            <PublishTracker
              platforms={video.platforms}
              onChange={(platform, status) => setPlatformStatus(video.id, platform, status)}
              compact
            />
          </div>
        )}
      </div>
    </article>
  )
}
