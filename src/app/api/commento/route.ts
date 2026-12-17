import { NextRequest, NextResponse } from 'next/server'
import { clientIp, isRateLimited } from '@/lib/rateLimit'
import { isValidEmail, multiLine, singleLine } from '@/lib/leadForms'

export async function POST(req: NextRequest) {
  try {
    if (isRateLimited(`commento:${clientIp(req.headers)}`)) {
      return NextResponse.json(
        { success: false, error: 'Troppe richieste. Riprova tra qualche minuto.' },
        { status: 429 }
      )
    }

    const body = await req.json()
    const nome = singleLine(body?.nome, 80)
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const articolo = singleLine(body?.articolo, 200)
    const messaggioOriginale = typeof body?.messaggio === 'string' ? body.messaggio : ''
    const messaggio = multiLine(messaggioOriginale, 2000)

    if (!nome || !email || !messaggio) {
      return NextResponse.json(
        { success: false, error: 'Compila tutti i campi.' },
        { status: 400 }
      )
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { success: false, error: 'Email non valida.' },
        { status: 400 }
      )
    }

    if (messaggioOriginale.length > 2000) {
      return NextResponse.json(
        { success: false, error: 'Il messaggio è troppo lungo (max 2000 caratteri).' },
        { status: 400 }
      )
    }

    const RESEND_API_KEY = process.env.RESEND_API_KEY

    if (!RESEND_API_KEY) {
      // Nessun dato personale nei log: senza chiave Resend il commento non può essere recapitato.
      console.error('[commento] RESEND_API_KEY non configurato: commento non recapitato.')
      return NextResponse.json(
        { success: false, error: 'Servizio non disponibile. Riprova più tardi.' },
        { status: 503 }
      )
    }

    const emailBody = `
Nuovo commento ricevuto su fabiomicale.com

Articolo: ${articolo}
Nome: ${nome}
Email: ${email}

Messaggio:
${messaggio}

---
Inviato da fabiomicale.com
    `.trim()

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Fabio Micale <notifiche@fabiomicale.com>',
        to: 'info@fabiomicale.com',
        reply_to: email,
        subject: `Nuovo commento da ${nome} — ${articolo}`,
        text: emailBody,
      }),
    })

    if (!res.ok) {
      console.error('[commento] Errore Resend:', res.status)
      return NextResponse.json(
        { success: false, error: 'Non è stato possibile inviare il messaggio. Riprova più tardi.' },
        { status: 502 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Errore commento:', error)
    return NextResponse.json(
      { success: false, error: 'Errore interno. Riprova.' },
      { status: 500 }
    )
  }
}
