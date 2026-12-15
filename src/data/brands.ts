import type { BrandConfig, BrandId, CreativeChecklist } from '../types'
import { BEAUTY_COLORS, BEAUTY_LOGO_FULL, BEAUTY_LOGO_MARK } from './beauty-colors'

export const BRANDS: Record<BrandId, BrandConfig> = {
  'beauty-suite': {
    id: 'beauty-suite',
    name: 'Beauty Suite',
    shortName: 'Beauty Suite',
    tagline: 'Gestionale centri estetici',
    audience: 'Titolari di centri estetici',
    accent: BEAUTY_COLORS.primary,
    accentDark: BEAUTY_COLORS.deep,
    accentSoft: BEAUTY_COLORS.soft,
    inkOnAccent: '#FFFFFF',
    dailyTarget: 1,
    logoSrc: BEAUTY_LOGO_FULL,
    logoFallback: BEAUTY_LOGO_MARK,
    logoMark: BEAUTY_LOGO_MARK,
  },
  'manny-flow': {
    id: 'manny-flow',
    name: 'Manny Flow',
    shortName: 'Manny Flow',
    tagline: 'Gestionale imprese edili',
    audience: 'Titolari di imprese edili',
    accent: '#F37021',
    accentDark: '#D85D12',
    accentSoft: 'rgba(243, 112, 33, 0.14)',
    inkOnAccent: '#FFFFFF',
    dailyTarget: 0,
    logoSrc: '/logo-manny-flow-mark.png',
    logoFallback: '/logo-manny-flow-mark.png',
    logoMark: '/logo-manny-flow-mark.png',
  },
  devology: {
    id: 'devology',
    name: 'Devology',
    shortName: 'Devology',
    tagline: 'Software house B2B per PMI',
    audience: 'Titolari di PMI e responsabili operativi (software su misura / automazioni)',
    accent: '#e3342a',
    accentDark: '#cc2e24',
    accentSoft: 'rgba(227, 52, 42, 0.12)',
    inkOnAccent: '#f2f0ed',
    dailyTarget: 0,
    logoSrc: '/logo-devology.png',
    logoFallback: '/logo-devology.svg',
    logoMark: '/logo-devology-icon.png',
  },
}

export const DEFAULT_CHECKLIST: CreativeChecklist = {
  editorialMotion: true,
  noHandleBadge: true,
  audioLeadIn: true,
}

export const CREATIVE_RULES = [
  {
    key: 'editorialMotion' as const,
    title: 'Stile visivo editoriale 2D',
    detail:
      'Solo infografiche animate / motion graphics (griglia, tipografia cinetica, scontrini, grafici, timbri). Mai foto realistiche o stile cinematografico. Riferimento: @italian.paradox.',
  },
  {
    key: 'noHandleBadge' as const,
    title: 'Nessun badge/handle in alto a sinistra',
    detail:
      'I video vengono pubblicati dal profilo ufficiale: niente watermark/handle overlay in alto a sinistra.',
  },
  {
    key: 'audioLeadIn' as const,
    title: 'Lead-in audio 0,5s',
    detail:
      'Copertina e animazione partono a 0.0s. La voce fuori campo inizia dopo 0,5s per evitare che i player mobile taglino la prima parola.',
  },
]
