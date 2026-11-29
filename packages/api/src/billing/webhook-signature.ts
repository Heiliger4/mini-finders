import { createHmac, timingSafeEqual } from "node:crypto";

// Polar signs webhooks with the Standard Webhooks scheme:
//   signed text = `${webhook-id}.${webhook-timestamp}.${raw body}`
//   signature   = base64(HMAC-SHA256(key, signed text)), sent as "v1,<signature>"
// The key is the webhook secret from the Polar dashboard. A value that starts
// with "whsec_" carries the key base64-encoded after the prefix; otherwise the
// secret's own bytes are the key.

const MAX_AGE_SECONDS = 5 * 60;

export type WebhookHeaders = { id?: string; timestamp?: string; signature?: string };

function keyFrom(secret: string) {
  return secret.startsWith("whsec_") ? Buffer.from(secret.slice(6), "base64") : Buffer.from(secret, "utf8");
}

export function signWebhook(secret: string, id: string, timestamp: string, body: Buffer | string) {
  return createHmac("sha256", keyFrom(secret)).update(`${id}.${timestamp}.`).update(body).digest("base64");
}

export function validWebhook(secret: string | undefined, headers: WebhookHeaders, body: Buffer | string | undefined, now = Date.now()) {
  if (!secret || !headers.id || !headers.timestamp || !headers.signature || body == null) return false;
  const sent = Number(headers.timestamp);
  if (!Number.isFinite(sent) || Math.abs(now / 1000 - sent) > MAX_AGE_SECONDS) return false;
  const expected = Buffer.from(signWebhook(secret, headers.id, headers.timestamp, body));
  // The header may list several signatures (during secret rotation), space-separated.
  return headers.signature.split(" ").some((entry) => {
    const [version, value] = entry.split(",");
    if (version !== "v1" || !value) return false;
    const given = Buffer.from(value);
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
