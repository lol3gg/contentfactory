/**
 * Cover TikTok professionale 9:16 (1080×1920) Beauty Suite.
 * Sceglie il frame più forte del video, vignetta in alto, scrim carbone → cremisi,
 * pill "PER CENTRI ESTETICI", titolo nella safe zone TikTok e logo mark in basso a destra.
 * Mai badge handle/tag in alto a sinistra.
 * 4 varianti visive (editorial-diagonal, spotlight-ring, split-frame, minimal-glow) scelte dall'hash id|topic.
 */
import { BEAUTY_COLORS, BEAUTY_LOGO_MARK } from '../data/beauty-colors'
export interface CoverFrameInput {
  videoUrl?: string
  title: string
  atSec: number
  accent?: string
  width?: number
  height?: number
  /** Variante visiva; se assente viene scelta in modo deterministico da seed (id|topic) o titolo. */
  variant?: CoverVariant
  seed?: string
  kicker?: string
  subtitle?: string
  /** Icona/sigla del tema per la variante minimal-glow (es. "24h") */
  topicIcon?: string
}

export interface CoverFrameResult {
  dataUrl: string
  source: 'video' | 'fallback'
  atSec: number
  variant: CoverVariant
}

/**
 * Template cover Beauty Suite standard con variazione visiva per video:
 * struttura fissa (gradiente #7A0C2D → #C02A56 → #F293A7, logo mark in basso a destra, titolo in safe zone TikTok)
 * + 4 varianti di layout/pattern scelte dall'hash di id|topic, così le cover non sembrano copia-incolla.
 */
export type CoverVariant = 'editorial-diagonal' | 'spotlight-ring' | 'split-frame' | 'minimal-glow'
export const COVER_VARIANTS: CoverVariant[] = ['editorial-diagonal', 'spotlight-ring', 'split-frame', 'minimal-glow']

/** FNV-1a 32 bit: stessa funzione usata dal bot Telegram (beautysuite-telegram-bot.py). */
export function pickCoverVariant(seed: string): CoverVariant {
  let h = 0x811c9dc5
  for (const ch of new TextEncoder().encode(seed)) {
    h ^= ch
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return COVER_VARIANTS[h % COVER_VARIANTS.length]
}

const FUCHSIA = BEAUTY_COLORS.primary
const CHARCOAL = '18,16,20'

let markPromise: Promise<HTMLImageElement | null> | null = null
function loadBeautyMark(): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null)
  if (!markPromise) {
    markPromise = new Promise((resolve) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => resolve(null)
      img.src = BEAUTY_LOGO_MARK
    })
  }
  return markPromise
}

function waitFor(target: HTMLVideoElement, event: string, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    const t = window.setTimeout(() => done(false), ms)
    function done(ok: boolean) {
      window.clearTimeout(t)
      target.removeEventListener(event, onOk)
      resolve(ok)
    }
    function onOk() {
      done(true)
    }
    target.addEventListener(event, onOk, { once: true })
  })
}

async function seek(v: HTMLVideoElement, sec: number): Promise<boolean> {
  const p = waitFor(v, 'seeked', 5000)
  v.currentTime = sec
  return p
}

/** Punteggio "forza visiva": luminosità media + contrasto (deviazione standard). */
function frameScore(v: HTMLVideoElement): number {
  const c = document.createElement('canvas')
  c.width = 54
  c.height = 96
  const x = c.getContext('2d', { willReadFrequently: true })
  if (!x) return 0
  x.drawImage(v, 0, 0, 54, 96)
  const d = x.getImageData(0, 0, 54, 96).data
  const lum: number[] = []
  let sat = 0
  for (let i = 0; i < d.length; i += 4) {
    lum.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2])
    sat += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2])
  }
  const mean = lum.reduce((a, b) => a + b, 0) / lum.length
  const sd = Math.sqrt(lum.reduce((a, b) => a + (b - mean) ** 2, 0) / lum.length)
  return sd * 1.4 + mean * 0.35 + (sat / lum.length) * 0.4
}

