import { createHmac } from "node:crypto";
import { readCalLink } from "@finders/shared";
import { calSecret, readCalBooking, validCalSignature } from "./cal-webhook";

const payload = { uid: "abc", title: "Call", startTime: "2027-01-05T09:00:00Z", endTime: "2027-01-05T09:20:00Z", attendees: [{ name: "Almaz", email: "Almaz@Example.com" }], metadata: { videoCallUrl: "https://app.cal.com/video/abc" } };

describe("Cal.com webhook", () => {
  it("accepts only a body signed with our secret", () => {
    const body = Buffer.from(JSON.stringify({ triggerEvent: "BOOKING_CREATED", payload }));
    const signature = createHmac("sha256", "secret").update(body).digest("hex");
    expect(validCalSignature("secret", signature, body)).toBe(true);
    expect(validCalSignature("other", signature, body)).toBe(false);
    expect(validCalSignature(null, "no-secret-provided", body)).toBe(false);
    expect(validCalSignature("secret", signature, Buffer.from("changed"))).toBe(false);
  });

  it("gives each counsellor a secret of their own", () => {
    process.env.BETTER_AUTH_SECRET = "site";
    expect(calSecret("a")).toBe(calSecret("a"));
    expect(calSecret("a")).not.toBe(calSecret("b"));
  });

  it("accepts booking links and nothing else", () => {
    for (const link of ["https://cal.com/selam/30min", "cal.com/selam/30min/", " https://www.cal.com/selam/30min?month=2027-01 "]) expect(readCalLink(link)).toBe("https://cal.com/selam/30min");
    expect(readCalLink("cal.com/team/finders/call")).toBe("https://cal.com/team/finders/call");
    for (const bad of ["", null, "https://cal.com", "https://cal.com/event-types", "https://app.cal.com/bookings", "https://calendly.com/selam", "https://evil.com/cal.com/selam", "javascript:alert(1)//cal.com/a", 'cal.com/a"onload=x']) expect(readCalLink(bad)).toBeNull();
  });

  it("reads new, moved and cancelled bookings and ignores the rest", () => {
    expect(readCalBooking({ triggerEvent: "BOOKING_CREATED", payload })?.data).toMatchObject({ status: "confirmed", attendee_email: "almaz@example.com", meeting_url: "https://app.cal.com/video/abc" });
    expect(readCalBooking({ triggerEvent: "BOOKING_RESCHEDULED", payload: { ...payload, uid: "new", rescheduleUid: "abc" } })?.replaces).toBe("abc");
    expect(readCalBooking({ triggerEvent: "BOOKING_CANCELLED", payload })?.data.status).toBe("cancelled");
    expect(readCalBooking({ triggerEvent: "PING", payload: {} })).toBeNull();
    expect(readCalBooking({ triggerEvent: "BOOKING_CREATED", payload: { ...payload, startTime: "soon" } })).toBeNull();
  });
});
