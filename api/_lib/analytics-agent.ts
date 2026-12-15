import { adminDb } from './firebase-admin.js'
import { sendMessage } from './telegram-server.js'
import { workspaceId } from './server-env.js'
import { loadWorkspaceState } from './workspace-state.js'
import { patchWorkspaceState } from './workspace-patch.js'
import { publicError } from './public-error.js'

interface VideoRow {
  id?: string
  brandId?: string
  title?: string
  status?: string
  format?: string
  performance?: { views?: number; completionRate?: number; shares?: number; likes?: number }
  analytics?: { views?: { value?: number; deltaPct?: number }; completionRate?: { value?: number }; shares?: { value?: number } }
}

interface Proposal {
  id: string
  brandId: 'beauty-suite'
  videoId: string
  videoTitle: string
  at: string
  status: 'proposed'
  audience: string
  summary: string
  changes: { field: string; to: string; why: string }[]
  source: 'rules' | 'llm'
}

const AUDIENCE = 'Titolari di centri estetici in Italia che decidono agenda, incassi e gift card.'

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function metrics(video: VideoRow) {
  return {
    views: num(video.performance?.views ?? video.analytics?.views?.value),
    completion: num(video.performance?.completionRate ?? video.analytics?.completionRate?.value),
    shares: num(video.performance?.shares ?? video.analytics?.shares?.value),
    likes: num(video.performance?.likes),
  }
}

function ruleProposal(video: VideoRow, at: string): Proposal {
  const m = metrics(video)
  return {
    id: `prop-${video.id}-${at.slice(0, 10)}`,
    brandId: 'beauty-suite',
    videoId: String(video.id ?? ''),
    videoTitle: String(video.title ?? 'Video'),
    at,
    status: 'proposed',
    audience: AUDIENCE,
    summary: `Proposta per «${video.title}»: non pubblico nulla. Views ${Math.round(m.views)}, completamento ${m.completion.toFixed(0)}%.`,
    changes: [
      {
        field: 'hook',
        to: 'Domanda concreta nei primi 2 secondi.',
        why: m.views < 1000 ? 'Sotto le migliaia di views.' : 'Il numero regge, il gancio può essere più netto.',
      },
      {
        field: 'orario',
        to: '12:30–13:30 ora italiana',
        why: 'Fascia in cui i titolari guardano il telefono.',
      },
      {
        field: 'formato',
        to: video.format?.toLowerCase().includes('3d') ? '2D animato o motion editoriale' : '3D',
        why: 'Non ripetere il formato precedente.',
      },
      {
        field: 'caption',
        to: 'Esempio ipotetico di due centri, detto come esempio e non come dato.',
        why: m.completion < 40 ? 'Il completamento è basso.' : 'Tiene chi resta fino in fondo.',
      },
    ],
    source: 'rules',
  }
}

async function llmProposal(video: VideoRow, at: string): Promise<Proposal | null> {
  const xai = process.env.XAI_API_KEY?.trim()
  const openai = process.env.OPENAI_API_KEY?.trim()
  const apiKey = xai || openai
  if (!apiKey) return null
  const res = await fetch(xai ? 'https://api.x.ai/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: xai ? 'grok-3' : 'gpt-4o-mini',
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: 'Rispondi solo con JSON {summary, changes:[{field,to,why}]}. Non proporre di pubblicare.',
        },
        { role: 'user', content: JSON.stringify({ title: video.title, format: video.format, ...metrics(video), audience: AUDIENCE }) },
      ],
    }),
  })
  if (!res.ok) return null
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  const text = data.choices?.[0]?.message?.content ?? ''
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) return null
  const parsed = JSON.parse(match[0]) as { summary?: string; changes?: Proposal['changes'] }
  if (!parsed.summary || !Array.isArray(parsed.changes)) return null
  const base = ruleProposal(video, at)
  return { ...base, summary: parsed.summary, changes: parsed.changes.slice(0, 5), source: 'llm' }
}

export async function runBeautyAnalytics(): Promise<{ ok: boolean; created: number; mode: string; error?: string }> {
  const at = new Date().toISOString()
  try {
    const state = (await loadWorkspaceState()) ?? {}
    const videos = (Array.isArray(state.videos) ? state.videos : []) as VideoRow[]
    const published = videos.filter((video) => video.brandId === 'beauty-suite' && video.status === 'published').slice(0, 6)
    const existing = new Set(((state.proposals as Proposal[] | undefined) ?? []).map((item) => item.id))
    const fresh: Proposal[] = []
    let mode = 'rules'
    for (const video of published) {
      const id = `prop-${video.id}-${at.slice(0, 10)}`
      if (existing.has(id)) continue
      const fromLlm = await llmProposal(video, at).catch(() => null)
      if (fromLlm) mode = 'llm'
      fresh.push(fromLlm ?? ruleProposal(video, at))
    }
    if (fresh.length) {
      const batch = adminDb().batch()
      const folder = adminDb().collection('workspaces').doc(workspaceId()).collection('proposals')
      for (const item of fresh) batch.set(folder.doc(item.id), item)
      await batch.commit()
    }
    await patchWorkspaceState((current) => {
      const proposals = Array.isArray(current.proposals) ? [...(current.proposals as Proposal[])] : []
      const feed = Array.isArray(current.agentFeed) ? [...(current.agentFeed as object[])] : []
      proposals.unshift(...fresh)
      current.proposals = proposals.slice(0, 40)
      feed.unshift({
        id: `analytics-${at}`,
        at,
        from: 'Agente Analytics',
        to: fresh.length ? 'Nicola' : 'Grok Bot',
        brandId: 'beauty-suite',
        kind: fresh.length ? 'proposal' : 'status',
        text: fresh.length
          ? fresh.map((item) => item.summary).join('\n')
          : published.length
            ? 'Nessuna proposta nuova.'
            : 'Nessun video pubblicato da analizzare.',
      })
      current.agentFeed = feed.slice(0, 80)
      current.analyticsAgent = {
        status: mode === 'llm' ? 'ok' : 'degraded',
        lastRun: at,
        summary: fresh.length ? `${fresh.length} proposte, nessuna pubblicazione.` : 'Nessuna proposta nuova.',
      }
    })
    if (fresh.length) {
      const text = [
        'Proposta Analytics · Beauty Suite',
        'Non pubblico nulla. Ecco cosa cambierei:',
        '',
        ...fresh.map((item) => {
          const lines = item.changes.map((change) => `· ${change.field}: ${change.to} (${change.why})`)
          return [`«${item.videoTitle}»`, item.summary, `Pubblico: ${item.audience}`, ...lines].join('\n')
        }),
      ].join('\n')
      try {
        await sendMessage('beauty-suite', text.slice(0, 3500))
      } catch {
        mode = `${mode}+telegram-skipped`
      }
    }
    return { ok: true, created: fresh.length, mode }
  } catch (error) {
    const message = publicError(error)
    try {
      await patchWorkspaceState((current) => {
        current.analyticsAgent = { status: 'error', lastRun: at, summary: message }
      })
    } catch {
      /* lo stato può mancare se Firebase non è configurato */
    }
    return { ok: false, created: 0, mode: 'error', error: message }
  }
}
