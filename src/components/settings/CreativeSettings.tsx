import { CREATIVE_RULES } from '../../data/brands'
import { useFactory } from '../../store/FactoryContext'

export function CreativeSettings() {
  const { resetDemo } = useFactory()

  return (
    <div className="stack-gap">
      <section className="panel pad">
        <h2 style={{ marginBottom: 8 }}>Regole creative obbligatorie</h2>
        <p className="muted" style={{ fontSize: '0.92rem', lineHeight: 1.5, maxWidth: 720 }}>
          Bloccate per <strong>tutti</strong> i brand (Devology, Manny Flow, Beauty Suite). Visibili su ogni scheda
          video. Riferimento stilistico: motion editoriale 2D in spirito <strong>@italian.paradox</strong>.
        </p>
        <ul className="locked-rules" style={{ marginTop: 16 }}>
          {CREATIVE_RULES.map((r) => (
            <li key={r.key}>
              <strong>{r.title}</strong>
              <span>{r.detail}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="panel pad">
        <h2 style={{ marginBottom: 8 }}>Persistenza locale</h2>
        <p className="muted" style={{ fontSize: '0.9rem', marginBottom: 12 }}>
          Stato in <code>localStorage</code> (v5): video, impostazioni brand, API social demo, chat idee, messenger.
        </p>
        <button type="button" className="btn btn-ghost" onClick={resetDemo}>
          Reset dati dimostrativi
        </button>
      </section>
    </div>
  )
}
