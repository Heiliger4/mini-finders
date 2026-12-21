import { createHmac, timingSafeEqual } from "node:crypto";

/** The webhook secret of one counsellor. Made from the site's own secret, so it is not kept anywhere. */
export function calSecret(counsellor: string) {
  const site = process.env.BETTER_AUTH_SECRET;
  return site ? createHmac("sha256", site).update(`cal-webhook:${counsellor}`).digest("hex").slice(0, 40) : null;
}

// Cal.com signs the exact body with the secret typed into its webhook form, and sends the hex
// digest in x-cal-signature-256.
export function validCalSignature(secret: string | null | undefined, signature: string | undefined, body: Buffer | undefined) {
  if (!secret || !signature || !body) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(body).digest("hex"));
  const given = Buffer.from(signature.trim().toLowerCase());
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const STATUS: Record<string, "confirmed" | "pending" | "cancelled"> = {
  BOOKING_CREATED: "confirmed",
  BOOKING_RESCHEDULED: "confirmed",
  BOOKING_REQUESTED: "pending",
  BOOKING_REJECTED: "cancelled",
  BOOKING_CANCELLED: "cancelled",
};

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const web = (v: unknown) => (typeof v === "string" && /^https:\/\//i.test(v) ? v.slice(0, 1000) : null);

/** The booking in a Cal.com message, or null for events we do not keep (including its ping test). */
export function readCalBooking(body: unknown) {
  const { triggerEvent, payload } = (body ?? {}) as { triggerEvent?: string; payload?: Record<string, unknown> };
  const status = STATUS[triggerEvent ?? ""];
  const uid = text(payload?.uid, 190);
  const starts_at = new Date(String(payload?.startTime));
  const ends_at = new Date(String(payload?.endTime));
  if (!status || !payload || !uid || Number.isNaN(starts_at.getTime()) || Number.isNaN(ends_at.getTime())) return null;
  const guest = (Array.isArray(payload.attendees) ? payload.attendees[0] : null) as { name?: string; email?: string } | null;
  return {
    uid,
    // Cal.com gives a rescheduled booking a new id and names the old one.
    replaces: triggerEvent === "BOOKING_RESCHEDULED" ? text(payload.rescheduleUid, 190) : null,
    data: {
      title: text(payload.title, 255) ?? "Session",
      starts_at,
      ends_at,
      attendee_name: text(guest?.name, 200),
      attendee_email: text(guest?.email, 255)?.toLowerCase() ?? null,
      meeting_url: web((payload.metadata as { videoCallUrl?: string } | undefined)?.videoCallUrl) ?? web(payload.location),
      status,
    },
  };
}
