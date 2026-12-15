import { Check } from 'lucide-react'
import { CREATIVE_RULES } from '../../data/brands'
import type { CreativeChecklist as Checklist } from '../../types'

const SHORT_LABEL: Record<keyof Checklist, string> = {
  editorialMotion: 'Stile editoriale 2D',
  noHandleBadge: 'Nessun badge top-left',
  audioLeadIn: 'Lead-in audio 0,5s',
}

interface Props {
  value: Checklist
  onToggle: (key: keyof Checklist) => void
  compact?: boolean
  pills?: boolean
  inline?: boolean
}

export function CreativeChecklistPanel({ value, onToggle, compact, pills, inline }: Props) {
  const asPills = pills || inline
  return (
    <div className={`checklist${asPills ? ' checklist-pills' : ''}`}>
      {CREATIVE_RULES.map((rule) => {
        const on = value[rule.key]
        return (
          <button
            key={rule.key}
            type="button"
            className={`check-item${on ? ' on' : ''}`}
            onClick={() => onToggle(rule.key)}
            aria-pressed={on}
            title={`${rule.title} — ${rule.detail}`}
          >
            <span className="check-box">{on ? <Check size={12} strokeWidth={3} /> : null}</span>
            <span>
              <strong>{asPills ? SHORT_LABEL[rule.key] : rule.title}</strong>
              {!compact && <span>{rule.detail}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
