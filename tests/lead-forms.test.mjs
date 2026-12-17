import { test } from "node:test";
import assert from "node:assert/strict";

import { escapeHtml, isValidEmail, multiLine, singleLine } from "../src/lib/leadForms.ts";
import { FORM_RATE_LIMIT, clientIp, isRateLimited, resetRateLimits } from "../src/lib/rateLimit.ts";

function headers(map) {
  return { get: (name) => map[name.toLowerCase()] ?? null };
}

test("isValidEmail accetta indirizzi normali", () => {
  assert.equal(isValidEmail("mario.rossi@example.com"), true);
  assert.equal(isValidEmail("  anna+test@sub.example.it  "), true);
});

test("isValidEmail rifiuta valori non validi o pericolosi", () => {
  for (const value of [
    undefined,
    null,
    42,
    "",
    "senza-chiocciola.it",
    "a@b",
    "due@@example.com",
    "con spazio@example.com",
    '<script>@example.com',
    "a@example.com, b@example.com",
    "a@example.com;b@example.com",
    `${"x".repeat(250)}@example.com`,
  ]) {
    assert.equal(isValidEmail(value), false, `atteso false per ${String(value)}`);
  }
});

test("escapeHtml neutralizza tag e attributi", () => {
  assert.equal(
    escapeHtml(`<img src=x onerror="alert('x')">&`),
    "&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;"
  );
  assert.equal(escapeHtml(undefined), "");
  assert.equal(escapeHtml("Fabio"), "Fabio");
});

test("singleLine toglie a capo e caratteri di controllo e taglia alla lunghezza massima", () => {
  assert.equal(singleLine("  Mario\r\nBcc: x@y.it\u0000 ", 80), "Mario Bcc: x@y.it");
  assert.equal(singleLine("abcdef", 3), "abc");
  assert.equal(singleLine(null, 10), "");
});

test("multiLine conserva gli a capo ma toglie i caratteri di controllo", () => {
  assert.equal(multiLine("riga 1\r\nriga 2\u0007\n\n\n\nriga 3", 100), "riga 1\nriga 2\n\nriga 3");
  assert.equal(multiLine("x".repeat(50), 10), "x".repeat(10));
});

test("isRateLimited blocca dal sesto invio nella finestra e riparte dopo", () => {
  resetRateLimits();
  const t0 = 1_000_000;
  for (let i = 0; i < FORM_RATE_LIMIT.limit; i++) {
    assert.equal(isRateLimited("subscribe:1.2.3.4", FORM_RATE_LIMIT, t0 + i), false);
  }
  assert.equal(isRateLimited("subscribe:1.2.3.4", FORM_RATE_LIMIT, t0 + 10), true);
  // Un altro indirizzo o un altro modulo non è toccato.
  assert.equal(isRateLimited("subscribe:5.6.7.8", FORM_RATE_LIMIT, t0 + 10), false);
  assert.equal(isRateLimited("commento:1.2.3.4", FORM_RATE_LIMIT, t0 + 10), false);
  // Passata la finestra, si riparte.
  assert.equal(isRateLimited("subscribe:1.2.3.4", FORM_RATE_LIMIT, t0 + FORM_RATE_LIMIT.windowMs + 10), false);
  resetRateLimits();
});

test("clientIp usa il primo x-forwarded-for, poi x-real-ip", () => {
  assert.equal(clientIp(headers({ "x-forwarded-for": "9.9.9.9, 10.0.0.1" })), "9.9.9.9");
  assert.equal(clientIp(headers({ "x-real-ip": " 8.8.8.8 " })), "8.8.8.8");
  assert.equal(clientIp(headers({})), "unknown");
});
