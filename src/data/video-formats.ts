import type { VideoFormatId } from '../types'

export const VIDEO_FORMAT_OPTIONS: { id: VideoFormatId; label: string }[] = [
  { id: 'motion-2d', label: '2D animato' },
  { id: '3d', label: '3D' },
  { id: 'infographic', label: 'Infografica' },
  { id: 'talking-head', label: 'Parlato in camera' },
  { id: 'split-compare', label: 'Confronto split' },
]

export const DEFAULT_FORMATS_BY_BRAND: Record<string, VideoFormatId[]> = {
  'beauty-suite': ['motion-2d', '3d', 'infographic'],
  'manny-flow': ['motion-2d', 'infographic', 'split-compare'],
  devology: ['motion-2d', 'talking-head', 'infographic'],
}