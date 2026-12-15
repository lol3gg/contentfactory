import { useState } from 'react'
import { ExternalLink, Send } from 'lucide-react'

export const PUBLISH_LINKS = [
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/' },
  { id: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/upload' },
  { id: 'facebook', label: 'Facebook', url: 'https://business.facebook.com/latest/composer' },
] as const

/** "Pubblica" button with direct links to IG / TikTok / FB upload pages */
export function PublishActions() {
  const [open, setOpen] = useState(false)

  return (
    <div className="publish-actions">
      <button
        type="button"
        className="btn btn-primary"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Send size={15} /> Pubblica
      </button>
      {open && (
        <div className="publish-links" role="menu" aria-label="Apri piattaforma per pubblicare">
          {PUBLISH_LINKS.map((l) => (
            <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" role="menuitem">
              {l.label} <ExternalLink size={12} />
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
