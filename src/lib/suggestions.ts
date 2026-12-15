export interface SuggestionInput {
  title: string
  views: number
  completion: number
  shares: number
  likes: number
  format?: string
}

/** Proposte concrete, solo testo. Non pubblicano nulla. */
export function suggestionLines(input: SuggestionInput): string[] {
  const lines: string[] = []
  const gap = Math.max(0, 1000 - input.views)
  if (input.views < 1000) {
    lines.push(
      `Siamo a ${Math.round(input.views)} views: ne mancano circa ${Math.round(gap)} per le migliaia. Hook più specifico nei primi 2 secondi e pubblicazione nello slot di pranzo dei titolari.`,
    )
  } else {
    lines.push('Le views sono già oltre le migliaia: tieni il formato e prova una variante di caption, non un cambio totale.')
  }
  if (input.completion < 40) {
    lines.push(
      `Completamento ${input.completion.toFixed(0)}%: taglia a 25–35 secondi, anticipa il meccanismo e chiudi con una domanda.`,
    )
  } else {
    lines.push(`Completamento ${input.completion.toFixed(0)}%: il ritmo regge. Cambia solo la prima frase, non la struttura.`)
  }
  if (input.shares < 10) {
    lines.push('Poche condivisioni: aggiungi una riga da inoltrare al socio (“guarda cosa perde un centro senza gift card”).')
  }
  if (input.likes < 20) {
    lines.push('Pochi mi piace: il volto o il numero devono comparire prima del secondo 3, con un contrasto più netto.')
  }
  if (input.format) {
    lines.push(`Non ripetere «${input.format}» nel video successivo: alterna 2D, 3D o motion editoriale.`)
  }
  return lines.slice(0, 4)
}
