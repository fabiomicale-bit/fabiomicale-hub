import { NextResponse } from 'next/server'

// Il questionario di profilazione è archiviato (src/components/_archive/components/QuestionarioForm.tsx)
// e nessuna pagina lo usa più. La rotta restava attiva e inviava un'email di conferma a qualsiasi
// indirizzo ricevuto: ora non accetta più richieste. Il codice precedente è nella storia di Git.
export async function POST() {
  return NextResponse.json(
    { success: false, error: 'Questo modulo non è più attivo.' },
    { status: 410 }
  )
}
