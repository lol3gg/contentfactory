import { BRANDS } from '../data/brands'
import type { BrandId, IdeaEvaluation, IdeaVerdict } from '../types'

const WEAK = ['bello', 'generico', 'motivazionale', 'ciao', 'test']

const KEYWORDS: Record<BrandId, string[]> = {
  'beauty-suite': ['agenda', 'estetic', 'salone', 'listino', 'client', 'reminder', 'prenot'],
  'manny-flow': ['cantiere', 'rapportin', 'preventiv', 'sal', 'ore', 'edil', 'cost'],
  devology: ['excel', 'whatsapp', 'software', 'gestional', 'automaz', 'ai', 'pmi', 'process'],
}

export function agentIdForBrand(brandId: BrandId) {
  if (brandId === 'beauty-suite') return 'beauty-agent' as const
  if (brandId === 'manny-flow') return 'manny-agent' as const
  return 'devology-agent' as const
}

export function evaluateIdea(brandId: BrandId, idea: string): IdeaEvaluation {
  const brand = BRANDS[brandId]
  const text = idea.trim()
  const lower = text.toLowerCase()
  const words = lower.split(/\s+/).filter(Boolean)
  const hits = KEYWORDS[brandId].filter((k) => lower.includes(k))
  const hasB2b = /(titolar|azienda|impres|pmi|centro|salone|tempo|cost|soldi|client|ore)/.test(lower)

  let verdict: IdeaVerdict = 'Buona idea'
  if (words.length < 4 || WEAK.some((w) => lower === w || lower.startsWith(`${w} `))) {
    verdict = 'Debole'
  } else if (hits.length === 0 && !hasB2b) {
    verdict = 'Da rafforzare'
  } else if (hits.length === 0 || words.length < 8) {
    verdict = 'Da rafforzare'
  }

  const suggestedHook =
    verdict === 'Buona idea'
      ? text.length > 90
        ? `${text.slice(0, 87)}…`
        : text
      : verdict === 'Da rafforzare'
        ? `Se ${brand.audience.toLowerCase()} ancora… ${text.slice(0, 50)}`
        : `Stop. Se gestisci ancora così, stai perdendo soldi. (${brand.shortName})`

  const rationale =
    verdict === 'Buona idea'
      ? `L’idea parla a un pain B2B concreto per ${brand.audience}. Funziona in formato infografica 2D con hook nei primi 2s. Temi: ${hits.join(', ') || 'outcome operativo'}. [demo]`
      : verdict === 'Da rafforzare'
        ? `C’è potenziale, ma manca un pain/outcome netto per ${brand.audience}. Rafforza il contrasto “prima/dopo” nei primi 2 secondi. [demo]`
        : `Troppo generica o corta per un verticale B2B ${brand.shortName}. Serve un problema misurabile e un angolo operativo. [demo]`

  return {
    verdict,
    rationale,
    suggestedHook,
    angle: `${brand.shortName} · Pain → Fix editoriale 2D`,
    problemB2B: text.slice(0, 160) || brand.audience,
  }
}

export const VERDICT_LABEL: Record<IdeaVerdict, string> = {
  'Buona idea': 'Buona idea',
  'Da rafforzare': 'Da rafforzare',
  Debole: 'Debole',
}
