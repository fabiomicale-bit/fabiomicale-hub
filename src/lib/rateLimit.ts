// Limite di frequenza di base per le API dei moduli (nessuna dipendenza esterna).
//
// È un limite "best effort": vive nella memoria della singola istanza serverless, quindi
// istanze diverse non condividono i contatori e un riavvio li azzera. Basta a fermare
// l'abuso più semplice (invii a raffica da uno stesso indirizzo IP verso indirizzi di terzi);
// un limite distribuito richiederebbe un archivio condiviso (non previsto ora).
//
// Il file non ha import: lo leggono anche i test (node --test) senza passare dal bundler.

const buckets = new Map<string, number[]>();
const MAX_KEYS = 5000;

export type RateLimitRule = { limit: number; windowMs: number };

// Moduli pubblici: 5 invii ogni 10 minuti per indirizzo IP e per modulo.
export const FORM_RATE_LIMIT: RateLimitRule = { limit: 5, windowMs: 10 * 60 * 1000 };

export function isRateLimited(key: string, rule: RateLimitRule = FORM_RATE_LIMIT, now: number = Date.now()): boolean {
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < rule.windowMs);
  if (recent.length >= rule.limit) {
    buckets.set(key, recent);
    return true;
  }
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > MAX_KEYS) prune(now, rule.windowMs);
  return false;
}

function prune(now: number, windowMs: number) {
  for (const [key, times] of buckets) {
    if (times.every((t) => now - t >= windowMs)) buckets.delete(key);
  }
}

// Su Vercel il primo valore di x-forwarded-for è l'indirizzo del visitatore.
export function clientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}

// Solo per i test.
export function resetRateLimits() {
  buckets.clear();
}
