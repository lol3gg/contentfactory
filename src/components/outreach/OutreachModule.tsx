import { useFactory } from '../../store/FactoryContext'

const STATUS_LABEL = {
  da_contattare: 'Da contattare',
  in_contatto: 'In contatto',
  interessato: 'Interessato',
  non_interessato: 'Non interessato',
} as const

export function OutreachModule() {
  const { state } = useFactory()

  return (
    <div className="stack-gap">
      <div className="outreach-banner">
        <strong>Modulo futuro — Non ancora attivo</strong>
        <p>
          Struttura predisposta per l’outreach Beauty Suite verso business coach e formatori del settore
          estetico che insegnano ai titolari come gestire il salone o i social. Separato dal flusso attivo
          dei video.
        </p>
      </div>

      <section className="panel" style={{ opacity: 0.78, pointerEvents: 'none' }} aria-disabled="true">
        <div className="section-head">
          <h2>Contatti outreach (anteprima)</h2>
          <span className="demo-chip">Modulo non attivo · demo</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Contatto</th>
                <th>Niche</th>
                <th>Canale</th>
                <th>Stato</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {state.outreach.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.name}</strong>
                  </td>
                  <td>{c.niche}</td>
                  <td>{c.channel}</td>
                  <td>
                    <span className="status-pill">{STATUS_LABEL[c.status]}</span>
                  </td>
                  <td className="muted">{c.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
