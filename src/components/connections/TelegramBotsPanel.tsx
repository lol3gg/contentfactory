import { useMemo, useState } from 'react'
import { BRANDS } from '../../data/brands'
import { getAllTelegramBrandBots, TELEGRAM_BRAND_ORDER } from '../../lib/telegram-env'
import { PILOT_BRAND, STANDBY_LABEL } from '../../data/loop-scope'
import { useFactory } from '../../store/FactoryContext'

/** Stato bot Telegram: configurati in automatico, nessun token o Chat ID visibile. */
export function TelegramBotsPanel() {
  const { testTelegramBrand } = useFactory()
  const bots = useMemo(() => getAllTelegramBrandBots(), [])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function onTest() {
    setBusy(true)
    setMsg(await testTelegramBrand(PILOT_BRAND))
    setBusy(false)
  }

  return (
    <div className="stack-gap">
      {TELEGRAM_BRAND_ORDER.map((id) => {
        const active = id === PILOT_BRAND
        return (
          <div key={id} className="conn-row">
            <div>
              <strong>{BRANDS[id].name}</strong> · <code>{bots[id].username}</code>
              <p className="tiny muted" style={{ margin: 0 }}>
                {active ? 'Attivo · conferma giornaliera Sì / No' : STANDBY_LABEL + ' · pronto in standby'}
              </p>
            </div>
            <span className={'conn-badge ' + (active ? 'connected' : 'demo')}>{active ? 'Attivo' : 'Standby'}</span>
          </div>
        )
      })}
      <div className="actions-row">
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void onTest()}>
          {busy ? 'Invio…' : 'Invia messaggio di prova (Beauty Suite)'}
        </button>
        {msg && <span className="tiny muted">{msg}</span>}
      </div>
    </div>
  )
}
