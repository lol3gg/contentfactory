import { useState, type FormEvent } from 'react'
import { formatWhen } from '../../lib/format'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'

export function BrandIdeas({ brandId }: { brandId: BrandId }) {
  const { state, submitIdea } = useFactory()
  const ideas = (state.ideaChats[brandId] ?? []).filter((m) => m.role === 'user').slice().reverse()
  const [draft, setDraft] = useState('')

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    submitIdea(brandId, text)
    setDraft('')
  }

  return (
    <section className="panel cf-card">
      <h2>Idee</h2>
      {ideas.length === 0 ? (
        <p className="muted">Nessuna idea.</p>
      ) : (
        <ul className="cf-idea-list">
          {ideas.map((idea) => (
            <li key={idea.id}>
              <p>{idea.content}</p>
              <time className="tiny muted" dateTime={idea.at}>
                {formatWhen(idea.at)}
              </time>
            </li>
          ))}
        </ul>
      )}
      <form className="cf-idea-form" onSubmit={onSubmit}>
        <label className="cf-field">
          <span className="sr-only">Nuova idea</span>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Nuova idea"
            aria-label="Nuova idea"
          />
        </label>
        <button type="submit" className="cf-text-btn">
          Aggiungi
        </button>
      </form>
    </section>
  )
}