async function grabBestFrame(
  url: string,
  atSec: number,
): Promise<{ frame: HTMLCanvasElement; sec: number } | null> {
  try {
    const v = document.createElement('video')
    v.muted = true
    v.playsInline = true
    v.preload = 'auto'
    v.src = url
    const meta = waitFor(v, 'loadedmetadata', 6000)
    v.load()
    if (!(await meta)) return null
    if (!v.videoWidth || !v.videoHeight) return null
    const dur = v.duration || atSec + 1
    const cands = [atSec, dur * 0.2, dur * 0.35, dur * 0.5, dur * 0.65, dur * 0.8]
      .map((s) => Math.max(0.1, Math.min(s, dur - 0.2)))
      .filter((s, i, arr) => arr.findIndex((o) => Math.abs(o - s) < 0.3) === i)
    let best: { score: number; sec: number; snap: HTMLCanvasElement } | null = null
    for (const s of cands) {
      if (!(await seek(v, s))) continue
      let score = 0
      try {
        score = frameScore(v)
      } catch {
        score = 0
      }
      if (!best || score > best.score) {
        const snap = document.createElement('canvas')
        snap.width = v.videoWidth
        snap.height = v.videoHeight
        snap.getContext('2d')?.drawImage(v, 0, 0)
        best = { score, sec: s, snap }
      }
    }
    return best ? { frame: best.snap, sec: best.sec } : null
  } catch {
    return null
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur)
      cur = w
    } else cur = test
  }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines)
    cut[maxLines - 1] = cut[maxLines - 1].replace(/[\s.,;:!?]*$/, '') + '…'
    return cut
  }
  return lines
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export async function generateCoverFrame(input: CoverFrameInput): Promise<CoverFrameResult> {
  const W = input.width ?? 1080
  const H = input.height ?? 1920
  const k = W / 1080 // scala per dimensioni diverse
  const accent = input.accent ?? FUCHSIA
  const variant: CoverVariant = input.variant ?? pickCoverVariant(input.seed ?? input.title)
  const centered = variant === 'spotlight-ring' || variant === 'minimal-glow'
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return { dataUrl: '', source: 'fallback', atSec: input.atSec, variant }

  const grabbed = input.videoUrl ? await grabBestFrame(input.videoUrl, input.atSec) : null
  let source: CoverFrameResult['source'] = 'fallback'

  if (grabbed) {
    const { frame } = grabbed
    const scale = Math.max(W / frame.width, H / frame.height)
    const dw = frame.width * scale
    const dh = frame.height * scale
    try {
      ctx.filter = 'contrast(1.12) saturate(1.18) brightness(1.03)'
      ctx.drawImage(frame, (W - dw) / 2, (H - dh) / 2, dw, dh)
      ctx.filter = 'none'
      source = 'video'
    } catch {
      ctx.filter = 'none'
      source = 'fallback'
    }
  }

  if (source === 'fallback') {
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, BEAUTY_COLORS.deep)
    g.addColorStop(0.55, BEAUTY_COLORS.primary)
    g.addColorStop(1, BEAUTY_COLORS.highlight)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(255,255,255,0.08)'
    for (const [cx, cy, r] of [[0.8, 0.22, 0.38], [0.15, 0.42, 0.24], [0.7, 0.55, 0.18]]) {
      ctx.beginPath()
      ctx.arc(W * cx, H * cy, W * r, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // vignetta in alto
  const top = ctx.createLinearGradient(0, 0, 0, H * 0.28)
  top.addColorStop(0, 'rgba(' + CHARCOAL + ',0.62)')
  top.addColorStop(1, 'rgba(' + CHARCOAL + ',0)')
  ctx.fillStyle = top
  ctx.fillRect(0, 0, W, H * 0.28)

  // scrim multi-stop carbone → cremisi in basso
  const scrim = ctx.createLinearGradient(0, H * 0.38, 0, H)
  scrim.addColorStop(0, 'rgba(' + CHARCOAL + ',0)')
  scrim.addColorStop(0.3, 'rgba(' + CHARCOAL + ',0.45)')
  scrim.addColorStop(0.6, 'rgba(' + CHARCOAL + ',0.82)')
  scrim.addColorStop(0.85, 'rgba(122,12,45,0.9)')
  scrim.addColorStop(1, 'rgba(192,42,86,0.95)')
  ctx.fillStyle = scrim
  ctx.fillRect(0, H * 0.38, W, H * 0.62)

  // ── layer pattern specifico della variante ──
  ctx.save()
  if (variant === 'editorial-diagonal') {
    ctx.fillStyle = 'rgba(255,255,255,0.15)'
    for (let x = 40 * k; x < W; x += 46 * k) for (let y = 40 * k; y < H * 0.4; y += 46 * k) { ctx.beginPath(); ctx.arc(x, y, 3 * k, 0, Math.PI * 2); ctx.fill() }
    ctx.fillStyle = 'rgba(242,147,167,0.22)'
    ctx.beginPath(); ctx.moveTo(W * 0.55, 0); ctx.lineTo(W * 0.78, 0); ctx.lineTo(W * 0.1, H); ctx.lineTo(-W * 0.15, H); ctx.closePath(); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    ctx.beginPath(); ctx.moveTo(W * 0.82, 0); ctx.lineTo(W * 0.88, 0); ctx.lineTo(W * 0.3, H); ctx.lineTo(W * 0.22, H); ctx.closePath(); ctx.fill()
  } else if (variant === 'spotlight-ring') {
    const sg = ctx.createRadialGradient(W / 2, H * 0.42, 10 * k, W / 2, H * 0.42, W * 0.6)
    sg.addColorStop(0, 'rgba(192,42,86,0.55)'); sg.addColorStop(0.5, 'rgba(242,147,167,0.28)'); sg.addColorStop(1, 'rgba(192,42,86,0)')
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H)
    ;[260, 360, 460, 560].forEach((r, i) => { ctx.strokeStyle = 'rgba(242,147,167,' + (0.45 - i * 0.08) + ')'; ctx.lineWidth = 4 * k; ctx.beginPath(); ctx.arc(W / 2, H * 0.42, r * k, 0, Math.PI * 2); ctx.stroke() })
  } else if (variant === 'split-frame') {
    ctx.strokeStyle = accent; ctx.lineWidth = 10 * k
    roundRect(ctx, 48 * k, 120 * k, W - 96 * k, H - 450 * k, 56 * k); ctx.stroke()
    ctx.fillStyle = 'rgba(192,42,86,0.55)'
    for (let i = 0; i < 9; i++) { const o = i * 34 * k; ctx.beginPath(); ctx.moveTo(W - 320 * k + o, 120 * k); ctx.lineTo(W - 300 * k + o, 120 * k); ctx.lineTo(W - 48 * k, 372 * k - o); ctx.lineTo(W - 48 * k, 392 * k - o); ctx.closePath(); ctx.fill() }
  } else {
    ctx.filter = 'blur(' + Math.round(90 * k) + 'px)'
    ctx.fillStyle = 'rgba(122,12,45,0.5)'; ctx.beginPath(); ctx.arc(120 * k, 460 * k, 300 * k, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(242,147,167,0.42)'; ctx.beginPath(); ctx.arc(W - 100 * k, 880 * k, 260 * k, 0, Math.PI * 2); ctx.fill()
    ctx.filter = 'none'
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2 * k
    roundRect(ctx, 30 * k, 30 * k, W - 60 * k, H - 60 * k, 40 * k); ctx.stroke()
  }
  ctx.restore()

  if (variant === 'editorial-diagonal' || variant === 'spotlight-ring') {
    // bordo cremisi inset con glow
    ctx.save()
    ctx.strokeStyle = accent
    ctx.lineWidth = 10 * k
    ctx.shadowColor = accent
    ctx.shadowBlur = 36 * k
    roundRect(ctx, 26 * k, 26 * k, W - 52 * k, H - 52 * k, 36 * k)
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'
    ctx.lineWidth = 2 * k
    roundRect(ctx, 34 * k, 34 * k, W - 68 * k, H - 68 * k, 30 * k)
    ctx.stroke()
    ctx.restore()
  }

  // Safe zone TikTok: evita UI in basso (~20%) e icone a destra (~15%)
  const left = (variant === 'split-frame' ? 118 : 84) * k
  const rightLimit = W - 190 * k
  const maxTextW = centered ? W - 300 * k : rightLimit - left
  const tx = centered ? W / 2 : left

  // titolo grande impilato, ancorato sopra la safe zone bassa
  const titleBottom = H - 470 * k
  let fontSize = 112 * k
  let lines: string[] = []
  for (; fontSize >= 70 * k; fontSize -= 6 * k) {
    ctx.font = '900 ' + Math.round(fontSize) + 'px "Arial Black", "Segoe UI", system-ui, sans-serif'
    lines = wrapLines(ctx, input.title.toUpperCase(), maxTextW, 4)
    if (lines.length <= 3) break
  }
  const lh = fontSize * 1.08
  const firstBase = titleBottom - (lines.length - 1) * lh
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = centered ? 'center' : 'left'

  // pill kicker sopra il titolo
  const pillText = input.kicker ?? 'PER CENTRI ESTETICI'
  ctx.font = '800 ' + Math.round(40 * k) + 'px system-ui, "Segoe UI", sans-serif'
  const pillW = ctx.measureText(pillText).width + 64 * k
  const pillH = 72 * k
  const pillY = firstBase - fontSize - pillH - 28 * k
  if (variant === 'editorial-diagonal') {
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 18 * k
    ctx.fillStyle = BEAUTY_COLORS.bright
    roundRect(ctx, left, pillY, pillW, pillH, pillH / 2)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillText(pillText, left + 32 * k, pillY + pillH * 0.68)
  } else if (variant === 'split-frame') {
    ctx.fillStyle = accent
    ctx.fillRect(left - 34 * k, firstBase - fontSize - 10 * k, 12 * k, (lines.length) * lh + 150 * k)
    ctx.fillStyle = BEAUTY_COLORS.highlight
    ctx.fillText(pillText, left, pillY + pillH * 0.68)
  } else if (variant === 'spotlight-ring') {
    ctx.fillStyle = BEAUTY_COLORS.highlight
    ctx.fillText(pillText, tx, pillY + pillH * 0.68)
  } else {
    const ir = 58 * k
    const iy = pillY + pillH / 2 - 30 * k
    ctx.strokeStyle = accent
    ctx.lineWidth = 5 * k
    ctx.beginPath()
    ctx.arc(tx, iy, ir, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 ' + Math.round(38 * k) + 'px system-ui, "Segoe UI", sans-serif'
    ctx.fillText(input.topicIcon ?? '★', tx, iy + 13 * k)
  }

  // titolo: ultima riga nel highlight del brand per creare gerarchia
  ctx.font = '900 ' + Math.round(fontSize) + 'px "Arial Black", "Segoe UI", system-ui, sans-serif'
  lines.forEach((line, i) => {
    const y = firstBase + i * lh
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.6)'
    ctx.shadowBlur = 26 * k
    ctx.shadowOffsetY = 8 * k
    ctx.lineJoin = 'round'
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'
    ctx.lineWidth = 8 * k
    ctx.strokeText(line, tx, y)
    ctx.fillStyle = i === lines.length - 1 && lines.length > 1 ? BEAUTY_COLORS.highlight : '#FFFFFF'
    ctx.fillText(line, tx, y)
    ctx.restore()
  })

  // riga brand / sottotitolo sotto il titolo
  const subText = input.subtitle ?? 'Beauty Suite · prenotazioni, gift card, reminder'
  ctx.font = '700 ' + Math.round(42 * k) + 'px system-ui, "Segoe UI", sans-serif'
  if (variant === 'spotlight-ring') {
    const bw = ctx.measureText(subText).width + 70 * k
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'
    ctx.lineWidth = 2 * k
    roundRect(ctx, tx - bw / 2, titleBottom + 56 * k, bw, 84 * k, 42 * k)
    ctx.fill()
    ctx.stroke()
  } else if (!centered) {
    ctx.fillStyle = accent
    ctx.fillRect(left, titleBottom + 44 * k, 110 * k, 12 * k)
  }
  ctx.fillStyle = '#FFFFFF'
  ctx.fillText(subText, tx, titleBottom + 112 * k)
  ctx.textAlign = 'left'

  // logo mark Beauty Suite in basso a destra (sopra la UI bassa)
  const plate = 210 * k
  const px = W - 56 * k - plate
  const py = H - 220 * k - plate
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.35)'
  ctx.shadowBlur = 18 * k
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, px, py, plate, plate, 28 * k)
  ctx.fill()
  ctx.restore()
  const mark = await loadBeautyMark()
  if (mark) {
    const pad = 18 * k
    const maxW = plate - pad * 2
    const maxH = plate - pad * 2
    const scale = Math.min(maxW / mark.width, maxH / mark.height)
    const dw = mark.width * scale
    const dh = mark.height * scale
    ctx.drawImage(mark, px + (plate - dw) / 2, py + (plate - dh) / 2, dw, dh)
  } else {
    ctx.fillStyle = accent
    ctx.textAlign = 'center'
    ctx.font = '900 ' + Math.round(72 * k) + 'px system-ui, sans-serif'
    ctx.fillText('B', px + plate / 2, py + plate * 0.64)
    ctx.textAlign = 'left'
  }

  let dataUrl = ''
  try {
    dataUrl = canvas.toDataURL('image/jpeg', 0.9)
  } catch {
    if (source === 'video') return generateCoverFrame({ ...input, videoUrl: undefined, variant })
  }
  return { dataUrl, source, atSec: grabbed ? grabbed.sec : input.atSec, variant }
}
