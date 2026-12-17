// Utilità condivise dalle API dei moduli pubblici (estratto, newsletter, commenti, PuntoZero).
// Il file non ha import: lo leggono anche i test (node --test) senza passare dal bundler.

const EMAIL_PATTERN = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;

export function isValidEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 && EMAIL_PATTERN.test(value.trim());
}

// Testo dell'utente da inserire nell'HTML di un'email: niente tag, niente attributi.
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Testo su una sola riga (nomi, oggetti delle email): niente a capo né caratteri di controllo,
// spazi compattati, lunghezza massima.
export function singleLine(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

// Testo su più righe (messaggi): niente caratteri di controllo tranne gli a capo, lunghezza massima.
export function multiLine(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]+/g, "")
    .replace(/[ ]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}
